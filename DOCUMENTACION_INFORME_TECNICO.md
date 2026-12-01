# Informe técnico de MediSync

Actualizado el 1 de diciembre de 2026. Versión editable en [Word](entregables/Informe_Tecnico_MediSync.docx) y versión de entrega en [PDF](entregables/Informe_Tecnico_MediSync.pdf). Las figuras y fragmentos de código ilustrados se encuentran en esas versiones.

TECSUP AREQUIPA

Desarrollo de Aplicaciones Empresariales

# MediSync

Sistema de gestión de citas y atención clínica

Informe técnico del proyecto final

### Integrantes

Apaza Cueva, Hade

Cardenas Charca, Andy

Huamani Huañahui, Emerson

Vilca Banda, Sebastian

### Docente

Jean Marco Miranda Llanos

### Repositorio público

https://github.com/Emer-cyber/empresariales-final

Versión del código analizada  dfc9ca8


Arequipa, diciembre de 2026

Fecha de actualización: 1 de diciembre de 2026.

## Resumen y contenido

MediSync es un prototipo académico de gestión clínica que integra la reserva de citas, la consulta del historial del paciente y el registro de atenciones con recetas. La solución utiliza una SPA en React y una API independiente desarrollada con Django REST Framework, con persistencia en SQLite.

El trabajo demuestra relaciones del ORM, serializadores, ViewSets, validación del servidor, autenticación por sesión y gestión de estado con hooks. Incluye reprogramación de citas, gestión de usuarios por administrador y consulta de DNI que prioriza la base local. Incluye un portal sin cuenta, solicitudes verificadas por recepción e imágenes opcionales de medicamentos. La suite comprende 99 pruebas, incluidas dos verificaciones HTTP con Codart simulado. La demostración está publicada en Alwaysdata. Las capturas muestran registros ficticios y el alcance sigue siendo académico.

### Organización del informe

1  Problema, solución y objetivos

2  Arquitectura y tecnologías

3  Modelo de datos y reglas de negocio

4  Contrato de la API, usuarios y consulta de DNI

5  Código fuente y análisis

6  Ejecución local y publicación en Alwaysdata

7  Capturas del sistema y experiencia de uso

8  Verificación y límites

9  Conclusiones técnicas

10 Referencias y preparación de la sustentación

### Fuentes de la evidencia

El análisis se basa en los archivos del repositorio público, commit dfc9ca8, las pruebas automatizadas y capturas locales y del sitio publicado tomadas entre el 30 de noviembre y el 1 de diciembre de 2026. El sitio está disponible en https://emerson.alwaysdata.net/medisync/ y el código en https://github.com/Emer-cyber/empresariales-final. Las credenciales de alojamiento y la clave del proveedor no forman parte de este informe.

## Problema solución y objetivos

### Problema de negocio

En el escenario de una clínica pequeña, manejar pacientes, turnos y registros de atención en herramientas separadas dificulta identificar la disponibilidad de cada médico y consultar los antecedentes asociados a una cita. Un selector estático de pacientes también resulta poco práctico cuando el registro aumenta. Este contexto es un caso de aplicación académico, sin atribuir entrevistas ni mediciones a un hospital real.

### Solución propuesta

MediSync centraliza el registro de pacientes y la agenda por especialidad. Recepción reserva y confirma citas, el médico consulta sus citas y registra la atención, y farmacia mantiene el catálogo de medicamentos. El servidor verifica los permisos y valida fechas y turnos. La búsqueda de pacientes por nombres, apellidos o DNI reduce la necesidad de recorrer una lista completa.

### Objetivo general

Desarrollar una aplicación web desacoplada con Django REST Framework y React que integre la reserva de citas y el registro de atención clínica, manteniendo relaciones coherentes entre pacientes, médicos, consultas y recetas.

### Objetivos específicos

- Modelar las entidades clínicas con relaciones 1:1, 1:N y N:M e implementar su persistencia mediante el ORM y migraciones de Django.

- Exponer una API REST con serializadores, operaciones CRUD, permisos por rol y validaciones de disponibilidad y transiciones de citas.

- Construir una SPA modular con hooks, props y callbacks que permita completar la reserva y consultar información con estados de carga, éxito y error.

- Verificar reglas críticas con pruebas automatizadas y documentar la ejecución y el funcionamiento mediante evidencia reproducible.

### Alcance

Incluye agenda, portal público sin cuenta, bandeja de solicitudes, pacientes, atención con receta opcional, historial desplegable, catálogo con fotografía opcional, usuarios, consulta de DNI y publicación HTTPS en Alwaysdata. Facturación, dispensación, descuento automático de stock y auditoría completa quedan fuera de esta versión. El proveedor no entrega fecha de nacimiento ni dirección utilizables con el acceso actual: devuelve el marcador Data in credit.

## Arquitectura y tecnologías

El cliente y el servidor se ejecutan como procesos separados. React consume recursos JSON a través de Axios. Django REST Framework resuelve las rutas, comprueba permisos, valida los datos y utiliza el ORM para persistir la información. Los modelos declaran los campos y relaciones que Django traduce a estructuras de base de datos (Django Software Foundation, s. f.-b).

Figura 1. Arquitectura cliente servidor. Elaboración propia a partir de vite.config.js, api.js, urls.py y settings.py.

| Capa | Tecnologías de la versión revisada | Responsabilidad |
| --- | --- | --- |
| Cliente | React 19, Vite 8, Tailwind CSS 4, Axios | Interfaz, navegación, formularios y consumo HTTP. |
| Servidor | Python, Django 6.1.3, DRF 3.18.3 | Reglas del negocio, sesión, permisos y API. |
| Persistencia | SQLite mediante Django ORM | Datos clínicos ficticios, cuentas y sesiones. |
| Administración | Django Admin | Mantenimiento con columnas, búsqueda y filtros. |

### Comunicación en desarrollo

