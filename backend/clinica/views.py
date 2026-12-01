from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from django_filters.rest_framework import DjangoFilterBackend
from django.utils import timezone
from django.db.models import Count, Q
from django.db import transaction, IntegrityError
from django.db.models.deletion import ProtectedError
from rest_framework.exceptions import ValidationError
from .permissions import ClinicalPermission, user_role
from .scheduling import appointment_error, validate_appointment
from .serializers import AttentionInputSerializer
from .dni_lookup import lookup_dni, DniLookupThrottle
from datetime import datetime, timedelta, time
import uuid
import re
import unicodedata

from .models import (
    Especialidad,
    PerfilMedico,
    Paciente,
    CitaMedica,
    ConsultaHistorial,
    Medicamento,
    RecetaMedica,
    DetalleReceta,
    SolicitudCita,
)
from .serializers import (
    EspecialidadSerializer,
    PerfilMedicoSerializer,
    PacienteSerializer,
    CitaMedicaSerializer,
    ConsultaHistorialSerializer,
    MedicamentoSerializer,
    RecetaMedicaSerializer,
    DetalleRecetaSerializer,
)


class ClinicalModelViewSet(viewsets.ModelViewSet):
    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response({"error": "Este registro tiene datos asociados. Desactívelo en lugar de eliminarlo."}, status=409)


class EspecialidadViewSet(ClinicalModelViewSet):
    """
    API ViewSet para gestión de Especialidades Médicas.
    Soporta operaciones CRUD (GET, POST, PUT, DELETE) con códigos HTTP semánticos.
    """
    queryset = Especialidad.objects.prefetch_related("medicos").all().order_by("nombre")
    serializer_class = EspecialidadSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ["activa"]
    search_fields = ["nombre", "descripcion"]


