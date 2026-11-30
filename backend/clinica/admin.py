from django.contrib import admin
from django.utils.html import format_html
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


@admin.register(Especialidad)
class EspecialidadAdmin(admin.ModelAdmin):
    list_display = ("id", "nombre", "icono", "activa", "total_medicos")
    list_filter = ("activa",)
    search_fields = ("nombre", "descripcion")
    list_editable = ("activa",)

    def total_medicos(self, obj):
        return obj.medicos.count()
    total_medicos.short_description = "Médicos Asociados"


@admin.register(PerfilMedico)
class PerfilMedicoAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "get_doctor_name",
        "especialidad",
        "numero_colegiatura",
        "telefono",
        "horario_atencion",
        "activo",
    )
    list_filter = ("especialidad", "activo", "dias_atencion")
    search_fields = (
        "user__first_name",
        "user__last_name",
        "user__username",
        "numero_colegiatura",
        "especialidad__nombre",
    )
    list_editable = ("activo",)

    def get_doctor_name(self, obj):
        return obj.nombre_completo
    get_doctor_name.short_description = "Médico"

    def horario_atencion(self, obj):
        return f"{obj.horario_inicio.strftime('%H:%M')} - {obj.horario_fin.strftime('%H:%M')} ({obj.dias_atencion})"
    horario_atencion.short_description = "Horario"


@admin.register(Paciente)
class PacienteAdmin(admin.ModelAdmin):
    list_display = (
        "dni",
        "apellidos",
        "nombres",
        "edad_calculada",
        "genero",
        "telefono",
        "grupo_sanguineo",
        "fecha_registro",
    )
    list_filter = ("genero", "grupo_sanguineo", "fecha_registro")
    search_fields = ("dni", "nombres", "apellidos", "telefono", "email")
    readonly_fields = ("fecha_registro",)

    def edad_calculada(self, obj):
        return f"{obj.edad} años"
    edad_calculada.short_description = "Edad"


@admin.register(CitaMedica)
class CitaMedicaAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "fecha",
        "hora",
        "paciente_link",
        "medico_link",
        "estado_badge",
        "motivo_resumen",
    )
    list_filter = ("estado", "fecha", "medico__especialidad", "medico")
    search_fields = (
        "paciente__nombres",
        "paciente__apellidos",
        "paciente__dni",
        "medico__user__first_name",
        "medico__user__last_name",
        "motivo_consulta",
    )
    date_hierarchy = "fecha"
    ordering = ("-fecha", "-hora")

    def paciente_link(self, obj):
        return obj.paciente.nombre_completo
    paciente_link.short_description = "Paciente"

    def medico_link(self, obj):
        return obj.medico.nombre_completo
    medico_link.short_description = "Médico"

    def motivo_resumen(self, obj):
        return (obj.motivo_consulta[:50] + "...") if len(obj.motivo_consulta) > 50 else obj.motivo_consulta
    motivo_resumen.short_description = "Motivo"

    def estado_badge(self, obj):
        colors = {
            'PENDIENTE': '#f59e0b',    # Ámbar
            'CONFIRMADA': '#3b82f6',   # Azul
            'EN_ATENCION': '#8b5cf6',  # Violeta
            'ATENDIDA': '#10b981',     # Esmeralda
            'CANCELADA': '#ef4444',    # Rojo
        }
        color = colors.get(obj.estado, '#6b7280')
        return format_html(
            '<span style="background-color: {}; color: white; padding: 3px 10px; border-radius: 12px; font-weight: 600; font-size: 11px;">{}</span>',
            color,
            obj.get_estado_display(),
        )
    estado_badge.short_description = "Estado"


class DetalleRecetaInline(admin.TabularInline):
    """
    Permite registrar y visualizar los medicamentos prescritos directamente
    dentro de la receta médica en el Django Admin (ManyToMany through).
    """
    model = DetalleReceta
    extra = 1
    autocomplete_fields = ["medicamento"]


@admin.register(Medicamento)
class MedicamentoAdmin(admin.ModelAdmin):
    list_display = (
        "codigo",
        "nombre_generico",
        "nombre_comercial",
        "presentacion",
        "laboratorio",
        "stock_badge",
    )
    list_filter = ("laboratorio",)
    search_fields = ("codigo", "nombre_generico", "nombre_comercial", "presentacion")

    def stock_badge(self, obj):
        if obj.stock_disponible <= 10:
            color = "#ef4444"
        elif obj.stock_disponible <= 30:
            color = "#f59e0b"
        else:
            color = "#10b981"
        return format_html(
            '<strong style="color: {};">{} unid.</strong>',
            color,
            obj.stock_disponible,
        )
    stock_badge.short_description = "Stock"


@admin.register(RecetaMedica)
class RecetaMedicaAdmin(admin.ModelAdmin):
    list_display = ("codigo_receta", "get_paciente", "get_medico", "fecha_emision", "total_medicamentos")
    search_fields = (
        "codigo_receta",
        "consulta__cita__paciente__nombres",
        "consulta__cita__paciente__apellidos",
        "consulta__cita__paciente__dni",
    )
    inlines = [DetalleRecetaInline]
    readonly_fields = ("fecha_emision",)

    def get_paciente(self, obj):
        return obj.consulta.cita.paciente.nombre_completo
    get_paciente.short_description = "Paciente"

    def get_medico(self, obj):
        return obj.consulta.cita.medico.nombre_completo
    get_medico.short_description = "Médico Emisor"

    def total_medicamentos(self, obj):
        return obj.detalles.count()
    total_medicamentos.short_description = "Medicamentos Prescritos"


@admin.register(ConsultaHistorial)
class ConsultaHistorialAdmin(admin.ModelAdmin):
    list_display = ("id", "cita_info", "paciente_info", "diagnostico_resumen", "fecha_atencion")
    search_fields = (
        "cita__paciente__nombres",
        "cita__paciente__apellidos",
        "cita__paciente__dni",
        "diagnostico",
    )

    def cita_info(self, obj):
        return f"Cita #{obj.cita.id} ({obj.cita.fecha})"
    cita_info.short_description = "Cita"

    def paciente_info(self, obj):
        return obj.cita.paciente.nombre_completo
    paciente_info.short_description = "Paciente"

    def diagnostico_resumen(self, obj):
        return (obj.diagnostico[:60] + "...") if len(obj.diagnostico) > 60 else obj.diagnostico
    diagnostico_resumen.short_description = "Diagnóstico"
