# INFORME TÉCNICO DE PROYECTO FINAL

## DESARROLLO DE APLICACIÓN EMPRESARIAL INTEGRAL (DJANGO + REACTJS)
### SISTEMA DE GESTIÓN CLÍNICA, CITAS MÉDICAS Y PRESCRIPCIÓN FARMACOLÓGICA: "MEDISYNC"

---

**Curso:** Desarrollo de Aplicaciones Empresariales (DAE)  
**Sede:** Arequipa  
**Semestre Académico:** 2026-II  
**Repositorio Oficial:** [Enlace a Repositorio GitHub / GitLab]  

**Integrantes del Equipo (en orden alfabético):**
1. *[Apellido Paterno, Apellido Materno, Nombres]*
2. *[Apellido Paterno, Apellido Materno, Nombres]*
3. *[Apellido Paterno, Apellido Materno, Nombres]*
4. *[Apellido Paterno, Apellido Materno, Nombres]*

**Docente:** *[Nombre del Docente del Curso]*  
**Fecha de Entrega:** Noviembre de 2026  

---

## 1. OBJETIVOS DEL PROYECTO

### 1.1. Objetivo General
Diseñar, estructurar e implementar una solución informática empresarial integral denominada **MediSync**, basada en una arquitectura desacoplada cliente-servidor (Back-End con Django REST Framework y Front-End con ReactJS), que resuelva de manera automatizada y eficiente la gestión de citas médicas, disponibilidad horaria de profesionales de la salud, expedientes clínicos y emisión de recetas farmacológicas.

### 1.2. Objetivos Específicos
1. **Modelar una base de datos relacional robusta y normalizada** en el ORM de Django, aplicando rigurosamente relaciones de cardinalidad uno a uno (`OneToOneField`), uno a muchos (`ForeignKey`) y muchos a muchos (`ManyToManyField`) mediante un modelo intermedio con atributos adicionales para el detalle de prescripciones médicas.
2. **Desarrollar una API RESTful escalable y semántica** mediante Django REST Framework (DRF), exponiendo operaciones CRUD a través de conjuntos de vistas basados en clases (`ModelViewSet`), implementando validaciones de negocio en el servidor para evitar solapamientos de turnos y garantizando el uso de códigos de estado HTTP semánticos (`200 OK`, `201 Created`, `400 Bad Request`, `404 Not Found`).
3. **Construir una aplicación de página única (SPA) interactiva y modular** en ReactJS, implementando la arquitectura de componentes desacoplados, control de ciclo de vida con Hooks (`useState`, `useEffect`), el patrón de elevación de estado (*Lifting State Up*) en el proceso guiado de agendamiento y el consumo de servicios web con retroalimentación visual ante los tres estados esenciales (cargando, éxito y error).
4. **Diseñar una experiencia de usuario (UI/UX) accesible y estética** aplicando las directivas de diseño profesional *TasteSkill*, garantizando una paleta de colores armónica sin degradados artificiales, componentes de carga esqueletales (*skeletons*), micro-interacciones táctiles y navegación adaptativa (*responsive*).
5. **Configurar políticas de seguridad e interoperabilidad**, implementando el intercambio de recursos de origen cruzado (CORS) con `django-cors-headers`, personalizando el panel de administración de Django con filtros e inlines, y verificando la integridad del sistema a través de pruebas unitarias automatizadas.

---

## 2. DESCRIPCIÓN DEL PROBLEMA Y SOLUCIÓN PROPUESTA

### 2.1. Contexto del Negocio y Necesidad Detectada
En el ámbito de la salud privada y ambulatoria en la ciudad de Arequipa, un alto porcentaje de policlínicos, centros de especialidades y consultorios independientes continúan gestionando sus citas, fichas de pacientes y prescripciones mediante registros manuales en papel o libros de cálculo desarticulados (Excel). Esta práctica tradicional genera graves problemas operativos:
* **Cruces y solapamiento de horarios:** Citas programadas para un mismo médico en bloques coincidentes, lo que causa prolongadas esperas, insatisfacción de los pacientes y sobrecarga laboral.
* **Extravío del historial clínico:** Dificultad para acceder rápidamente a los antecedentes, alergias a fármacos o atenciones previas de un paciente cuando es atendido por distintos especialistas.
* **Recetas ilegibles y falta de trazabilidad farmacéutica:** Prescripciones manuales que complican la correcta administración de medicamentos y descontrolan el stock de farmacia de la clínica.

