import os
from unittest import skipUnless
from unittest.mock import patch
from django.core.cache import cache
from django.test import override_settings
from rest_framework.test import APITestCase, APIClient
from .models import Paciente, SolicitudCita
from .dni_lookup import DniLookupError


class PublicDniTests(APITestCase):
    url = '/api/v1/publico/consultar-dni/'

    def setUp(self):
        cache.clear()

    @patch('clinica.public_booking.lookup_dni')
    def test_local_first_only_returns_identity_without_exposing_record(self, provider):
        Paciente.objects.create(dni='00000001', nombres='Ana', apellidos='De Prueba', fecha_nacimiento='1990-01-01',
            telefono='999999999', email='private@example.invalid', direccion='Privada', alergias='Dato clínico', grupo_sanguineo='AB+')
        result = self.client.post(self.url, {'dni': '00000001'}, format='json')
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.data, {'dni': '00000001', 'nombres': 'ANA', 'apellidos': 'DE PRUEBA'})
        self.assertEqual(result['Cache-Control'], 'no-store')
        provider.assert_not_called()
        self.assertEqual(Paciente.objects.count(), 1)
        self.assertFalse(SolicitudCita.objects.exists())

    @patch('clinica.public_booking.lookup_dni')
    def test_external_response_is_projected_cached_and_not_persisted(self, provider):
        provider.return_value = {'dni': '00000002', 'nombres': 'Paciente', 'apellidos': 'Ficticio',
            'fecha_nacimiento': '2000-01-01', 'direccion': 'Privada', 'foto': 'private'}
        for _ in range(2):
            result = self.client.post(self.url, {'dni': '00000002'}, format='json')
            self.assertEqual(result.status_code, 200)
            self.assertEqual(result.data, {'dni': '00000002', 'nombres': 'PACIENTE', 'apellidos': 'FICTICIO'})
        provider.assert_called_once_with('00000002')
        self.assertFalse(Paciente.objects.exists())

    @patch('clinica.public_booking.lookup_dni')
    def test_database_is_rechecked_before_external_cache(self, provider):
        provider.return_value = {'nombres': 'Anterior', 'apellidos': 'Prueba'}
        self.client.post(self.url, {'dni': '00000003'}, format='json')
        patient = Paciente.objects.create(dni='00000003', nombres='Actualizado', apellidos='Local',
            fecha_nacimiento='1990-01-01', telefono='999999999')
        result = self.client.post(self.url, {'dni': '00000003'}, format='json')
        self.assertEqual(result.data['nombres'], 'ACTUALIZADO')
        patient.nombres = 'Nueva corrección'; patient.save()
        self.assertEqual(self.client.post(self.url, {'dni': '00000003'}, format='json').data['nombres'], 'NUEVA CORRECCIÓN')
        self.assertEqual(provider.call_count, 1)

    @patch('clinica.public_booking.lookup_dni')
    def test_invalid_documents_never_call_provider(self, provider):
        for dni in (None, 12345678, '123', '123456789', 'abcdefgh', '１２３４５６７８', ' 00000001'):
            cache.clear()
            self.assertEqual(self.client.post(self.url, {'dni': dni}, format='json').status_code, 400)
        provider.assert_not_called()

    @patch('clinica.public_booking.lookup_dni')
    def test_provider_failure_is_generic_and_does_not_save_or_leak(self, provider):
        for status, expected in ((404, 404), (502, 503), (503, 503), (504, 503)):
            cache.clear()
            provider.side_effect = DniLookupError('Internal provider detail', status, 'SECRET_DETAIL')
            response = self.client.post(self.url, {'dni': '00000002'}, format='json')
            self.assertEqual(response.status_code, expected)
            self.assertNotIn('SECRET', str(response.data))
            self.assertEqual(set(response.data), {'error'})
        self.assertFalse(Paciente.objects.exists())

    @patch('clinica.public_booking.lookup_dni')
    def test_csrf_is_required_without_a_session(self, provider):
        provider.return_value = {'nombres': 'Prueba', 'apellidos': 'CSRF'}
        client = APIClient(enforce_csrf_checks=True)
        self.assertEqual(client.post(self.url, {'dni': '00000001'}, format='json').status_code, 403)
        provider.assert_not_called()
        csrf = client.get('/api/v1/auth/session/').data['csrfToken']
        self.assertEqual(client.post(self.url, {'dni': '00000001'}, format='json', HTTP_X_CSRFTOKEN=csrf).status_code, 200)

    @patch('clinica.public_booking.lookup_dni')
    def test_rate_limit_also_applies_to_repeated_documents(self, provider):
        provider.return_value = {'nombres': 'Prueba', 'apellidos': 'Límite'}
        for _ in range(5):
            self.assertEqual(self.client.post(self.url, {'dni': '00000001'}, format='json').status_code, 200)
        self.assertEqual(self.client.post(self.url, {'dni': '00000001'}, format='json').status_code, 429)
        provider.assert_called_once()


@skipUnless(os.environ.get('POSTMAN_DNI_SIM_URL'), 'Requiere simulador HTTP local de Codart.')
class PublicDniHttpSimulationTests(APITestCase):
    def test_real_http_lookup_and_failures_without_exposing_provider_private_fields(self):
        endpoint = os.environ['POSTMAN_DNI_SIM_URL'].rstrip('/') + '/api/v1/consultas/reniec/dni/{dni}'
        with override_settings(DEBUG=True, DNI_API_TOKEN='simulation-token', DNI_API_URL=endpoint, DNI_API_TIMEOUT=1):
            for dni, expected in (('00000001', 200), ('00000002', 404), ('00000003', 503),
                                  ('00000004', 503), ('00000005', 503), ('00000006', 503), ('00000007', 503)):
                cache.clear()
                response = self.client.post('/api/v1/publico/consultar-dni/', {'dni': dni}, format='json')
                self.assertEqual(response.status_code, expected)
                if expected == 200:
                    self.assertEqual(response.data, {'dni': dni, 'nombres': 'PACIENTE', 'apellidos': 'DEMOSTRACIÓN FICTICIA'})
        self.assertFalse(Paciente.objects.exists())
