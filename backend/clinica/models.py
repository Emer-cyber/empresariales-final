from django.db import models
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from datetime import date
import uuid


def medicamento_image_path(instance, filename):
    extension = filename.rsplit('.', 1)[-1].lower()
    return f"medicamentos/{uuid.uuid4().hex}.{extension}"


class Especialidad(models.Model):
    """
    Catálogo de especialidades médicas de la clínica.
    """
    nombre = models.CharField(max_length=100, unique=True, verbose_name="Especialidad")
    descripcion = models.TextField(blank=True, verbose_name="Descripción")
    icono = models.CharField(max_length=50, default="Stethoscope", verbose_name="Nombre de Ícono")
    activa = models.BooleanField(default=True, verbose_name="Activa")

    class Meta:
        verbose_name = "Especialidad"
        verbose_name_plural = "Especialidades"
        ordering = ["nombre"]

    def __str__(self):
        return self.nombre


class PerfilMedico(models.Model):
    """
    Relación 1:1 con el modelo User de Django y 1:N con Especialidad.
    Representa a los profesionales médicos en el sistema.
    """
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="perfil_medico",
        verbose_name="Usuario"
    )
    especialidad = models.ForeignKey(
        Especialidad,
        on_delete=models.PROTECT,
        related_name="medicos",
        verbose_name="Especialidad"
    )
    numero_colegiatura = models.CharField(
        max_length=20,
        unique=True,
        verbose_name="N° Colegiatura (CMP)"
    )
    telefono = models.CharField(max_length=20, verbose_name="Teléfono")
    dias_atencion = models.CharField(
        max_length=100,
        default="Lunes a Viernes",
        verbose_name="Días de Atención"
    )
    horario_inicio = models.TimeField(default="08:00:00", verbose_name="Horario Inicio")
    horario_fin = models.TimeField(default="16:00:00", verbose_name="Horario Fin")
    duracion_cita_minutos = models.PositiveIntegerField(
        default=30,
        validators=[MinValueValidator(1)],
        verbose_name="Duración por Cita (min)"
    )
    biografia = models.TextField(blank=True, verbose_name="Biografía / Perfil Profesional")
    activo = models.BooleanField(default=True, verbose_name="Médico Activo")

    class Meta:
        verbose_name = "Perfil de Médico"
        verbose_name_plural = "Médicos"
        ordering = ["user__last_name", "user__first_name"]

    @property
    def nombre_completo(self):
        full = f"{self.user.first_name} {self.user.last_name}".strip()
        return f"Dr(a). {full}" if full else f"Dr(a). {self.user.username}"

    def __str__(self):
        return f"{self.nombre_completo} - {self.especialidad.nombre} (CMP: {self.numero_colegiatura})"


class Paciente(models.Model):
    """
    Registro maestro de pacientes atendidos en la clínica.
    """
    GENERO_CHOICES = [
        ('M', 'Masculino'),
        ('F', 'Femenino'),
        ('O', 'Otro'),
    ]

    GRUPO_SANGUINEO_CHOICES = [
        ('NI', 'No informado'),
        ('O+', 'O Positivo (O+)'),
        ('O-', 'O Negativo (O-)'),
        ('A+', 'A Positivo (A+)'),
        ('A-', 'A Negativo (A-)'),
        ('B+', 'B Positivo (B+)'),
        ('B-', 'B Negativo (B-)'),
        ('AB+', 'AB Positivo (AB+)'),
        ('AB-', 'AB Negativo (AB-)'),
    ]

    dni = models.CharField(max_length=12, unique=True, db_index=True, verbose_name="DNI / Documento")
    nombres = models.CharField(max_length=100, verbose_name="Nombres")
    apellidos = models.CharField(max_length=100, verbose_name="Apellidos")
    fecha_nacimiento = models.DateField(verbose_name="Fecha de Nacimiento")
    genero = models.CharField(max_length=1, choices=GENERO_CHOICES, default='M', verbose_name="Género")
    telefono = models.CharField(max_length=20, verbose_name="Teléfono")
    email = models.EmailField(blank=True, verbose_name="Correo Electrónico")
    direccion = models.CharField(max_length=255, blank=True, verbose_name="Dirección")
    grupo_sanguineo = models.CharField(
        max_length=3,
        choices=GRUPO_SANGUINEO_CHOICES,
        default='NI',
        verbose_name="Grupo Sanguíneo"
    )
    alergias = models.TextField(default="Ninguna conocida", blank=True, verbose_name="Alergias Conocidas")
    fecha_registro = models.DateTimeField(auto_now_add=True, verbose_name="Fecha de Registro")

    class Meta:
        verbose_name = "Paciente"
        verbose_name_plural = "Pacientes"
        ordering = ["apellidos", "nombres"]

    @property
    def nombre_completo(self):
        return f"{self.apellidos}, {self.nombres}"

    @property
    def edad(self):
        today = date.today()
        return today.year - self.fecha_nacimiento.year - (
            (today.month, today.day) < (self.fecha_nacimiento.month, self.fecha_nacimiento.day)
        )

    def __str__(self):
        return f"{self.nombre_completo} (DNI: {self.dni})"


