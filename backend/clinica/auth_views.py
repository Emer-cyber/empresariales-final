from django.contrib.auth import authenticate, login, logout
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView

from .permissions import user_role


def session_data(user):
    return {"id": user.pk, "username": user.username,
            "name": user.get_full_name() or user.username, "role": user_role(user)}


class LoginThrottle(AnonRateThrottle):
    rate = "20/min"


@method_decorator(ensure_csrf_cookie, name="dispatch")
class SessionView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({"user": session_data(request.user) if request.user.is_authenticated else None,
                         "csrfToken": get_token(request)})


@method_decorator(csrf_protect, name="dispatch")
class LoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [LoginThrottle]

    def post(self, request):
        user = authenticate(request, username=request.data.get("username", ""),
                            password=request.data.get("password", ""))
        if user is None or user_role(user) is None:
            return Response({"error": "Usuario o contraseña incorrectos."}, status=400)
        login(request, user)
        return Response({"user": session_data(user), "csrfToken": get_token(request)})


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        logout(request)
        return Response({"mensaje": "Sesión cerrada correctamente."})