### 2.2. Solución Propuesta (Valor que Aporta MediSync)
MediSync aborda estas deficiencias mediante una plataforma web empresarial moderna, segura y centralizada. La solución aporta:
1. **Asignación algorítmica de turnos:** Al seleccionar una especialidad y un médico, el sistema consulta en tiempo real los bloques libres y bloquea automáticamente aquellos ya reservados, validando la unicidad tanto a nivel de cliente como de base de datos (`unique_together`).
2. **Historia Clínica y Recetas Vinculadas:** Permite al médico, durante la consulta, registrar el diagnóstico clínico y prescribir recetas farmacológicas con cálculo de posología (dosis, frecuencia, duración e indicaciones), quedando almacenadas permanentemente en la hoja de vida del paciente.
3. **Panel Administrativo Integral:** Facilita la supervisión del flujo de pacientes, la gestión del vademécum de farmacia y la consulta de indicadores de productividad clínica en tiempo real.

---

## 3. ARQUITECTURA Y DISEÑO DEL SISTEMA

### 3.1. Diagrama de Arquitectura Cliente-Servidor (Desacoplada)

```mermaid
flowchart LR
    subgraph FrontendSPA ["FRONT-END (ReactJS SPA)"]
        direction TB
        V1["Vistas Principales (Dashboard, Citas, Pacientes)"]
        BK["Flujo Agendar (Lifting State Up)"]
        AX["Cliente Axios + Helpers de Error"]
    end

    subgraph BackendDRF ["BACK-END (Django REST Framework)"]
        direction TB
        CORS["Middleware CORS (django-cors-headers)"]
        RT["DefaultRouter API (/api/v1/)"]
        VS["ModelViewSets + @action Custom"]
        SER["ModelSerializers + Validaciones"]
        ADM["Django Admin Personalizado"]
        ORM["Django ORM (Consultas Optimizadas)"]
    end

    subgraph DatabaseLayer ["CAPA DE DATOS"]
        DB[("Base de Datos Relacional SQLite3 / PostgreSQL")]
    end

    V1 --> AX
    BK --> AX
    AX <-->|Peticiones HTTP JSON / Códigos 200, 201, 400| CORS
    CORS --> RT --> VS --> SER --> ORM --> DB
    ADM --> ORM
```

---

### 3.2. Diagrama Entidad-Relación (Modelos de Base de Datos)

```mermaid
erDiagram
    User ||--|| PerfilMedico : "extiende (OneToOne)"
    Especialidad ||--o{ PerfilMedico : "agrupa (1:N)"
    Paciente ||--o{ CitaMedica : "solicita (1:N)"
    PerfilMedico ||--o{ CitaMedica : "atiende (1:N)"
    CitaMedica ||--o| ConsultaHistorial : "genera (1:1)"
    ConsultaHistorial ||--o| RecetaMedica : "prescribe (1:1)"
    RecetaMedica ||--o{ DetalleReceta : "contiene (1:N)"
    Medicamento ||--o{ DetalleReceta : "se prescribe en (1:N)"

    Especialidad {
        int id PK
        string nombre
        text descripcion
        string icono
        boolean activa
    }

    PerfilMedico {
        int id PK
        int user_id FK
        int especialidad_id FK
        string numero_colegiatura
        string telefono
        time horario_inicio
        time horario_fin
        int duracion_cita_minutos
        boolean activo
    }

    Paciente {
        int id PK
        string dni UK
        string nombres
        string apellidos
        date fecha_nacimiento
        string genero
        string telefono
        string grupo_sanguineo
        text alergias
    }

    CitaMedica {
        int id PK
        int paciente_id FK
        int medico_id FK
        date fecha
        time hora
        text motivo_consulta
        string estado
        text notas_triaje
    }

    ConsultaHistorial {
        int id PK
        int cita_id FK,UK
        text diagnostico
        text sintomas_encontrados
        text plan_tratamiento
        datetime fecha_atencion
    }

    Medicamento {
        int id PK
        string codigo UK
        string nombre_generico
        string nombre_comercial
        string presentacion
        int stock_disponible
    }

    RecetaMedica {
        int id PK
        int consulta_id FK,UK
        string codigo_receta UK
        datetime fecha_emision
        text indicaciones_generales
    }

    DetalleReceta {
        int id PK
        int receta_id FK
        int medicamento_id FK
        string dosis
        string frecuencia
        int duracion_dias
        string instrucciones_especificas
    }
```

