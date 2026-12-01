from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .auth_views import SessionView, LoginView, LogoutView
from .user_management import AdminUserViewSet
from .public_booking import PublicProfessionals, PublicSlots, PublicRequest, ReceptionInbox, ResolveRequest, PublicDniLookup
from .views import (
    EspecialidadViewSet,
    PerfilMedicoViewSet,
    PacienteViewSet,
    CitaMedicaViewSet,
    MedicamentoViewSet,
    RecetaMedicaViewSet,
    DashboardStatsAPIView,
)

router = DefaultRouter()
router.register(r"especialidades", EspecialidadViewSet, basename="especialidad")
router.register(r"medicos", PerfilMedicoViewSet, basename="medico")
router.register(r"pacientes", PacienteViewSet, basename="paciente")
router.register(r"citas", CitaMedicaViewSet, basename="cita")
router.register(r"medicamentos", MedicamentoViewSet, basename="medicamento")
router.register(r"recetas", RecetaMedicaViewSet, basename="receta")
router.register(r"usuarios", AdminUserViewSet, basename="usuario")

urlpatterns = [
    path('publico/consultar-dni/', PublicDniLookup.as_view()),
    path('publico/profesionales/', PublicProfessionals.as_view()),
    path('publico/turnos/', PublicSlots.as_view()),
    path('publico/solicitudes/', PublicRequest.as_view()),
    path('solicitudes-web/', ReceptionInbox.as_view()),
    path('solicitudes-web/<int:pk>/resolver/', ResolveRequest.as_view()),
    path("auth/session/", SessionView.as_view()),
    path("auth/login/", LoginView.as_view()),
    path("auth/logout/", LogoutView.as_view()),
    path("dashboard/stats/", DashboardStatsAPIView.as_view(), name="dashboard-stats"),
    path("", include(router.urls)),
]
