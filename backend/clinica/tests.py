from django.test import TestCase
from django.contrib.auth.models import User
from rest_framework.test import APITestCase
from rest_framework import status
from datetime import date, time, timedelta
from django.utils import timezone
from clinica.models import (
    Especialidad,
    PerfilMedico,
    Paciente,
    CitaMedica,
    Medicamento,
    ConsultaHistorial,
    RecetaMedica,
)


class MediSyncAPITests(APITestCase):
    def setUp(self):
        self.client.force_authenticate(User.objects.create_superuser(username="api.admin", password="test12345"))
        # Configurar datos base para tests
        self.especialidad = Especialidad.objects.create(
            nombre="Oftalmología",
            descripcion="Cuidado de la visión",
            icono="Eye"
        )
        self.user_doc = User.objects.create_user(
            username="doc.test",
            password="password123",
            first_name="Ricardo",
            last_name="Palma"
        )
        self.medico = PerfilMedico.objects.create(
            user=self.user_doc,
            especialidad=self.especialidad,
            numero_colegiatura="CMP-99999",
            telefono="987654321",
            horario_inicio=time(8, 0),
            horario_fin=time(14, 0),
            dias_atencion="Todos los días",
            duracion_cita_minutos=30
        )
        self.paciente = Paciente.objects.create(
            dni="12345678",
            nombres="Carlos",
            apellidos="Santillán",
            fecha_nacimiento=date(1990, 5, 20),
            genero="M",
            telefono="912345678",
            grupo_sanguineo="O+"
        )
        self.medicamento = Medicamento.objects.create(
            codigo="TEST-001",
            nombre_generico="Colirio Oftálmico",
            presentacion="Gotero 15ml",
            stock_disponible=50
        )

    def test_get_especialidades(self):
        """Valida que GET /api/v1/especialidades/ retorne 200 OK y la lista correspondiente."""
        response = self.client.get("/api/v1/especialidades/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(response.data), 1)

    def test_crear_cita_exitosa(self):
        """Valida que POST /api/v1/citas/ cree la cita con estado 201 Created."""
        payload = {
            "paciente": self.paciente.id,
            "medico": self.medico.id,
            "fecha": str((timezone.localdate() + timedelta(days=7))),
            "hora": "10:00:00",
            "motivo_consulta": "Revisión rutinaria de agudeza visual."
        }
        response = self.client.post("/api/v1/citas/", payload)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["estado"], "PENDIENTE")

    def test_impedir_cita_duplicada_horario(self):
        """
        Valida que el backend impida con 400 Bad Request que un médico tenga
        dos citas en la misma fecha y hora.
        """
        fecha_test = str((timezone.localdate() + timedelta(days=7)))
        hora_test = "11:00:00"

        # Primera cita
        CitaMedica.objects.create(
            paciente=self.paciente,
            medico=self.medico,
            fecha=fecha_test,
            hora=hora_test,
            motivo_consulta="Primera reserva"
        )

        # Intento de segunda cita en el mismo horario
        payload = {
            "paciente": self.paciente.id,
            "medico": self.medico.id,
            "fecha": fecha_test,
            "hora": hora_test,
            "motivo_consulta": "Intento de solapamiento"
        }
        response = self.client.post("/api/v1/citas/", payload)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        # Verifica que la validación unique_together o validate() devuelva el error
        tiene_error = "hora" in response.data or "non_field_errors" in response.data
        self.assertTrue(tiene_error)

    def test_cambiar_estado_cita(self):
        """Valida la acción personalizada /citas/{id}/cambiar-estado/."""
        cita = CitaMedica.objects.create(
            paciente=self.paciente,
            medico=self.medico,
            fecha=str((timezone.localdate() + timedelta(days=7))),
            hora="12:00:00",
            motivo_consulta="Cita para confirmar"
        )
        response = self.client.post(
            f"/api/v1/citas/{cita.id}/cambiar-estado/",
            {"estado": "CONFIRMADA"}
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        cita.refresh_from_db()
        self.assertEqual(cita.estado, "CONFIRMADA")

    def test_registrar_atencion_con_receta(self):
        """
        Valida la transacción de registro de atención y prescripción de receta
        vía /citas/{id}/registrar-atencion/ retornando 201 Created.
        """
        cita = CitaMedica.objects.create(
            paciente=self.paciente,
            medico=self.medico,
            fecha=str((timezone.localdate() + timedelta(days=7))),
            hora="12:30:00",
            estado="CONFIRMADA",
            motivo_consulta="Cita para atender"
        )
        payload = {
            "diagnostico": "Astigmatismo miópico simple",
            "sintomas_encontrados": "Visión borrosa lejana",
            "plan_tratamiento": "Uso de lentes correctores y lubricante ocular.",
            "indicaciones_receta": "Aplicar 1 gota cada 8 horas.",
            "medicamentos": [
                {
                    "medicamento_id": self.medicamento.id,
                    "dosis": "1 gota",
                    "frecuencia": "Cada 8 horas",
                    "duracion_dias": 30,
                    "instrucciones_especificas": "En ambos ojos"
                }
            ]
        }
        response = self.client.post(f"/api/v1/citas/{cita.id}/registrar-atencion/", payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        cita.refresh_from_db()
        self.assertEqual(cita.estado, "ATENDIDA")
        self.assertTrue(hasattr(cita, "historial_consulta"))
        self.assertEqual(cita.historial_consulta.receta.detalles.count(), 1)

    def test_turnos_disponibles_endpoint(self):
        """Valida que /medicos/{id}/turnos-disponibles/?fecha=YYYY-MM-DD retorne bloques horarios."""
        response = self.client.get(f"/api/v1/medicos/{self.medico.id}/turnos-disponibles/?fecha={str((timezone.localdate() + timedelta(days=7)))}")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("turnos", response.data)
        self.assertGreater(len(response.data["turnos"]), 0)

    def test_dashboard_stats(self):
        """Valida el endpoint de estadísticas del dashboard."""
        response = self.client.get("/api/v1/dashboard/stats/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("metricas", response.data)