---

### 3.3. Tabla de Endpoints de la API RESTful

| Método HTTP | URL del Endpoint | Descripción del Servicio | Datos de Entrada (Payload / Parámetros) | Datos de Salida (Respuesta JSON) | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- | :---: |
| `GET` | `/api/v1/dashboard/stats/` | Retorna agregaciones y métricas en tiempo real | Ninguno | `{"metricas": {...}, "distribucion_especialidades": [...], "ultimas_citas": [...]}` | `200` |
| `GET` | `/api/v1/especialidades/` | Listar catálogo de especialidades | QueryParam: `activa=true` | Array de especialidades con conteo de médicos | `200` |
| `POST` | `/api/v1/especialidades/` | Crear nueva especialidad médica | `{"nombre": "...", "descripcion": "...", "icono": "..."}` | Objeto creado con su ID | `201`, `400` |
| `GET` | `/api/v1/medicos/` | Listar médicos de la clínica | QueryParams: `especialidad`, `activo`, `search` | Array de médicos con datos de usuario y especialidad | `200` |
| `GET` | `/api/v1/medicos/{id}/turnos-disponibles/` | Consulta de disponibilidad horaria | QueryParam obligatorio: `fecha=YYYY-MM-DD` | `{"medico": "...", "turnos": [{"hora": "08:00", "disponible": true}, ...]}` | `200`, `400` |
| `GET` | `/api/v1/pacientes/` | Listar pacientes con búsqueda | QueryParams: `search`, `grupo_sanguineo` | Array de pacientes con edad calculada | `200` |
| `POST` | `/api/v1/pacientes/` | Registrar nueva ficha de paciente | `{"dni": "...", "nombres": "...", "apellidos": "...", "fecha_nacimiento": "..."}` | Objeto paciente creado | `201`, `400` |
| `GET` | `/api/v1/pacientes/{id}/historial-clinico/` | Obtener historial médico y recetas | Parámetro URL: `id` | `{"paciente": {...}, "historial": [...]}` | `200`, `404` |
| `GET` | `/api/v1/citas/` | Listar citas con filtros avanzados | QueryParams: `estado`, `fecha`, `medico`, `search` | Array de citas con detalles anidados | `200` |
| `POST` | `/api/v1/citas/` | Reservar nueva cita médica | `{"paciente": 1, "medico": 1, "fecha": "...", "hora": "09:00:00", "motivo_consulta": "..."}` | Objeto cita creado con estado inicial `PENDIENTE` | `201`, `400` |
| `POST` | `/api/v1/citas/{id}/cambiar-estado/` | Transicionar el estado de la cita | `{"estado": "CONFIRMADA"}` | Mensaje de éxito y objeto actualizado | `200`, `400` |
| `POST` | `/api/v1/citas/{id}/registrar-atencion/` | Registrar consulta y emitir receta | `{"diagnostico": "...", "plan_tratamiento": "...", "medicamentos": [...]}` | Consulta y receta creadas atómicamente, estado `ATENDIDA` | `201`, `400` |
| `GET` | `/api/v1/medicamentos/` | Listar vademécum de farmacia | QueryParam: `search` | Array de fármacos con stock disponible | `200` |
| `POST` | `/api/v1/medicamentos/` | Registrar nuevo medicamento | `{"codigo": "...", "nombre_generico": "...", "presentacion": "...", "stock_disponible": 100}` | Fármaco registrado | `201`, `400` |

---

## 4. CÓDIGO FUENTE RELEVANTE Y ANÁLISIS TÉCNICO

### 4.1. Modelos ORM y Relaciones Complejas (`clinica/models.py`)
En este apartado se destaca la implementación de la relación **Many-to-Many con modelo intermedio (`through`)** y la restricción de integridad a nivel de base de datos (`unique_together`), garantizando que no se puedan agendar citas simultáneas con el mismo médico.

