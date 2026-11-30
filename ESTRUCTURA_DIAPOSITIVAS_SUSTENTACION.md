# Guion de sustentación de MediSync

Actualizado el 30 de noviembre de 2026. Diez diapositivas, ocho minutos y cuatro expositores.

Para estudiar y ensayar, utilizar el [guion completo y 40 preguntas con respuestas en PDF](entregables/Guion_y_Preguntas_MediSync.pdf) o su [versión editable en Word](entregables/Guion_y_Preguntas_MediSync.docx). Incluyen el texto para decir por diapositiva, las transiciones entre expositores y los pasos cronometrados de la demostración. Las notas siguientes conservan las fuentes y el contexto técnico del PPT.

[Abrir la presentación editable](https://chatgpt.com/space/page_24a40a6bbbc081918c8b53eacd5c7d74). Descargar PowerPoint (.pptx) desde el visor.

| Integrante | Diapositivas | Tiempo |
| --- | --- | --- |
| Hade Apaza Cueva | 1–3 | 1 min 30 s |
| Andy Cardenas Charca | 4–6 | 2 min |
| Sebastian Vilca Banda | 7–8 | 3 min |
| Emerson Huamani Huañahui | 9–10 | 1 min 30 s |

La distribución organiza el estudio y la exposición; no atribuye autoría individual del código. Todos deben entender el flujo completo.

## 1. Carátula

Hade Apaza Cueva. 20 segundos. Presentamos MediSync, una aplicación académica de citas y atención clínica con Django REST Framework y React, publicada en Alwaysdata. El equipo está formado por Hade Apaza Cueva, Andy Cardenas Charca, Emerson Huamani Huañahui y Sebastian Vilca Banda. Curso de Desarrollo de Aplicaciones Empresariales, Tecsup Arequipa. Docente Jean Marco Miranda Llanos. La distribución de exposición sirve para organizar el estudio y no declara autoría individual de módulos. Versión del código 5514b21, 30 de noviembre de 2026. Repositorio https://github.com/Emer-cyber/empresariales-final. Ilustración de portada generada con IA, archivo frontend/public/images/medisync-clinic.png, sin representar a una persona ni clínica real.

## 2. Problema y objetivo

Hade. 35 segundos. El escenario plantea una clínica pequeña con agenda y antecedentes separados. El objetivo general es integrar la reserva y la atención mediante una arquitectura desacoplada. Los objetivos específicos cubren relaciones del ORM, API validada, estado React y verificación de flujos. Es un caso académico y no se atribuyen entrevistas ni mejoras medidas en un hospital real. Versión del código 5514b21, 30 de noviembre de 2026. Fuente: informe técnico y repositorio MediSync.

## 3. Flujo de uso y roles

Hade. 35 segundos. Recepción busca y registra pacientes, reserva, confirma y reprograma citas. Confirmar ratifica la reserva con el paciente; el horario del médico ya se valida al elegir el turno. Cada médico ve sus citas y registra la atención. Farmacia mantiene el catálogo y administración gestiona todas las cuentas desde Usuarios: crea, edita, asigna roles, activa o desactiva y cambia contraseñas. Django comprueba los permisos aunque se intente llamar la API directamente. El perfil médico se conserva al cambiar el rol para mantener sus antecedentes. La captura procede de Alwaysdata y utiliza las cuentas ficticias de demostración, sin mostrar sus claves. Versión del código 5514b21, 30 de noviembre de 2026. Fuentes: clinica/permissions.py, user_management.py y GESTION_USUARIOS.md.

## 4. Arquitectura desacoplada

Andy Cardenas Charca. 35 segundos. React consume JSON de Django y el ORM accede a SQLite. En desarrollo existen los puertos 5173 y 8000. En Alwaysdata, React compilado y Django WSGI comparten HTTPS y el prefijo /medisync/. El sitio funciona sin la computadora del autor. La base persistente y la configuración privada permanecen fuera de los archivos públicos y se respaldaron antes de actualizaciones. La sesión usa cookie y CSRF en escrituras. Django consulta Codart desde el servidor y nunca publica su token en React. Versión del código 5514b21, 30 de noviembre de 2026. Fuentes: deploy/README.md, settings.py y alwaysdata_wsgi.py. alwaysdata, Configuring Python, https://help.alwaysdata.com/en/docs/web-hosting/languages/python/configuration/.

## 5. Relaciones del modelo de datos

Andy. 40 segundos. Hay ocho modelos del dominio además de User y Group de Django. Especialidad agrupa médicos, Paciente tiene citas y una cita puede tener una consulta única con receta opcional. DetalleReceta resuelve la relación muchos a muchos y guarda dosis, frecuencia y días. El DNI es único y conservar su registro mantiene las referencias del historial. La migración 0003 incorpora NI, No informado, para no asignar O+ a pacientes nuevos sin información confirmada. Versión del código 5514b21, 30 de noviembre de 2026. Fuente: clinica/models.py y migraciones. Django Models, https://docs.djangoproject.com/en/6.1/topics/db/models/.

## 6. Reglas del backend

Andy. 45 segundos. scheduling.py reúne las reglas de disponibilidad y reserva. Se comprueban fechas, días, horario del médico, duración y solapamientos. Cancelar libera el turno. Reprogramar cambia la fecha y hora de la misma cita y conserva su estado pendiente o confirmado; el horario anterior se libera al guardar y un error conserva la reserva original. No se reprograman citas en atención, atendidas o canceladas. La atención se guarda en transaction.atomic: consulta, receta opcional, detalles y cambio de estado se confirman juntos. La prueba de rollback verifica que una falla no deje datos parciales. El bloque visible es un esquema explicativo, no una transcripción literal. Versión del código 5514b21, 30 de noviembre de 2026. Fuentes: scheduling.py, serializers.py y views.py. Django Database transactions, https://docs.djangoproject.com/en/6.1/topics/db/transactions/.

## 7. React y consulta de pacientes

Sebastian Vilca Banda. 45 segundos. El buscador permite nombre, apellido o DNI. En Registrar paciente, Django siempre busca primero el DNI en SQLite. Si existe, devuelve la ficha sin llamar a Codart. Solo consulta al proveedor cuando el DNI no está guardado. La interfaz completa los campos sin mensajes que revelen la procedencia. Guardar reutiliza la ficha por DNI y no la duplica. Con el acceso actual, nacimiento y dirección llegan como Data in credit, no como datos utilizables; se descartan y se completan manualmente. El grupo sanguíneo tampoco lo devuelve el proveedor y queda No informado. AgendarCitaView conserva el estado y distribuye props y callbacks. AbortController cancela búsquedas anteriores. Versión del código 5514b21, 30 de noviembre de 2026. Fuentes: PacienteModal.jsx, PatientSearch.jsx, views.py, dni_lookup.py y CONSULTA_DNI.md. React Sharing state between components, https://react.dev/learn/sharing-state-between-components.

## 8. Demostración en vivo

Sebastian. 2 minutos 15 segundos. Abrir https://emerson.alwaysdata.net/medisync/ en sesiones separadas de recepción y médico. Mostrar brevemente Usuarios con la cuenta administrativa sin crear cuentas innecesarias ni cambiar claves durante la exposición. 1. Buscar un paciente ficticio existente. 2. Elegir un turno futuro válido, reservar y confirmar en Agenda. 3. Entrar con el médico asignado y registrar una atención académica sin medicamentos para ahorrar tiempo. 4. Abrir el historial, contraer la consulta y explicar que solo una se abre a la vez. La fecha, médico y estado permanecen visibles. La captura de respaldo muestra el historial publicado con datos ficticios. Si solo hay cinco minutos, mostrar las capturas y hacer una reserva breve. No consultar DNI de terceros durante la demostración. Versión del código 5514b21, 30 de noviembre de 2026. Fuente: aplicación publicada y HistorialDrawer.jsx.

## 9. Pruebas y alcance

Emerson Huamani Huañahui. 45 segundos. El 30 de noviembre de 2026 la suite completa pasó 74 pruebas: 38 del flujo clínico y sus regresiones, 16 de usuarios, 19 de DNI y una prueba HTTP con Codart simulado. La prueba HTTP requiere levantar la simulación local de Postman; sin ella se omite explícitamente. La simulación comprueba éxito, no encontrado, credencial rechazada, cuota, HTML, servidor y timeout, sin probar la exactitud de una persona real. La aplicación está publicada en Alwaysdata. Para uso institucional faltan carga, auditoría y recuperación ensayada. Farmacia no dispensa ni descuenta stock automáticamente. Versión del código 5514b21, 30 de noviembre de 2026. Fuentes: tests.py, test_regressions.py, test_user_management.py, test_dni_lookup.py y postman/simulations/dni.sim.yaml.

## 10. Conclusiones

Emerson. 45 segundos. MediSync integra agenda, atención e historial, gestiona usuarios con permisos del servidor y añade una consulta externa que prioriza los datos locales. El equipo puede revisar el sitio de Alwaysdata y el repositorio mostrados. Las pruebas respaldan los escenarios cubiertos, mientras que los límites del proveedor y de operación institucional quedan documentados. Todos deben poder explicar serializers, DetalleReceta, atomic, CSRF, estado compartido, prioridad de SQLite y protección de las credenciales. Versión del código 5514b21, 30 de noviembre de 2026. Fuentes: informe actualizado, README y documentación del repositorio. Duración total propuesta de la exposición: ocho minutos.

## Preparación de la demostración

- Comprobar las sesiones de administración, recepción y médico antes de exponer.
- Usar pacientes ficticios y un turno futuro válido. Tener capturas como respaldo.
- No cambiar contraseñas ni consultar documentos de terceros durante la exposición.
- Si solo hay cinco minutos, reducir la demostración a una reserva y explicar el historial con la captura.
- Revisar las preguntas del anexo del informe: serializers, DetalleReceta, atomic, CSRF, props, prioridad de la base local y límites del proveedor.