El frontend escucha en 127.0.0.1:5173 y el backend en 127.0.0.1:8000. El proxy de Vite redirige las rutas /api, /admin y /static. El cliente usa la base relativa /api/v1 y envía las cookies de sesión. CORS no acepta todos los orígenes: settings.py enumera los orígenes locales permitidos y habilita credenciales.

En el sitio publicado, React compilado y Django WSGI comparten el origen HTTPS y el prefijo /medisync/. Solo Django consulta a Codart mediante una credencial privada. Los puertos 5173 y 8000 del diagrama corresponden al desarrollo local, no a servicios que deba ejecutar el expositor para abrir el sitio alojado.

## Modelo entidad relación

El dominio contiene nueve modelos de clinica y utiliza User y Group de Django para identidad y roles. SolicitudCita almacena los datos enviados por un visitante antes de su verificación. Tiene un médico, un usuario resolutor opcional y una cita opcional y única. En el diagrama, 0..1 indica una referencia opcional y única.

Figura 2. Relaciones del modelo de datos. Elaboración propia a partir de backend/clinica/models.py. PK significa clave primaria y FK, clave foránea.

### Relaciones que sustentan el flujo

Una especialidad agrupa médicos y cada cita asocia un médico con un paciente. Una cita puede generar una sola consulta y cada consulta puede generar una receta. DetalleReceta resuelve la relación N:M entre recetas y medicamentos, incorporando dosis, frecuencia, duración e instrucciones. El modelo User puede existir sin PerfilMedico para cuentas de recepción, farmacia o administración.

## Modelos y reglas de negocio

| Modelo | Campos representativos | Integridad y uso |
| --- | --- | --- |
| Especialidad | nombre, descripción, activa | Nombre único y catálogo de especialidades. |
| PerfilMedico | user, especialidad, CMP, horario, duración | Usuario y CMP únicos, especialidad protegida. |
| Paciente | DNI, nombres, apellidos, nacimiento, alergias | DNI único. Grupo sanguíneo NI cuando no está informado. |
| CitaMedica | paciente, medico, fecha, hora, estado, triaje | Restricción única de turno activo por médico, fecha y hora. |
| ConsultaHistorial | cita, diagnóstico, síntomas, plan | Una consulta por cita. |
| Medicamento | código, presentación, stock, imagen opcional | Código único; foto JPG, PNG o WebP validada. |
| SolicitudCita | UUID, médico, fecha, hora, DNI, estado, cita opcional | Datos pendientes de verificación; turno pendiente único. |
| RecetaMedica | consulta, código, medicamentos | Una receta por consulta y código único. |
| DetalleReceta | receta, medicamento, dosis, frecuencia, días | Conserva atributos de cada prescripción. |

### Disponibilidad y consistencia

scheduling.py comparte las reglas usadas para mostrar disponibilidad y para reservar: médico y especialidad activos, fecha futura, día de atención, horario, duración positiva, alineación del turno y ausencia de solapamientos. Las citas activas y las solicitudes web pendientes participan en la disponibilidad. Las citas canceladas y las solicitudes rechazadas liberan el turno. La restricción condicional de la base de datos complementa la validación de la API.

### Estados de una cita

PENDIENTE admite CONFIRMADA o CANCELADA. CONFIRMADA admite EN_ATENCION o CANCELADA. El cierre ATENDIDA ocurre al registrar la atención. No se permite reabrir citas finalizadas ni marcar una cita como atendida mediante una actualización genérica.

### Conservación del historial

La API rechaza con 409 la eliminación de un paciente con citas o de una cita atendida o en atención. Las relaciones PROTECT evitan eliminar referencias protegidas. Estas reglas se describen para la API; el panel administrativo debe utilizarse por personal autorizado y con cuidado al mantener registros.

## API REST de recursos

Base local: /api/v1/. En Alwaysdata: /medisync/api/v1/. Los ViewSets agrupan recursos y el router genera sus rutas (Django REST framework, s. f.-c). {id} representa una clave interna. Las colecciones clínicas devuelven arreglos; Usuarios y la bandeja de solicitudes web usan páginas de diez resultados. Los permisos del servidor restringen cada operación.

| Método y URL | Descripción | Entrada | Salida |
| --- | --- | --- | --- |
| GET /especialidades/ | Listar catálogo | Filtros opcionales | 200, lista de especialidades |
| POST /especialidades/ | Crear especialidad | nombre y datos opcionales | 201, objeto creado |
| GET /medicos/ | Listar profesionales | especialidad y filtros | 200, lista con especialidad y nombre |
| POST /medicos/ | Crear perfil médico | user, especialidad, CMP, teléfono y horario | 201, perfil creado |
| GET /pacientes/ | Listar o buscar pacientes | search y filtros | 200, lista de pacientes |
| POST /pacientes/ | Registrar paciente | DNI, nombres, apellidos, nacimiento, teléfono | 201, paciente creado |
| GET /citas/ | Listar agenda | fecha, estado, medico, paciente, search | 200, citas con datos relacionados |
| POST /citas/ | Reservar un turno | paciente, medico, fecha, hora, motivo_consulta | 201, cita PENDIENTE |
| GET /medicamentos/ | Listar catálogo farmacológico | search y filtros | 200, medicamentos y stock |
| POST /medicamentos/ | Registrar medicamento | codigo, nombre_generico, presentacion, stock_disponible | 201, objeto creado |
| GET /recetas/ | Listar recetas | Filtros de lectura | 200, recetas con detalles |

Los nombres exactos de los campos JSON son los del código, por ejemplo nombre_generico y stock_disponible. Las etiquetas visibles pueden incluir tildes sin alterar el contrato. Los campos calculados o anidados son de lectura.

## API de detalle y acciones

### Patrón de detalle CRUD

Para especialidades, medicos, pacientes, citas y medicamentos, las rutas /recurso/{id}/ implementan el siguiente patrón. Un PUT envía todos los campos requeridos de escritura y un PATCH solo los campos a modificar. Para reprogramar una cita, recepción o administración envía fecha y hora mediante PATCH /citas/{id}/. Se conserva su estado pendiente o confirmado y se valida el nuevo turno. No se reprograman citas en atención, atendidas o canceladas.

