"""Solicitudes anónimas separadas de la ficha clínica hasta verificar en recepción."""
from datetime import timedelta, datetime
from django.db import transaction, IntegrityError, OperationalError
from django.core.cache import cache
from django.utils.crypto import salted_hmac
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect
from rest_framework import serializers
from rest_framework.permissions import AllowAny, BasePermission
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.throttling import SimpleRateThrottle
from rest_framework.pagination import PageNumberPagination
from .models import PerfilMedico, Paciente, CitaMedica, SolicitudCita
from .permissions import user_role
from .scheduling import appointment_error
from .dni_lookup import lookup_dni, DniLookupError


class PublicReadThrottle(SimpleRateThrottle):
    scope = 'public_read'
    rate = '120/min'

    def get_cache_key(self, request, view):
        return self.cache_format % {'scope': self.scope, 'ident': self.get_ident(request)}


class PublicWriteThrottle(PublicReadThrottle):
    scope = 'public_write'
    rate = '5/hour'


class PublicDailyThrottle(PublicReadThrottle):
    scope = 'public_daily'
    rate = '15/day'


class PublicDniThrottle(PublicReadThrottle):
    scope = 'public_dni'
    rate = '5/min'


class PublicDniDailyThrottle(PublicReadThrottle):
    scope = 'public_dni_daily'
    rate = '30/day'


