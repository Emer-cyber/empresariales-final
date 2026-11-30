# Consulta de DNI en MediSync

En **Pacientes → Registrar paciente**, o al registrar un paciente desde **Nueva cita**,
escribe un DNI de ocho dígitos y pulsa **Consultar DNI**. Revisa los datos,
completa los campos pendientes y guarda la ficha.

MediSync **siempre busca primero el DNI en su base de datos**. Si lo encuentra,
completa la ficha con los datos guardados y no llama al proveedor. Solo consulta
externamente cuando no existe el DNI. El formulario no muestra mensajes de
procedencia, avisos de paciente existente ni botones distintos para esos casos.
Guardar conserva una sola ficha por DNI. El registro manual permanece disponible.

## Integración

React → API de Django → Codart. La integración reutiliza el contrato del proveedor
activo del sistema hotelero del mismo propietario. No consulta la base de huéspedes
ni modifica el sistema hotelero. Codart es el proveedor externo; no se presenta
como una conexión directa contratada con RENIEC.

La respuesta utilizada es `result.first_name`, `result.first_last_name` y
`result.second_last_name`, `result.birth_date` y `result.address`; también se admiten las variantes
en español utilizadas por el adaptador del hotel. La fecha se normaliza a
`YYYY-MM-DD`. Si no viene, es inválida o es futura, queda para completar manualmente.
La dirección se completa cuando el proveedor entrega un texto válido; si está
vacía o indica que no hay datos, permanece disponible para ingreso manual.
En la comprobación real del acceso actual, `birth_date` y `address` contenían
`Data in credit`, no una fecha o dirección. Estos marcadores se descartan y
los campos quedan para ingreso manual. La presencia de la clave JSON no garantiza
que el proveedor entregue su valor con las credenciales actuales.
La consulta no guarda pacientes automáticamente.
No se devuelve la respuesta completa del proveedor ni se almacenan fotos o datos
adicionales. No se deducen género ni información clínica.

Codart no devuelve el grupo sanguíneo. Las fichas nuevas usan **No informado**
(`NI`) hasta que se registre un dato confirmado; no se asigna `O+` automáticamente.
Las fichas existentes conservan el grupo que ya tenían guardado.

## API de MediSync

`POST /api/v1/pacientes/consultar-dni/` (en Alwaysdata: `/medisync/api/v1/...`).
Requiere sesión de administrador o recepción y token CSRF. Médicos, farmacia y
usuarios anónimos reciben 403. Límite: diez consultas por usuario por minuto.

Entrada: `{"dni":"00000000"}` (solo ejemplo de formato, no DNI de prueba exitoso).

Respuesta externa 200:

```json
{"dni":"00000000","nombres":"PACIENTE","apellidos":"DEMOSTRACIÓN FICTICIA","fecha_nacimiento":"2000-01-01"}
```

Los datos del ejemplo son ficticios. Si existe en MediSync, se devuelven los
campos de su ficha, incluyendo fecha de nacimiento y contacto. No se devuelve
una etiqueta de procedencia.

`POST /api/v1/pacientes/registrar/` guarda el formulario, también con sesión de
administrador/recepción y CSRF. Recibe los campos de `PacienteSerializer`.
Busca el DNI en la base: crea la ficha si es nueva (201) o actualiza la existente
(200), conservando su identificador y las relaciones con citas e historias.
No consulta al proveedor y no crea un duplicado. El mensaje de guardado es el mismo.
El CRUD estándar de `/pacientes/` conserva su contrato REST anterior.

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
Los resultados simulados no prueban la exactitud de una persona real. El proveedor
real se verificó con el documento inválido `00000000` y, posteriormente, con el
DNI proporcionado por el usuario: se confirmó el marcador `Data in credit` en
`birth_date` y `address`, sin
guardar la respuesta ni incorporar datos personales en los ejemplos del repositorio.
