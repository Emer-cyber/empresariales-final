# Gestión de usuarios en MediSync

Ingresar con una cuenta de administrador y abrir **Usuarios** en la navegación.
Recepción, médicos y farmacia no ven esta sección y la API también les deniega
el acceso, aunque envíen peticiones manualmente.

## Crear y editar cuentas

En **Crear usuario**, completar los nombres, el usuario, el rol y la contraseña
con su confirmación. El correo y los apellidos son opcionales. El rol **Médico**
requiere especialidad, colegiatura, teléfono y un horario válido. La cuenta y su
perfil se guardan juntos: un error no deja una cuenta parcial.

**Editar** permite modificar los datos, el rol, el estado y, cuando corresponde,
el perfil médico. Los grupos de función son `Recepcion`, `Medico` y `Farmacia`.
Administrador corresponde a un superusuario de Django. Solo este rol tiene
acceso al panel administrativo de Django desde MediSync.

Cambiar el rol de un médico conserva el perfil y sus citas previas, pero
desactiva su disponibilidad. Una cuenta inactiva no puede ingresar. Se ofrecen
desactivación y reactivación en lugar de eliminar usuarios con datos asociados.
El administrador no puede quitarse su propio rol ni desactivar su propia cuenta.

## Cambiar contraseñas

En la fila del usuario, pulsar **Contraseña** y escribir la nueva clave dos
veces. Django valida su longitud y rechaza contraseñas comunes, numéricas o
demasiado similares a los datos de la cuenta. Las claves se guardan como hashes
y nunca se devuelven en las respuestas de la API.

Para cambiar la contraseña propia se solicita la contraseña actual y se conserva
la sesión que realizó el cambio. Al restablecer la de otra cuenta, sus sesiones
anteriores dejan de ser válidas y debe ingresar con la nueva contraseña.

## Contrato de la API

Base local: `/api/v1/`. En Alwaysdata: `/medisync/api/v1/`.
Todas estas rutas requieren sesión de un administrador activo. Las escrituras
requieren el token CSRF obtenido por `/auth/session/`.

| Método | Ruta | Entrada y resultado |
|---|---|---|
| GET | `usuarios/` | Filtros `search`, `role`, `is_active=true/false`, `page`. Retorna `count`, `next`, `previous`, `results`. Diez cuentas por página. |
| POST | `usuarios/` | `username`, `role`, `password`, `password_confirmation`; datos personales, estado y perfil médico cuando corresponda. Retorna la cuenta con 201. |
| GET | `usuarios/{id}/` | Detalle de una cuenta con 200, sin contraseña ni hash. |
| PUT / PATCH | `usuarios/{id}/` | Edición completa o parcial. El cambio de contraseña usa su acción separada. Retorna la cuenta con 200. |
| POST | `usuarios/{id}/cambiar-contrasena/` | `new_password`, `password_confirmation` y, para la cuenta propia, `current_password`. Retorna `mensaje` y `csrfToken` con 200. |

`role` admite `ADMIN`, `RECEPCION`, `MEDICO` y `FARMACIA`. El objeto `medico`
contiene `especialidad` (id), `numero_colegiatura`, `telefono`, `dias_atencion`,
`horario_inicio`, `horario_fin`, `duracion_cita_minutos` y `biografia` opcional.
Los días admitidos son `Lunes a Viernes`, `Lunes a Sábado` y `Todos los días`.
El horario final debe ser posterior al inicial y la duración, de 1 a 240 minutos.
La colegiatura no puede repetirse en otro perfil.

Respuestas de error: 400 por datos inválidos o autoexclusión del administrador,
403 por falta de autorización o CSRF, 404 para cuentas inexistentes y 405 para
intentar eliminar una cuenta. Los cambios de roles se aplican en el servidor;
recargar la aplicación actualiza la navegación de las sesiones que ya estaban
abiertas.

## Verificación

`backend/clinica/test_user_management.py` comprueba permisos en todas las rutas,
creación de perfiles, contraseñas y sesiones, conservación de citas, rollback,
filtros y protección de la cuenta administradora. La suite completa se ejecuta
con `python manage.py test clinica` desde el entorno del backend.
