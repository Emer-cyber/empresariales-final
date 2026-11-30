"""Account administration, available only to active superusers."""
from django.contrib.auth import get_user_model, update_session_auth_hash
from django.contrib.auth.models import Group
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError, transaction
from django.middleware.csrf import get_token
from rest_framework import filters, mixins, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import BasePermission
from rest_framework.response import Response

from .models import PerfilMedico
from .permissions import user_role

User = get_user_model()
ROLES = ("ADMIN", "RECEPCION", "MEDICO", "FARMACIA")
ROLE_GROUPS = {"RECEPCION": "Recepcion", "MEDICO": "Medico", "FARMACIA": "Farmacia"}
MEDICAL_FIELDS = ("especialidad", "numero_colegiatura", "telefono", "dias_atencion",
                  "horario_inicio", "horario_fin", "duracion_cita_minutos", "biografia")


class IsClinicalAdministrator(BasePermission):
    message = "Solo el administrador puede gestionar usuarios."

    def has_permission(self, request, view):
        return bool(request.user.is_authenticated and request.user.is_active and request.user.is_superuser)


class MedicalAccountSerializer(serializers.ModelSerializer):
    especialidad_nombre = serializers.CharField(source="especialidad.nombre", read_only=True)

    class Meta:
        model = PerfilMedico
        fields = ["id", "especialidad_nombre", *MEDICAL_FIELDS]
        extra_kwargs = {field: {"required": False} for field in MEDICAL_FIELDS}
        # The parent validates uniqueness against the existing physician, including
        # nested updates, so keeping the same CMP does not trigger a false conflict.
        extra_kwargs["numero_colegiatura"]["validators"] = []


class UserRoleField(serializers.ChoiceField):
    def get_attribute(self, instance):
        return user_role(instance)


class ManagedUserSerializer(serializers.ModelSerializer):
    role = UserRoleField(choices=ROLES)
    name = serializers.SerializerMethodField()
    medico = MedicalAccountSerializer(required=False)
    password = serializers.CharField(write_only=True, required=False, trim_whitespace=False, max_length=128)
    password_confirmation = serializers.CharField(write_only=True, required=False, trim_whitespace=False, max_length=128)

    class Meta:
        model = User
        fields = ["id", "username", "first_name", "last_name", "name", "email", "role",
                  "is_active", "last_login", "date_joined", "medico", "password", "password_confirmation"]
        read_only_fields = ["id", "last_login", "date_joined"]

    def get_name(self, user):
        return user.get_full_name() or user.username

    def to_representation(self, user):
        # role and medico are explicit API fields, not writable User attributes.
        data = super().to_representation(user)
        data["role"] = user_role(user)
        profile = getattr(user, "perfil_medico", None)
        data["medico"] = MedicalAccountSerializer(profile).data if profile else None
        return data

    def validate(self, attrs):
        instance = self.instance
        role = attrs.get("role", user_role(instance) if instance else None)
        active = attrs.get("is_active", instance.is_active if instance else True)
        actor = self.context["request"].user
        if instance and instance.pk == actor.pk and (role != "ADMIN" or not active):
            raise ValidationError("No puedes quitarte el rol de administrador ni desactivar tu propia cuenta.")
        if instance and ("password" in attrs or "password_confirmation" in attrs):
            raise ValidationError({"password": "Utiliza la opción Cambiar contraseña."})
        if not instance:
            password = attrs.get("password")
            if not password:
                raise ValidationError({"password": "Ingresa una contraseña para la nueva cuenta."})
            if password != attrs.get("password_confirmation"):
                raise ValidationError({"password_confirmation": "Las contraseñas no coinciden."})
            candidate = User(**{k: attrs.get(k, "") for k in ("username", "first_name", "last_name", "email")})
            try:
                validate_password(password, candidate)
            except DjangoValidationError as error:
                raise ValidationError({"password": error.messages})
        if role == "MEDICO":
            profile = getattr(instance, "perfil_medico", None) if instance else None
            supplied = attrs.get("medico", {})
            effective = {key: getattr(profile, key) for key in MEDICAL_FIELDS} if profile else {
                "dias_atencion": "Lunes a Viernes", "horario_inicio": "08:00", "horario_fin": "16:00",
                "duracion_cita_minutos": 30, "biografia": "",
            }
            effective.update(supplied)
            missing = [key for key in ("especialidad", "numero_colegiatura", "telefono") if not effective.get(key)]
            if missing:
                raise ValidationError({"medico": "Completa especialidad, colegiatura y teléfono del médico."})
            duplicate = PerfilMedico.objects.filter(numero_colegiatura=effective["numero_colegiatura"])
            if profile:
                duplicate = duplicate.exclude(pk=profile.pk)
            if duplicate.exists():
                raise ValidationError({"medico": "La colegiatura ya pertenece a otro médico."})
            # Convert defaults to time objects through DRF before comparing times.
            for key in ("horario_inicio", "horario_fin"):
                if isinstance(effective[key], str):
                    effective[key] = serializers.TimeField().run_validation(effective[key])
            if effective["horario_inicio"] >= effective["horario_fin"]:
                raise ValidationError({"medico": "El horario final debe ser posterior al horario inicial."})
            if not 1 <= effective["duracion_cita_minutos"] <= 240:
                raise ValidationError({"medico": "La duración de la cita debe estar entre 1 y 240 minutos."})
            if effective["dias_atencion"] not in ("Lunes a Viernes", "Lunes a Sábado", "Todos los días"):
                raise ValidationError({"medico": "Selecciona uno de los días de atención disponibles."})
            specialty = effective["especialidad"]
            if not specialty.activa and (not profile or profile.especialidad_id != specialty.pk):
                raise ValidationError({"medico": "Selecciona una especialidad activa."})
            attrs["medico"] = effective
        elif "medico" in attrs:
            raise ValidationError({"medico": "Los datos médicos solo se editan para el rol Médico."})
        return attrs

    def _save(self, user, validated_data):
        role = validated_data.pop("role", user_role(user) if user.pk else "RECEPCION")
        medical_data = validated_data.pop("medico", None)
        password = validated_data.pop("password", None)
        validated_data.pop("password_confirmation", None)
        for key, value in validated_data.items():
            setattr(user, key, value)
        user.is_superuser = role == "ADMIN"
        user.is_staff = role == "ADMIN"
        if password:
            user.set_password(password)
        try:
            with transaction.atomic():
                user.save()
                managed = Group.objects.filter(name__in=ROLE_GROUPS.values())
                user.groups.remove(*managed)
                if role in ROLE_GROUPS:
                    group, _ = Group.objects.get_or_create(name=ROLE_GROUPS[role])
                    user.groups.add(group)
                if role == "MEDICO":
                    PerfilMedico.objects.update_or_create(user=user, defaults={**medical_data, "activo": user.is_active})
                else:
                    # Keep the medical profile for existing appointments and histories.
                    PerfilMedico.objects.filter(user=user).update(activo=False)
                # Clear relation caches after changes to groups and a OneToOne profile.
                user._prefetched_objects_cache = {}
                user._state.fields_cache.pop("perfil_medico", None)
        except IntegrityError:
            raise ValidationError("El usuario o la colegiatura ya están registrados. Revisa los datos.")
        return user

    def create(self, validated_data):
        return self._save(User(), validated_data)

    def update(self, instance, validated_data):
        return self._save(instance, validated_data)


class UserPasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(required=False, write_only=True, trim_whitespace=False, max_length=128)
    new_password = serializers.CharField(write_only=True, trim_whitespace=False, max_length=128)
    password_confirmation = serializers.CharField(write_only=True, trim_whitespace=False, max_length=128)

    def validate(self, attrs):
        target = self.context["target"]
        actor = self.context["request"].user
        if actor.pk == target.pk and not actor.check_password(attrs.get("current_password", "")):
            raise ValidationError({"current_password": "La contraseña actual no es correcta."})
        if attrs["new_password"] != attrs["password_confirmation"]:
            raise ValidationError({"password_confirmation": "Las contraseñas no coinciden."})
        try:
            validate_password(attrs["new_password"], target)
        except DjangoValidationError as error:
            raise ValidationError({"new_password": error.messages})
        return attrs


class UserPagination(PageNumberPagination):
    page_size = 10


class AdminUserViewSet(mixins.ListModelMixin, mixins.CreateModelMixin,
                       mixins.RetrieveModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    """No destructive delete: disable accounts while preserving clinical records."""
    permission_classes = [IsClinicalAdministrator]
    serializer_class = ManagedUserSerializer
    pagination_class = UserPagination
    filter_backends = [filters.SearchFilter]
    search_fields = ["username", "first_name", "last_name", "email"]
    queryset = User.objects.select_related("perfil_medico__especialidad").prefetch_related("groups").order_by("username")

    def get_queryset(self):
        users = super().get_queryset()
        role = self.request.query_params.get("role")
        if role and role not in ROLES:
            raise ValidationError({"role": "Rol no válido."})
        if role == "ADMIN":
            users = users.filter(is_superuser=True)
        elif role == "MEDICO":
            users = users.filter(is_superuser=False, perfil_medico__isnull=False).exclude(groups__name__in=["Recepcion", "Farmacia"])
        elif role in ROLE_GROUPS:
            users = users.filter(is_superuser=False, groups__name=ROLE_GROUPS[role])
            if role == "RECEPCION":
                users = users.exclude(groups__name="Farmacia")
        active = self.request.query_params.get("is_active")
        if active in ("true", "false"):
            users = users.filter(is_active=active == "true")
        return users.distinct()

    @action(detail=True, methods=["post"], url_path="cambiar-contrasena")
    def cambiar_contrasena(self, request, pk=None):
        user = self.get_object()
        serializer = UserPasswordSerializer(data=request.data, context={"request": request, "target": user})
        serializer.is_valid(raise_exception=True)
        user.set_password(serializer.validated_data["new_password"])
        user.save(update_fields=["password"])
        if user.pk == request.user.pk:
            update_session_auth_hash(request._request, user)
        return Response({"mensaje": "Contraseña actualizada correctamente.", "csrfToken": get_token(request)})
