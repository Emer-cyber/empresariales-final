# MediSync — Sistema de Gestión Clínica, Citas Médicas y Prescripción Farmacológica

> **Proyecto Final Integrador — Desarrollo de Aplicaciones Empresariales (DAE)**  
> **Arquitectura Desacoplada:** Backend Django REST Framework (DRF) + Frontend ReactJS SPA (Vite + Tailwind CSS).  
> **Sede:** Arequipa | **Año:** 2026  

## Demostración en línea

**[Abrir MediSync en Alwaysdata](https://emerson.alwaysdata.net/medisync/)**

La demostración utiliza datos ficticios y cuentas por rol. Las contraseñas del
alojamiento se comparten de forma privada con el equipo y son distintas de las
cuentas locales creadas por `seed_data`. Para ejecutar los dos servicios no es
necesario mantener encendida la computadora del autor.

La configuración y actualización del alojamiento se explican en
[deploy/README.md](deploy/README.md). El código funciona tanto en la raíz local
como bajo el prefijo `/medisync/` del sitio publicado.

Los administradores pueden crear y editar cuentas, asignar roles y cambiar
contraseñas desde **Usuarios**, dentro de MediSync. Consulta
[Gestión de usuarios](GESTION_USUARIOS.md) para el flujo y el contrato de la API.

---

## 📋 Descripción del Proyecto
**MediSync** es una plataforma web empresarial integral diseñada para optimizar los procesos de reserva de citas médicas, asignación de turnos por especialidad, gestión de historias clínicas y prescripción de recetas farmacológicas en policlínicos y centros médicos.

Desarrollado bajo una **arquitectura cliente-servidor desacoplada**, el backend expone una API RESTful robusta y segura construida sobre **Django 6** y **Django REST Framework**, mientras que el frontend ofrece una interfaz de usuario interactiva (SPA) moderna, responsiva y accesible implementada en **React 19**, estilizada bajo principios de diseño editorial y profesional (*TasteSkill*).

---

## 🏛️ Arquitectura del Sistema

```mermaid
flowchart TD
    subgraph Cliente ["Cliente Web (Frontend SPA)"]
        UI["React 19 + Vite"]
        HOOKS["Hooks: useState, useEffect"]
        LSU["Lifting State Up (Pickers ➔ AgendarCitaView)"]
        AXIOS["Cliente Axios (3 Estados: Loading, Success, Error)"]
    end

    subgraph Servidor ["Servidor Backend (Django REST Framework)"]
        CORS["Middleware CORS (django-cors-headers)"]
        ROUTER["DefaultRouter / URLs"]
        VIEWSETS["ModelViewSets + @action Custom"]
        SERIALIZERS["ModelSerializers + Validaciones de Negocio"]
        ORM["Django ORM (Relaciones 1:1, 1:N, N:M through)"]
    end

    subgraph Persistencia ["Base de Datos"]
        DB[("SQLite3")]
    end

    UI --> HOOKS --> LSU --> AXIOS
    AXIOS <-->|HTTP / JSON (200, 201, 400, 404)| CORS
    CORS --> ROUTER --> VIEWSETS --> SERIALIZERS --> ORM --> DB
```

---

## 🛠️ Stack Tecnológico

### Backend (Servidor de Aplicaciones)
* **Lenguaje:** Python 3.13+
* **Framework Web:** Django 6.1+
* **API REST:** Django REST Framework (DRF) 3.18+
* **Manejo de CORS:** `django-cors-headers`
* **Filtros Avanzados:** `django-filter`
* **Persistencia:** SQLite 3 en desarrollo y demostración alojada. PostgreSQL queda como una mejora por evaluar.

### Frontend (Cliente Web SPA)
* **Biblioteca:** React 19
* **Empaquetador & DevServer:** Vite 8+
* **Estilos & UI:** Tailwind CSS v4 con paleta sobria (*Emerald / Slate / Zinc*)
* **Iconografía:** `@phosphor-icons/react`
* **Cliente HTTP:** Axios 1.13+
* **Diseño UI/UX:** Directivas de *TasteSkill* (cero gradientes cliché, skeletons reales de carga, retroalimentación táctil `:active`, validaciones *inline* accesibles).

---

## 🚀 Guía de Instalación y Ejecución Paso a Paso

### 1. Clonar el repositorio
```bash
git clone <URL_DEL_REPOSITORIO>
cd Empresariales-Final
```

---

### 2. Puesta en Marcha del Backend (Django)

1. Abrir una terminal en la raíz del proyecto e ingresar a la carpeta `backend`:
   ```bash
   cd backend
   ```
2. Activar el entorno virtual existente o crear uno nuevo:
   * **Windows (PowerShell):**
     ```powershell
     .\venv\Scripts\Activate.ps1
     ```
   * **Linux / macOS:**
     ```bash
     source venv/bin/activate
     ```
3. *(Opcional)* Si recrea el entorno, instalar dependencias:
   ```bash
   pip install django djangorestframework django-cors-headers django-filter
   ```
4. Aplicar las migraciones a la base de datos:
   ```bash
   python manage.py migrate
   ```
5. Poblar la base de datos con datos de prueba realistas (médicos, especialidades, pacientes y citas):
   ```bash
   python manage.py seed_data
   ```
6. Ejecutar los tests unitarios automatizados para verificar integridad:
   ```bash
   python manage.py test clinica
   ```
7. Iniciar el servidor de desarrollo en el puerto 8000:
   ```bash
   python manage.py runserver 8000
   ```
   * *La API estará disponible en:* `http://127.0.0.1:8000/api/v1/`
   * *El panel de administración estará en:* `http://127.0.0.1:8000/admin/`

#### 🔑 Credenciales por Defecto del Sistema
* **Superusuario / Administrador de Django:**
  * **Usuario:** `admin`
  * **Contraseña:** `admin123`
* **Médicos de prueba:**
  * **Usuarios:** `carlos.mendoza`, `sofia.valdivia`, `javier.alvarez`, `elena.quispe`, `mateo.delgado`
  * **Contraseña común:** `medico123`

---

### 3. Puesta en Marcha del Frontend (React + Vite)

1. Abrir una segunda terminal e ingresar a la carpeta `frontend`:
   ```bash
   cd frontend
   ```
2. Instalar dependencias de Node.js (si es primera vez):
   ```bash
   npm install
   ```
3. Iniciar el servidor de desarrollo de Vite:
   ```bash
   npm run dev
   ```
4. Abrir en el navegador:
   ```
   http://localhost:5173/
   ```

---

## 📊 Endpoints Principales de la API REST

| Verbo HTTP | Endpoint | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :---: |
| `GET` | `/api/v1/dashboard/stats/` | Métricas y agregaciones en vivo para el Dashboard | `200` |
| `GET`, `POST` | `/api/v1/especialidades/` | Listar catálogo y registrar nueva especialidad | `200`, `201`, `400` |
| `GET` | `/api/v1/medicos/` | Listar médicos con filtros por especialidad y estado | `200` |
| `GET` | `/api/v1/medicos/{id}/turnos-disponibles/?fecha=YYYY-MM-DD` | Consulta de bloques libres y ocupados por médico | `200`, `400` |
| `GET`, `POST` | `/api/v1/pacientes/` | Listar pacientes con búsqueda por DNI/nombre y registro | `200`, `201`, `400` |
| `GET` | `/api/v1/pacientes/{id}/historial-clinico/` | Línea de tiempo completa de atenciones y recetas | `200`, `404` |
| `GET`, `POST` | `/api/v1/citas/` | Listado general filtrable y reserva de nueva cita | `200`, `201`, `400` |
| `POST` | `/api/v1/citas/{id}/cambiar-estado/` | Acción para transicionar estado (`CONFIRMADA`, `CANCELADA`) | `200`, `400` |
| `POST` | `/api/v1/citas/{id}/registrar-atencion/` | Transacción atómica: diagnóstico, receta y detalle fármacos | `201`, `400` |
| `GET`, `POST` | `/api/v1/medicamentos/` | Catálogo de farmacia con control de stock | `200`, `201`, `400` |

---

## 📁 Estructura del Repositorio

```
Empresariales-Final/
├── backend/
│   ├── manage.py
│   ├── medisync_backend/
│   │   ├── settings.py          # Configuración, CORS, REST_FRAMEWORK
│   │   ├── urls.py              # Rutas principales y admin
│   │   └── wsgi.py
│   └── clinica/
│       ├── models.py            # Modelos ORM: 1:1, 1:N, N:M through
│       ├── serializers.py       # Serializadores DRF y validaciones
│       ├── views.py             # ModelViewSets y acciones personalizadas
│       ├── admin.py             # Django Admin con inlines y badges
│       ├── urls.py              # DefaultRouter
│       ├── tests.py             # 7 pruebas automatizadas
│       ├── test_regressions.py  # 28 pruebas de reglas, acceso y búsqueda
│       ├── test_user_management.py # 16 pruebas de cuentas, roles y contraseñas
│       └── management/commands/
│           └── seed_data.py     # Carga de datos demostrativos
├── frontend/
│   ├── package.json
│   ├── vite.config.js           # Integración Tailwind v4 + Vite
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── App.jsx              # Contenedor principal y tabs
│       ├── index.css            # Tokens de diseño y micro-interacciones
│       ├── services/
│       │   └── api.js           # Cliente Axios y manejo de 3 estados
│       ├── components/
│       │   ├── layout/          # Navbar, Toast
│       │   ├── common/          # BadgeStatus, SkeletonLoader, EmptyState, Modal
│       │   ├── booking/         # EspecialidadPicker, MedicoPicker, TurnosGrid, ResumenReserva (Lifting State Up)
│       │   ├── appointments/    # AtencionModal
│       │   └── patients/        # PacienteModal, HistorialDrawer
│       └── views/
│           ├── DashboardView.jsx
│           ├── CitasView.jsx
│           ├── AgendarCitaView.jsx
│           ├── PacientesView.jsx
│           └── MedicamentosView.jsx
├── DOCUMENTACION_INFORME_TECNICO.md # Documento base para el informe PDF (APA 7)
├── ESTRUCTURA_DIAPOSITIVAS_SUSTENTACION.md # Guía para las diapositivas
└── README.md
```

---

## 👥 Integrantes del Equipo
Tecsup Arequipa. Docente: Jean Marco Miranda Llanos.

1. Apaza Cueva, Hade
2. Cardenas Charca, Andy
3. Huamani Huañahui, Emerson
4. Vilca Banda, Sebastian

## Consulta de DNI

El registro de pacientes consulta primero los datos guardados y solo usa Codart
para DNI nuevos. Completa nombres, apellidos, fecha de nacimiento y dirección
cuando estén disponibles, con registro manual alternativo.
Consulta [configuración, contrato y pruebas](CONSULTA_DNI.md).

## Reprogramación de citas

En **Agenda**, recepción y administración pueden **Reprogramar** una cita pendiente
o confirmada. Se elige una fecha y un turno libre para el mismo paciente y médico.
Se conserva la misma cita, su motivo y su estado; el horario anterior se libera
solo después de guardar correctamente. Confirmar ratifica la reserva con el paciente;
cancelar la anula y libera el turno.

La interfaz usa `PATCH /api/v1/citas/{id}/` con `fecha` y `hora` (en Alwaysdata,
anteponer `/medisync`). Django vuelve a comprobar disponibilidad, horario y permisos.
Una cita en atención, atendida o cancelada no admite reprogramación. Ante un error,
la reserva anterior permanece intacta.

## Material de sustentación

Actualizado el 1 de diciembre de 2026 con portal de solicitudes, avisos a recepción, fotografías opcionales, gestión de usuarios, consulta pública e interna de DNI,
historial desplegable, mejoras visuales y publicación en Alwaysdata.

- [Informe técnico en PDF](entregables/Informe_Tecnico_MediSync.pdf).
- [Informe editable en Word](entregables/Informe_Tecnico_MediSync.docx).
- [Presentación editable](https://chatgpt.com/space/page_24a40a6bbbc081918c8b53eacd5c7d74), diez diapositivas; descargar `.pptx` desde el visor.
- [Guion de los cuatro expositores](ESTRUCTURA_DIAPOSITIVAS_SUSTENTACION.md), 8 minutos 30 segundos.
- [Guion completo y 52 preguntas con respuestas en PDF](entregables/Guion_y_Preguntas_MediSync.pdf) y [versión editable en Word](entregables/Guion_y_Preguntas_MediSync.docx), con diálogos por diapositiva, versión de cinco minutos y demostración opcional. Emerson dispone de 2 minutos 45 segundos.

El informe documenta 99 pruebas correctas con la simulación HTTP activa y distingue
la demostración académica de las validaciones pendientes para uso institucional.
Con el acceso actual a Codart, nacimiento y dirección requieren ingreso manual;
el proveedor no entrega grupo sanguíneo y las fichas nuevas usan «No informado».

## Solicitudes desde casa e imágenes de Farmacia

- Página del paciente: [solicitar cita sin cuenta](https://emerson.alwaysdata.net/medisync/#reservar). También se accede desde el login.
- El paciente elige especialidad, profesional y turno, e ingresa DNI, nombres, apellidos, nacimiento, género, celular y motivo. Al completar los 8 dígitos se buscan primero los nombres y apellidos en la base local; solo si no existen se consulta Codart desde Django. La respuesta pública no muestra el origen ni expone nacimiento, contactos, identificadores de paciente o datos clínicos. Una caché externa de una hora se revisa siempre después de la base local; hay CSRF y límites por IP.
- Las solicitudes pendientes apartan el turno y aparecen en **Solicitudes**, únicamente para Administración y Recepción. El contador, el aviso y la bandeja se actualizan cada 30 segundos mientras el sistema está abierto.
- Recepción verifica identidad y contacto antes de confirmar. Al aceptar se crea la cita confirmada; si ya existe el DNI se conserva la ficha sin sobrescribirla. Rechazar libera el turno. Los reintentos del mismo formulario no generan duplicados.
- En Farmacia, Administración y Farmacia pueden cargar, reemplazar o quitar una foto al crear o editar un medicamento. Es opcional: sin foto o si falla la carga aparece un icono. Se aceptan JPG, PNG y WebP hasta 3 MB y 16 megapíxeles. Las imágenes se sirven con los permisos del catálogo.
- El catálogo permite tarjetas y lista, con transiciones discretas y respeto a `prefers-reduced-motion`. Las vistas se cargan por separado para reducir la descarga inicial del portal.

Contrato: `postman/contracts/reservas-publicas.openapi.yaml`. Las 17 pruebas de `clinica.test_public_booking` cubren privacidad, CSRF, límites, horarios, conversión en cita, rechazo, permisos, paginación e imágenes.

En Alwaysdata se configura `MEDISYNC_MEDIA_ROOT=/home/emerson/var/medisync/media`, fuera del código publicado. Las migraciones `0004` y `0005` añaden imágenes opcionales y solicitudes sin reemplazar los registros existentes. El informe y las diapositivas conservan su versión anterior a esta ampliación.