| Método | Descripción | Entrada | Salida |
| --- | --- | --- | --- |
| GET | Consultar un registro | id en la ruta | 200, objeto |
| PUT | Actualizar representación | Objeto con campos requeridos | 200, objeto actualizado |
| PATCH | Actualizar campos concretos | Objeto parcial | 200, objeto actualizado |
| DELETE | Eliminar si el dominio lo permite | id en la ruta | 204 sin cuerpo o 409 por protección |

Recetas es un recurso de solo lectura: GET /recetas/{id}/ devuelve una receta. La creación se integra al registro de atención; no existe un POST público de recetas ni un endpoint CRUD independiente para consultas o detalles.

### Acciones del dominio

| Método y URL | Propósito y entrada | Salida |
| --- | --- | --- |
| GET /medicos/{id}/turnos-disponibles/ | fecha=YYYY-MM-DD | 200, médico, especialidad, fecha y turnos con disponible |
| GET /pacientes/buscar/ | q con 2 a 100 caracteres | 200, results con hasta 10 pacientes y has_more |
| GET /pacientes/{id}/historial-clinico/ | id del paciente | 200, paciente, total_citas e historial |
| POST /citas/{id}/cambiar-estado/ | JSON estado permitido | 200, mensaje y cita |
| POST /citas/{id}/registrar-atencion/ | Diagnóstico, plan y receta opcional | 201, mensaje y cita atendida |
| GET /dashboard/stats/ | Sin cuerpo, rol autorizado | 200, indicadores globales y citas recientes |

## Sesión permisos y respuestas HTTP

| Método y URL | Entrada | Salida |
| --- | --- | --- |
| GET /auth/session/ | Sin cuerpo | 200, user o null y csrfToken |
| POST /auth/login/ | username, password y token CSRF | 200, user y nuevo csrfToken; 400 si credenciales inválidas |
| POST /auth/logout/ | Sesión y token CSRF | 200, mensaje de cierre |

La autenticación usa sesiones de Django. Axios conserva la cookie y envía el token CSRF en operaciones de escritura. LoginThrottle limita intentos anónimos a 20 por minuto. La autorización reside en ClinicalPermission y en el filtrado de las consultas, siguiendo la separación entre autenticación y permisos descrita por DRF (Django REST framework, s. f.-a).

| Rol | Acceso principal | Restricción relevante |
| --- | --- | --- |
| Administrador | Recursos clínicos, Usuarios y Django Admin | Crea cuentas, asigna roles, activa/desactiva y cambia contraseñas. |
| Recepción | Pacientes, solicitudes web, agenda y reprogramación | No registra atención clínica ni accede a farmacia. |
| Médico | Lectura clínica, catálogo y atención de sus citas | El listado de citas se limita a su perfil. |
| Farmacia | Catálogo de medicamentos | No tiene acceso a los datos de pacientes. |

### Respuestas semánticas

200 indica lectura o actualización correcta; 201, creación; 204, eliminación sin contenido; 400, datos o transición inválidos; 403, falta de autorización o CSRF; 404, recurso no encontrado; y 409, eliminación incompatible con el historial. Un 500 representa un fallo inesperado del servidor y debe investigarse, no es una respuesta normal del flujo.

### Ejemplos del contrato

POST /api/v1/citas/{id}/cambiar-estado/

{"estado": "CONFIRMADA"}

POST /api/v1/citas/{id}/registrar-atencion/

{"diagnostico": "Evaluación de demostración",

 "plan_tratamiento": "Registro académico", "medicamentos": []}

Los ejemplos describen pruebas con datos ficticios. El objeto de reserva usa ids existentes y una fecha y hora futuras válidas, en lugar de fijar una fecha que pueda quedar vencida.

## Gestión de usuarios y roles

El módulo Usuarios permite al administrador crear cuentas, editar datos, asignar rol, activar o desactivar el acceso y cambiar contraseñas desde MediSync. Django vuelve a comprobar el permiso en cada endpoint; ocultar la pestaña no es la medida de seguridad. Las cuentas de recepción, médico y farmacia no pueden utilizar estas rutas.

| Método y URL | Entrada principal | Resultado |
| --- | --- | --- |
| GET /usuarios/ | search, role, is_active, page | 200, count, next, previous y results; 10 por página |
| POST /usuarios/ | username, nombres, role, contraseña y confirmación | 201, cuenta sin contraseña ni hash |
| GET /usuarios/{id}/ | id de cuenta | 200, datos y perfil médico si existe |
| PUT o PATCH /usuarios/{id}/ | Datos completos o campos modificados | 200, cuenta actualizada |
| POST /usuarios/{id}/cambiar-contrasena/ | new_password y password_confirmation | 200, mensaje y csrfToken |

### Perfil médico y conservación de registros

Asignar el rol Médico requiere especialidad, colegiatura CMP y teléfono, además de horario y duración de cita válidos. Cambiar el rol no elimina el perfil ni las citas y atenciones anteriores. Una cuenta desactivada no puede ingresar. La propia cuenta administrativa no puede desactivarse ni quitarse su rol desde este módulo.

### Contraseñas y sesiones

Django valida la fortaleza y guarda hashes mediante set_password, sin devolverlos en la API. Para cambiar su propia contraseña, el administrador debe presentar la actual; la sesión vigente se conserva. Al restablecer la clave de otra persona, esa persona debe iniciar sesión otra vez. El endpoint de edición no admite cambiar claves y no existe DELETE de cuentas (Django Software Foundation, s. f.-c).

## Consulta de DNI y registro interno

La búsqueda por DNI sigue siempre el mismo orden: Django valida ocho dígitos y consulta Paciente por DNI. Si existe, devuelve su ficha sin realizar una petición a Codart. Solo cuando no existe utiliza el proveedor externo con una credencial privada. React completa el formulario sin mostrar mensajes de procedencia ni avisos de registro existente.

