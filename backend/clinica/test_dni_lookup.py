"""DNI access control, local-first behavior and untrusted provider responses."""
import io
import json
import os
from unittest import skipUnless
from unittest.mock import MagicMock, patch
from urllib.error import HTTPError, URLError

from django.contrib.auth.models import Group, User
from django.core.cache import cache
from django.test import override_settings
from rest_framework.test import APITestCase, APIClient

from .models import Paciente


@override_settings(DNI_API_TOKEN="test-only-token", DNI_API_URL="https://provider.invalid/dni/{dni}")
class DniLookupTests(APITestCase):
    url = "/api/v1/pacientes/consultar-dni/"

    @classmethod
    def setUpTestData(cls):
        cls.admin = User.objects.create_superuser("dniadmin", password="DniAdmin!Test42")
        cls.reception = User.objects.create_user("dnidesk")
        cls.reception.groups.add(Group.objects.create(name="Recepcion"))
        cls.pharmacy = User.objects.create_user("dnipharmacy")
        cls.pharmacy.groups.add(Group.objects.create(name="Farmacia"))
        cls.doctor = User.objects.create_user("dnidoctor")
        # A physician profile is created by the shared user-management tests; here
        # no assigned role must also be denied rather than inheriting access.
        cls.patient = Paciente.objects.create(dni="00000001", nombres="Paciente", apellidos="Ficticio",
            fecha_nacimiento="2000-01-01", telefono="999999999")

    def setUp(self):
        cache.clear()
        self.client.force_authenticate(self.admin)

    def provider_response(self, payload):
        response = MagicMock()
        response.__enter__.return_value.read.return_value = json.dumps(payload).encode()
        opener = MagicMock()
        opener.open.return_value = response
        return opener

    @patch("clinica.dni_lookup.build_opener")
    def test_only_administrator_and_reception_can_lookup(self, opener):
        from .models import Especialidad, PerfilMedico
        specialty = Especialidad.objects.create(nombre="Prueba DNI")
        PerfilMedico.objects.create(user=self.doctor, especialidad=specialty, numero_colegiatura="DNI-TEST", telefono="999999999")
        for actor in (None, self.doctor, self.pharmacy):
            self.client.force_authenticate(actor)
            self.assertEqual(self.client.post(self.url, {"dni":"00000002"}, format="json").status_code, 403)
        opener.assert_not_called()
        self.client.force_authenticate(self.reception)
        self.assertEqual(self.client.post(self.url, {"dni":"00000001"}, format="json").status_code, 200)

    @patch("clinica.dni_lookup.build_opener")
    @override_settings(DNI_API_TOKEN="")
    def test_existing_patient_never_needs_provider_and_is_not_created_again(self, opener):
        response = self.client.post(self.url, {"dni":"00000001"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["origen"], "medisync")
        self.assertEqual(response.data["paciente"]["id"], self.patient.id)
        self.assertEqual(Paciente.objects.count(), 1)
        opener.assert_not_called()

    @patch("clinica.dni_lookup.build_opener")
    def test_invalid_documents_never_reach_provider(self, opener):
        for dni in ("123", "123456789", "１２３４５６７８", "abcdefgh", " 00000002", 12345678, None):
            cache.clear()
            self.assertEqual(self.client.post(self.url, {"dni":dni}, format="json").status_code, 400)
        opener.assert_not_called()

    @patch("clinica.dni_lookup.build_opener")
    def test_codart_result_maps_only_names_without_persisting(self, build):
        build.return_value = self.provider_response({"result":{"dni":"00000002", "first_name":"ANA MARÍA",
            "first_last_name":"PRUEBA", "second_last_name":"FICTICIA", "photo":"not-to-return", "address":"private"}})
        response = self.client.post(self.url, {"dni":"00000002"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, {"dni":"00000002", "nombres":"ANA MARÍA", "apellidos":"PRUEBA FICTICIA", "origen":"codart"})
        self.assertEqual(Paciente.objects.count(), 1)
        request = build.return_value.open.call_args.args[0]
        self.assertEqual(request.full_url, "https://provider.invalid/dni/00000002")
        self.assertEqual(request.get_header("Authorization"), "Bearer test-only-token")
        self.assertEqual(build.return_value.open.call_args.kwargs["timeout"], 5)

    @patch("clinica.dni_lookup.build_opener")
    def test_alternate_spanish_contract_is_supported(self, build):
        build.return_value = self.provider_response({"data":{"nombres":"ANA", "apellidoPaterno":"PRUEBA", "apellidoMaterno":"FICTICIA"}})
        self.assertEqual(self.client.post(self.url, {"dni":"00000002"}, format="json").data["apellidos"], "PRUEBA FICTICIA")

    @patch("clinica.dni_lookup.build_opener")
    def test_unavailable_credentials_allow_manual_registration(self, build):
        with override_settings(DNI_API_TOKEN=""):
            self.assertEqual(self.client.post(self.url, {"dni":"00000002"}, format="json").status_code, 503)
        build.assert_not_called()
        response = self.client.post("/api/v1/pacientes/", {"dni":"00000002", "nombres":"Manual", "apellidos":"Prueba",
            "fecha_nacimiento":"2000-01-01", "telefono":"999999999", "genero":"M", "grupo_sanguineo":"O+"}, format="json")
        self.assertEqual(response.status_code, 201)

    @patch("clinica.dni_lookup.build_opener")
    def test_provider_http_errors_are_sanitized(self, build):
        for status, expected in ((404,404),(422,404),(401,503),(403,503),(429,503),(500,503),(302,503)):
            cache.clear()
            build.return_value.open.side_effect = HTTPError("https://secret.invalid",status,"token-private",{},io.BytesIO(b"sensitive response"))
            response = self.client.post(self.url, {"dni":"00000002"}, format="json")
            self.assertEqual(response.status_code, expected)
            self.assertNotIn("sensitive", str(response.data))
            self.assertNotIn("token-private", str(response.data))

    @patch("clinica.dni_lookup.build_opener")
    def test_timeouts_and_connection_failure(self, build):
        for failure, expected in ((TimeoutError(),504),(URLError(TimeoutError()),504),(URLError("private failure"),503),(ConnectionResetError(),503)):
            build.return_value.open.side_effect = failure
            self.assertEqual(self.client.post(self.url, {"dni":"00000002"}, format="json").status_code, expected)

    @patch("clinica.dni_lookup.build_opener")
    def test_incomplete_or_mismatched_person_is_never_autofilled(self, build):
        for payload, expected in (([],502),({},404),({"success":False,"result":{"first_name":"ANA","first_last_name":"PRUEBA"}},404),({"result":{"first_name":"ANA"}},502),
            ({"result":{"dni":"00000003","first_name":"ANA","first_last_name":"PRUEBA"}},502),
            ({"result":{"first_name":"A"*101,"first_last_name":"PRUEBA"}},502)):
            build.return_value = self.provider_response(payload)
            self.assertEqual(self.client.post(self.url, {"dni":"00000002"}, format="json").status_code, expected)
        self.assertEqual(Paciente.objects.count(), 1)

    @patch("clinica.dni_lookup.build_opener")
    def test_invalid_json_and_oversized_response(self, build):
        for raw in (b"<html>provider error</html>", b"x"*65537):
            build.return_value = self.provider_response({})
            build.return_value.open.return_value.__enter__.return_value.read.return_value = raw
            self.assertEqual(self.client.post(self.url, {"dni":"00000002"}, format="json").status_code, 502)

    def test_endpoint_requires_csrf_for_session_writes(self):
        client = APIClient(enforce_csrf_checks=True)
        client.force_login(self.admin)
        self.assertEqual(client.post(self.url, {"dni":"00000001"}, format="json").status_code, 403)
        self.assertEqual(self.client.get(self.url).status_code, 405)

    def test_lookup_rate_limit_is_per_user(self):
        for _ in range(10):
            self.assertEqual(self.client.post(self.url, {"dni":"00000001"}, format="json").status_code, 200)
        self.assertEqual(self.client.post(self.url, {"dni":"00000001"}, format="json").status_code, 429)
        self.client.force_authenticate(self.reception)
        self.assertEqual(self.client.post(self.url, {"dni":"00000001"}, format="json").status_code, 200)


@skipUnless(os.environ.get("POSTMAN_DNI_SIM_URL"), "Run the local Postman DNI simulation first.")
class DniHttpSimulationTests(APITestCase):
    """Real Django -> urllib -> Postman HTTP; never queries a real person's DNI."""
    def test_real_http_provider_contract_and_failures(self):
        cache.clear()
        self.client.force_authenticate(User.objects.create_superuser("simadmin"))
        endpoint = os.environ["POSTMAN_DNI_SIM_URL"].rstrip("/") + "/api/v1/consultas/reniec/dni/{dni}"
        with override_settings(DEBUG=True, DNI_API_URL=endpoint, DNI_API_TOKEN="simulation-token", DNI_API_TIMEOUT=1):
            for dni, expected in (("00000001",200),("00000002",404),("00000003",503),
                ("00000004",503),("00000005",503),("00000006",502),("00000007",504)):
                response = self.client.post("/api/v1/pacientes/consultar-dni/", {"dni":dni}, format="json")
                self.assertEqual(response.status_code, expected, (dni, response.data))
                if expected == 200:
                    self.assertEqual(response.data["nombres"], "PACIENTE")
                    self.assertEqual(response.data["apellidos"], "DEMOSTRACIÓN FICTICIA")
        self.assertEqual(Paciente.objects.count(), 0)
