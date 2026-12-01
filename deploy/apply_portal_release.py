"""Apply a reviewed MediSync archive without replacing the production database.

Usage (on Alwaysdata): python apply_portal_release.py ARCHIVE EXPECTED_SHA256
The archive contains only MediSync code and compiled frontend assets.
Restart only the MediSync site in the Alwaysdata panel after success.
"""
import hashlib
import json
from pathlib import Path
import shutil
import sqlite3
import subprocess
import sys
import tarfile
from datetime import datetime, timezone


def main():
    archive, expected = Path(sys.argv[1]).resolve(), sys.argv[2]
    with archive.open('rb') as package:
        actual = hashlib.file_digest(package, 'sha256').hexdigest()
    if len(expected) != 64 or actual != expected:
        raise ValueError('La suma SHA256 no coincide; publicación cancelada.')
    home = Path.home().resolve()
    app = home / 'medisync'
    private = home / '.config/medisync/production.json'
    database = home / 'var/medisync/db.sqlite3'
    python = home / 'medisync-venv/bin/python'
    if not all(p.exists() for p in (app, private, database, python)):
        raise ValueError('No se encontró la instalación existente de MediSync.')
    with tarfile.open(archive, 'r:gz') as release:
        members = release.getmembers()
        for member in members:
            destination = (home / member.name).resolve()
            if not destination.is_relative_to(app.resolve()) or not member.isfile():
                raise ValueError('El paquete contiene una ruta no autorizada.')
            if destination.suffix == '.sqlite3' or 'media' in destination.relative_to(app).parts:
                raise ValueError('El paquete no debe contener bases de datos ni imágenes subidas.')
        index_name = 'medisync/frontend/dist/index.html'
        if index_name not in [m.name for m in members]:
            raise ValueError('El paquete no incluye el índice del frontend.')
        # Add the image decoder before installing code that imports ImageField.
        subprocess.run([str(python), '-m', 'pip', 'install', 'Pillow==12.3.0'], check=True)
        backup = home / 'var/medisync/backups' / (datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%S') + '-portal')
        backup.mkdir(mode=0o700, parents=True, exist_ok=False)
        with sqlite3.connect(f'file:{database}?mode=ro', uri=True) as source:
            with sqlite3.connect(backup / 'db.sqlite3') as target:
                source.backup(target)
        shutil.copy2(private, backup / 'production.json')
        for member in members:
            current = home / member.name
            if current.is_file():
                target = backup / member.name
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(current, target)
        media = home / 'var/medisync/media'
        media.mkdir(mode=0o700, parents=True, exist_ok=True)
        config = json.loads(private.read_text(encoding='utf-8'))
        config['MEDISYNC_MEDIA_ROOT'] = str(media)
        config_temp = private.with_suffix('.portal-tmp')
        config_temp.write_text(json.dumps(config, indent=2), encoding='utf-8')
        config_temp.chmod(0o600)
        config_temp.replace(private)
        release.extractall(home, members=[m for m in members if m.name != index_name], filter='data')
        subprocess.run([str(python), str(app / 'deploy/manage.py'), 'migrate', '--noinput'], check=True)
        subprocess.run([str(python), str(app / 'deploy/manage.py'), 'check'], check=True)
        # Retain old bundles for already-open browser tabs; publish the new index last.
        index = app / 'frontend/dist/index.html'
        temporary_index = index.with_suffix('.portal-tmp')
        temporary_index.write_bytes(release.extractfile(index_name).read())
        temporary_index.replace(index)
    print('Publicación aplicada. Respaldo privado:', backup.name)
    print('Reinicie únicamente el sitio MediSync en el panel de Alwaysdata.')


if __name__ == '__main__':
    main()