| Método y URL | Entrada | Salida |
| --- | --- | --- |
| POST /pacientes/consultar-dni/ | dni de 8 dígitos | 200, campos disponibles del paciente |
| POST /pacientes/registrar/ | Campos de la ficha | 201 si crea o 200 si actualiza el mismo DNI |

Guardar conserva un único registro por DNI y su identificador, manteniendo las relaciones con citas e historias. La consulta por sí sola no crea pacientes. Se admiten únicamente administrador y recepción, con sesión y CSRF. El límite nominal de consultas es diez por usuario por minuto y el cliente HTTP espera un máximo de cinco segundos, sin reintentos automáticos (Django REST framework, s. f.-d).

### Datos disponibles y límites observados

Codart devuelve nombres y apellidos utilizables. En la comprobación real con el acceso actual, birth_date y address contenían el marcador Data in credit. No se interpreta como fecha o dirección: esos campos permanecen para ingreso manual. El adaptador admite fechas y direcciones válidas si el proveedor las entrega en otro momento. No se presenta esta integración de terceros como un convenio directo con RENIEC.

El grupo sanguíneo no se obtiene del proveedor. Las fichas nuevas utilizan NI, visible como No informado, hasta que se registre un dato confirmado. Los grupos que ya estaban guardados se conservan. La respuesta externa completa, las fotografías y la credencial no se exponen al navegador ni se incorporan a las capturas.

### Respuesta ante errores

400 indica formato inválido, 404 ausencia de datos, 429 límite del usuario, 502 respuesta inválida, 503 indisponibilidad o límite externo y 504 espera agotada. La interfaz ofrece un mensaje breve para corregir el DNI o continuar manualmente. El contrato y la simulación se conservan en CONSULTA_DNI.md y postman/.

## Portal público y solicitudes de citas

La página #reservar permite solicitar una cita sin iniciar sesión. El visitante no adquiere un quinto rol del personal ni acceso a fichas clínicas. Elige especialidad, profesional, fecha y turno, completa DNI, nombres, nacimiento, género, celular y motivo, y autoriza el uso de los datos para gestionar esa solicitud.

| Método y URL | Entrada | Salida |
| --- | --- | --- |
| GET /publico/profesionales/ | Sin sesión; catálogo activo | 200, especialidades y profesionales públicos |
| GET /publico/turnos/ | medico y fecha | 200, disponibilidad sin datos de otros pacientes |
| POST /publico/solicitudes/ | UUID, médico, turno, DNI, datos y consentimiento | 201, recibo; repetir clave no duplica |
| GET /solicitudes-web/ | Sesión ADMIN o RECEPCION; estado y page | 200, bandeja de 10 resultados por página |
| POST /solicitudes-web/{id}/resolver/ | accion aceptar o rechazar | 200, solicitud resuelta y cita si se acepta |

### Verificación antes de crear la cita

El envío crea SolicitudCita PENDIENTE y aparta el turno; no modifica la ficha de un paciente. Recepción verifica los datos y la asistencia. Al aceptar, una transacción busca o crea Paciente por DNI, crea una CitaMedica CONFIRMADA y vincula la solicitud con cita, resolutor y fecha. Una ficha existente se reutiliza sin sobrescribir sus datos. Rechazar libera el horario. Una solicitud vencida no puede aceptarse y debe resolverse desde la bandeja.

### Avisos y protección del envío

Mientras la aplicación está abierta, administración y recepción consultan la bandeja cada 30 segundos. El contador, el aviso y la lista señalan solicitudes pendientes. No hay WhatsApp, SMS, correo ni notificaciones push. El servidor exige CSRF, limita nominalmente a 5 envíos por hora y 15 por día por IP, admite hasta 2 solicitudes futuras pendientes por DNI y un horizonte de 60 días. La clave UUID permite reintentar un envío sin duplicarlo.

## DNI público: prioridad local y datos mínimos

POST /publico/consultar-dni/ recibe un DNI de ocho dígitos ASCII y devuelve únicamente dni, nombres y apellidos. Cada consulta válida revisa siempre primero Paciente en SQLite. Si está registrado, no llama al proveedor ni utiliza la caché externa. Si no existe, consulta la caché externa de una hora o Codart mediante el adaptador del backend.

### Privacidad de la respuesta

La estructura pública es idéntica para ambos orígenes. No incluye id del paciente, nacimiento, celular, dirección, grupo sanguíneo, alergias ni historial. No muestra mensajes sobre registros existentes o consultas a la API. Tampoco devuelve la credencial o la respuesta completa del proveedor. El DNI y los nombres no prueban por sí mismos la identidad del visitante; recepción realiza la verificación.

### Interacción en React y recuperación

PublicBookingView espera 500 ms después de completar ocho dígitos. Al cambiar el DNI cancela la consulta anterior y limpia los datos personales. Las respuestas obsoletas no se aplican y los campos editados manualmente se respetan. Si la consulta falla, se puede corregir, reintentar o completar el formulario manualmente. Nacimiento, celular y género se ingresan manualmente aun cuando el paciente exista.

### Controles del endpoint

Se exige CSRF también al visitante anónimo, con límites nominales de 5 consultas por minuto y 30 por día por IP. La respuesta utiliza Cache-Control: no-store; la clave de la caché externa se deriva con HMAC. Estos controles reducen exposición y abuso, pero no constituyen autenticación del paciente. Los límites de DRF requieren evaluación adicional frente a carga y abuso real (Django REST framework, s. f.-d).

### Imágenes del catálogo en la API

POST y PATCH /medicamentos/ o /medicamentos/{id}/ admiten multipart para la imagen opcional. La respuesta incorpora imagen_url; GET /medicamentos/{id}/imagen/ exige los permisos del catálogo. El campo no es una URL pública de archivos de pacientes. La validación del archivo se realiza en MedicamentoSerializer con Pillow, además del control visual en React.

