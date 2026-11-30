"""Regresiones de reglas de negocio, permisos y transacciones."""
from datetime import time, timedelta
from unittest.mock import patch

from django.contrib.auth.models import Group, User
from django.db import IntegrityError
from django.utils import timezone
from rest_framework.test import APIClient, APITestCase

from .models import (Especialidad, PerfilMedico, Paciente, CitaMedica,
                     Medicamento, ConsultaHistorial, RecetaMedica)


class ClinicalRegressionTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin = User.objects.create_superuser('testadmin', password='test-password')
        cls.doctor = User.objects.create_user('testdoctor', password='test-password')
        cls.reception = User.objects.create_user('testreception', password='test-password')
        cls.reception.groups.add(Group.objects.create(name='Recepcion'))
        cls.pharmacy = User.objects.create_user('testpharmacy', password='test-password')
        cls.pharmacy.groups.add(Group.objects.create(name='Farmacia'))
        cls.specialty = Especialidad.objects.create(nombre='Pruebas')
        cls.medico = PerfilMedico.objects.create(user=cls.doctor, especialidad=cls.specialty,
            numero_colegiatura='TEST', telefono='999999999', horario_inicio=time(8), horario_fin=time(14),
            dias_atencion='Todos los días', duracion_cita_minutos=30)
        cls.patient = Paciente.objects.create(dni='11111111', nombres='Paciente', apellidos='Prueba',
            fecha_nacimiento='1990-01-01', telefono='999999999')
        cls.drug = Medicamento.objects.create(codigo='TEST', nombre_generico='Prueba', presentacion='Tabletas')

    def setUp(self):
        self.client.force_authenticate(self.admin)
        self.day = timezone.localdate() + timedelta(days=7)

    def book(self, **changes):
        data = dict(paciente=self.patient.pk, medico=self.medico.pk, fecha=str(self.day),
                    hora='10:00:00', motivo_consulta='Revisión de prueba')
        data.update(changes)
        return self.client.post('/api/v1/citas/', data, format='json')

    def appointment(self, state='CONFIRMADA'):
        return CitaMedica.objects.create(paciente=self.patient, medico=self.medico,
            fecha=self.day, hora='10:00', motivo_consulta='Prueba', estado=state)

    def attention(self, cita, **changes):
        data = dict(diagnostico='Diagnóstico de prueba', plan_tratamiento='Plan de prueba',
            medicamentos=[dict(medicamento_id=self.drug.pk, dosis='1 tableta', frecuencia='Cada 8 horas', duracion_dias=3)])
        data.update(changes)
        return self.client.post(f'/api/v1/citas/{cita.pk}/registrar-atencion/', data, format='json')

    def test_cancelled_slot_can_be_reserved_again(self):
        cita = self.appointment()
        self.assertEqual(self.client.post(f'/api/v1/citas/{cita.pk}/cambiar-estado/', {'estado':'CANCELADA'}).status_code, 200)
        self.assertEqual(self.book().status_code, 201)

    def test_active_duplicate_is_rejected(self):
        self.appointment()
        self.assertEqual(self.book().status_code, 400)

    def test_reschedule_preserves_appointment_and_releases_original_slot(self):
        self.client.force_authenticate(self.reception)
        for state in ('PENDIENTE', 'CONFIRMADA'):
            with self.subTest(state=state):
                cita = self.appointment(state)
                response = self.client.patch(f'/api/v1/citas/{cita.pk}/',
                    {'fecha': str(self.day + timedelta(days=1)), 'hora': '11:00'}, format='json')
                self.assertEqual(response.status_code, 200)
                cita.refresh_from_db()
                self.assertEqual(cita.estado, state)
                self.assertEqual(cita.paciente_id, self.patient.pk)
                self.assertEqual(cita.medico_id, self.medico.pk)
                self.assertEqual(cita.motivo_consulta, 'Prueba')
                self.assertEqual(cita.fecha, self.day + timedelta(days=1))
                self.assertEqual(cita.hora, time(11))
                self.assertEqual(CitaMedica.objects.count(), 1)
                slots = self.client.get(f'/api/v1/medicos/{self.medico.pk}/turnos-disponibles/?fecha={self.day}').data['turnos']
                self.assertTrue(next(slot for slot in slots if slot['hora'] == '10:00')['disponible'])
                moved = self.client.get(f'/api/v1/medicos/{self.medico.pk}/turnos-disponibles/?fecha={cita.fecha}').data['turnos']
                self.assertFalse(next(slot for slot in moved if slot['hora'] == '11:00')['disponible'])
                cita.delete()

    def test_failed_reschedule_preserves_original_slot(self):
        cita = self.appointment()
        CitaMedica.objects.create(paciente=self.patient, medico=self.medico,
            fecha=self.day, hora='11:00', motivo_consulta='Otra reserva')
        self.client.force_authenticate(self.reception)
        for changes in ({'hora': '11:00'}, {'hora': '10:15'}, {'fecha': str(self.day - timedelta(days=30))}):
            with self.subTest(changes=changes):
                response = self.client.patch(f'/api/v1/citas/{cita.pk}/', changes, format='json')
                self.assertEqual(response.status_code, 400)
                cita.refresh_from_db()
                self.assertEqual((cita.fecha, cita.hora, cita.estado), (self.day, time(10), 'CONFIRMADA'))

    def test_reschedule_rejects_unprivileged_roles_and_started_or_closed_appointments(self):
        cita = self.appointment()
        for user in (None, self.doctor, self.pharmacy):
            with self.subTest(user=user):
                self.client.force_authenticate(user)
                self.assertEqual(self.client.patch(f'/api/v1/citas/{cita.pk}/', {'hora': '11:00'}).status_code, 403)
        self.client.force_authenticate(self.admin)
        for state in ('EN_ATENCION', 'ATENDIDA', 'CANCELADA'):
            with self.subTest(state=state):
                cita.estado = state
                cita.save()
                self.assertEqual(self.client.patch(f'/api/v1/citas/{cita.pk}/', {'hora': '11:00'}).status_code, 400)
                cita.refresh_from_db()
                self.assertEqual(cita.hora, time(10))

    def test_past_date_is_rejected(self):
        self.assertEqual(self.book(fecha=str(timezone.localdate()-timedelta(days=1))).status_code, 400)

    def test_outside_hours_is_rejected(self):
        self.assertEqual(self.book(hora='23:55:00').status_code, 400)

    def test_non_aligned_slot_is_rejected(self):
        self.assertEqual(self.book(hora='10:15:00').status_code, 400)

    def test_legacy_overlapping_slot_is_not_available(self):
        cita = self.appointment()
        cita.hora = time(10, 15)
        cita.save()
        self.assertEqual(self.book().status_code, 400)
        slots = self.client.get(f'/api/v1/medicos/{self.medico.pk}/turnos-disponibles/?fecha={self.day}').data['turnos']
        self.assertFalse(next(slot for slot in slots if slot['hora']=='10:00')['disponible'])
        self.assertFalse(next(slot for slot in slots if slot['hora']=='10:30')['disponible'])

    def test_closed_weekday_is_rejected(self):
        self.medico.dias_atencion='Lunes a Viernes'; self.medico.save()
        saturday = self.day + timedelta(days=(5-self.day.weekday()) % 7)
        self.assertEqual(self.book(fecha=str(saturday)).status_code, 400)

    def test_inactive_doctor_is_rejected(self):
        self.medico.activo=False; self.medico.save()
        self.assertEqual(self.book().status_code, 400)

    def test_only_pending_state_allowed_on_creation(self):
        self.assertEqual(self.book(estado='ATENDIDA').status_code, 400)

    def test_invalid_prescription_leaves_no_partial_records(self):
        cita = self.appointment()
        response = self.attention(cita, medicamentos=[dict(medicamento_id=self.drug.pk, dosis='1', frecuencia='8h', duracion_dias=-1)])
        self.assertEqual(response.status_code, 400)
        self.assertFalse(ConsultaHistorial.objects.exists())
        self.assertFalse(RecetaMedica.objects.exists())
        self.assertEqual(self.attention(cita).status_code, 201)

    def test_unknown_drug_is_rejected_before_writing(self):
        cita = self.appointment()
        response = self.attention(cita, medicamentos=[dict(medicamento_id=999999, dosis='1', frecuencia='8h', duracion_dias=3)])
        self.assertEqual(response.status_code, 400)
        self.assertFalse(ConsultaHistorial.objects.exists())

    def test_transaction_rolls_back_on_storage_failure(self):
        cita = self.appointment()
        with patch('clinica.views.DetalleReceta.objects.create', side_effect=IntegrityError('simulated write failure')):
            with self.assertRaises(IntegrityError):
                self.attention(cita)
        self.assertFalse(ConsultaHistorial.objects.exists())
        self.assertFalse(RecetaMedica.objects.exists())
        cita.refresh_from_db()
        self.assertEqual(cita.estado, 'CONFIRMADA')

    def test_cancelled_appointment_cannot_be_attended(self):
        self.assertEqual(self.attention(self.appointment('CANCELADA')).status_code, 400)

    def test_pending_appointment_cannot_be_attended(self):
        self.assertEqual(self.attention(self.appointment('PENDIENTE')).status_code, 400)

    def test_completed_appointment_cannot_be_reopened(self):
        cita = self.appointment()
        self.attention(cita)
        self.assertEqual(self.client.post(f'/api/v1/citas/{cita.pk}/cambiar-estado/', {'estado':'PENDIENTE'}).status_code, 400)

    def test_put_cannot_bypass_state_workflow(self):
        cita = self.appointment()
        self.assertEqual(self.client.patch(f'/api/v1/citas/{cita.pk}/', {'estado':'ATENDIDA'}).status_code, 400)

    def test_future_birth_and_non_numeric_document_rejected(self):
        base = dict(dni='ABCDEFGH', nombres='Prueba', apellidos='Prueba', fecha_nacimiento='1990-01-01', telefono='123')
        self.assertEqual(self.client.post('/api/v1/pacientes/', base).status_code, 400)
        base.update(dni='22222222', fecha_nacimiento='2099-01-01')
        self.assertEqual(self.client.post('/api/v1/pacientes/', base).status_code, 400)

    def test_anonymous_cannot_read_or_write_clinical_data(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get('/api/v1/pacientes/').status_code, 403)
        self.assertEqual(self.book().status_code, 403)

    def test_reception_cannot_register_attention(self):
        self.client.force_authenticate(self.reception)
        self.assertEqual(self.attention(self.appointment()).status_code, 403)

    def test_pharmacy_cannot_read_patient_history(self):
        self.client.force_authenticate(self.pharmacy)
        self.assertEqual(self.client.get('/api/v1/pacientes/').status_code, 403)
        self.assertEqual(self.client.get('/api/v1/medicamentos/').status_code, 200)

    def test_doctor_only_sees_own_appointments(self):
        self.appointment()
        other = User.objects.create_user('otherdoctor')
        other_med = PerfilMedico.objects.create(user=other, especialidad=self.specialty, numero_colegiatura='OTHER')
        foreign = CitaMedica.objects.create(paciente=self.patient, medico=other_med, fecha=self.day, hora='11:00')
        self.client.force_authenticate(self.doctor)
        self.assertEqual(len(self.client.get('/api/v1/citas/').data), 1)
        self.assertEqual(self.attention(foreign).status_code, 404)

    def test_login_requires_csrf_and_logout_invalidates_session(self):
        client = APIClient(enforce_csrf_checks=True)
        credentials = dict(username='testadmin', password='test-password')
        self.assertEqual(client.post('/api/v1/auth/login/', credentials).status_code, 403)
        token = client.get('/api/v1/auth/session/').data['csrfToken']
        response = client.post('/api/v1/auth/login/', credentials, HTTP_X_CSRFTOKEN=token)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(client.get('/api/v1/pacientes/').status_code, 200)
        self.assertEqual(client.post('/api/v1/auth/logout/', HTTP_X_CSRFTOKEN=response.data['csrfToken']).status_code, 200)
        self.assertEqual(client.get('/api/v1/pacientes/').status_code, 403)

    def test_delete_preserves_clinical_history(self):
        cita = self.appointment()
        self.attention(cita)
        self.assertEqual(self.client.delete(f'/api/v1/citas/{cita.pk}/').status_code, 409)
        self.assertEqual(self.client.delete(f'/api/v1/pacientes/{self.patient.pk}/').status_code, 409)
        self.assertEqual(self.client.delete(f'/api/v1/medicamentos/{self.drug.pk}/').status_code, 409)
        self.assertTrue(ConsultaHistorial.objects.filter(cita=cita).exists())

    def test_zero_duration_cannot_be_configured(self):
        response = self.client.patch(f'/api/v1/medicos/{self.medico.pk}/', {'duracion_cita_minutos': 0})
        self.assertEqual(response.status_code, 400)

    def test_cors_only_allows_configured_origin(self):
        response = self.client.get('/api/v1/pacientes/', HTTP_ORIGIN='https://untrusted.example')
        self.assertNotIn('access-control-allow-origin', response.headers)
        response = self.client.get('/api/v1/pacientes/', HTTP_ORIGIN='http://localhost:5173')
        self.assertEqual(response.headers['access-control-allow-origin'], 'http://localhost:5173')

    def test_patient_lookup_matches_name_surname_and_document(self):
        patient = Paciente.objects.create(dni='48102938', nombres='Lucía Valeria', apellidos='Pacheco Núñez',
            fecha_nacimiento='1992-01-30', telefono='999999999')
        for query in ('Lucia', 'Pacheco', 'pacheco lucia', 'Lucía Pacheco', 'nunez', '481029', 'Lucia 48102938'):
            with self.subTest(query=query):
                response = self.client.get('/api/v1/pacientes/buscar/', {'q': query})
                self.assertEqual(response.status_code, 200)
                self.assertEqual([item['id'] for item in response.data['results']], [patient.pk])
                self.assertEqual(set(response.data['results'][0]), {'id', 'nombre_completo', 'dni', 'edad'})

    def test_patient_lookup_bounds_results_and_handles_no_matches(self):
        for index in range(12):
            Paciente.objects.create(dni=f'90000{index:03}', nombres='Coincidencia', apellidos=f'Prueba {index:02}',
                                    fecha_nacimiento='1990-01-01', telefono='999999999')
        response = self.client.get('/api/v1/pacientes/buscar/', {'q': 'Coincidencia'})
        self.assertEqual(len(response.data['results']), 10)
        self.assertTrue(response.data['has_more'])
        for query in ('', 'a', 'nadieconestenombre', '.*'):
            with self.subTest(query=query):
                response = self.client.get('/api/v1/pacientes/buscar/', {'q': query})
                self.assertEqual(response.data, {'results': [], 'has_more': False})
        self.assertEqual(self.client.get('/api/v1/pacientes/buscar/', {'q': 'a' * 101}).status_code, 400)

    def test_patient_lookup_requires_clinical_permissions(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get('/api/v1/pacientes/buscar/', {'q': 'Prueba'}).status_code, 403)
        self.client.force_authenticate(self.pharmacy)
        self.assertEqual(self.client.get('/api/v1/pacientes/buscar/', {'q': 'Prueba'}).status_code, 403)
