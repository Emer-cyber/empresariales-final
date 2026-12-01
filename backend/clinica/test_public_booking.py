from datetime import timedelta, time
from io import BytesIO
from PIL import Image
import tempfile
import uuid
from django.contrib.auth.models import User, Group
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase, APIClient
from .models import Especialidad, PerfilMedico, Paciente, CitaMedica, SolicitudCita, Medicamento


class PublicBookingTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.admin = User.objects.create_superuser('web.admin', password='test123456')
        self.reception = User.objects.create_user('recepcion.web')
        self.reception.groups.add(Group.objects.get_or_create(name='Recepcion')[0])
        self.pharmacy = User.objects.create_user('farmacia.web')
        self.pharmacy.groups.add(Group.objects.get_or_create(name='Farmacia')[0])
        self.doctor_user = User.objects.create_user('doctor.web', first_name='Ana', last_name='Demo')
        specialty = Especialidad.objects.create(nombre='General web')
        self.doctor = PerfilMedico.objects.create(user=self.doctor_user, especialidad=specialty,
            numero_colegiatura='WEB-1', telefono='999999999', dias_atencion='Todos los días',
            horario_inicio=time(8), horario_fin=time(16))
        self.day = timezone.localdate() + timedelta(days=7)
        self.payload = {'clave': str(uuid.uuid4()), 'medico': self.doctor.pk, 'fecha': str(self.day), 'hora': '10:00',
            'dni': '12345678', 'nombres': 'Nombre', 'apellidos': 'De Prueba', 'fecha_nacimiento': '1990-01-01',
            'telefono': '999999999', 'genero': 'F', 'motivo': 'Revisión general', 'consentimiento': True}
        self.url = '/api/v1/publico/solicitudes/'

    def send(self, **changes):
        return self.client.post(self.url, {**self.payload, **changes}, format='json')

    def test_public_directory_exposes_only_public_fields_and_filters_inactive(self):
        response = self.client.get('/api/v1/publico/profesionales/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(set(response.data[0]), {'id', 'nombre', 'especialidad', 'dias', 'inicio', 'fin'})
        self.doctor_user.is_active = False; self.doctor_user.save()
        self.assertEqual(self.client.get('/api/v1/publico/profesionales/').data, [])
        self.assertEqual(self.client.get('/api/v1/pacientes/').status_code, 403)

    def test_request_reserves_slot_without_creating_or_overwriting_patient(self):
        self.assertEqual(self.send().status_code, 201)
        self.assertEqual(Paciente.objects.count(), 0)
        self.assertEqual(CitaMedica.objects.count(), 0)
        self.assertEqual(SolicitudCita.objects.count(), 1)
        self.assertEqual(set(self.send().data), {'codigo', 'mensaje'})
        self.assertEqual(SolicitudCita.objects.count(), 1)
        public = self.client.get('/api/v1/publico/turnos/', {'medico': self.doctor.pk, 'fecha': str(self.day)})
        self.assertFalse(next(s for s in public.data['turnos'] if s['hora'] == '10:00')['disponible'])
        self.client.force_authenticate(self.admin)
        internal = self.client.get(f'/api/v1/medicos/{self.doctor.pk}/turnos-disponibles/', {'fecha': str(self.day)})
        self.assertFalse(next(s for s in internal.data['turnos'] if s['hora'] == '10:00')['disponible'])

    def test_duplicate_slot_and_internal_reservation_are_rejected(self):
        self.assertEqual(self.send().status_code, 201)
        self.assertEqual(self.send(clave=str(uuid.uuid4()), dni='87654321').status_code, 400)
        patient = self.patient()
        self.client.force_authenticate(self.admin)
        response = self.client.post('/api/v1/citas/', {'paciente': patient.pk, 'medico': self.doctor.pk,
            'fecha': str(self.day), 'hora': '10:00', 'motivo_consulta': 'Control'}, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertEqual(CitaMedica.objects.count(), 0)

    def patient(self):
        return Paciente.objects.create(dni='12345678', nombres='Original', apellidos='Conservado',
            fecha_nacimiento='1980-01-01', telefono='988888888', alergias='Dato clínico privado')

    def test_existing_clinical_booking_blocks_request(self):
        CitaMedica.objects.create(paciente=self.patient(), medico=self.doctor, fecha=self.day, hora='10:00', motivo_consulta='Control')
        self.assertEqual(self.send().status_code, 400)
        self.assertFalse(SolicitudCita.objects.exists())

    def test_reception_accepts_once_and_reuses_patient_without_overwriting(self):
        patient = self.patient()
        self.assertEqual(self.send().status_code, 201)
        item = SolicitudCita.objects.get()
        self.client.force_authenticate(self.reception)
        inbox = self.client.get('/api/v1/solicitudes-web/')
        self.assertEqual(inbox.data['pendientes'], 1)
        url = f'/api/v1/solicitudes-web/{item.pk}/resolver/'
        self.assertEqual(self.client.post(url, {'accion': 'aceptar'}).status_code, 200)
        self.assertEqual(self.client.post(url, {'accion': 'aceptar'}).status_code, 400)
        patient.refresh_from_db(); item.refresh_from_db()
        self.assertEqual(patient.nombres, 'Original')
        self.assertEqual(patient.alergias, 'Dato clínico privado')
        self.assertEqual(patient.telefono, '988888888')
        self.assertEqual(Paciente.objects.count(), 1)
        self.assertEqual(item.cita.paciente_id, patient.pk)
        self.assertEqual(item.cita.estado, 'CONFIRMADA')
        self.assertEqual(item.estado, 'ACEPTADA')
        self.assertEqual(item.resuelta_por, self.reception)
        self.assertEqual(self.client.get('/api/v1/solicitudes-web/').data['pendientes'], 0)

    def test_accept_creates_patient_only_after_reception_verification(self):
        self.send()
        item = SolicitudCita.objects.get()
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.post(f'/api/v1/solicitudes-web/{item.pk}/resolver/', {'accion': 'aceptar'}).status_code, 200)
        self.assertEqual(Paciente.objects.get().grupo_sanguineo, 'NI')
        self.assertEqual(Paciente.objects.get().genero, 'F')
        self.assertEqual(CitaMedica.objects.count(), 1)

    def test_reject_releases_slot_and_creates_no_patient(self):
        self.send(); item = SolicitudCita.objects.get()
        self.client.force_authenticate(self.reception)
        self.assertEqual(self.client.post(f'/api/v1/solicitudes-web/{item.pk}/resolver/', {'accion': 'rechazar'}).status_code, 200)
        self.client.force_authenticate(None)
        self.assertEqual(self.send(clave=str(uuid.uuid4())).status_code, 201)
        self.assertFalse(Paciente.objects.exists())

    def test_private_inbox_cannot_be_read_or_resolved_by_other_roles(self):
        self.send(); item = SolicitudCita.objects.get()
        for account in (None, self.doctor_user, self.pharmacy):
            self.client.force_authenticate(account)
            self.assertEqual(self.client.get('/api/v1/solicitudes-web/').status_code, 403)
            self.assertEqual(self.client.post(f'/api/v1/solicitudes-web/{item.pk}/resolver/', {'accion': 'aceptar'}).status_code, 403)
        self.assertFalse(CitaMedica.objects.exists())

    def test_invalid_data_past_off_grid_and_horizon_leave_no_records(self):
        invalid = [{'dni': '123'}, {'dni': '１２３４５６７８'}, {'telefono': '123456789'}, {'consentimiento': False},
            {'fecha_nacimiento': str(timezone.localdate() + timedelta(days=1))}, {'hora': '10:15'},
            {'hora': '16:00'}, {'fecha': str(timezone.localdate() - timedelta(days=1))},
            {'fecha': str(timezone.localdate() + timedelta(days=61))}]
        for values in invalid:
            cache.clear()
            self.assertEqual(self.send(**values).status_code, 400, values)
        self.assertFalse(SolicitudCita.objects.exists())

    def test_csrf_required_even_without_login(self):
        client = APIClient(enforce_csrf_checks=True)
        self.assertEqual(client.post(self.url, self.payload, format='json').status_code, 403)
        token = client.get('/api/v1/auth/session/').data['csrfToken']
        self.assertEqual(client.post(self.url, self.payload, format='json', HTTP_X_CSRFTOKEN=token).status_code, 201)

    def test_submission_rate_is_limited(self):
        for _ in range(5):
            self.send(dni='bad')
        self.assertEqual(self.send(dni='bad').status_code, 429)

    def test_expired_request_cannot_be_accepted_but_can_be_rejected(self):
        self.send(); item = SolicitudCita.objects.get()
        item.fecha = timezone.localdate() - timedelta(days=1); item.save()
        self.client.force_authenticate(self.admin)
        url = f'/api/v1/solicitudes-web/{item.pk}/resolver/'
        self.assertEqual(self.client.post(url, {'accion': 'aceptar'}).status_code, 400)
        self.assertFalse(Paciente.objects.exists())
        self.assertEqual(self.client.post(url, {'accion': 'rechazar'}).status_code, 200)

    def test_request_limit_per_dni_and_inactive_professional(self):
        self.assertEqual(self.send().status_code, 201)
        self.assertEqual(self.send(clave=str(uuid.uuid4()), hora='11:00').status_code, 201)
        self.assertEqual(self.send(clave=str(uuid.uuid4()), hora='12:00').status_code, 400)
        self.doctor.activo = False; self.doctor.save()
        self.assertEqual(self.send(clave=str(uuid.uuid4()), dni='87654321', hora='12:00').status_code, 400)
        self.assertEqual(SolicitudCita.objects.count(), 2)

    def test_inbox_is_paginated_and_preserves_resolved_history(self):
        for index in range(12):
            SolicitudCita.objects.create(clave=uuid.uuid4(), medico=self.doctor, fecha=self.day + timedelta(days=index),
                hora='09:00', dni='87654321', nombres='Prueba', apellidos='Bandeja', fecha_nacimiento='1990-01-01',
                telefono='999999999', motivo='Revisión', estado='RECHAZADA')
        self.client.force_authenticate(self.reception)
        first = self.client.get('/api/v1/solicitudes-web/', {'estado': 'TODAS'})
        second = self.client.get('/api/v1/solicitudes-web/', {'estado': 'TODAS', 'page': 2})
        self.assertEqual(first.data['count'], 12)
        self.assertEqual(len(first.data['results']), 10)
        self.assertEqual(len(second.data['results']), 2)
        self.assertEqual(first.data['pendientes'], 0)


class MedicineImageTests(APITestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.setting = override_settings(MEDIA_ROOT=self.temp.name); self.setting.enable()
        self.addCleanup(self.temp.cleanup); self.addCleanup(self.setting.disable)
        self.admin = User.objects.create_superuser('image.admin', password='test123456')
        self.client.force_authenticate(self.admin)
        self.payload = {'codigo': 'IMG-1', 'nombre_generico': 'Prueba', 'presentacion': 'Tableta', 'stock_disponible': 2}

    def test_image_is_optional_and_can_be_added_retrieved_and_removed(self):
        response = self.client.post('/api/v1/medicamentos/', self.payload)
        self.assertEqual(response.status_code, 201)
        self.assertIsNone(response.data['imagen_url'])
        pk = response.data['id']
        buffer = BytesIO(); Image.new('RGB', (8, 8), 'white').save(buffer, format='PNG')
        upload = SimpleUploadedFile('foto.png', buffer.getvalue(), content_type='image/png')
        response = self.client.patch(f'/api/v1/medicamentos/{pk}/', {'imagen': upload}, format='multipart')
        self.assertEqual(response.status_code, 200, response.data)
        self.assertTrue(response.data['imagen_url'].endswith(f'/medicamentos/{pk}/imagen/'))
        image = self.client.get(f'/api/v1/medicamentos/{pk}/imagen/')
        self.assertEqual(image.status_code, 200); image.close()
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(f'/api/v1/medicamentos/{pk}/imagen/').status_code, 403)
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.patch(f'/api/v1/medicamentos/{pk}/', {'imagen': None}, format='json').status_code, 200)
        self.assertEqual(self.client.get(f'/api/v1/medicamentos/{pk}/imagen/').status_code, 404)

    def test_fake_image_and_svg_are_rejected(self):
        for name, content in [('foto.jpg', b'not an image'), ('foto.svg', b'<svg xmlns="http://www.w3.org/2000/svg"></svg>')]:
            payload = {**self.payload, 'imagen': SimpleUploadedFile(name, content)}
            self.assertEqual(self.client.post('/api/v1/medicamentos/', payload, format='multipart').status_code, 400)
        self.assertFalse(Medicamento.objects.exists())

    def test_large_image_and_unauthorized_upload_are_rejected(self):
        buffer = BytesIO(); Image.new('RGB', (8, 8), 'white').save(buffer, format='PNG')
        large = buffer.getvalue() + b'\0' * (3 * 1024 * 1024)
        response = self.client.post('/api/v1/medicamentos/', {**self.payload, 'imagen': SimpleUploadedFile('large.png', large)}, format='multipart')
        self.assertEqual(response.status_code, 400)
        account = User.objects.create_user('recepcion.image')
        account.groups.add(Group.objects.get_or_create(name='Recepcion')[0])
        self.client.force_authenticate(account)
        self.assertEqual(self.client.post('/api/v1/medicamentos/', self.payload).status_code, 403)
        self.assertFalse(Medicamento.objects.exists())
