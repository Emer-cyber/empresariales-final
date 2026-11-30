"""Access control, password/session safety and physician integrity regressions."""
from datetime import time
from unittest.mock import patch

from django.contrib.auth import authenticate
from django.contrib.auth.models import Group, User
from django.db import IntegrityError
from rest_framework.test import APITestCase, APIClient

from .models import Especialidad, PerfilMedico, Paciente, CitaMedica
from .permissions import user_role


class UserManagementTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin = User.objects.create_superuser('accountadmin', password='AdminStart!R7x2')
        cls.reception = User.objects.create_user('desk', password='StartSecure!R7x2')
        cls.reception.groups.add(Group.objects.create(name='Recepcion'))
        cls.pharmacy = User.objects.create_user('dispensary', password='StartSecure!R7x2')
        cls.pharmacy.groups.add(Group.objects.create(name='Farmacia'))
        cls.doctor = User.objects.create_user('physician', password='StartSecure!R7x2')
        cls.specialty = Especialidad.objects.create(nombre='Prueba de cuentas')
        cls.profile = PerfilMedico.objects.create(user=cls.doctor, especialidad=cls.specialty,
            numero_colegiatura='CMP-EXISTING', telefono='999888777')

    def setUp(self):
        self.client.force_authenticate(self.admin)

    def payload(self, **overrides):
        data = dict(username='new.account', first_name='Andrea', last_name='Prueba', email='andrea@example.test',
                    role='RECEPCION', is_active=True, password='Secure!Cobalt47#', password_confirmation='Secure!Cobalt47#')
        data.update(overrides)
        return data

    def medical(self, **overrides):
        data = dict(especialidad=self.specialty.pk, numero_colegiatura='CMP-NEW', telefono='999777666',
                    dias_atencion='Lunes a Viernes', horario_inicio='08:00', horario_fin='15:00', duracion_cita_minutos=30)
        data.update(overrides)
        return data

    def test_only_active_administrators_can_use_any_account_operation(self):
        for actor in (None, self.reception, self.pharmacy, self.doctor):
            self.client.force_authenticate(actor)
            checks = [('get', '/api/v1/usuarios/', {}), ('post', '/api/v1/usuarios/', self.payload()),
                      ('get', f'/api/v1/usuarios/{self.admin.pk}/', {}),
                      ('patch', f'/api/v1/usuarios/{self.admin.pk}/', {'role':'ADMIN'}),
                      ('post', f'/api/v1/usuarios/{self.admin.pk}/cambiar-contrasena/', {'new_password':'invalid'})]
            for method, url, data in checks:
                with self.subTest(actor=actor, method=method, url=url):
                    self.assertEqual(getattr(self.client, method)(url, data, format='json').status_code, 403)

    def test_list_never_contains_password_hash_or_permission_flags(self):
        response = self.client.get('/api/v1/usuarios/')
        self.assertEqual(response.status_code, 200)
        self.assertIn('results', response.data)
        self.assertEqual(response.data['count'], 4)
        for row in response.data['results']:
            self.assertNotIn('password', row)
            self.assertNotIn('is_superuser', row)
            self.assertNotIn('user_permissions', row)

    def test_create_reception_and_pharmacy_accounts_with_hashed_passwords(self):
        for role, name in [('RECEPCION','desk.new'),('FARMACIA','pharmacy.new')]:
            response = self.client.post('/api/v1/usuarios/', self.payload(username=name, role=role), format='json')
            self.assertEqual(response.status_code, 201, response.data)
            user = User.objects.get(username=name)
            self.assertEqual(user_role(user), role)
            self.assertTrue(user.check_password('Secure!Cobalt47#'))
            self.assertNotEqual(user.password, 'Secure!Cobalt47#')
            self.assertFalse(user.is_superuser)
            self.assertFalse(user.is_staff)
            self.assertNotIn('password', response.data)

    def test_create_admin_and_physician_with_complete_profile(self):
        response = self.client.post('/api/v1/usuarios/', self.payload(role='ADMIN'), format='json')
        self.assertEqual(response.status_code, 201, response.data)
        self.assertTrue(User.objects.get(pk=response.data['id']).is_superuser)
        response = self.client.post('/api/v1/usuarios/', self.payload(username='doctor.new', role='MEDICO', medico=self.medical()), format='json')
        self.assertEqual(response.status_code, 201, response.data)
        user = User.objects.get(username='doctor.new')
        self.assertEqual(user_role(user), 'MEDICO')
        self.assertEqual(user.perfil_medico.especialidad_id, self.specialty.pk)
        self.assertEqual(user.perfil_medico.horario_fin, time(15))
        self.assertEqual(response.data['medico']['numero_colegiatura'], 'CMP-NEW')

    def test_invalid_password_and_confirmation_do_not_create_user(self):
        for changes in [{'password':'12345678','password_confirmation':'12345678'}, {'password_confirmation':'different'}]:
            response = self.client.post('/api/v1/usuarios/', self.payload(**changes), format='json')
            self.assertEqual(response.status_code, 400)
            self.assertFalse(User.objects.filter(username='new.account').exists())

    def test_missing_profile_and_invalid_schedule_do_not_create_user(self):
        for profile in [None, self.medical(horario_inicio='16:00', horario_fin='08:00'),
                        self.medical(duracion_cita_minutos=0), self.medical(numero_colegiatura='CMP-EXISTING'),
                        self.medical(dias_atencion='Cualquier texto')]:
            data = self.payload(role='MEDICO')
            if profile is not None:
                data['medico'] = profile
            response = self.client.post('/api/v1/usuarios/', data, format='json')
            self.assertEqual(response.status_code, 400, response.data)
            self.assertFalse(User.objects.filter(username='new.account').exists())

    def test_medical_profile_failure_rolls_back_entire_account(self):
        with patch('clinica.user_management.PerfilMedico.objects.update_or_create', side_effect=IntegrityError('test failure')):
            response = self.client.post('/api/v1/usuarios/', self.payload(role='MEDICO', medico=self.medical()), format='json')
        self.assertEqual(response.status_code, 400)
        self.assertFalse(User.objects.filter(username='new.account').exists())

    def test_existing_physician_can_keep_cmp_when_editing_profile(self):
        response = self.client.patch(f'/api/v1/usuarios/{self.doctor.pk}/', {'first_name':'Actualizado', 'medico':self.medical(numero_colegiatura='CMP-EXISTING')}, format='json')
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data['role'], 'MEDICO')
        self.assertEqual(response.data['medico']['id'], self.profile.pk)

    def test_role_change_preserves_medical_history_and_applies_new_permissions(self):
        patient = Paciente.objects.create(dni='11112222', nombres='Paciente', apellidos='Prueba', fecha_nacimiento='1990-01-01', telefono='999999999')
        appointment = CitaMedica.objects.create(paciente=patient, medico=self.profile, fecha='2026-11-01', hora='09:00', motivo_consulta='Prueba')
        response = self.client.patch(f'/api/v1/usuarios/{self.doctor.pk}/', {'role':'RECEPCION'}, format='json')
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data['role'], 'RECEPCION')
        self.doctor.refresh_from_db(); self.profile.refresh_from_db()
        self.assertEqual(user_role(self.doctor), 'RECEPCION')
        self.assertFalse(self.profile.activo)
        self.assertTrue(CitaMedica.objects.filter(pk=appointment.pk, medico=self.profile).exists())
        self.client.force_authenticate(self.doctor)
        self.assertEqual(self.client.get('/api/v1/medicamentos/').status_code, 403)
        self.assertEqual(self.client.get('/api/v1/dashboard/stats/').status_code, 200)

    def test_existing_account_can_become_physician_and_be_deactivated(self):
        response = self.client.patch(f'/api/v1/usuarios/{self.reception.pk}/', {'role':'MEDICO','medico':self.medical()}, format='json')
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data['role'], 'MEDICO')
        response = self.client.patch(f'/api/v1/usuarios/{self.reception.pk}/', {'is_active':False}, format='json')
        self.assertEqual(response.status_code, 200, response.data)
        self.reception.refresh_from_db()
        self.assertFalse(self.reception.perfil_medico.activo)
        self.assertIsNone(authenticate(username='desk', password='StartSecure!R7x2'))

    def test_admin_cannot_remove_own_role_or_deactivate_self(self):
        for data in [{'role':'FARMACIA'}, {'is_active':False}]:
            response = self.client.patch(f'/api/v1/usuarios/{self.admin.pk}/', data, format='json')
            self.assertEqual(response.status_code, 400)
        self.admin.refresh_from_db()
        self.assertTrue(self.admin.is_active and self.admin.is_superuser)

    def test_filters_search_and_pagination(self):
        for i in range(12):
            user = User.objects.create_user(f'search.user.{i}')
            user.groups.add(Group.objects.get(name='Recepcion'))
        response = self.client.get('/api/v1/usuarios/', {'search':'search.user','role':'RECEPCION'})
        self.assertEqual(response.data['count'], 12)
        self.assertEqual(len(response.data['results']), 10)
        self.assertIsNotNone(response.data['next'])
        self.assertEqual(self.client.get('/api/v1/usuarios/', {'role':'MEDICO'}).data['count'], 1)

    def test_password_change_requires_admin_csrf_and_invalidates_target_session(self):
        target = APIClient(enforce_csrf_checks=True)
        csrf = target.get('/api/v1/auth/session/').data['csrfToken']
        login = target.post('/api/v1/auth/login/', {'username':'desk','password':'StartSecure!R7x2'}, HTTP_X_CSRFTOKEN=csrf)
        self.assertEqual(login.status_code, 200)
        response = self.client.post(f'/api/v1/usuarios/{self.reception.pk}/cambiar-contrasena/',
            {'new_password':'Changed!Indigo76#','password_confirmation':'Changed!Indigo76#'}, format='json')
        self.assertEqual(response.status_code, 200, response.data)
        self.assertIsNone(target.get('/api/v1/auth/session/').data['user'])
        self.assertIsNone(authenticate(username='desk', password='StartSecure!R7x2'))
        self.assertIsNotNone(authenticate(username='desk', password='Changed!Indigo76#'))

    def test_changing_own_password_requires_current_password_and_keeps_current_session(self):
        client = APIClient(enforce_csrf_checks=True)
        csrf = client.get('/api/v1/auth/session/').data['csrfToken']
        login = client.post('/api/v1/auth/login/', {'username':'accountadmin','password':'AdminStart!R7x2'}, HTTP_X_CSRFTOKEN=csrf)
        url = f'/api/v1/usuarios/{self.admin.pk}/cambiar-contrasena/'
        data = {'current_password':'incorrect','new_password':'Changed!Indigo76#','password_confirmation':'Changed!Indigo76#'}
        self.assertEqual(client.post(url, data, HTTP_X_CSRFTOKEN=login.data['csrfToken']).status_code, 400)
        data['current_password'] = 'AdminStart!R7x2'
        self.assertEqual(client.post(url, data).status_code, 403)
        changed = client.post(url, data, HTTP_X_CSRFTOKEN=login.data['csrfToken'])
        self.assertEqual(changed.status_code, 200, changed.data)
        self.assertEqual(client.get('/api/v1/auth/session/').data['user']['id'], self.admin.pk)
        self.assertEqual(client.get('/api/v1/usuarios/').status_code, 200)

    def test_password_changes_cannot_bypass_dedicated_validation(self):
        url = f'/api/v1/usuarios/{self.reception.pk}/'
        self.assertEqual(self.client.patch(url, {'password':'unvalidated'}, format='json').status_code, 400)
        self.assertEqual(self.client.post(url+'cambiar-contrasena/', {'new_password':'12345678','password_confirmation':'12345678'}, format='json').status_code, 400)
        self.assertEqual(self.client.post(url+'cambiar-contrasena/', {'new_password':'Changed!Indigo76#','password_confirmation':'mismatch'}, format='json').status_code, 400)

    def test_delete_is_not_exposed(self):
        self.assertEqual(self.client.delete(f'/api/v1/usuarios/{self.doctor.pk}/').status_code, 405)
        self.assertTrue(User.objects.filter(pk=self.doctor.pk).exists())