@method_decorator(csrf_protect, name='dispatch')
class PublicDniLookup(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [PublicDniThrottle, PublicDniDailyThrottle]

    def post(self, request):
        dni = request.data.get('dni')
        if not isinstance(dni, str) or len(dni) != 8 or not dni.isascii() or not dni.isdigit():
            return Response({'error': 'Ingrese un DNI de 8 dígitos.'}, status=400)
        # Always query local data, even when the external result is cached.
        patient = Paciente.objects.filter(dni=dni).only('nombres', 'apellidos').first()
        if patient:
            identity = {'nombres': patient.nombres, 'apellidos': patient.apellidos}
        else:
            key = 'public-dni:' + salted_hmac('public-dni', dni).hexdigest()
            identity = cache.get(key)
            if identity is None:
                try:
                    result = lookup_dni(dni)
                except DniLookupError as error:
                    return Response({'error': 'No se pudo completar la consulta. Puedes ingresar tus datos manualmente.'}, status=404 if error.status_code == 404 else 503)
                identity = {field: result[field] for field in ('nombres', 'apellidos')}
                cache.set(key, identity, 3600)
        # Public identity projection: never expose membership, clinical fields,
        # contact details, date of birth, identifiers or the provider response.
        response = Response({'dni': dni, **{field: identity[field].strip().upper() for field in ('nombres', 'apellidos')}})
        response['Cache-Control'] = 'no-store'
        return response


class ReceptionPermission(BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.is_active and user_role(request.user) in ('ADMIN', 'RECEPCION')


class RequestInput(serializers.ModelSerializer):
    consentimiento = serializers.BooleanField()
    genero = serializers.ChoiceField(choices=Paciente.GENERO_CHOICES)
    class Meta:
        model = SolicitudCita
        fields = ['clave', 'medico', 'fecha', 'hora', 'dni', 'nombres', 'apellidos',
                  'fecha_nacimiento', 'genero', 'telefono', 'motivo', 'consentimiento']
        extra_kwargs = {'clave': {'validators': []}}

    def validate_dni(self, value):
        if len(value) != 8 or not value.isascii() or not value.isdigit():
            raise serializers.ValidationError('Ingrese un DNI de 8 dígitos.')
        return value

    def validate_telefono(self, value):
        if len(value) != 9 or not value.startswith('9') or not value.isascii() or not value.isdigit():
            raise serializers.ValidationError('Ingrese un celular peruano de 9 dígitos.')
        return value

    def validate_fecha_nacimiento(self, value):
        if value > timezone.localdate():
            raise serializers.ValidationError('La fecha de nacimiento no puede ser futura.')
        return value

    def validate(self, attrs):
        if not attrs['consentimiento']:
            raise serializers.ValidationError('Autorice el uso de los datos para gestionar la cita.')
        if attrs['fecha'] > timezone.localdate() + timedelta(days=60):
            raise serializers.ValidationError('Puede solicitar citas para los próximos 60 días.')
        return attrs


class PublicProfessionals(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [PublicReadThrottle]

    def get(self, request):
        doctors = PerfilMedico.objects.filter(activo=True, especialidad__activa=True, user__is_active=True).select_related('user', 'especialidad')
        return Response([{'id': m.pk, 'nombre': m.nombre_completo, 'especialidad': m.especialidad.nombre,
                          'dias': m.dias_atencion, 'inicio': m.horario_inicio.strftime('%H:%M'),
                          'fin': m.horario_fin.strftime('%H:%M')} for m in doctors])


class PublicSlots(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [PublicReadThrottle]

    def get(self, request):
        try:
            doctor_id = int(request.query_params.get('medico', ''))
            day = datetime.strptime(request.query_params.get('fecha', ''), '%Y-%m-%d').date()
        except (ValueError, TypeError):
            return Response({'error': 'Seleccione un profesional y una fecha válidos.'}, status=400)
        if not timezone.localdate() <= day <= timezone.localdate() + timedelta(days=60):
            return Response({'error': 'Seleccione una fecha dentro de los próximos 60 días.'}, status=400)
        doctor = get_object_or_404(PerfilMedico.objects.select_related('especialidad'), pk=doctor_id, activo=True, especialidad__activa=True, user__is_active=True)
        occupied = list(CitaMedica.objects.filter(medico=doctor, fecha=day).exclude(estado='CANCELADA').values_list('hora', flat=True))
        pending = list(SolicitudCita.objects.filter(medico=doctor, fecha=day, estado='PENDIENTE').values_list('hora', flat=True))
        start, end = datetime.combine(day, doctor.horario_inicio), datetime.combine(day, doctor.horario_fin)
        duration = timedelta(minutes=doctor.duracion_cita_minutos)
        slots = []
        if duration.total_seconds() <= 0:
            return Response({'turnos': []})
        while start + duration <= end:
            slots.append({'hora': start.strftime('%H:%M'), 'disponible': appointment_error(doctor, day, start.time(), occupied_hours=occupied + pending) is None})
            start += duration
        return Response({'turnos': slots})


@method_decorator(csrf_protect, name='dispatch')
class PublicRequest(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [PublicWriteThrottle, PublicDailyThrottle]

    def post(self, request):
        serializer = RequestInput(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = dict(serializer.validated_data)
        data.pop('consentimiento')
        try:
            with transaction.atomic():
                doctor = PerfilMedico.objects.select_for_update().select_related('especialidad', 'user').get(pk=data['medico'].pk)
                existing = SolicitudCita.objects.filter(clave=data['clave']).first()
                if existing:
                    return self.receipt(existing)
                if not doctor.user.is_active:
                    return Response({'error': 'El profesional no está disponible.'}, status=400)
                error = appointment_error(doctor, data['fecha'], data['hora'])
                if error:
                    return Response({'error': error}, status=400)
                if SolicitudCita.objects.filter(dni=data['dni'], estado='PENDIENTE', fecha__gte=timezone.localdate()).count() >= 2:
                    return Response({'error': 'No se pudo enviar otra solicitud. Comuníquese con recepción.'}, status=400)
                created = SolicitudCita.objects.create(**data)
                return self.receipt(created)
        except (IntegrityError, OperationalError):
            return Response({'error': 'El horario acaba de cambiar. Actualice los turnos e inténtelo de nuevo.'}, status=400)

    @staticmethod
    def receipt(item):
        return Response({'codigo': str(item.clave), 'mensaje': 'Solicitud enviada. Recepción se comunicará contigo para confirmar la cita.'}, status=201)


class InboxPagination(PageNumberPagination):
    page_size = 10


class ReceptionInbox(APIView):
    permission_classes = [ReceptionPermission]

    def get(self, request):
        state = request.query_params.get('estado', 'PENDIENTE')
        items = SolicitudCita.objects.select_related('medico__user', 'medico__especialidad').order_by('-creada')
        pending_count = items.filter(estado='PENDIENTE').count()
        if state != 'TODAS':
            items = items.filter(estado=state)
        pager = InboxPagination()
        rows = pager.paginate_queryset(items, request)
        return Response({'count': pager.page.paginator.count, 'pendientes': pending_count,
                         'results': [{'id': s.pk, 'codigo': str(s.clave), 'dni': s.dni, 'nombres': s.nombres,
                                      'apellidos': s.apellidos, 'telefono': s.telefono, 'fecha_nacimiento': s.fecha_nacimiento,
                                      'genero': s.get_genero_display(),
                                      'fecha': s.fecha, 'hora': s.hora, 'motivo': s.motivo, 'estado': s.estado,
                                      'medico': s.medico.nombre_completo, 'especialidad': s.medico.especialidad.nombre}
                                     for s in rows]})


class ResolveRequest(APIView):
    permission_classes = [ReceptionPermission]

    def post(self, request, pk):
        action = request.data.get('accion')
        if action not in ('aceptar', 'rechazar'):
            return Response({'error': 'Seleccione aceptar o rechazar.'}, status=400)
        try:
            with transaction.atomic():
                # Same lock order as public submissions: physician, then request.
                original = get_object_or_404(SolicitudCita, pk=pk)
                doctor = PerfilMedico.objects.select_for_update().select_related('especialidad', 'user').get(pk=original.medico_id)
                item = SolicitudCita.objects.select_for_update().get(pk=pk)
                if item.estado != 'PENDIENTE':
                    return Response({'error': 'Esta solicitud ya fue resuelta.'}, status=400)
                if action == 'aceptar':
                    error = appointment_error(doctor, item.fecha, item.hora, exclude_request_id=item.pk)
                    if error or not doctor.user.is_active:
                        return Response({'error': error or 'El profesional no está disponible.'}, status=400)
                    patient, _ = Paciente.objects.get_or_create(dni=item.dni, defaults={
                        'nombres': item.nombres, 'apellidos': item.apellidos, 'fecha_nacimiento': item.fecha_nacimiento,
                        'telefono': item.telefono, 'genero': item.genero, 'grupo_sanguineo': 'NI', 'alergias': ''})
                    item.cita = CitaMedica.objects.create(paciente=patient, medico=doctor, fecha=item.fecha,
                                                        hora=item.hora, motivo_consulta=item.motivo, estado='CONFIRMADA')
                    item.estado = 'ACEPTADA'
                else:
                    item.estado = 'RECHAZADA'
                item.resuelta_por = request.user
                item.resuelta = timezone.now()
                item.save(update_fields=['estado', 'cita', 'resuelta_por', 'resuelta'])
        except (IntegrityError, OperationalError):
            return Response({'error': 'No se pudo resolver porque el horario cambió. Actualice la bandeja.'}, status=400)
        return Response({'mensaje': 'Cita confirmada.' if action == 'aceptar' else 'Solicitud rechazada; horario liberado.'})
