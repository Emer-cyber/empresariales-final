from rest_framework.permissions import BasePermission, SAFE_METHODS


def user_role(user):
    if user.is_superuser:
        return "ADMIN"
    # An explicit role wins over a retained medical profile. Historical records
    # must keep their physician reference when that person's account changes role.
    groups = {group.name for group in user.groups.all()}
    if "Farmacia" in groups:
        return "FARMACIA"
    if "Recepcion" in groups:
        return "RECEPCION"
    if hasattr(user, "perfil_medico"):
        return "MEDICO"
    return None


class ClinicalPermission(BasePermission):
    """Los permisos se aplican en Django, también fuera del cliente React."""
    def has_permission(self, request, view):
        if not request.user.is_authenticated or not request.user.is_active:
            return False
        role = user_role(request.user)
        if role == "ADMIN":
            return True
        resource = getattr(view, "basename", "dashboard")
        action = getattr(view, "action", None)
        if resource == "medicamento":
            return role == "FARMACIA" or (role == "MEDICO" and request.method in SAFE_METHODS)
        if role == "FARMACIA" or role is None:
            return False
        if resource in ("especialidad", "medico", "receta"):
            return request.method in SAFE_METHODS
        if resource == "paciente":
            return request.method in SAFE_METHODS or role == "RECEPCION"
        if resource == "cita":
            if action == "registrar_atencion":
                return role == "MEDICO"
            if role == "MEDICO":
                return request.method in SAFE_METHODS or action == "cambiar_estado"
            return role == "RECEPCION"
        return request.method in SAFE_METHODS
