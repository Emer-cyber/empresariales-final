"""Alwaysdata WSGI entry point with private configuration outside the repository."""
import json
import os
from pathlib import Path
import sys

project_root = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(project_root / "backend"))

config_path = Path(os.environ.get(
    "MEDISYNC_CONFIG_FILE", str(Path.home() / ".config" / "medisync" / "production.json")
))
with config_path.open(encoding="utf-8") as config_file:
    config = json.load(config_file)
for name, value in config.items():
    os.environ.setdefault(name, str(value))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "medisync_backend.settings")

from django.core.wsgi import get_wsgi_application

application = get_wsgi_application()