## Portal y bandeja en funcionamiento

Figura 3. Solicitud desde casa. Captura local con paciente ficticio de seed_data. El DNI completa únicamente los nombres y apellidos; los otros datos permanecen vacíos.

El paciente inicia una solicitud sin cuenta. La disponibilidad se valida de nuevo al enviarla. La captura ilustra la pantalla de entrada, sin afirmar que ese formulario incompleto ya generó una reserva.

Figura 4. Bandeja de recepción. Solicitud ficticia preparada para la captura, pendiente de verificación. Se observa el contador y la actualización cada 30 segundos.

La bandeja permite filtrar y abrir cada solicitud. El botón de aceptación requiere revisar los datos; la cita confirmada se crea en el backend. Las capturas representan dos momentos independientes del flujo de demostración.

## Código de modelos ORM

Figura 5. Código de backend/clinica/models.py. Líneas 310 a 316, versión dfc9ca8. La relación medicamentos utiliza un modelo intermedio explícito para conservar atributos de la prescripción. Fragmento reproducido del archivo real.

ManyToManyField con through="DetalleReceta" permite que una receta tenga varios medicamentos y que un medicamento aparezca en distintas recetas. La dosis o duración no pertenece al catálogo del fármaco, sino a su inclusión en una prescripción concreta. Esta decisión evita duplicar el medicamento para cada paciente.

### Restricción de turno activo

Figura 6. Restricción condicional e índices. Fragmento real de models.py, líneas 186 a 198. Las citas canceladas quedan fuera de la unicidad.

La restricción bloquea la repetición del mismo médico, fecha y hora en citas activas. Los índices apoyan la agenda. Las migraciones versionan los cambios del ORM (Django Software Foundation, s. f.-b). Las migraciones conservan el esquema: 0003 incorpora el grupo NI; 0004 añade imagen de medicamento y SolicitudCita; 0005 incorpora género a la solicitud pública. No se sustituyen las fichas existentes.

## Serializadores y atención atómica

Figura 7. Código de backend/clinica/serializers.py. Líneas 245 a 255, versión dfc9ca8. Fragmento de CitaMedicaSerializer: protege citas en atención y delega la disponibilidad en validate_appointment.

ModelSerializer define el contrato de entrada y salida a partir del modelo y permite incorporar validación adicional (Django REST framework, s. f.-b). La validación remite a validate_appointment para aplicar las mismas reglas de disponibilidad que usa la selección de turnos.

Figura 8. Código de backend/clinica/views.py. Líneas 340 a 350, versión dfc9ca8. Inicio real de la transacción y creación de la consulta. El mismo bloque continúa con la receta opcional y el estado final en las líneas 351 a 357.

transaction.atomic confirma el bloque completo o revierte sus escrituras cuando se propaga un error (Django Software Foundation, s. f.-a). Antes de entrar al bloque, AttentionInputSerializer verifica los datos y medicamentos. La prueba de rollback simula una falla de almacenamiento para comprobar que no quede una atención parcial.

## Hooks props y levantamiento de estado

Figura 9. Código de frontend/src/components/booking/PatientSearch.jsx. Líneas 22 a 39, versión dfc9ca8. useEffect espera 250 ms tras la escritura y cancela la solicitud anterior al cambiar la búsqueda o desmontar el componente.

El efecto sincroniza el componente con la API y su limpieza libera el temporizador y AbortController. React documenta el uso de la limpieza para detener una sincronización anterior (React, s. f.-b). PatientSearch muestra carga, error con reintento, ausencia de coincidencias y selección explícita.

Figura 10. Código de frontend/src/views/AgendarCitaView.jsx. Líneas 260 a 276, versión dfc9ca8. AgendarCitaView conserva el paciente y el motivo y entrega valores y callbacks a ResumenReserva.

El estado compartido vive en el padre. Los hijos reciben props y notifican cambios mediante callbacks, como onSelectPaciente. Este patrón evita mantener copias independientes del mismo dato y sigue el levantamiento de estado explicado por React (s. f.-a). La búsqueda admite nombres, apellidos o DNI y el servidor devuelve como máximo diez sugerencias.

## Guía de ejecución del backend

### Requisitos del entorno

Disponer de Git, Python compatible con Django 6.1 y Node.js compatible con Vite 8. El entorno revisado utiliza un virtualenv propio del backend. requirements.txt y package-lock.json registran las dependencias de esta versión. Los comandos siguientes están escritos para PowerShell en Windows.

### Paso 1 Obtener el código

git clone --branch codex/preparar-presentacion https://github.com/Emer-cyber/empresariales-final.git

cd empresariales-final

### Paso 2 Preparar el entorno aislado

cd backend

py -m venv venv

.\venv\Scripts\python.exe -m pip install -r requirements.txt

Se invoca el ejecutable del entorno directamente para evitar depender de la política de activación de scripts de PowerShell.

### Paso 3 Crear la base y cargar datos ficticios

.\venv\Scripts\python.exe manage.py migrate

.\venv\Scripts\python.exe manage.py seed_data

El comando de carga inicial crea las cuentas y registros de demostración. Debe ejecutarse en una base de práctica. No representa una importación de pacientes reales ni una rutina para una base clínica en uso.

### Paso 4 Comprobar y levantar el servidor

.\venv\Scripts\python.exe manage.py check

.\venv\Scripts\python.exe manage.py test clinica

.\venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000

Mantener esta terminal abierta. La API estará disponible en http://127.0.0.1:8000/api/v1/ y el panel administrativo en http://127.0.0.1:8000/admin/.

### Configuración

La configuración lee DJANGO_DEBUG, DJANGO_SECRET_KEY, DJANGO_ALLOWED_HOSTS y MEDISYNC_DB_PATH desde variables de entorno. No hay carga automática de un archivo .env en settings.py. En modo sin DEBUG es obligatorio definir una clave secreta. La ejecución descrita corresponde al entorno local de demostración.

