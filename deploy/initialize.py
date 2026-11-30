"""Initialize a private academic demo on Alwaysdata without publishing secrets."""
import json
import os
from pathlib import Path
import secrets
import sys


def main():
    home = Path.home()
    project = Path(__file__).resolve().parent.parent
    config_dir = home / ".config" / "medisync"
    data_dir = home / "var" / "medisync"
    config_dir.mkdir(mode=0o700, parents=True, exist_ok=True)
    data_dir.mkdir(mode=0o700, parents=True, exist_ok=True)
    config_file = config_dir / "production.json"
    if not config_file.exists():
        config = {
            "DJANGO_DEBUG": "false",
            "DJANGO_SECRET_KEY": secrets.token_urlsafe(64),
            "DJANGO_ALLOWED_HOSTS": "emerson.alwaysdata.net",
            "DJANGO_CSRF_TRUSTED_ORIGINS": "https://emerson.alwaysdata.net",
            "DJANGO_CORS_ALLOWED_ORIGINS": "https://emerson.alwaysdata.net",
            "DJANGO_SCRIPT_NAME": "/medisync",
            "DJANGO_TRUST_PROXY": "true",
            "MEDISYNC_SERVE_FRONTEND": "true",
            "MEDISYNC_DB_PATH": str(data_dir / "db.sqlite3"),
            "MEDISYNC_STATIC_ROOT": str(project / "backend" / "staticfiles"),
        }
        with config_file.open("x", encoding="utf-8") as target:
            os.chmod(config_file, 0o600)
            json.dump(config, target, indent=2)
    else:
        config = json.loads(config_file.read_text(encoding="utf-8"))
    new_database = not Path(config["MEDISYNC_DB_PATH"]).exists()
    os.environ["MEDISYNC_CONFIG_FILE"] = str(config_file)
    from alwaysdata_wsgi import application  # noqa: F401
    from django.core.management import call_command
    call_command("migrate", interactive=False)
    call_command("collectstatic", interactive=False, verbosity=0)
    if new_database:
        call_command("seed_data")
        from django.contrib.auth import get_user_model
        from clinica.permissions import user_role
        credentials = [
            "MediSync - Accesos privados de demostración",
            "URL: https://emerson.alwaysdata.net/medisync/",
            "Compartir solo con el equipo. Datos de pacientes ficticios.",
            "Estas contraseñas son del alojamiento, distintas de la demostración local.",
            "",
        ]
        for user in get_user_model().objects.filter(is_active=True).order_by("username"):
            if not user_role(user):
                continue
            password = secrets.token_urlsafe(14)
            user.set_password(password)
            user.save(update_fields=["password"])
            credentials += [f"Rol: {user_role(user)}", f"Usuario: {user.username}",
                            f"Contraseña: {password}", ""]
        access_file = config_dir / "accesos.txt"
        with access_file.open("x", encoding="utf-8") as target:
            os.chmod(access_file, 0o600)
            target.write("\n".join(credentials))
        print("Demo initialized; private account access file created.")
    else:
        print("Existing data and passwords preserved.")
    call_command("check")


if __name__ == "__main__":
    main()
