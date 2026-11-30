# MediSync en Alwaysdata

El despliegue usa Python WSGI y la compilación de React en el mismo origen.
El prefijo `/medisync/` permite conservar los sitios que ya existen en la cuenta.

## Compilación local

En PowerShell, desde `frontend`:

```powershell
$env:VITE_BASE_PATH = '/medisync/'
npm ci
npm run build
Remove-Item Env:VITE_BASE_PATH
```

Subir `backend/` sin `venv`, bases SQLite ni cachés, `frontend/dist/` y `deploy/`.
No se necesita instalar Node.js ni `node_modules` en el alojamiento.

## Configuración del servidor

Crear un virtualenv con Python 3.13 e instalar `backend/requirements.txt`.
Guardar las variables en `~/.config/medisync/production.json`, con permisos 600:

```json
{
  "DJANGO_DEBUG": "false",
  "DJANGO_SECRET_KEY": "GENERAR_UN_VALOR_ALEATORIO_EN_EL_SERVIDOR",
  "DJANGO_ALLOWED_HOSTS": "emerson.alwaysdata.net",
  "DJANGO_CSRF_TRUSTED_ORIGINS": "https://emerson.alwaysdata.net",
  "DJANGO_CORS_ALLOWED_ORIGINS": "https://emerson.alwaysdata.net",
  "DJANGO_SCRIPT_NAME": "/medisync",
  "DJANGO_TRUST_PROXY": "true",
  "MEDISYNC_SERVE_FRONTEND": "true",
  "MEDISYNC_DB_PATH": "/home/emerson/var/medisync/db.sqlite3",
  "MEDISYNC_STATIC_ROOT": "/home/emerson/medisync/backend/staticfiles"
}
```

La clave y la base de datos se conservan fuera de los directorios públicos. El
archivo de configuración no se sube a Git. La entrada WSGI carga las variables.
Para ejecutar comandos de gestión con esa configuración, utilizar el mismo
virtualenv del sitio:

```bash
/home/emerson/medisync-venv/bin/python /home/emerson/medisync/deploy/manage.py migrate
/home/emerson/medisync-venv/bin/python /home/emerson/medisync/deploy/manage.py collectstatic --noinput
```

Ejecutar `migrate`, `collectstatic --noinput` y, solo al crear una demostración
nueva, `seed_data`. La carga inicial crea cuentas de ejemplo conocidas. Antes
de publicar, asignar contraseñas propias a las cuentas del equipo y conservarlas
fuera del repositorio. No importar datos reales de pacientes.

En Web > Sites, configurar:

- Dirección: `emerson.alwaysdata.net/medisync`.
- Tipo: Python WSGI, versión 3.13.
- Aplicación: `medisync/deploy/alwaysdata_wsgi.py`.
- Directorio de trabajo: `medisync/backend`.
- Virtualenv: `medisync-venv`.
- Rutas estáticas: `/medisync/assets=../frontend/dist/assets`,
  `/medisync/images=../frontend/dist/images`,
  `/medisync/medisync-mark.svg=../frontend/dist/medisync-mark.svg`
  y `/medisync/static=staticfiles`.
- HTTPS obligatorio. Mantener WAF y protecciones activas.

Las rutas de archivos estáticos son relativas al directorio de trabajo del
sitio, `/home/emerson/medisync/backend`. No repetir el prefijo del home.
La entrada WSGI normaliza el prefijo `/medisync` si el proxy lo conserva.
Verificar el login con CSRF, las imágenes, los estilos del administrador
y el aislamiento de cada rol después del despliegue. La base persistente no se
debe sobrescribir al actualizar el código.

Referencias: [Python en Alwaysdata](https://help.alwaysdata.com/en/docs/web-hosting/languages/python/configuration/)
y [configuración de sitios](https://help.alwaysdata.com/en/docs/web-hosting/sites/add-a-site/).
