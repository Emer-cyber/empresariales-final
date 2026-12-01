from rest_framework import serializers
from django.utils import timezone
from django.db import transaction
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
import uuid


class EspecialidadSerializer(serializers.ModelSerializer):
    total_medicos = serializers.IntegerField(source="medicos.count", read_only=True)

    class Meta:
        model = Especialidad
        fields = ["id", "nombre", "descripcion", "icono", "activa", "total_medicos"]


class PerfilMedicoSerializer(serializers.ModelSerializer):
    nombre_completo = serializers.CharField(read_only=True)
    especialidad_nombre = serializers.CharField(source="especialidad.nombre", read_only=True)
    especialidad_icono = serializers.CharField(source="especialidad.icono", read_only=True)

    class Meta:
        model = PerfilMedico
        fields = [
            "id",
            "user",
            "nombre_completo",
            "especialidad",
            "especialidad_nombre",
            "especialidad_icono",
            "numero_colegiatura",
            "telefono",
            "dias_atencion",
            "horario_inicio",
            "horario_fin",
            "duracion_cita_minutos",
            "biografia",
            "activo",
        ]


    def validate(self, attrs):
        start = attrs.get("horario_inicio", self.instance.horario_inicio if self.instance else None)
        end = attrs.get("horario_fin", self.instance.horario_fin if self.instance else None)
        if start is not None and end is not None and start >= end:
            raise serializers.ValidationError({"horario_fin": "Debe ser posterior al horario de inicio."})
        return attrs


class PacienteSerializer(serializers.ModelSerializer):
    nombre_completo = serializers.CharField(read_only=True)
    edad = serializers.IntegerField(read_only=True)

    class Meta:
        model = Paciente
        fields = [
            "id",
            "dni",
            "nombres",
            "apellidos",
            "nombre_completo",
            "fecha_nacimiento",
            "edad",
            "genero",
            "telefono",
            "email",
            "direccion",
            "grupo_sanguineo",
            "alergias",
            "fecha_registro",
        ]

    def validate_dni(self, value):
        cleaned = value.strip()
        if len(cleaned) < 8:
            raise serializers.ValidationError("El documento o DNI debe tener al menos 8 dígitos.")
        if not cleaned.isascii() or not cleaned.isdigit():
            raise serializers.ValidationError("El documento debe contener solo dígitos.")
        return cleaned

    def validate_fecha_nacimiento(self, value):
        if value > timezone.localdate():
            raise serializers.ValidationError("La fecha de nacimiento no puede estar en el futuro.")
        return value


class MedicamentoSerializer(serializers.ModelSerializer):
    imagen = serializers.ImageField(required=False, allow_null=True, write_only=True)
    imagen_url = serializers.SerializerMethodField()

    def get_imagen_url(self, obj):
        if not obj.imagen:
            return None
        from django.urls import reverse
        url = reverse('medicamento-imagen', args=[obj.pk])
        request = self.context.get('request')
        return request.build_absolute_uri(url) if request else url

    def validate_imagen(self, value):
        if value is None:
            return value
        if value.size > 3 * 1024 * 1024:
            raise serializers.ValidationError('La imagen debe pesar como máximo 3 MB.')
        image = value.image
        if image.format not in ('JPEG', 'PNG', 'WEBP') or image.width * image.height > 16_000_000:
            raise serializers.ValidationError('Use JPG, PNG o WebP de hasta 16 megapíxeles.')
        # Canonical extension and content type; never serve SVG or arbitrary files.
        value.name = 'imagen.' + {'JPEG': 'jpg', 'PNG': 'png', 'WEBP': 'webp'}[image.format]
        return value

    def update(self, instance, validated_data):
        old = instance.imagen if 'imagen' in validated_data else None
        updated = super().update(instance, validated_data)
        if old and old.name != updated.imagen.name:
            transaction.on_commit(lambda: old.storage.delete(old.name))
        return updated

    class Meta:
        model = Medicamento
        fields = [
            "id",
            "codigo",
            "nombre_generico",
            "nombre_comercial",
            "presentacion",
            "laboratorio",
            "stock_disponible",
            "imagen",
            "imagen_url",
        ]


class DetalleRecetaSerializer(serializers.ModelSerializer):
    medicamento_detalle = MedicamentoSerializer(source="medicamento", read_only=True)

    class Meta:
        model = DetalleReceta
        fields = [
            "id",
            "medicamento",
            "medicamento_detalle",
            "dosis",
            "frecuencia",
            "duracion_dias",
            "instrucciones_especificas",
        ]


