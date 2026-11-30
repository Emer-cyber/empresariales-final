# Consulta de DNI en MediSync

En **Pacientes → Registrar paciente**, o al registrar un paciente desde **Nueva cita**,
escribe un DNI de ocho dígitos y pulsa **Consultar DNI**. Revisa los nombres y
apellidos obtenidos, completa los demás campos y guarda la ficha.

Si el DNI ya pertenece a un paciente, MediSync encuentra primero su ficha y ofrece
**Usar paciente registrado**, sin gastar una consulta externa ni duplicar registros.
El registro manual permanece disponible aunque el proveedor falle.

## Integración

React → API de Django → Codart. La integración reutiliza el contrato del proveedor
activo del sistema hotelero del mismo propietario. No consulta la base de huéspedes
ni modifica el sistema hotelero. Codart es el proveedor externo; no se presenta
como una conexión directa contratada con RENIEC.

La respuesta utilizada es `result.first_name`, `result.first_last_name` y
`result.second_last_name`; también se admiten las variantes en español utilizadas
por el adaptador del hotel. La consulta no guarda pacientes automáticamente.
No se devuelve la respuesta completa del proveedor ni se almacenan fotos o datos
adicionales. No se deducen fecha de nacimiento, género ni información clínica.

## API de MediSync

`POST /api/v1/pacientes/consultar-dni/` (en Alwaysdata: `/medisync/api/v1/...`).
Requiere sesión de administrador o recepción y token CSRF. Médicos, farmacia y
usuarios anónimos reciben 403. Límite: diez consultas por usuario por minuto.

Entrada: `{"dni":"00000000"}` (solo ejemplo de formato, no DNI de prueba exitoso).

Respuesta externa 200:

```json
{"dni":"00000000","nombres":"PACIENTE","apellidos":"DEMOSTRACIÓN FICTICIA","origen":"codart"}
```

Los nombres del ejemplo son ficticios. Si existe en MediSync, `origen` es
`medisync` y `paciente` contiene su ficha para que el operador pueda reutilizarla.

| HTTP | Significado |
| --- | --- |
| 200 | Datos encontrados localmente o por el proveedor |
| 400 | DNI con formato incorrecto |
| 403 | Sin permiso o CSRF inválido |
| 404 | Sin resultados; incluye rechazo 422 del proveedor |
| 429 | Límite de consultas del operador |
| 502 | Respuesta inválida, incompleta o de otro documento |
| 503 | Proveedor sin conexión, credencial no disponible o cuota externa agotada |
| 504 | Tiempo de espera agotado |

Los errores incluyen `error` y `code`, sin claves ni respuestas privadas del proveedor.
Los mensajes permiten continuar mediante ingreso manual.

## Configuración privada

Variables del backend: `DNI_API_TOKEN` y, opcionalmente, `DNI_API_URL`.
URL predeterminada:
`https://api-codart.cgrt.org/api/v1/consultas/reniec/dni/{dni}`.
Tiempo máximo: cinco segundos; sin reintentos automáticos que consuman cuota.
HTTPS obligatorio, salvo servidores locales de pruebas cuando DEBUG está activo.
Las redirecciones HTTP no reciben el token del proveedor.

En Alwaysdata se guardan en el JSON privado de producción, fuera del repositorio.
Para desarrollo, establece las variables en el proceso que ejecuta Django.
Nunca se coloca el token en React, variables `VITE_`, el README o GitHub.
Sin token, la consulta externa responde 503 y el registro manual continúa operativo.

## Verificación reproducible

Pruebas locales de permisos, CSRF, duplicados, validación, mapeo, límites, errores,
datos inconsistentes y ausencia de escrituras:

```powershell
backend/venv/Scripts/python.exe backend/manage.py test clinica
```

Prueba HTTP completa con datos ficticios y Postman local:

```powershell
postman simulation run postman/simulations/dni.sim.yaml --port 4018 --no-history --output ndjson
# En otra terminal:
$env:POSTMAN_DNI_SIM_URL = 'http://127.0.0.1:4018/codart'
backend/venv/Scripts/python.exe backend/manage.py test clinica.test_dni_lookup.DniHttpSimulationTests
```

La simulación comprueba Django → cliente HTTP real → contrato Codart simulado:
éxito, no encontrado, token rechazado, cuota agotada, error, HTML y timeout.
Los resultados simulados no prueban la exactitud de una persona real. La prueba
del proveedor real utiliza únicamente `00000000` y verifica su rechazo de ese
documento inválido, sin consultar ni guardar datos de una persona real.