## Frontend y acceso de demostración

### Paso 5 Iniciar React en una segunda terminal

cd empresariales-final\frontend

npm ci

npm run dev

Si la terminal ya está en la raíz del repositorio basta con cd frontend. Abrir http://127.0.0.1:5173 y utilizar siempre el mismo host durante la sesión para mantener las cookies. El backend debe continuar activo en el puerto 8000.

### Paso 6 Revisar la compilación

npm run lint

npm run build

La compilación genera frontend/dist. Para el sitio alojado se utiliza VITE_BASE_PATH=/medisync/. Alwaysdata sirve esos archivos y ejecuta el backend mediante WSGI; el equipo puede abrir el enlace público sin mantener encendida la computadora del desarrollador.

### Cuentas creadas por seed_data.py

| Rol | Usuario | Contraseña de demostración |
| --- | --- | --- |
| Administrador | admin | admin123 |
| Recepción | recepcion | recepcion123 |
| Farmacia | farmacia | farmacia123 |
| Médico | carlos.mendoza | medico123 |
| Médico | sofia.valdivia | medico123 |
| Médico | javier.alvarez | medico123 |
| Médico | elena.quispe | medico123 |
| Médico | mateo.delgado | medico123 |
| Médico | patricia.huaman | medico123 |
| Médico | fernando.zevallos | medico123 |

Estas credenciales corresponden exclusivamente a los datos ficticios de la demostración local. El rol de cada cuenta lo determina Django, no un selector visual del navegador.

### Si no conecta el login

Comprobar que el backend sigue ejecutándose en 8000 y que Vite usa 5173. Abrir /api/v1/auth/session/ mediante el mismo origen del frontend y recargar la página. Un mensaje de conexión no debe confundirse con credenciales incorrectas. Consultar también la terminal del backend.

## Publicación en Alwaysdata

La demostración está disponible en https://emerson.alwaysdata.net/medisync/. El alojamiento ejecuta Django en un virtualenv de Python 3.13 mediante WSGI y sirve la compilación de React en el mismo origen HTTPS. No es necesario ejecutar Vite ni mantener encendida la computadora del autor para utilizar ese enlace (alwaysdata, s. f.).

| Elemento | Configuración de esta demostración |
| --- | --- |
| Dirección pública | https://emerson.alwaysdata.net/medisync/ |
| Entrada WSGI | deploy/alwaysdata_wsgi.py, con directorio de trabajo backend |
| Cliente compilado | frontend/dist, construido con VITE_BASE_PATH=/medisync/ |
| Base persistente | SQLite fuera del código publicado: var/medisync/db.sqlite3 |
| Configuración privada | production.json fuera del repositorio, permisos de lectura limitados |
| Recursos estáticos | assets, images, SVG de marca y static de Django Admin |
| Fotos persistentes | var/medisync/media, fuera del código y con entrega autenticada |

### Actualización y conservación de datos

El procedimiento genera una copia consistente de SQLite, sube el código sin venv ni node_modules, aplica migraciones y reinicia solo el sitio de MediSync. La base persistente no se sustituye al actualizar. Las copias previas a actualizaciones no representan todavía una política programada ni un ensayo de restauración.

### Comandos de publicación

$env:VITE_BASE_PATH = '/medisync/'

npm run build

Remove-Item Env:VITE_BASE_PATH

python deploy/manage.py migrate

python deploy/manage.py collectstatic --noinput

Los comandos de gestión del servidor se ejecutan con su virtualenv y la configuración privada. Las cookies, las rutas de la API y los estáticos mantienen el prefijo /medisync/. DEBUG está desactivado en el sitio publicado. El README de deploy detalla las rutas relativas del alojamiento.

### Acceso del equipo

Las contraseñas del alojamiento se comparten de forma privada, separadas de las cuentas locales de seed_data. Este informe no publica claves del sitio ni el token de Codart. El equipo debe comprobar sus sesiones antes de exponer y preparar las capturas como respaldo de conectividad.

## Acceso y panel de control

Figura 11. Inicio de sesión. Identidad visual de MediSync y formulario con mensajes de error y control de visibilidad de contraseña. Captura real local con datos ficticios.

El formulario obtiene la sesión de Django y redirige al espacio permitido por el rol. El logo es un SVG del proyecto. La fotografía del acceso es una ilustración fotográfica generada con IA y no corresponde a personal ni instalaciones de una clínica real.

Figura 12. Resumen administrativo. Indicadores calculados por la API y últimas citas. Los valores representan la base de demostración al momento de la captura.

El panel permite revisar actividad de agenda y abrir accesos a la reserva o al listado de citas. Los indicadores globales están disponibles para administración y recepción, de acuerdo con los permisos del servidor.

## Reserva y consulta de agenda

Figura 13. Agendamiento guiado. Selección de especialidad y médico junto con el nuevo buscador de pacientes por nombre, apellido o DNI. Captura real.

El buscador admite nombres, apellidos o DNI y requiere seleccionar una coincidencia. La selección conserva el id interno. Cambiar especialidad, médico o fecha limpia el turno anterior. Registrar Nuevo Paciente abre el formulario con consulta de DNI, sin exigir recorrer un selector extenso.

Figura 14. Agenda de citas. Filtros de estado, fecha y búsqueda. La primera columna muestra fecha y hora sin exponer el id técnico como dato principal.

Confirmar ratifica la reserva con el paciente; cancelar libera el turno. Reprogramar permite a recepción o administración elegir otra fecha y hora para el mismo paciente y médico, conservando motivo y estado. El turno anterior se libera solo al guardar correctamente; si el nuevo horario es inválido u ocupado, la cita original permanece intacta. La API vuelve a validar disponibilidad y permisos.

## Atención e historial clínico

Figura 15. Formulario de atención. Modal real con diagnóstico y plan de demostración. La captura se obtuvo sin confirmar ni guardar la atención.