class RecetaMedicaSerializer(serializers.ModelSerializer):
    detalles = DetalleRecetaSerializer(many=True, read_only=True)
    detalles_input = serializers.ListField(
        child=serializers.DictField(), write_only=True, required=False
    )

    class Meta:
        model = RecetaMedica
        fields = [
            "id",
            "consulta",
            "codigo_receta",
            "fecha_emision",
            "indicaciones_generales",
            "detalles",
            "detalles_input",
        ]
        read_only_fields = ["codigo_receta", "fecha_emision"]

    def create(self, validated_data):
        detalles_data = validated_data.pop("detalles_input", [])
        if not validated_data.get("codigo_receta"):
            validated_data["codigo_receta"] = f"REC-{uuid.uuid4().hex[:8].upper()}"

        with transaction.atomic():
            receta = RecetaMedica.objects.create(**validated_data)
            for item in detalles_data:
                DetalleReceta.objects.create(
                    receta=receta,
                    medicamento_id=item.get("medicamento"),
                    dosis=item.get("dosis", "1 dosis"),
                    frecuencia=item.get("frecuencia", "Cada 8 horas"),
                    duracion_dias=item.get("duracion_dias", 3),
                    instrucciones_especificas=item.get("instrucciones_especificas", ""),
                )
        return receta


class ConsultaHistorialSerializer(serializers.ModelSerializer):
    receta = RecetaMedicaSerializer(read_only=True)

    class Meta:
        model = ConsultaHistorial
        fields = [
            "id",
            "cita",
            "diagnostico",
            "sintomas_encontrados",
            "plan_tratamiento",
            "fecha_atencion",
            "receta",
        ]


class CitaMedicaSerializer(serializers.ModelSerializer):
    paciente_detalle = PacienteSerializer(source="paciente", read_only=True)
    medico_detalle = PerfilMedicoSerializer(source="medico", read_only=True)
    historial_consulta = ConsultaHistorialSerializer(read_only=True)

    class Meta:
        model = CitaMedica
        fields = [
            "id",
            "paciente",
            "paciente_detalle",
            "medico",
            "medico_detalle",
            "fecha",
            "hora",
            "motivo_consulta",
            "estado",
            "notas_triaje",
            "fecha_creacion",
            "fecha_actualizacion",
            "historial_consulta",
        ]
        read_only_fields = ["fecha_creacion", "fecha_actualizacion"]
        validators = []  # La validación de turnos activos se comparte con disponibilidad.

    def validate(self, attrs):
        from .scheduling import validate_appointment
        instance = self.instance
        if "estado" in attrs:
            if not instance and attrs["estado"] != "PENDIENTE":
                raise serializers.ValidationError({"estado": "Las reservas nuevas deben estar pendientes."})
            if instance and attrs["estado"] != instance.estado:
                raise serializers.ValidationError({"estado": "Use la acción cambiar-estado para modificar el estado."})
        if instance and instance.estado in ("ATENDIDA", "CANCELADA"):
            raise serializers.ValidationError("Una cita finalizada no puede modificarse.")
        if instance and instance.estado == "EN_ATENCION" and any(
            field in attrs and attrs[field] != getattr(instance, field)
            for field in ("medico", "fecha", "hora")
        ):
            raise serializers.ValidationError("Una cita en atención no puede reprogramarse.")
        medico = attrs.get("medico", instance.medico if instance else None)
        fecha = attrs.get("fecha", instance.fecha if instance else None)
        hora = attrs.get("hora", instance.hora if instance else None)
        if medico and fecha and hora:
            validate_appointment(medico, fecha, hora, instance.pk if instance else None)
        return attrs


class PrescriptionItemInputSerializer(serializers.Serializer):
    medicamento_id = serializers.PrimaryKeyRelatedField(queryset=Medicamento.objects.all(), source="medicamento")
    dosis = serializers.CharField(max_length=100)
    frecuencia = serializers.CharField(max_length=100)
    duracion_dias = serializers.IntegerField(min_value=1, max_value=365)
    instrucciones_especificas = serializers.CharField(max_length=255, required=False, allow_blank=True, default="")


class AttentionInputSerializer(serializers.Serializer):
    diagnostico = serializers.CharField()
    sintomas_encontrados = serializers.CharField(required=False, allow_blank=True, default="")
    plan_tratamiento = serializers.CharField()
    indicaciones_receta = serializers.CharField(required=False, allow_blank=True, default="")
    medicamentos = PrescriptionItemInputSerializer(many=True, required=False, default=list)

    def validate_medicamentos(self, items):
        identifiers = [item["medicamento"].pk for item in items]
        if len(identifiers) != len(set(identifiers)):
            raise serializers.ValidationError("Cada medicamento debe aparecer una sola vez en la receta.")
        return items