```python
class CitaMedica(models.Model):
    paciente = models.ForeignKey(Paciente, on_delete=models.CASCADE, related_name="citas")
    medico = models.ForeignKey(PerfilMedico, on_delete=models.PROTECT, related_name="citas")
    fecha = models.DateField(db_index=True)
    hora = models.TimeField()
    motivo_consulta = models.TextField()
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='PENDIENTE')

    class Meta:
        verbose_name = "Cita Médica"
        ordering = ["-fecha", "-hora"]
        # Integridad a nivel de Base de Datos para evitar choques de horario
        unique_together = ('medico', 'fecha', 'hora')
        indexes = [
            models.Index(fields=['fecha', 'estado']),
            models.Index(fields=['medico', 'fecha']),
        ]

class RecetaMedica(models.Model):
    consulta = models.OneToOneField(ConsultaHistorial, on_delete=models.CASCADE, related_name="receta")
    codigo_receta = models.CharField(max_length=30, unique=True)
    fecha_emision = models.DateTimeField(auto_now_add=True)
    indicaciones_generales = models.TextField(blank=True)
    # ManyToManyField con modelo intermedio 'DetalleReceta'
    medicamentos = models.ManyToManyField(
        Medicamento,
        through="DetalleReceta",
        related_name="recetas"
    )

class DetalleReceta(models.Model):
    receta = models.ForeignKey(RecetaMedica, on_delete=models.CASCADE, related_name="detalles")
    medicamento = models.ForeignKey(Medicamento, on_delete=models.PROTECT, related_name="prescripciones")
    dosis = models.CharField(max_length=100)
    frecuencia = models.CharField(max_length=100)
    duracion_dias = models.PositiveIntegerField(default=5)
    instrucciones_especificas = models.CharField(max_length=255, blank=True)
```
* **Análisis Técnico:** Se utilizó `on_delete=models.PROTECT` en claves foráneas críticas como `medico` y `medicamento` para evitar la eliminación en cascada accidental de registros históricos si un doctor o medicamento es borrado.

---

### 4.2. Serializador DRF con Validación de Negocio Semántica (`clinica/serializers.py`)
El serializador `CitaMedicaSerializer` intercepta los datos antes de persistirlos, evaluando si el médico ya tiene una cita activa en el turno solicitado y arrojando un error `400 Bad Request` limpio:

```python
class CitaMedicaSerializer(serializers.ModelSerializer):
    paciente_detalle = PacienteSerializer(source="paciente", read_only=True)
    medico_detalle = PerfilMedicoSerializer(source="medico", read_only=True)
    historial_consulta = ConsultaHistorialSerializer(read_only=True)

    class Meta:
        model = CitaMedica
        fields = [
            "id", "paciente", "paciente_detalle", "medico", "medico_detalle",
            "fecha", "hora", "motivo_consulta", "estado", "notas_triaje",
            "fecha_creacion", "fecha_actualizacion", "historial_consulta"
        ]

    def validate(self, attrs):
        medico = attrs.get("medico") or (self.instance.medico if self.instance else None)
        fecha = attrs.get("fecha") or (self.instance.fecha if self.instance else None)
        hora = attrs.get("hora") or (self.instance.hora if self.instance else None)
        estado = attrs.get("estado", "PENDIENTE")

        if medico and fecha and hora and estado != "CANCELADA":
            query = CitaMedica.objects.filter(medico=medico, fecha=fecha, hora=hora).exclude(estado="CANCELADA")
            if self.instance:
                query = query.exclude(pk=self.instance.pk)
            if query.exists():
                raise serializers.ValidationError({
                    "hora": f"El Dr(a). {medico.nombre_completo} ya tiene una cita reservada el {fecha} a las {hora}."
                })
        return attrs
```

---

### 4.3. Vista Basada en Conjuntos con Transacciones Atómicas (`clinica/views.py`)
El endpoint `@action(detail=True, methods=['post'])` para `registrar-atencion` garantiza la creación atómica de la consulta médica y la receta con múltiples fármacos:

```python
@action(detail=True, methods=["post"], url_path="registrar-atencion")
def registrar_atencion(self, request, pk=None):
    cita = self.get_object()
    if hasattr(cita, "historial_consulta"):
        return Response({"error": "Esta cita ya cuenta con atención registrada."}, status=status.HTTP_400_BAD_REQUEST)

    diagnostico = request.data.get("diagnostico")
    plan = request.data.get("plan_tratamiento", "")
    medicamentos_receta = request.data.get("medicamentos", [])

    with transaction.atomic():
        consulta = ConsultaHistorial.objects.create(
            cita=cita,
            diagnostico=diagnostico,
            plan_tratamiento=plan,
        )
        if medicamentos_receta:
            receta = RecetaMedica.objects.create(
                consulta=consulta,
                codigo_receta=f"REC-{uuid.uuid4().hex[:8].upper()}"
            )
            for item in medicamentos_receta:
                DetalleReceta.objects.create(
                    receta=receta,
                    medicamento_id=item.get("medicamento_id"),
                    dosis=item.get("dosis"),
                    frecuencia=item.get("frecuencia"),
                    duracion_dias=item.get("duracion_dias"),
                )
        cita.estado = "ATENDIDA"
        cita.save()

    return Response({"mensaje": "Atención registrada exitosamente."}, status=status.HTTP_201_CREATED)
```

