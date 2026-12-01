# Sustentación de MediSync

Actualizado el 1 de diciembre de 2026. Diez diapositivas y 8 minutos 30 segundos. Emerson desarrolla las diapositivas 8 a 10 durante 2 minutos 45 segundos.

[Abrir la presentación editable](https://chatgpt.com/space/page_24a40a6bbbc081918c8b53eacd5c7d74). El visor permite exportar PowerPoint (.pptx).

[Guion y 52 preguntas con respuestas en PDF](entregables/Guion_y_Preguntas_MediSync.pdf) · [Word editable](entregables/Guion_y_Preguntas_MediSync.docx).

Las diapositivas son apoyo visual. El diálogo desarrolla ejemplos y está alineado con su orden. El reparto organiza el estudio y la exposición; no atribuye autoría individual de módulos.

| Integrante | Diapositivas | Tiempo |
| --- | --- | --- |
| Hade Apaza Cueva | 1 a 3 | 1 min 45 s |
| Andy Cardenas Charca | 4 a 6 | 2 min |
| Sebastian Vilca Banda | 7 | 2 min |
| Emerson Huamani Huañahui | 8 a 10 | 2 min 45 s |

## 1. MediSync

Hade Apaza Cueva · 20 segundos.

**Apoyo visual:** Mostrar la portada. Presentar al equipo mirando al profesor, sin leer las tecnologías ni las direcciones web.

Buenas tardes, profesor. Somos Hade Apaza Cueva, Andy Cardenas Charca, Sebastian Vilca Banda y Emerson Huamani Huañahui. Presentamos MediSync, nuestro proyecto de gestión de citas y atención clínica con Django y React. La aplicación está publicada en Alwaysdata y también permite solicitar una cita desde casa.

**Fuentes:** Informe técnico, carátula y resumen, README.md.

## 2. Problema y objetivo

Hade Apaza Cueva · 35 segundos.

**Apoyo visual:** Señalar el problema y después el objetivo. Explicar el ejemplo de una reserva, sin repetir todos los textos de la pantalla.

Nuestro caso de estudio es una clínica pequeña. Cuando la agenda, las fichas y las atenciones están separadas, resulta difícil saber qué horario está libre y encontrar información del paciente. Además, una persona tendría que comunicarse con recepción para iniciar una reserva. MediSync reúne esos procesos y añade una solicitud en línea. El objetivo es coordinar la reserva y la atención mediante una aplicación con reglas en el servidor. Trabajamos con un escenario académico y datos ficticios, sin afirmar resultados medidos en un hospital real.

**Fuentes:** Informe técnico, problema y objetivos.

## 3. Flujo de uso y roles

Hade Apaza Cueva · 50 segundos.

**Apoyo visual:** Relacionar cada rol con una acción concreta. Diferenciar al visitante público de los cuatro roles del personal.

El personal trabaja con cuatro roles. Recepción registra pacientes, organiza la agenda y revisa las solicitudes que llegan desde la página pública. Antes de aceptarlas verifica los datos y confirma la asistencia. El médico consulta sus citas y registra el diagnóstico, el tratamiento y una receta cuando corresponde. Farmacia administra el catálogo, su stock registrado y las fotos opcionales. Administración gestiona las cuentas, los roles y las contraseñas. El paciente puede enviar una solicitud sin crear una cuenta, pero ese acceso no le permite entrar a fichas ni historiales. Django comprueba estas restricciones en cada operación. Ahora Andy explicará cómo organizamos la aplicación y sus datos.

**Fuentes:** backend/clinica/permissions.py, backend/clinica/public_booking.py, backend/clinica/user_management.py.

## 4. Arquitectura desacoplada

Andy Cardenas Charca · 40 segundos.

**Apoyo visual:** Recorrer el diagrama React, Django y SQLite. Señalar que la consulta externa parte del backend.

La arquitectura separa la interfaz de las reglas del negocio. React muestra las pantallas y Axios envía solicitudes HTTP. Django REST Framework valida los datos y devuelve JSON. El ORM trabaja con SQLite mediante modelos de Python. También es Django quien consulta Codart y protege su credencial. En desarrollo utilizamos dos procesos. En Alwaysdata el frontend compilado y Django comparten el mismo origen HTTPS, bajo la ruta medisync. Por eso nuestros compañeros pueden abrir el sistema sin que la computadora del autor permanezca encendida.

**Fuentes:** frontend/src/services/api.js, backend/medisync_backend/settings.py, deploy/alwaysdata_wsgi.py.

## 5. Relaciones del modelo de datos

Andy Cardenas Charca · 45 segundos.

**Apoyo visual:** Señalar DetalleReceta y el nuevo bloque SolicitudCita. Evitar enumerar todos los campos.

El dominio tiene nueve modelos, además de los usuarios y grupos de Django. Una especialidad agrupa médicos y cada cita relaciona un paciente con un profesional. La atención puede generar una consulta y una receta. DetalleReceta guarda dosis, frecuencia y duración para resolver la relación entre recetas y medicamentos. El nuevo modelo SolicitudCita conserva los datos enviados por el visitante hasta que recepción los verifique. Al aceptar, se vincula con una cita confirmada. Si el DNI ya existe, se reutiliza la ficha sin sobrescribir sus datos. Así separamos una solicitud todavía no verificada del historial clínico.

**Fuentes:** backend/clinica/models.py, backend/clinica/public_booking.py.

## 6. Reglas del backend

Andy Cardenas Charca · 35 segundos.

**Apoyo visual:** Relacionar las reglas con el horario disponible. Aclarar que el bloque de código de la diapositiva es un esquema explicativo.

El servidor comprueba que la fecha sea futura, que el turno pertenezca al horario del médico y que no haya cruces. Las solicitudes web pendientes también apartan su horario. Rechazar una solicitud o cancelar una cita libera el turno. Reprogramar cambia la misma cita y conserva la reserva anterior si falla el guardado. Para confirmar una solicitud y para cerrar una atención usamos transacciones atómicas: las escrituras se completan juntas o se revierten. Sebastian explicará cómo React presenta estos procesos al usuario.

**Fuentes:** backend/clinica/scheduling.py, backend/clinica/serializers.py, backend/clinica/public_booking.py, backend/clinica/views.py.

## 7. React y experiencia de uso

Sebastian Vilca Banda · 120 segundos.

**Apoyo visual:** Dedicar unos segundos a cada ejemplo: estado y búsqueda, consulta de DNI, historial desplegable y catálogo con foto opcional. La imagen ilustra el catálogo; el detalle técnico se explica verbalmente.

En React dividimos la interfaz por responsabilidades. El componente de reserva mantiene el estado compartido y entrega valores y callbacks a sus hijos. Por ejemplo, cuando cambia el médico, se actualizan los turnos y se limpia la hora elegida. El buscador de pacientes admite nombre, apellido o DNI, espera un momento después de escribir y cancela búsquedas anteriores. Para el DNI público esperamos a que existan ocho dígitos y completamos nombres y apellidos. Django revisa siempre la base local antes de consultar Codart. La respuesta pública no incluye teléfonos, nacimiento ni datos clínicos de fichas existentes. El usuario completa los demás campos y puede corregir los nombres sin que una respuesta tardía los sobrescriba. En las peticiones mostramos carga y errores recuperables. El historial utiliza consultas desplegables para mantener visible la fecha y el médico sin mostrar todos los detalles a la vez. Farmacia permite ver tarjetas o una lista. Al crear o editar un medicamento se puede subir una foto; si falta o falla, aparece un icono. Las transiciones son suaves y respetan la preferencia de movimiento reducido. Estas decisiones ayudan a encontrar información y completar formularios en computadora o celular. Emerson explicará el recorrido público y las verificaciones que hicimos.

**Fuentes:** frontend/src/views/AgendarCitaView.jsx, frontend/src/components/booking/PatientSearch.jsx, frontend/src/views/PublicBookingView.jsx, frontend/src/views/MedicamentosView.jsx, frontend/src/components/patients/HistorialDrawer.jsx.

## 8. Citas desde casa y recepción

Emerson Huamani Huañahui · 90 segundos.

**Apoyo visual:** Explicar los cuatro pasos apoyándose en las capturas del portal y la bandeja. La exposición principal se realiza con diapositivas. La demostración en navegador es opcional y añade como máximo 45 segundos.

Aquí vemos el recorrido de una persona que solicita una cita desde casa. Primero elige la especialidad, el profesional y una hora disponible. Al completar el DNI se rellenan nombres y apellidos. Si el número ya está registrado, el servidor aprovecha los datos locales y evita una llamada externa. La persona ingresa su celular y los demás campos requeridos, autoriza el uso de esos datos para gestionar la cita y envía la solicitud. En ese momento el horario queda apartado, pero la cita todavía necesita la verificación de recepción. El personal recibe un contador y un aviso dentro de MediSync; la bandeja se actualiza cada treinta segundos. Cuando recepción confirma los datos y la asistencia, el sistema crea la cita confirmada y conserva una ficha única por DNI. Si rechaza la solicitud, libera el horario. Después continúa el flujo clínico que explicaron mis compañeros: atención por el médico y consulta del historial. El aviso implementado pertenece al sistema, no es un mensaje de WhatsApp ni un SMS.

**Fuentes:** frontend/src/views/PublicBookingView.jsx, frontend/src/views/SolicitudesWebView.jsx, frontend/src/App.jsx, backend/clinica/public_booking.py.

## 9. Pruebas y alcance

Emerson Huamani Huañahui · 45 segundos.

**Apoyo visual:** Señalar 99 y un ejemplo de prueba. Aclarar que son pruebas funcionales, no una certificación hospitalaria.

La suite completa pasó noventa y nueve pruebas con el simulador HTTP de Codart activo. Verificamos permisos, turnos, reprogramación, solicitudes públicas, prioridad de la base local y carga de imágenes. También comprobamos respuestas de error y tiempo de espera sin consultar documentos de personas reales en esas pruebas. La aplicación está publicada en Alwaysdata y conserva su base al actualizar. Esto respalda los escenarios comprobados; para un uso institucional todavía faltan pruebas de carga, auditoría y restauración ensayada. La receta tampoco descuenta el stock automáticamente.

**Fuentes:** backend/clinica/tests.py, backend/clinica/test_regressions.py, backend/clinica/test_user_management.py, backend/clinica/test_dni_lookup.py, backend/clinica/test_public_booking.py, backend/clinica/test_public_dni.py, postman/simulations/dni.sim.yaml.

## 10. Conclusiones

Emerson Huamani Huañahui · 30 segundos.

**Apoyo visual:** Cerrar mirando al profesor. Mantener los enlaces visibles y no leerlos completos.

MediSync conecta la solicitud desde casa con la agenda y la atención clínica. Django mantiene las reglas y los permisos, mientras React coordina los formularios y la experiencia de uso. La búsqueda local antes de Codart evita consultas externas innecesarias y las pruebas respaldan el alcance implementado. Dejamos el sistema y el repositorio disponibles para revisión. Con esto terminamos nuestra presentación y quedamos atentos a sus preguntas.

**Fuentes:** Informe técnico, conclusiones, README.md, https://emerson.alwaysdata.net/medisync/.

## Preguntas para practicar

Banco de 52 preguntas. Todos deben comprender los flujos completos, además de estudiar su parte.

### Conceptos y arquitectura

**1. ¿Qué problema resuelve MediSync?**

Integra la reserva de citas, el registro de atención y la consulta del historial. El buscador facilita encontrar pacientes y las validaciones del servidor controlan horarios y permisos. El escenario es académico; no hemos medido una mejora porcentual en una clínica real.

**2. ¿Por qué eligieron Django y React?**

Django aporta modelos, autenticación y herramientas para validar y guardar los datos. Django REST Framework organiza la API. React permite dividir la interfaz en componentes y actualizar la reserva según las selecciones del usuario. La combinación también responde al alcance del curso.

**3. ¿Qué significa que la arquitectura esté desacoplada?**

La interfaz y la lógica del negocio tienen responsabilidades separadas y se comunican por una API. React no accede directamente a SQLite. Aunque en Alwaysdata ambas capas se publican en el mismo sitio, conservan esa separación en el código.

**4. ¿Qué ocurre cuando el usuario reserva una cita?**

React envía los identificadores del paciente y médico, la fecha, la hora y el motivo. Django comprueba la sesión, el rol y los datos; vuelve a validar la disponibilidad y guarda con el ORM. Después devuelve una respuesta para actualizar la interfaz.

**5. ¿Qué es una SPA y para qué utilizan Axios?**

Una SPA es una aplicación cuya interfaz cambia principalmente en el navegador sin cargar un documento completo por cada sección. Axios es el cliente HTTP que usa React para comunicarse con nuestra API. En MediSync también gestiona el envío de la sesión y del token CSRF.

**6. ¿Qué es el ORM y qué ventaja tiene?**

Es la capa que relaciona clases de Python con tablas de la base. Por ejemplo, Paciente.objects.filter permite consultar pacientes mediante el modelo. Facilita trabajar con relaciones y mantener consultas en el código, aunque sigue siendo necesario revisar su rendimiento y la integridad de los datos.

**7. ¿Cuáles son los nueve modelos del dominio?**

Especialidad, PerfilMedico, Paciente, CitaMedica, SolicitudCita, ConsultaHistorial, Medicamento, RecetaMedica y DetalleReceta. User y Group pertenecen a Django y no están incluidos en ese conteo. SolicitudCita separa lo enviado por un visitante de una cita confirmada.

**8. ¿Dónde se ven las relaciones uno a uno, uno a muchos y muchos a muchos?**

Uno a uno: User con PerfilMedico y CitaMedica con ConsultaHistorial. Uno a muchos: Especialidad con médicos y Paciente con citas. Muchos a muchos: RecetaMedica con Medicamento mediante DetalleReceta. Una cita todavía no atendida puede no tener consulta; una consulta puede no tener receta.

### Datos y reglas del backend

**9. ¿Por qué existe DetalleReceta en lugar de una relación muchos a muchos simple?**

Porque cada medicamento prescrito necesita dosis, frecuencia y duración. Esos valores pertenecen a su inclusión en una receta, no al catálogo general del medicamento. El modelo intermedio permite que el mismo medicamento tenga indicaciones diferentes en distintas recetas.

**10. ¿Qué hace un serializer?**

Transforma los modelos en datos que la API puede devolver y valida las entradas antes de guardarlas. CitaMedicaSerializer comprueba los datos de la reserva; AttentionInputSerializer valida el contenido de una atención. La validación del navegador no sustituye estas comprobaciones.

**11. ¿Qué hace un ViewSet y qué es una acción personalizada?**

Un ViewSet reúne las operaciones de un recurso y el router genera sus rutas. Una acción personalizada representa un proceso específico del negocio. Por ejemplo, registrar-atencion guarda la consulta y cierra la cita; cambiar-estado aplica únicamente las transiciones permitidas.

**12. ¿El sistema implementa CRUD completo para todos los modelos?**

Los recursos clínicos permiten operaciones según permisos y protecciones. Las recetas son de lectura y se crean con la atención. Las cuentas se crean, editan y desactivan, sin DELETE desde Usuarios. Una solicitud se crea públicamente y se acepta o rechaza por una acción del personal; no es un CRUD anónimo de citas.

**13. ¿Cuál es la diferencia entre GET, POST, PUT, PATCH y DELETE?**

GET consulta; POST crea o ejecuta una acción; PUT actualiza la representación completa y PATCH modifica campos concretos. DELETE solicita eliminar, cuando el recurso y los permisos lo permiten. En Usuarios, el cambio de contraseña utiliza una acción POST separada.

**14. ¿Qué códigos HTTP utilizan?**

200 para lecturas y actualizaciones correctas; 201 al crear; 400 para datos inválidos; 403 para falta de permiso o CSRF; 404 si no existe el recurso; 409 ante una eliminación que compromete el historial. La consulta DNI también distingue límites, fallos del proveedor y tiempo agotado.

**15. ¿Cómo evitan citas duplicadas y qué pasa si reservan al mismo tiempo?**

Se valida el horario y se repite la comprobación al guardar. Existe una restricción única condicional por médico, fecha y hora para citas no canceladas. El código usa transacciones y select_for_update, pero SQLite no ofrece bloqueo de filas como PostgreSQL. No afirmamos haber validado alta concurrencia; requiere pruebas específicas.

**16. ¿Qué significa transaction.atomic y dónde lo utilizan?**

Agrupa escrituras que deben confirmarse juntas. En la atención incluye consulta, receta opcional, detalles y estado de la cita. Si una excepción se propaga fuera del bloque, esas escrituras se revierten. Existe una prueba de rollback que provoca una falla para verificar que no quede una atención parcial. También se usa al aceptar una solicitud para vincular paciente, cita confirmada y solicitud en una sola operación.

### React búsqueda e historial

**17. ¿Qué son el estado, las props y los callbacks?**

El estado guarda información que cambia en un componente. Las props pasan datos del padre al hijo. Un callback es una función que el hijo invoca para comunicar una acción al padre. Así coordinamos la especialidad, el médico, el turno y el paciente de una reserva.

**18. ¿Dónde aplicaron lifting state up?**

En AgendarCitaView: conserva las selecciones compartidas y las distribuye a los selectores y al resumen. Cuando cambia la especialidad, se limpia lo que ya no corresponde. Mantener ese dato en el padre evita que cada componente conserve una copia independiente e inconsistente de la reserva.

**19. ¿Para qué utilizan useState y useEffect?**

useState mantiene datos que cambian, como el texto de búsqueda o la consulta desplegada. useEffect coordina efectos, como iniciar una búsqueda después de escribir. En PatientSearch su limpieza elimina el temporizador y cancela la solicitud anterior cuando cambian las dependencias o se desmonta el componente.

**20. ¿Cómo funciona la búsqueda por nombre, apellido o DNI?**

A partir de dos caracteres, React espera una pausa de 250 milisegundos y consulta el endpoint buscar. Django busca coincidencias y devuelve hasta diez pacientes, junto con una señal de si hay más. El usuario selecciona una coincidencia; escribir un nombre por sí solo no confirma la selección.

**21. ¿Para qué usan AbortController?**

Para cancelar solicitudes de búsqueda que ya no corresponden al texto actual. También se comprueba la cancelación antes de actualizar el estado. Esto reduce el riesgo de que una respuesta anterior reemplace los resultados de la búsqueda más reciente.

**22. ¿Por qué buscar también por DNI si se puede escribir el nombre?**

El nombre o apellido facilita encontrar al paciente cuando el operador no recuerda el documento. El DNI ayuda a distinguir personas con nombres similares. El resultado muestra ambos y la selección conserva el identificador interno con el que se relacionan las citas.

**23. ¿El historial desplegable resuelve un historial con miles de consultas?**

Mejora la lectura, porque muestra los resúmenes y permite abrir una sola consulta; inicialmente abre la más reciente. No reduce por sí mismo los datos que descarga el endpoint. La paginación o carga progresiva del historial sigue pendiente para volúmenes grandes.

**24. ¿Qué mejoras de interfaz y accesibilidad incorporaron?**

Identidad visual con logo e imagen de acceso, buscador de pacientes, agenda centrada en fecha y hora, historial desplegable y cierre de sesión rojo. Los estados incluyen texto y el buscador admite teclado; los desplegables informan aria-expanded. Son mejoras concretas, sin afirmar una certificación formal de accesibilidad.

### Seguridad y administración de usuarios

**25. ¿Cómo funciona el inicio de sesión?**

React obtiene el token CSRF y envía usuario y contraseña a Django. Django autentica la cuenta y crea una sesión identificada por una cookie. Las siguientes solicitudes utilizan esa sesión y el servidor determina su rol. El login no consiste en elegir un rol en el navegador.

**26. ¿Cuál es la diferencia entre autenticación y autorización?**

Autenticación comprueba quién es la persona que ingresa. Autorización decide qué puede hacer esa cuenta. En MediSync se puede autenticar una cuenta de farmacia, pero su rol no le permite acceder a pacientes ni administrar usuarios.

**27. ¿Basta con ocultar Usuarios a recepción?**

No. Alguien podría intentar llamar la API directamente. Por eso los endpoints de Usuarios verifican en Django que la sesión corresponda a un administrador activo. Ocultar la opción ayuda a la navegación; el permiso del servidor es el control de acceso.

**28. ¿Qué hacen CSRF y CORS?**

CSRF protege las operaciones de escritura asociadas a una sesión frente a solicitudes falsificadas desde otros sitios. CORS regula qué orígenes pueden leer respuestas en el navegador; no sustituye los permisos. En producción React y Django comparten el origen HTTPS de Alwaysdata.

**29. ¿Dónde guardan las contraseñas y el token de Codart?**

Django guarda hashes de las contraseñas, no claves en texto plano, y no los devuelve en la API. El token de Codart permanece en la configuración privada del backend. React llama a Django y no recibe esa credencial; tampoco se publica en GitHub.

**30. ¿Qué ocurre al cambiar una contraseña?**

Django valida la nueva clave. Si el administrador cambia la propia, debe presentar la actual y conserva esa sesión. Si restablece la de otra cuenta, sus sesiones anteriores dejan de ser válidas y debe ingresar con la nueva. La edición normal de datos no cambia contraseñas.

**31. ¿Qué ocurre al cambiar de rol o desactivar un usuario?**

Se actualizan sus permisos en el servidor. El perfil médico y sus relaciones previas se conservan; si deja de actuar como médico, se desactiva su disponibilidad. Una cuenta inactiva no puede ingresar. El administrador no puede desactivar su propia cuenta ni quitarse su rol desde este módulo.

**32. ¿Cada médico tiene acceso solamente a sus pacientes?**

El listado y las acciones de citas se filtran por el médico de la sesión. Los permisos actuales también permiten al médico leer recursos clínicos, como pacientes e historial; no existe una restricción general de lectura a pacientes exclusivamente propios. Un despliegue institucional requeriría revisar esa política y su auditoría.

### Consulta DNI publicación y pruebas

**33. ¿El DNI se consulta siempre en la API externa?**

Siempre se busca primero en Paciente por DNI. Si existe, no se llama al proveedor. Para un DNI ausente, el flujo público puede utilizar la caché externa de una hora o Codart. El formulario no revela la procedencia. El endpoint interno devuelve la ficha al personal autorizado; el público devuelve solo DNI, nombres y apellidos.

**34. ¿Consultar el DNI guarda al paciente o crea duplicados?**

Consultar el DNI no escribe pacientes. En el registro interno, Guardar crea o actualiza la misma ficha por DNI. En el portal, enviar solo crea una solicitud: al aceptarla, recepción reutiliza la ficha existente sin sobrescribirla o crea una nueva, y registra la cita confirmada.

**35. ¿La integración es directa con RENIEC y qué datos entrega?**

El proveedor integrado es Codart; no afirmamos tener un convenio directo con RENIEC. Devuelve nombres y apellidos utilizables. Con el acceso actual, nacimiento y dirección llegan con el marcador Data in credit, que descartamos. Esos campos se completan manualmente. No entrega grupo sanguíneo; una ficha nueva usa No informado.

**36. ¿Qué pasa si el proveedor falla o se agota su cuota?**

La ficha local se consulta sin depender del proveedor. Para un DNI nuevo, el cliente externo tiene un tiempo máximo de cinco segundos y no reintenta automáticamente. Django devuelve un error controlado y el registro manual sigue disponible. También hay un límite nominal de diez consultas por usuario por minuto. En el portal público se devuelven mensajes genéricos y solo nombres y apellidos; tiene límites nominales de cinco consultas por minuto y treinta por día por IP.

**37. ¿Qué cambió al subirlo a Alwaysdata y cómo evitan perder la base al actualizar?**

Django se ejecuta mediante WSGI y el servidor sirve React compilado bajo /medisync/. La base SQLite persistente está fuera del código que se reemplaza; la configuración privada también. Se hacen copias consistentes antes de actualizaciones. Todavía falta una política automática de respaldo con restauración ensayada.

**38. ¿Cómo demuestran las 99 pruebas y qué comprueba Postman?**

La suite pasó 99 pruebas con el simulador activo: 38 del flujo clínico, 16 de usuarios, 20 de DNI interno, 17 de reservas públicas e imágenes y 8 de DNI público. Dos pruebas usan HTTP real contra el simulador local de Codart. Sin él se omiten esas dos pruebas. La suite comprueba escenarios funcionales y errores, no carga ni exactitud de datos de personas reales.

**39. ¿Emitir una receta descuenta el stock de farmacia?**

No en esta versión. La receta relaciona medicamentos e indicaciones con la consulta; farmacia administra el catálogo y su stock registrado. La dispensación y el descuento automático necesitan un flujo adicional que todavía no está implementado.

**40. ¿Ya se podría usar en un hospital real y qué mejorarían primero?**

Está preparado como demostración académica del alcance implementado. Para uso institucional evaluaríamos acceso a historias, auditoría, respaldo y recuperación, paginación y carga. También valoraríamos PostgreSQL para una mayor concurrencia y un flujo de dispensación. Las prioridades dependerían del volumen y las necesidades reales de la institución.

### Portal público, avisos e imágenes

**41. ¿El paciente necesita una cuenta?**

No. La página pública permite enviar una solicitud con DNI, datos requeridos y un horario disponible. Esa posibilidad no crea un rol de paciente ni concede acceso a fichas o historiales.

**42. ¿Por qué existe SolicitudCita además de CitaMedica?**

La solicitud contiene datos ingresados por una persona todavía no verificada. Recepción revisa esos datos antes de crear la cita confirmada. La separación evita modificar una ficha clínica solamente por lo que escribió un visitante.

**43. ¿Una solicitud pendiente ocupa el horario?**

Sí. El cálculo de disponibilidad incluye las citas activas y las solicitudes pendientes. Al aceptar se transforma en cita; al rechazar se libera el turno. Una solicitud vencida no puede aceptarse y recepción debe rechazarla para resolverla.

**44. ¿Cómo recibe el aviso la recepcionista?**

El sistema consulta la bandeja cada treinta segundos mientras permanece abierto. Muestra un contador, un aviso y la lista de solicitudes. Administración y recepción pueden acceder. No implementamos notificaciones push, SMS, WhatsApp ni correo para este flujo.

**45. ¿Qué sucede si el visitante envía varias veces el mismo formulario?**

El formulario utiliza una clave UUID y el servidor la trata de forma idempotente. Repetir esa clave devuelve el mismo recibo sin duplicar la solicitud. Además, la restricción del turno pendiente y la validación de disponibilidad impiden reservarlo dos veces en los casos probados.

**46. ¿Aceptar una solicitud puede cambiar la ficha de un paciente existente?**

No sobrescribe los datos existentes. Django busca o crea por DNI y asocia la cita al paciente encontrado. Recepción debe verificar identidad y contacto; la consulta pública de nombres por sí sola no demuestra quién envió la solicitud.

**47. ¿La búsqueda pública de DNI expone los datos del hospital?**

Devuelve únicamente el DNI consultado, nombres y apellidos, con la misma estructura para la base local y Codart. No devuelve el identificador interno, nacimiento, teléfono, dirección, grupo sanguíneo, alergias ni historial. Tampoco revela el origen de la respuesta.

**48. ¿La caché permite saltarse la base local?**

No. Cada consulta válida comprueba primero Paciente. Solo si no existe revisa la caché de la respuesta externa, que dura una hora, o consulta Codart. Las pruebas comprueban que una ficha creada o corregida después prevalece sobre el resultado externo guardado.

**49. ¿Qué controles tiene una consulta de DNI sin iniciar sesión?**

Django valida ocho dígitos ASCII y exige CSRF. Aplica límites nominales por IP de cinco consultas por minuto y treinta por día. El proveedor tiene espera máxima y errores controlados. Los límites reducen abuso, pero no equivalen a una verificación de identidad ni sustituyen controles institucionales.

**50. ¿Qué pasa al cambiar el DNI o editar los nombres durante la consulta?**

React cancela la consulta anterior y limpia los datos personales del formulario. Una respuesta obsoleta no puede rellenar el nuevo DNI. Si el usuario escribe un nombre o apellido mientras llega la respuesta, el autocompletado respeta ese campo.

**51. ¿La fotografía del medicamento es obligatoria y cómo la validan?**

Es opcional. Administración o Farmacia pueden añadirla, reemplazarla o quitarla. Se permiten JPG, PNG y WebP hasta tres MB y dieciséis megapíxeles, con validación de contenido en Django. Sin foto o si falla su carga aparece el icono. Las imágenes requieren los permisos del catálogo y se guardan fuera del código publicado.

**52. ¿Contraer el historial y mostrar tarjetas resuelve la escalabilidad?**

Mejora la lectura y la navegación, pero no sustituye paginación, índices adecuados ni pruebas de carga. La bandeja web y Usuarios tienen páginas de diez resultados; los listados clínicos y el historial todavía requieren mejoras de paginación para grandes volúmenes.

## Ensayo y duración

- Versión principal: 8:30 con las diez diapositivas, sin depender de abrir el sistema.
- Demostración opcional: hasta 45 segundos con datos ficticios; total aproximado 9:15.
- El Word y el PDF del guion incluyen una variante de cinco minutos con las mismas láminas.
- Reparto principal: Hade 1:45, Andy 2:00, Sebastian 2:00 y Emerson 2:45.
- Llevar capturas de respaldo, ensayar las transiciones y evitar DNI de terceros y claves privadas.
