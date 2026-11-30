from rest_framework import serializers
from django.contrib.auth.models import User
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
        return cleaned


class MedicamentoSerializer(serializers.ModelSerializer):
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

    def validate(self, attrs):
        """
        Validación a nivel de serializador DRF para garantizar respuestas semánticas 400 Bad Request.
        Impide solapamiento de horarios para un mismo médico.
        """
        medico = attrs.get("medico") or (self.instance.medico if self.instance else None)
        fecha = attrs.get("fecha") or (self.instance.fecha if self.instance else None)
        hora = attrs.get("hora") or (self.instance.hora if self.instance else None)
        estado = attrs.get("estado", "PENDIENTE")

        if medico and fecha and hora and estado != "CANCELADA":
            query = CitaMedica.objects.filter(
                medico=medico,
                fecha=fecha,
                hora=hora
            ).exclude(estado="CANCELADA")

            if self.instance:
                query = query.exclude(pk=self.instance.pk)

            if query.exists():
                raise serializers.ValidationError(
                    {"hora": f"El Dr(a). {medico.nombre_completo} ya tiene una cita reservada el día {fecha} a las {hora}. Por favor elija otro turno."}
                )

        return attrs