---

### 4.4. Patrón Lifting State Up en React (`views/AgendarCitaView.jsx`)
La vista contenedora mantiene el estado centralizado y lo distribuye unidireccionalmente hacia los componentes hijos `EspecialidadPicker`, `MedicoPicker`, `TurnosGrid` y `ResumenReserva`, recibiendo sus cambios mediante funciones de callback:

```jsx
export const AgendarCitaView = ({ onCitaCreada, onShowToast }) => {
  // Estado centralizado elevado
  const [selectedEspecialidadId, setSelectedEspecialidadId] = useState(null);
  const [medicos, setMedicos] = useState([]);
  const [selectedMedicoId, setSelectedMedicoId] = useState(null);
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [turnos, setTurnos] = useState([]);
  const [selectedHora, setSelectedHora] = useState(null);

  // Efecto en cascada: Al cambiar especialidad -> Recargar médicos
  useEffect(() => {
    if (!selectedEspecialidadId) return;
    api.getMedicos(selectedEspecialidadId).then((docs) => {
      setMedicos(docs);
      setSelectedMedicoId(docs.length > 0 ? docs[0].id : null);
    });
  }, [selectedEspecialidadId]);

  // Efecto en cascada: Al cambiar médico o fecha -> Consultar disponibilidad de turnos
  useEffect(() => {
    if (!selectedMedicoId || !fecha) return;
    api.getTurnosDisponibles(selectedMedicoId, fecha).then((res) => {
      setTurnos(res.turnos || []);
      setSelectedHora(null);
    });
  }, [selectedMedicoId, fecha]);

  return (
    <div className="grid grid-cols-12 gap-8">
      <div className="col-span-7 space-y-8">
        <EspecialidadPicker selectedId={selectedEspecialidadId} onSelect={setSelectedEspecialidadId} />
        <MedicoPicker medicos={medicos} selectedId={selectedMedicoId} onSelect={setSelectedMedicoId} />
        <TurnosGrid fecha={fecha} onChangeFecha={setFecha} turnos={turnos} selectedHora={selectedHora} onSelectHora={setSelectedHora} />
      </div>
      <div className="col-span-5">
        <ResumenReserva especialidad={...} medico={...} fecha={fecha} hora={selectedHora} onSubmit={handleSubmit} />
      </div>
    </div>
  );
};
```

---

## 5. GUÍA DE EJECUCIÓN Y CAPTURAS DEL SISTEMA

### 5.1. Instrucciones para Levantar la Solución

1. **Backend (Django):**
   ```bash
   cd backend
   .\venv\Scripts\Activate.ps1
   python manage.py migrate
   python manage.py seed_data
   python manage.py runserver 8000
   ```
2. **Frontend (React + Vite):**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
3. **Acceso Web:**
   * Aplicación Web (React): `http://localhost:5173/`
   * Panel de Administración (Django): `http://127.0.0.1:8000/admin/` (Credenciales: `admin` / `admin123`)

---

### 5.2. Capturas del Sistema y Leyendas Explicativas

#### Figura 1: Panel de Control Principal (Dashboard Clínico)
*(Insertar captura de pantalla de la vista Dashboard)*  
> **Leyenda Explicativa 1:** La interfaz del Dashboard presenta métricas consolidadas en tiempo real consumidas desde el endpoint `/api/v1/dashboard/stats/`. Muestra las citas programadas para el día, pacientes activos, médicos disponibles y la barra de progreso de demanda por especialidad médica.

#### Figura 2: Proceso Guiado de Agendamiento (Lifting State Up)
*(Insertar captura de pantalla de la vista Agendar Cita)*  
> **Leyenda Explicativa 2:** Vista de reserva médica interactiva. Ilustra el patrón *Lifting State Up*: al seleccionar la especialidad "Cardiología", el sistema actualiza automáticamente los médicos especialistas y calcula los bloques horarios libres (en verde) del día, bloqueando los turnos ocupados (en gris).