El médico registra diagnóstico, hallazgos y plan. Puede añadir una receta con medicamentos del catálogo. El botón de finalización envía una sola petición que cierra la cita y crea los registros relacionados dentro de la transacción.

Figura 16. Historial por consultas desplegables. Fecha, médico, especialidad y estado permanecen visibles. El detalle contiene motivo, triaje, diagnóstico, tratamiento y receta. Captura del sitio publicado con datos ficticios.

La consulta más reciente se abre inicialmente. Al abrir otra, la anterior se contrae; también se pueden cerrar todas. Los controles admiten teclado y exponen su estado mediante aria-expanded. El servidor reúne las relaciones con select_related y prefetch_related. Contraer paneles mejora la lectura, pero no equivale a paginar el historial en el servidor ni a una validación clínica.

## Farmacia administración y diseño

Figura 17. Catálogo en tarjetas. Tarjetas locales completas con iconos por defecto y datos ficticios. La vista también permite una lista.

Administración y Farmacia pueden crear, editar y consultar medicamentos, añadir, reemplazar o quitar una fotografía opcional. Django valida JPG, PNG o WebP de hasta 3 MB y 16 megapíxeles. Sin fotografía, o si falla su carga, aparece un icono de medicamento. Las fotos se sirven por una ruta con los permisos del catálogo y se conservan fuera del código publicado. El stock no disminuye al emitir recetas: todavía no existe dispensación automática.

Figura 18. Administrador de Django. Listado de citas con columnas, búsqueda y filtros personalizados. Los ocho modelos clínicos originales están registrados en admin.py; SolicitudCita se gestiona en la bandeja de MediSync.

La interfaz mantiene una paleta verde y neutra, jerarquía tipográfica y etiquetas de estado acompañadas por texto. La agenda se adapta a pantallas estrechas y Farmacia permite alternar tarjetas y lista. Las transiciones respetan prefers-reduced-motion. El buscador soporta teclado y los modales administran el foco; estas medidas no equivalen a una certificación de accesibilidad.

El botón de cerrar sesión utiliza icono rojo y fondo rojo suave, con estados de foco y de paso del cursor. La agenda evita presentar ids técnicos como información principal. Los avisos de búsqueda de DNI no revelan si los datos provenían de SQLite o del proveedor.

## Capturas de usuarios y registro por DNI

Figura 19. Gestión de cuentas dentro de MediSync. Módulo exclusivo del administrador, con búsqueda, filtros de rol y estado, edición y cambio de contraseña. Captura de Alwaysdata sin revelar claves.

Crear usuario abre un formulario con los cuatro roles. Seleccionar Médico añade los datos profesionales requeridos. Desactivar una cuenta impide nuevos ingresos sin borrar sus referencias históricas. Los errores se validan también en Django.

Figura 20. Registro de paciente con consulta interna. Formulario actual con Consultar DNI y grupo sanguíneo No informado. La búsqueda local precede a cualquier llamada externa y no se muestra el origen de los datos.

La captura no atribuye al proveedor una fecha ni una dirección que no suministró. El usuario revisa los datos y completa los campos pendientes antes de guardar. La búsqueda y la conservación de una sola ficha se explican en el contrato de la API.

## Verificación y límites de la versión

### Resultado de las pruebas

La suite ejecutada el 1 de diciembre de 2026 pasó 99 pruebas con el simulador HTTP activo: 38 del flujo clínico y regresiones, 16 de usuarios, 20 de DNI interno, 17 de reservas públicas e imágenes y 8 de DNI público. Dos pruebas utilizan HTTP real contra un simulador local de Codart con datos ficticios. Sin el simulador, 97 pasan y esas dos se omiten explícitamente. Esto no constituye un ensayo de carga ni verifica la exactitud de identidades reales.

| Área | Escenarios cubiertos |
| --- | --- |
| Acceso | Sesión, CSRF y permisos por rol. Farmacia no accede a pacientes. |
| Agenda | Fechas, horarios y solapamientos. Reprogramación sin duplicar citas, liberación del turno anterior y conservación de la reserva si falla el cambio. |
| Atención | Rechazo de estados inválidos, validación de receta y rollback ante falla simulada. |
| Persistencia | Eliminaciones protegidas y conservación de registros relacionados. |
| Búsqueda | Nombre, apellidos y DNI, sin depender de acentos, límite y permisos. |
| Usuarios | Creación, roles, perfil médico, contraseñas, sesiones y restricciones de la propia cuenta. |
| DNI | Base local antes del proveedor, validación, ausencia de duplicados, fechas, dirección y marcadores sin datos. |
| Portal público | Solicitud idempotente, disponibilidad, rechazo, aceptación atómica y conservación de ficha. |
| DNI público e imagen | Proyección mínima, base local antes de caché/proveedor, CSRF, límites y validación de archivos. |
| Configuración | Restricciones de CORS y comprobaciones de configuración. |

### Límites y mejoras futuras

- Validar carga y concurrencia con una base adecuada para varios usuarios. Las pruebas actuales no son un ensayo de rendimiento ni de producción.

- Paginar los listados generales de pacientes y agenda. El autocompletado ya limita resultados, pero no soluciona la paginación del resto de la API.

- Incorporar auditoría y un procedimiento de recuperación ensayado. Se realizaron copias consistentes antes de actualizaciones; no se afirma una política automática de respaldo ni recuperación certificada.

- Estructurar las notas de triaje y añadir un flujo de dispensación si el alcance evoluciona hacia farmacia operativa.

### Alojamiento

El prototipo está publicado en https://emerson.alwaysdata.net/medisync/. Se verificaron la carga del frontend, el registro con búsqueda local, el historial desplegable y la gestión de usuarios. Los campos birth_date y address del proveedor real devolvieron Data in credit con el acceso actual y se descartan. Las pruebas con datos ficticios verifican el cliente HTTP, no la disponibilidad de esos datos reales.

## Conclusiones técnicas

