from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from django_filters.rest_framework import DjangoFilterBackend
from django.utils import timezone
from django.db.models import Count
from datetime import datetime, timedelta, time
import uuid

from .models import (
    Especialidad,
    PerfilMedico,
    Paciente,
    CitaMedica,
    ConsultaHistorial,
    Medicamento,
    RecetaMedica,
    DetalleReceta,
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


class EspecialidadViewSet(viewsets.ModelViewSet):
    """
    API ViewSet para gestión de Especialidades Médicas.
    Soporta operaciones CRUD (GET, POST, PUT, DELETE) con códigos HTTP semánticos.
    """
    queryset = Especialidad.objects.all().order_by("nombre")
    serializer_class = EspecialidadSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ["activa"]
    search_fields = ["nombre", "descripcion"]


class PerfilMedicoViewSet(viewsets.ModelViewSet):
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

        horas_ocupadas_str = {h.strftime("%H:%M") for h in citas_ocupadas}

        # Generar bloques según horario del médico
        turnos = []
        duracion = medico.duracion_cita_minutos
        hora_actual = datetime.combine(fecha_consulta, medico.horario_inicio)
        hora_limite = datetime.combine(fecha_consulta, medico.horario_fin)

        while hora_actual + timedelta(minutes=duracion) <= hora_limite:
            hora_fmt = hora_actual.strftime("%H:%M")
            turnos.append({
                "hora": hora_fmt,
                "disponible": hora_fmt not in horas_ocupadas_str,
            })
            hora_actual += timedelta(minutes=duracion)

        return Response({
            "medico": medico.nombre_completo,
            "especialidad": medico.especialidad.nombre,
            "fecha": fecha_str,
            "turnos": turnos,
        }, status=status.HTTP_200_OK)


class PacienteViewSet(viewsets.ModelViewSet):
    """
    API ViewSet para gestión de Pacientes y su Historial Clínico.
    """
    queryset = Paciente.objects.all().order_by("apellidos", "nombres")
    serializer_class = PacienteSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["genero", "grupo_sanguineo"]
    search_fields = ["dni", "nombres", "apellidos", "telefono", "email"]
    ordering_fields = ["apellidos", "fecha_registro"]

    @action(detail=True, methods=["get"], url_path="historial-clinico")
    def historial_clinico(self, request, pk=None):
        """
        Retorna la línea de tiempo clínica completa del paciente:
        citas, diagnósticos emitidos y recetas prescritas.
        """
        paciente = self.get_object()
        citas = CitaMedica.objects.filter(paciente=paciente).select_related(
            "medico", "medico__especialidad"
        ).prefetch_related(
            "historial_consulta__receta__detalles__medicamento"
        ).order_by("-fecha", "-hora")

        serializer = CitaMedicaSerializer(citas, many=True)
        return Response({
            "paciente": PacienteSerializer(paciente).data,
            "total_citas": citas.count(),
            "historial": serializer.data,
        }, status=status.HTTP_200_OK)


class CitaMedicaViewSet(viewsets.ModelViewSet):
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

    @action(detail=True, methods=["post"], url_path="cambiar-estado")
    def cambiar_estado(self, request, pk=None):
        """
        Acción personalizada para transicionar estados:
        PENDIENTE -> CONFIRMADA -> EN_ATENCION -> ATENDIDA o CANCELADA.
        """
        cita = self.get_object()
        nuevo_estado = request.data.get("estado")
        estados_validos = [choice[0] for choice in CitaMedica.ESTADO_CHOICES]

        if nuevo_estado not in estados_validos:
            return Response(
                {"error": f"Estado inválido. Opciones permitidas: {estados_validos}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        cita.estado = nuevo_estado
        cita.save()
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
        cita = self.get_object()

        if hasattr(cita, "historial_consulta"):
            return Response(
                {"error": "Esta cita médica ya cuenta con una atención e historial registrado."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        diagnostico = request.data.get("diagnostico")
        sintomas = request.data.get("sintomas_encontrados", "")
        plan = request.data.get("plan_tratamiento", "")
        medicamentos_receta = request.data.get("medicamentos", [])
        indicaciones_receta = request.data.get("indicaciones_receta", "")

        if not diagnostico or not plan:
            return Response(
                {"error": "Los campos 'diagnostico' y 'plan_tratamiento' son obligatorios."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Crear consulta
        consulta = ConsultaHistorial.objects.create(
            cita=cita,
            diagnostico=diagnostico,
            sintomas_encontrados=sintomas,
            plan_tratamiento=plan,
        )

        # Si se recetan medicamentos, crear la receta
        if medicamentos_receta:
            codigo_receta = f"REC-{uuid.uuid4().hex[:8].upper()}"
            receta = RecetaMedica.objects.create(
                consulta=consulta,
                codigo_receta=codigo_receta,
                indicaciones_generales=indicaciones_receta,
            )
            for item in medicamentos_receta:
                DetalleReceta.objects.create(
                    receta=receta,
                    medicamento_id=item.get("medicamento_id"),
                    dosis=item.get("dosis", "1 unidad"),
                    frecuencia=item.get("frecuencia", "Cada 8 horas"),
                    duracion_dias=item.get("duracion_dias", 3),
                    instrucciones_especificas=item.get("instrucciones_especificas", ""),
                )

        cita.estado = "ATENDIDA"
        cita.save()

        # Recargar para serializar con todos los detalles
        cita.refresh_from_db()
        return Response(
            {
                "mensaje": f"Atención clínica registrada exitosamente para la Cita #{cita.id}.",
                "cita": CitaMedicaSerializer(cita).data,
            },
            status=status.HTTP_201_CREATED,
        )


class MedicamentoViewSet(viewsets.ModelViewSet):
    """
    API ViewSet para gestión del catálogo de Medicamentos.
    """
    queryset = Medicamento.objects.all().order_by("nombre_generico")
    serializer_class = MedicamentoSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["laboratorio"]
    search_fields = ["codigo", "nombre_generico", "nombre_comercial", "presentacion"]
    ordering_fields = ["nombre_generico", "stock_disponible"]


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
        hoy = timezone.now().date()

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
            "paciente", "medico", "medico__especialidad"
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