class CitaMedica(models.Model):
    """
    Entidad central del negocio. Conecta Paciente con Médico.
    Incluye validación contra citas duplicadas y solapamientos.
    """
    ESTADO_CHOICES = [
        ('PENDIENTE', 'Pendiente de confirmación'),
        ('CONFIRMADA', 'Confirmada'),
        ('EN_ATENCION', 'En Atención'),
        ('ATENDIDA', 'Atendida'),
        ('CANCELADA', 'Cancelada'),
    ]

    paciente = models.ForeignKey(
        Paciente,
        on_delete=models.CASCADE,
        related_name="citas",
        verbose_name="Paciente"
    )
    medico = models.ForeignKey(
        PerfilMedico,
        on_delete=models.PROTECT,
        related_name="citas",
        verbose_name="Médico Asignado"
    )
    fecha = models.DateField(db_index=True, verbose_name="Fecha de la Cita")
    hora = models.TimeField(verbose_name="Hora de la Cita")
    motivo_consulta = models.TextField(verbose_name="Motivo de la Consulta / Síntomas")
    estado = models.CharField(
        max_length=20,
        choices=ESTADO_CHOICES,
        default='PENDIENTE',
        db_index=True,
        verbose_name="Estado de Cita"
    )
    notas_triaje = models.TextField(
        blank=True,
        null=True,
        verbose_name="Notas de Triaje (Presión, Temperatura, Peso)"
    )
    fecha_creacion = models.DateTimeField(auto_now_add=True, verbose_name="Creado el")
    fecha_actualizacion = models.DateTimeField(auto_now=True, verbose_name="Actualizado el")

    class Meta:
        verbose_name = "Cita Médica"
        verbose_name_plural = "Citas Médicas"
        ordering = ["-fecha", "-hora"]
        constraints = [
            models.UniqueConstraint(fields=["medico", "fecha", "hora"],
                                    condition=~models.Q(estado="CANCELADA"),
                                    name="unique_active_medical_slot"),
        ]
        indexes = [
            models.Index(fields=['fecha', 'estado']),
            models.Index(fields=['medico', 'fecha']),
        ]

    def clean(self):
        """
        Validación a nivel de modelo para impedir que un médico tenga 2 citas
        activas a la misma hora y fecha.
        """
        citas_existentes = CitaMedica.objects.filter(
            medico=self.medico,
            fecha=self.fecha,
            hora=self.hora
        ).exclude(estado='CANCELADA')

        if self.pk:
            citas_existentes = citas_existentes.exclude(pk=self.pk)

        if citas_existentes.exists():
            raise ValidationError(
                f"El Dr(a). {self.medico.nombre_completo} ya tiene una cita programada para el {self.fecha} a las {self.hora}."
            )

    def __str__(self):
        return f"Cita #{self.id} | {self.fecha} {self.hora} | {self.paciente.nombre_completo} con {self.medico.nombre_completo}"


class SolicitudCita(models.Model):
    clave = models.UUIDField(unique=True)
    medico = models.ForeignKey(PerfilMedico, on_delete=models.PROTECT, related_name='solicitudes_web')
    fecha = models.DateField()
    hora = models.TimeField()
    dni = models.CharField(max_length=8)
    nombres = models.CharField(max_length=100)
    apellidos = models.CharField(max_length=100)
    fecha_nacimiento = models.DateField()
    genero = models.CharField(max_length=1, choices=Paciente.GENERO_CHOICES, default='O')
    telefono = models.CharField(max_length=9)
    motivo = models.CharField(max_length=1000)
    estado = models.CharField(max_length=10, default='PENDIENTE', choices=[('PENDIENTE', 'Pendiente'), ('ACEPTADA', 'Aceptada'), ('RECHAZADA', 'Rechazada')])
    creada = models.DateTimeField(auto_now_add=True)
    resuelta = models.DateTimeField(null=True, blank=True)
    resuelta_por = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    cita = models.OneToOneField(CitaMedica, null=True, blank=True, on_delete=models.SET_NULL, related_name='solicitud_web')

    class Meta:
        ordering = ['-creada']
        constraints = [models.UniqueConstraint(fields=['medico', 'fecha', 'hora'], condition=models.Q(estado='PENDIENTE'), name='unique_pending_web_slot')]
        indexes = [models.Index(fields=['estado', 'fecha'])]


