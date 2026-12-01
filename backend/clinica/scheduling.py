"""Reglas compartidas entre la reserva y la consulta de disponibilidad."""
from datetime import datetime, timedelta

from django.utils import timezone
from rest_framework.exceptions import ValidationError

from .models import CitaMedica, SolicitudCita


def appointment_error(medico, fecha, hora, exclude_id=None, occupied_hours=None, exclude_request_id=None):
    now = timezone.localtime()
    start = datetime.combine(fecha, hora)
    duration = medico.duracion_cita_minutos
    if not medico.activo or not medico.especialidad.activa:
        return "El profesional o su especialidad no están disponibles."
    if duration <= 0 or medico.horario_inicio >= medico.horario_fin:
        return "El profesional no tiene un horario válido configurado."
    if fecha < now.date() or (fecha == now.date() and hora <= now.time().replace(tzinfo=None)):
        return "Seleccione una fecha y una hora futuras."
    weekdays = {"Lunes a Viernes": range(5), "Lunes a Sábado": range(6), "Todos los días": range(7)}
    allowed = weekdays.get(medico.dias_atencion)
    if allowed is not None and fecha.weekday() not in allowed:
        return "El profesional no atiende en este día de la semana."
    end = start + timedelta(minutes=duration)
    if hora < medico.horario_inicio or end > datetime.combine(fecha, medico.horario_fin):
        return "El turno debe estar dentro del horario de atención del profesional."
    minutes = (start - datetime.combine(fecha, medico.horario_inicio)).total_seconds() / 60
    if minutes % duration:
        return "Seleccione uno de los turnos configurados para el profesional."
    if occupied_hours is None:
        occupied = CitaMedica.objects.filter(medico=medico, fecha=fecha).exclude(estado="CANCELADA")
        if exclude_id:
            occupied = occupied.exclude(pk=exclude_id)
        pending = SolicitudCita.objects.filter(medico=medico, fecha=fecha, estado='PENDIENTE')
        if exclude_request_id:
            pending = pending.exclude(pk=exclude_request_id)
        occupied_hours = list(occupied.values_list("hora", flat=True)) + list(pending.values_list('hora', flat=True))
    for existing_hour in occupied_hours:
        existing_start = datetime.combine(fecha, existing_hour)
        if start < existing_start + timedelta(minutes=duration) and end > existing_start:
            return "El profesional ya tiene una cita que ocupa este horario."
    return None


def validate_appointment(medico, fecha, hora, exclude_id=None):
    error = appointment_error(medico, fecha, hora, exclude_id)
    if error:
        raise ValidationError({"hora": error})