### 1 Separación de responsabilidades

La arquitectura desacoplada permite que React se concentre en la interacción mientras Django conserva las reglas y los permisos. El proxy facilita el desarrollo local sin acceso directo del navegador a SQLite.

### 2 Relaciones coherentes

Los modelos representan de forma explícita citas, consultas y recetas. El modelo intermedio DetalleReceta conserva los atributos propios de cada prescripción y demuestra una relación N:M útil para el dominio.

### 3 Integridad en el servidor

La validación compartida de turnos y la restricción condicional impiden inconsistencias en los casos probados, incluso cuando una petición se realiza fuera de la interfaz. La reprogramación conserva la misma cita y libera el horario anterior después de guardar; las cancelaciones liberan turnos sin borrar el registro.

### 4 Atención consistente

La transacción integra consulta, receta y cambio de estado. La prueba de rollback muestra que una falla simulada no deja escrituras parciales en ese flujo.

### 5 Estado React coordinado

Levantar el estado de la reserva y distribuir callbacks mantiene coherentes los componentes. La limpieza de efectos y la cancelación de búsquedas reducen respuestas obsoletas durante la interacción.

### 6 Evidencia y alcance

Las 99 pruebas y el despliegue HTTPS respaldan los escenarios de la demostración académica. El portal separa la solicitud sin verificar de la cita confirmada y el catálogo admite imágenes opcionales. La consulta de DNI prioriza SQLite y mantiene ingreso manual ante límites externos. El uso institucional exige validaciones operativas, auditoría y rendimiento adicionales.

### Correspondencia con la entrega

El informe incluye objetivos, arquitectura, modelo de datos, endpoints, fragmentos de código comentados, ejecución, capturas, conclusiones y referencias. La presentación sintetiza el contenido para una defensa breve. El repositorio público y su README completan el acceso al código: https://github.com/Emer-cyber/empresariales-final.

## Referencias

alwaysdata. (s. f.). Configuring Python. Recuperado el 1 de diciembre de 2026, de https://help.alwaysdata.com/en/docs/web-hosting/languages/python/configuration/

Codart. (s. f.). CODART API [Portal del proveedor]. Recuperado el 1 de diciembre de 2026, de https://api-codart.cgrt.org/login

Django REST framework. (s. f.-a). Permissions. Recuperado el 1 de diciembre de 2026, de https://www.django-rest-framework.org/api-guide/permissions/

Django REST framework. (s. f.-b). Serializers. Recuperado el 1 de diciembre de 2026, de https://www.django-rest-framework.org/api-guide/serializers/

Django REST framework. (s. f.-c). ViewSets. Recuperado el 1 de diciembre de 2026, de https://www.django-rest-framework.org/api-guide/viewsets/

Django REST framework. (s. f.-d). Throttling. Recuperado el 1 de diciembre de 2026, de https://www.django-rest-framework.org/api-guide/throttling/

Django Software Foundation. (s. f.-a). Database transactions. Django documentation (versión 6.1). Recuperado el 1 de diciembre de 2026, de https://docs.djangoproject.com/en/6.1/topics/db/transactions/

Django Software Foundation. (s. f.-b). Models. Django documentation (versión 6.1). Recuperado el 1 de diciembre de 2026, de https://docs.djangoproject.com/en/6.1/topics/db/models/

Django Software Foundation. (s. f.-c). Using the Django authentication system. Django documentation (versión 6.1). Recuperado el 1 de diciembre de 2026, de https://docs.djangoproject.com/en/6.1/topics/auth/default/

Emer-cyber. (2026). MediSync [Código fuente, commit dfc9ca8]. GitHub. https://github.com/Emer-cyber/empresariales-final/tree/dfc9ca8f9a083ae39af9af4dcd8073912d37b420

React. (s. f.-a). Sharing state between components. Recuperado el 1 de diciembre de 2026, de https://react.dev/learn/sharing-state-between-components

React. (s. f.-b). Synchronizing with effects. Recuperado el 1 de diciembre de 2026, de https://react.dev/learn/synchronizing-with-effects

### Créditos de figuras

Diagramas y fragmentos de código: elaboración propia basada en la versión indicada del proyecto. Capturas: ejecución local y sitio de Alwaysdata con registros ficticios, 30 de noviembre y 1 de diciembre de 2026. Identidad gráfica: SVG del repositorio. Fotografía del login: imagen generada con IA, sin representar una clínica ni una persona real. Ninguna captura incluye la clave de Codart o credenciales privadas.

## Anexo para preparar la sustentación

Exposición con 10 diapositivas de apoyo, de 8 minutos y 30 segundos. El texto oral desarrolla ejemplos y evita leer las pantallas. Esta distribución asigna temas de estudio; no atribuye autoría individual del código. Emerson dispone de 2 minutos y 45 segundos, a cargo del portal, las pruebas y el cierre.

| Integrante | Diapositivas | Tiempo |
| --- | --- | --- |
| Hade Apaza Cueva | 1 a 3 | 1 min 45 s |
| Andy Cardenas Charca | 4 a 6 | 2 min |
| Sebastian Vilca Banda | 7 | 2 min |
| Emerson Huamani Huañahui | 8 a 10 | 2 min 45 s |

### Ensayo y demostración opcional

El guion principal se realiza con las diapositivas. Si hay tiempo y conectividad, mostrar el portal y la bandeja durante un máximo de 45 segundos; la duración total sería 9 minutos y 15 segundos. Para una defensa de cinco minutos, utilizar la versión abreviada del guion. Usar solo datos ficticios y capturas de respaldo. No cambiar contraseñas ni consultar documentos de terceros en la exposición.

### Guía complementaria

Guion_y_Preguntas_MediSync contiene el diálogo de cada diapositiva, las transiciones, 52 preguntas con respuestas, un plan abreviado y orientaciones para el ensayo. Todos deben entender la reserva, los roles, las relaciones ORM, el estado de React y los límites del prototipo.