class ConsultaHistorial(models.Model):
    """
    Registro clínico generado durante la atención médica de la cita.
    Relación 1:1 con CitaMedica.
    """
    cita = models.OneToOneField(
        CitaMedica,
        on_delete=models.CASCADE,
        related_name="historial_consulta",
        verbose_name="Cita Médica"
    )
    diagnostico = models.TextField(verbose_name="Diagnóstico Clínico (CIE-10 o Detallado)")
    sintomas_encontrados = models.TextField(verbose_name="Examen Físico / Síntomas Encontrados")
    plan_tratamiento = models.TextField(verbose_name="Plan de Tratamiento / Recomendaciones")
    fecha_atencion = models.DateTimeField(auto_now_add=True, verbose_name="Fecha de Atención")

    class Meta:
        verbose_name = "Historial / Consulta Clínica"
        verbose_name_plural = "Historiales de Consulta"
        ordering = ["-fecha_atencion"]

    def __str__(self):
        return f"Historial Cita #{self.cita.id} - Paciente: {self.cita.paciente.nombre_completo}"


class Medicamento(models.Model):
    """
    Catálogo maestro de fármacos e insumos disponibles en la clínica.
    """
    codigo = models.CharField(max_length=30, unique=True, verbose_name="Código de Medicamento")
    nombre_generico = models.CharField(max_length=150, verbose_name="Nombre Genérico")
    nombre_comercial = models.CharField(max_length=150, blank=True, verbose_name="Nombre Comercial")
    presentacion = models.CharField(max_length=100, verbose_name="Presentación (ej. Tabletas 500mg)")
    laboratorio = models.CharField(max_length=100, blank=True, verbose_name="Laboratorio Farmacéutico")
    stock_disponible = models.PositiveIntegerField(default=100, verbose_name="Stock Disponible")
    imagen = models.ImageField(upload_to=medicamento_image_path, blank=True, null=True)

    class Meta:
        verbose_name = "Medicamento"
        verbose_name_plural = "Medicamentos"
        ordering = ["nombre_generico"]

    def __str__(self):
        comercial = f" ({self.nombre_comercial})" if self.nombre_comercial else ""
        return f"{self.nombre_generico}{comercial} - {self.presentacion}"


class RecetaMedica(models.Model):
    """
    Prescripción médica emitida en una consulta.
    Posee relación ManyToManyField con Medicamento a través del modelo intermedio DetalleReceta.
    """
    consulta = models.OneToOneField(
        ConsultaHistorial,
        on_delete=models.CASCADE,
        related_name="receta",
        verbose_name="Consulta Clínica"
    )
    codigo_receta = models.CharField(max_length=30, unique=True, verbose_name="Código de Receta")
    fecha_emision = models.DateTimeField(auto_now_add=True, verbose_name="Fecha de Emisión")
    indicaciones_generales = models.TextField(
        blank=True,
        verbose_name="Indicaciones Generales / Recomendaciones de Dieta o Reposo"
    )
    medicamentos = models.ManyToManyField(
        Medicamento,
        through="DetalleReceta",
        related_name="recetas",
        verbose_name="Medicamentos Prescritos"
    )

    class Meta:
        verbose_name = "Receta Médica"
        verbose_name_plural = "Recetas Médicas"
        ordering = ["-fecha_emision"]

    def __str__(self):
        return f"Receta {self.codigo_receta} - Paciente: {self.consulta.cita.paciente.nombre_completo}"


class DetalleReceta(models.Model):
    """
    Modelo intermedio (through) para la relación Many-to-Many entre RecetaMedica y Medicamento.
    Almacena atributos propios de la prescripción: dosis, frecuencia, duración e indicaciones.
    """
    receta = models.ForeignKey(
        RecetaMedica,
        on_delete=models.CASCADE,
        related_name="detalles",
        verbose_name="Receta Médica"
    )
    medicamento = models.ForeignKey(
        Medicamento,
        on_delete=models.PROTECT,
        related_name="prescripciones",
        verbose_name="Medicamento"
    )
    dosis = models.CharField(max_length=100, verbose_name="Dosis (ej. 1 tableta, 5ml)")
    frecuencia = models.CharField(max_length=100, verbose_name="Frecuencia (ej. Cada 8 horas)")
    duracion_dias = models.PositiveIntegerField(default=5, validators=[MinValueValidator(1)], verbose_name="Duración (días)")
    instrucciones_especificas = models.CharField(
        max_length=255,
        blank=True,
        verbose_name="Instrucciones Específicas (ej. Con alimentos)"
    )

    class Meta:
        verbose_name = "Detalle de Prescripción"
        verbose_name_plural = "Detalles de Prescripciones"

    def __str__(self):
        return f"{self.medicamento.nombre_generico}: {self.dosis} cada {self.frecuencia} por {self.duracion_dias} días"