class PerfilMedicoViewSet(ClinicalModelViewSet):
    """
    API ViewSet para gestión de Médicos.
    Incluye endpoint especializado para cálculo de turnos y disponibilidad horaria.
    """
    queryset = PerfilMedico.objects.select_related("user", "especialidad").all()
    serializer_class = PerfilMedicoSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["especialidad", "activo"]
    search_fields = [
        "user__first_name",
        "user__last_name",
        "numero_colegiatura",
        "especialidad__nombre",
    ]
    ordering_fields = ["user__last_name", "especialidad__nombre"]

    @action(detail=True, methods=["get"], url_path="turnos-disponibles")
    def turnos_disponibles(self, request, pk=None):
        """
        Retorna los bloques de horarios disponibles para un médico en una fecha específica,
        calculando qué turnos ya están reservados y cuáles están libres.
        """
        medico = self.get_object()
        fecha_str = request.query_params.get("fecha")
        if not fecha_str:
            return Response(
                {"error": "El parámetro 'fecha' (formato YYYY-MM-DD) es obligatorio."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            fecha_consulta = datetime.strptime(fecha_str, "%Y-%m-%d").date()
        except ValueError:
            return Response(
                {"error": "Formato de fecha inválido. Utilice YYYY-MM-DD."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Citas ya reservadas no canceladas
        citas_ocupadas = CitaMedica.objects.filter(
            medico=medico,
            fecha=fecha_consulta
        ).exclude(estado="CANCELADA").values_list("hora", flat=True)

        occupied_hours = list(citas_ocupadas) + list(SolicitudCita.objects.filter(medico=medico, fecha=fecha_consulta, estado='PENDIENTE').values_list('hora', flat=True))

        # Generar bloques según horario del médico
        turnos = []
        duracion = medico.duracion_cita_minutos
        if duracion <= 0:
            return Response({"error": "Duración de cita inválida."}, status=400)
        hora_actual = datetime.combine(fecha_consulta, medico.horario_inicio)
        hora_limite = datetime.combine(fecha_consulta, medico.horario_fin)

        while hora_actual + timedelta(minutes=duracion) <= hora_limite:
            hora_fmt = hora_actual.strftime("%H:%M")
            turnos.append({
                "hora": hora_fmt,
                "disponible": appointment_error(medico, fecha_consulta, hora_actual.time(), occupied_hours=occupied_hours) is None,
            })
            hora_actual += timedelta(minutes=duracion)

        return Response({
            "medico": medico.nombre_completo,
            "especialidad": medico.especialidad.nombre,
            "fecha": fecha_str,
            "turnos": turnos,
        }, status=status.HTTP_200_OK)


class PacienteViewSet(ClinicalModelViewSet):
    """
    API ViewSet para gestión de Pacientes y su Historial Clínico.
    """
    queryset = Paciente.objects.all().order_by("apellidos", "nombres")
    serializer_class = PacienteSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["genero", "grupo_sanguineo"]
    search_fields = ["dni", "nombres", "apellidos", "telefono", "email"]
    ordering_fields = ["apellidos", "fecha_registro"]

    @action(detail=False, methods=["post"], url_path="consultar-dni", throttle_classes=[DniLookupThrottle])
    def consultar_dni(self, request):
        """Local-first lookup; restricted to the roles allowed to register patients."""
        dni = request.data.get("dni", "")
        if not isinstance(dni, str) or not re.fullmatch(r"[0-9]{8}", dni):
            return Response({"error": "Ingresa un DNI de exactamente 8 dígitos.", "code": "DNI_INVALIDO"}, status=400)
        patient = Paciente.objects.filter(dni=dni).first()
        if patient:
            # Identical form fields regardless of their source; never call the
            # provider when this DNI is already in our patient registry.
            return Response(PacienteSerializer(patient).data)
        return Response(lookup_dni(dni))

    @action(detail=False, methods=["post"], url_path="registrar")
    def registrar(self, request):
        """Save the patient form by DNI, keeping one clinical record per person."""
        raw_dni = request.data.get("dni", "")
        dni = raw_dni.strip() if isinstance(raw_dni, str) else ""
        patient = Paciente.objects.filter(dni=dni).first() if dni else None
        serializer = self.get_serializer(patient, data=request.data)
        try:
            serializer.is_valid(raise_exception=True)
        except ValidationError:
            # The DNI may have been registered after the first database read.
            if patient is not None or not dni:
                raise
            patient = Paciente.objects.filter(dni=dni).first()
            if patient is None:
                raise
            serializer = self.get_serializer(patient, data=request.data)
            serializer.is_valid(raise_exception=True)
        created = patient is None
        try:
            with transaction.atomic():
                serializer.save()
        except IntegrityError:
            # A concurrent registration must not create a second patient.
            patient = Paciente.objects.filter(dni=dni).first()
            if not patient:
                raise ValidationError({"error": "No se pudieron guardar los datos. Inténtalo nuevamente."})
            serializer = self.get_serializer(patient, data=request.data)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            created = False
        return Response(serializer.data, status=201 if created else 200)

    @action(detail=False, methods=["get"], url_path="buscar")
    def buscar(self, request):
        """Autocompletado: nombres, apellidos o DNI; máximo diez coincidencias."""
        query = request.query_params.get("q", "").strip()
        if len(query) < 2:
            return Response({"results": [], "has_more": False})
        if len(query) > 100:
            return Response({"error": "La búsqueda admite hasta 100 caracteres."}, status=400)
        normalized = "".join(char for char in unicodedata.normalize("NFD", query.casefold())
                             if not unicodedata.combining(char))
        terms = re.findall(r"[^\W_]+", normalized, flags=re.UNICODE)
        if not terms:
            return Response({"results": [], "has_more": False})
        accents = {"a": "[aáàâä]", "e": "[eéèêë]", "i": "[iíìîï]",
                   "o": "[oóòôö]", "u": "[uúùûü]", "n": "[nñ]"}
        patients = self.get_queryset()
        # Cada palabra debe coincidir, sin importar el orden ni los acentos.
        # Se escapa cada carácter: el usuario no puede introducir una regex.
        for term in terms:
            pattern = "".join(accents.get(char, re.escape(char)) for char in term)
            patients = patients.filter(Q(nombres__iregex=pattern) | Q(apellidos__iregex=pattern)
                                       | Q(dni__icontains=term))
        found = list(patients.order_by("apellidos", "nombres", "pk")[:11])
        return Response({"results": [{"id": patient.pk, "nombre_completo": patient.nombre_completo,
                                       "dni": patient.dni, "edad": patient.edad} for patient in found[:10]],
                         "has_more": len(found) > 10})

    def destroy(self, request, *args, **kwargs):
        patient = self.get_object()
        if patient.citas.exists():
            return Response({"error": "El paciente tiene citas registradas y debe conservarse en el historial."}, status=409)
        return super().destroy(request, *args, **kwargs)

    @action(detail=True, methods=["get"], url_path="historial-clinico")
    def historial_clinico(self, request, pk=None):
        """
        Retorna la línea de tiempo clínica completa del paciente:
        citas, diagnósticos emitidos y recetas prescritas.
        """
        paciente = self.get_object()
        citas = CitaMedica.objects.filter(paciente=paciente).select_related(
            "medico", "medico__user", "medico__especialidad"
        ).prefetch_related(
            "historial_consulta__receta__detalles__medicamento"
        ).order_by("-fecha", "-hora")

        serializer = CitaMedicaSerializer(citas, many=True)
        return Response({
            "paciente": PacienteSerializer(paciente).data,
            "total_citas": citas.count(),
            "historial": serializer.data,
        }, status=status.HTTP_200_OK)


class CitaMedicaViewSet(ClinicalModelViewSet):
    """
    API ViewSet para operaciones CRUD completas y transiciones de estado de Citas Médicas.
    """
    queryset = CitaMedica.objects.select_related(
        "paciente",
        "medico",
        "medico__user",
        "medico__especialidad"
    ).prefetch_related(
        "historial_consulta__receta__detalles__medicamento"
    ).all().order_by("-fecha", "-hora")
    serializer_class = CitaMedicaSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["estado", "fecha", "medico", "paciente", "medico__especialidad"]
    search_fields = [
        "paciente__nombres",
        "paciente__apellidos",
        "paciente__dni",
        "medico__user__first_name",
        "medico__user__last_name",
        "motivo_consulta",
    ]
    ordering_fields = ["fecha", "hora", "estado"]

    def destroy(self, request, *args, **kwargs):
        cita = self.get_object()
        if cita.estado in ("ATENDIDA", "EN_ATENCION") or ConsultaHistorial.objects.filter(cita=cita).exists():
            return Response({"error": "Las citas con atención deben conservarse en el historial."}, status=409)
        return super().destroy(request, *args, **kwargs)

    def get_queryset(self):
        query = super().get_queryset()
        if user_role(self.request.user) == "MEDICO":
            query = query.filter(medico__user=self.request.user)
        return query

    def perform_create(self, serializer):
        try:
            with transaction.atomic():
                PerfilMedico.objects.select_for_update().get(pk=serializer.validated_data["medico"].pk)
                validate_appointment(serializer.validated_data["medico"], serializer.validated_data["fecha"], serializer.validated_data["hora"])
                serializer.save()
        except IntegrityError:
            raise ValidationError({"hora": "El turno acaba de ser reservado. Seleccione otro horario."})

    def perform_update(self, serializer):
        try:
            with transaction.atomic():
                doctor = serializer.validated_data.get("medico", serializer.instance.medico)
                PerfilMedico.objects.select_for_update().get(pk=doctor.pk)
                validate_appointment(doctor, serializer.validated_data.get("fecha", serializer.instance.fecha), serializer.validated_data.get("hora", serializer.instance.hora), serializer.instance.pk)
                serializer.save()
        except IntegrityError:
            raise ValidationError({"hora": "El turno ya está ocupado."})

    @transaction.atomic
    @action(detail=True, methods=["post"], url_path="cambiar-estado")
    def cambiar_estado(self, request, pk=None):
        """
        Acción personalizada para transicionar estados:
        PENDIENTE -> CONFIRMADA -> EN_ATENCION -> ATENDIDA o CANCELADA.
        """
        target = self.get_object()
        cita = CitaMedica.objects.select_for_update().get(pk=target.pk)
        nuevo_estado = request.data.get("estado")
        transitions = {"PENDIENTE": {"CONFIRMADA", "CANCELADA"},
                       "CONFIRMADA": {"EN_ATENCION", "CANCELADA"},
                       "EN_ATENCION": set(), "ATENDIDA": set(), "CANCELADA": set()}
        if nuevo_estado not in transitions[cita.estado]:
            return Response({"error": "Esta transición de estado no está permitida. Finalice la atención desde la consulta."}, status=400)
        if user_role(request.user) == "MEDICO" and nuevo_estado != "EN_ATENCION":
            return Response({"error": "Solo recepción puede confirmar o cancelar citas."}, status=403)
        cita.estado = nuevo_estado
        cita.save(update_fields=["estado", "fecha_actualizacion"])
        return Response(
            {
                "mensaje": f"Cita #{cita.id} actualizada al estado '{cita.get_estado_display()}'.",
                "cita": CitaMedicaSerializer(cita).data,
            },
            status=status.HTTP_200_OK,
        )

    @action(detail=True, methods=["post"], url_path="registrar-atencion")
    def registrar_atencion(self, request, pk=None):
        """
        Registra la atención clínica de una cita:
        Crea ConsultaHistorial, prescribe RecetaMedica y DetalleReceta en una transacción atómica,
        y actualiza el estado de la cita a 'ATENDIDA'.
        """
        target = self.get_object()
        payload = AttentionInputSerializer(data=request.data)
        payload.is_valid(raise_exception=True)
        data = payload.validated_data
        # La consulta, sus fármacos y el cierre de cita se confirman juntos.
        with transaction.atomic():
            cita = CitaMedica.objects.select_for_update().get(pk=target.pk)
            if cita.estado not in ("CONFIRMADA", "EN_ATENCION"):
                return Response({"error": "Solo se pueden atender citas confirmadas o en atención."}, status=400)
            if ConsultaHistorial.objects.filter(cita=cita).exists():
                return Response({"error": "Esta cita ya tiene una atención registrada."}, status=400)
            consulta = ConsultaHistorial.objects.create(
                cita=cita, diagnostico=data["diagnostico"],
                sintomas_encontrados=data["sintomas_encontrados"],
                plan_tratamiento=data["plan_tratamiento"])
            if data["medicamentos"]:
                receta = RecetaMedica.objects.create(
                    consulta=consulta, codigo_receta=f"REC-{uuid.uuid4().hex[:8].upper()}",
                    indicaciones_generales=data["indicaciones_receta"])
                for item in data["medicamentos"]:
                    DetalleReceta.objects.create(receta=receta, **item)
            cita.estado = "ATENDIDA"
            cita.save(update_fields=["estado", "fecha_actualizacion"])
        return Response({"mensaje": "Atención clínica registrada correctamente.",
                         "cita": CitaMedicaSerializer(cita).data}, status=201)



class MedicamentoViewSet(ClinicalModelViewSet):
    """
    API ViewSet para gestión del catálogo de Medicamentos.
    """
    queryset = Medicamento.objects.all().order_by("nombre_generico")
    serializer_class = MedicamentoSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["laboratorio"]
    search_fields = ["codigo", "nombre_generico", "nombre_comercial", "presentacion"]
    ordering_fields = ["nombre_generico", "stock_disponible"]

    @action(detail=True, methods=['get'])
    def imagen(self, request, pk=None):
        from django.http import FileResponse, Http404
        import mimetypes
        item = self.get_object()
        if not item.imagen:
            raise Http404
        try:
            response = FileResponse(item.imagen.open('rb'), content_type=mimetypes.guess_type(item.imagen.name)[0])
        except FileNotFoundError:
            raise Http404
        response['Cache-Control'] = 'private, no-cache'
        response['X-Content-Type-Options'] = 'nosniff'
        return response


class RecetaMedicaViewSet(viewsets.ReadOnlyModelViewSet):
    """
    API ViewSet de solo lectura para consulta y descarga de Recetas Médicas.
    """
    queryset = RecetaMedica.objects.select_related(
        "consulta__cita__paciente",
        "consulta__cita__medico"
    ).prefetch_related("detalles__medicamento").all().order_by("-fecha_emision")
    serializer_class = RecetaMedicaSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    search_fields = [
        "codigo_receta",
        "consulta__cita__paciente__dni",
        "consulta__cita__paciente__nombres",
        "consulta__cita__paciente__apellidos",
    ]


class DashboardStatsAPIView(APIView):
    """
    Endpoint de agregación y métricas en tiempo real para el Dashboard de React.
    """
    def get(self, request):
        if user_role(request.user) not in ("ADMIN", "RECEPCION"):
            return Response({"error": "El panel global requiere permisos de recepción."}, status=403)
        hoy = timezone.localdate()

        total_citas_hoy = CitaMedica.objects.filter(fecha=hoy).count()
        citas_pendientes = CitaMedica.objects.filter(estado="PENDIENTE").count()
        citas_confirmadas = CitaMedica.objects.filter(estado="CONFIRMADA").count()
        citas_atendidas_total = CitaMedica.objects.filter(estado="ATENDIDA").count()

        total_pacientes = Paciente.objects.count()
        total_medicos = PerfilMedico.objects.filter(activo=True).count()
        total_especialidades = Especialidad.objects.filter(activa=True).count()

        # Distribución de citas por especialidad
        distribucion_especialidades = Especialidad.objects.filter(activa=True).annotate(
            total_citas=Count("medicos__citas")
        ).values("nombre", "total_citas")

        # Últimas 5 citas registradas
        ultimas_citas = CitaMedica.objects.select_related(
            "paciente", "medico", "medico__user", "medico__especialidad"
        ).order_by("-fecha_creacion")[:5]

        return Response({
            "metricas": {
                "citas_hoy": total_citas_hoy,
                "citas_pendientes": citas_pendientes,
                "citas_confirmadas": citas_confirmadas,
                "citas_atendidas": citas_atendidas_total,
                "total_pacientes": total_pacientes,
                "total_medicos": total_medicos,
                "total_especialidades": total_especialidades,
            },
            "distribucion_especialidades": list(distribucion_especialidades),
            "ultimas_citas": CitaMedicaSerializer(ultimas_citas, many=True).data,
        }, status=status.HTTP_200_OK)