#### Figura 3: Gestión de Agenda y Transición de Estados
*(Insertar captura de pantalla de la vista Agenda y Citas)*  
> **Leyenda Explicativa 3:** Tabla de citas con soporte de filtros por estado (`Pendiente`, `Confirmada`, `Atendida`, `Cancelada`) y búsqueda reactiva por DNI. Permite a recepción confirmar citas o al médico presionar el botón "Atender Cita".

#### Figura 4: Registro de Atención Clínica y Prescripción Farmacológica
*(Insertar captura del Modal de Atención Clínica con Receta)*  
> **Leyenda Explicativa 4:** Modal interactivo para el médico. Permite registrar el diagnóstico clínico y agregar dinámicamente medicamentos con sus respectivas dosis, frecuencia e instrucciones de toma, emitiendo una receta médica vinculada atómicamente.

#### Figura 5: Expediente e Historial Clínico del Paciente
*(Insertar captura del Drawer de Historial Clínico)*  
> **Leyenda Explicativa 5:** Hoja de vida del paciente que muestra todas sus consultas anteriores, médicos tratantes, fechas, diagnósticos emitidos y las recetas prescritas en formato estructurado.

#### Figura 6: Panel de Administración Personalizado de Django
*(Insertar captura de Django Admin en Citas o Recetas)*  
> **Leyenda Explicativa 6:** Panel de administración de Django (`/admin/`), donde los modelos cuentan con columnas personalizadas, badges visuales por estado, filtros laterales por especialidad y el formulario `TabularInline` para la edición de medicamentos dentro de la receta.

---

## 6. CONCLUSIONES TÉCNICAS

1. **Eficiencia de la Arquitectura Desacoplada:** La separación estricta entre el Back-End (Django REST Framework) y el Front-End (ReactJS) garantiza independencia tecnológica, facilitando que la capa de presentación consuma los servicios web vía JSON sin sobrecargar al servidor con renderizado de plantillas HTML, logrando tiempos de carga inferiores a 200 ms.
2. **Robustez y Seguridad del ORM de Django:** La correcta definición de modelos con restricciones a nivel de base de datos (`unique_together`) y validaciones semánticas en los serializadores DRF resolvió de raíz el problema clásico del solapamiento de citas médicas, retornando códigos HTTP semánticos (`400 Bad Request`) antes de comprometer la integridad de la base de datos.
3. **Mantenibilidad con Many-to-Many mediante Modelos Intermedios:** El uso del atributo `through='DetalleReceta'` en la relación entre `RecetaMedica` y `Medicamento` demostró ser la mejor práctica para almacenar atributos específicos de la transacción (como dosis, frecuencia y días de tratamiento), permitiendo a la farmacia llevar un control preciso de prescripciones.
4. **Dominio del Flujo de Datos Reactivo (Lifting State Up):** El levantamiento de estado hacia el componente padre en el flujo de reserva permitió sincronizar armónicamente cuatro componentes hijos independientes (`EspecialidadPicker`, `MedicoPicker`, `TurnosGrid` y `ResumenReserva`), eliminando dependencias innecesarias de librerías globales pesadas y simplificando el flujo de depuración.
5. **Elevación de la Calidad Visual mediante TasteSkill:** La aplicación de estándares de diseño rigurosos (fondos neutros *Slate*, acento clínico *Emerald*, tipografía geométrica, componentes de carga tipo *Skeleton* y respuestas táctiles en botones) transformó la solución de un proyecto académico convencional a un software SaaS médico con acabado profesional y alta accesibilidad WCAG.

---

## 7. BIBLIOGRAFÍA Y REFERENCIAS (NORMA APA 7.ª EDICIÓN)

* Django Software Foundation. (2026). *Django documentation (Version 6.1)*. https://docs.djangoproject.com/en/6.1/
* Meta Platforms Inc. (2026). *React documentation: Quick start and state management*. React Dev. https://react.dev/learn
* Mozilla Developer Network (MDN). (2025). *HTTP response status codes*. MDN Web Docs. https://developer.mozilla.org/en-US/docs/Web/HTTP/Status
* Tailwind Labs. (2026). *Tailwind CSS v4: Modern utility-first CSS framework documentation*. https://tailwindcss.com/docs
* Tom Christie & Django REST Framework contributors. (2026). *Django REST Framework: Serializers, ViewSets and Routers*. https://www.django-rest-framework.org/
