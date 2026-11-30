# GUÍA Y ESTRUCTURA DE DIAPOSITIVAS PARA LA SUSTENTACIÓN EN VIVO (SEMANA 17)

## PROYECTO FINAL: MEDISYNC (SISTEMA DE GESTIÓN CLÍNICA Y CITAS MÉDICAS)

Esta guía contiene la distribución recomendada de diapositivas (10 a 12 láminas) y el guion técnico para la defensa oral ante el docente y jurado evaluador, maximizando el puntaje en **Presentación Visual (3 pts)** y **Resolución de Preguntas (3 pts)**.

---

### Diapositiva 1: Carátula Institucional
* **Título:** MediSync: Plataforma Empresarial de Gestión Clínica y Prescripción Farmacológica
* **Subtítulo:** Arquitectura Desacoplada con Django REST Framework y ReactJS
* **Curso:** Desarrollo de Aplicaciones Empresariales (DAE) — Sede Arequipa
* **Integrantes:** [Nombres y Apellidos en orden alfabético]
* **Fecha:** Semana 17 — Noviembre de 2026

---

### Diapositiva 2: Problemática y Oportunidad de Negocio
* **Problema:** En policlínicos y centros médicos de Arequipa, la gestión manual o por hojas de cálculo genera:
  1. Choques de citas y solapamiento de horarios en un mismo médico.
  2. Extravío de antecedentes médicos y alergias de pacientes.
  3. Prescripciones ilegibles y falta de trazabilidad en el vademécum de farmacia.
* **Solución MediSync:** Sistema integral desacoplado que automatiza la agenda médica, previene reservas duplicadas algorítmicamente y digitaliza el historial clínico con recetas vinculadas.

---

### Diapositiva 3: Arquitectura Técnica Desacoplada
* **Gráfico de Arquitectura:** React SPA (Vite) ⟷ API REST (Django DRF) ⟷ Base de Datos Relacional.
* **Puntos clave a exponer:**
  - Comunicación asíncrona mediante JSON con códigos HTTP semánticos (`200 OK`, `201 Created`, `400 Bad Request`).
  - Seguridad y CORS (`django-cors-headers`) restringido a los orígenes del frontend.
  - Independencia de capas: el backend puede atender aplicaciones móviles o nuevos clientes web sin alterar la lógica de negocio.

---

### Diapositiva 4: Modelo Entidad-Relación y ORM de Django
* **Gráfico del Diagrama ER:**
  - **1 a 1 (`OneToOneField`):** `User` ⟷ `PerfilMedico` y `CitaMedica` ⟷ `ConsultaHistorial`.
  - **1 a N (`ForeignKey`):** `Especialidad` ⟷ `Medico`, `Paciente` ⟷ `Citas`, `Medico` ⟷ `Citas`.
  - **N a M (`ManyToManyField` con tabla intermedia `through`):** `RecetaMedica` ⟷ `Medicamento` a través de `DetalleReceta` (almacena posología, dosis, frecuencia y duración).
* **Integridad de datos:** `unique_together = ('medico', 'fecha', 'hora')` en la base de datos para garantizar turnos únicos.

---

### Diapositiva 5: Back-End con Django REST Framework (DRF)
* **ModelSerializers:** Serializadores anidados para lectura enriquecida (`medico_detalle`, `paciente_detalle`, `historial_consulta`).
* **Validaciones a Nivel de Servidor:** Método `validate()` en el serializador que intercepta solapamientos y retorna errores claros con código `400 Bad Request`.
* **ViewSets y Acciones Personalizadas:**
  - `@action turnos-disponibles`: Cálculo dinámico de bloques libres según el horario del doctor.
  - `@action registrar-atencion`: Transacción atómica que guarda la consulta, genera la receta y prescribe medicamentos.

---

### Diapositiva 6: Front-End con ReactJS y "Lifting State Up"
* **SPA Modular:** Componentes organizados por responsabilidades (`views/`, `components/booking/`, `services/`).
* **Patrón Lifting State Up (Elevación de Estado):**
  - El componente contenedor `AgendarCitaView` mantiene el estado compartido.
  - Al seleccionar una especialidad en `EspecialidadPicker`, el cambio sube al contenedor, filtrando la lista de médicos en `MedicoPicker`, y luego actualizando la grilla horaria en `TurnosGrid`.
* **Consumo de API:** Manejo de los 3 estados obligatorios: Cargando (*Skeleton Loader*), Éxito (*Toast / Datos actualizados*) y Error (*Mensaje inline descriptivo*).

---

### Diapositiva 7: Diseño UI/UX y Directivas de TasteSkill
* **Cero Clichés de IA:** Sin degradados morados/neón artificiales ni tipografías genéricas.
* **Paleta Armónica:** Neutros profesionales (*Slate/Zinc*) con acento técnico clínico en *Emerald*.
* **Micro-interacciones:** Retroalimentación táctil `:active` (`scale-[0.98]`) en botones y badges semánticos por estado.
* **Responsividad:** Adaptabilidad garantizada en computadoras, tabletas y teléfonos móviles.

---

### Diapositiva 8: Demostración en Vivo (Flujo de la Demo - 3 Minutos)
1. **Paso 1:** Mostrar el **Dashboard** con las métricas y distribución de especialidades.
2. **Paso 2:** Ir a **"Nueva Cita"** y demostrar el *Lifting State Up*: elegir Medicina General ➔ Dr. Carlos Mendoza ➔ seleccionar fecha ➔ elegir turno libre (en verde) ➔ seleccionar paciente ➔ Guardar Cita.
3. **Paso 3:** Ir a **"Agenda y Citas"**, confirmar la cita pendiente.
4. **Paso 4:** Pulsar **"Atender Cita"**, redactar diagnóstico y agregar 2 medicamentos a la receta médica.
5. **Paso 5:** Ir a **"Pacientes"**, abrir el **"Historial Clínico"** y mostrar la consulta y la receta emitida.
6. **Paso 6:** Mostrar brevemente el **Django Admin** con los badges de estado y el `TabularInline` de la receta.

---

### Diapositiva 9: Conclusiones Técnicas
* Destacar las 5 conclusiones del informe (arquitectura desacoplada, validaciones ORM, transacciones atómicas con DRF, elevación de estado y diseño editorial).

---

### Diapositiva 10: Preguntas y Agradecimiento
* Datos de contacto del equipo y enlace al repositorio GitHub.

---

## 🎯 BANCO DE PREGUNTAS TÉCNICAS FRECUENTES DEL JURADO

### Pregunta 1: "¿Dónde y cómo evitaron que un médico tenga dos citas a la misma hora?"
> **Respuesta:** *"Lo implementamos en dos niveles de seguridad: primero a nivel de base de datos con la restricción `unique_together = ('medico', 'fecha', 'hora')` en el modelo `CitaMedica`; y segundo, a nivel del serializador DRF en el método `validate()`, donde consultamos la existencia de citas activas excluyendo las canceladas, retornando un código de error semántico `400 Bad Request` antes de que se produzca una excepción de base de datos."*

### Pregunta 2: "¿Dónde aplicaron el patrón 'Lifting State Up' en React?"
> **Respuesta:** *"Lo aplicamos en la vista `AgendarCitaView`. Los componentes `EspecialidadPicker`, `MedicoPicker` y `TurnosGrid` no tienen estado propio aislado; emiten callbacks al padre con el ID seleccionado. El componente padre centraliza el estado y le pasa a `MedicoPicker` los doctores filtrados, y a `TurnosGrid` el horario disponible. Así logramos un flujo unidireccional desacoplado y reactivo."*

### Pregunta 3: "¿Por qué usaron un modelo intermedio en el ManyToMany de Receta y Medicamento?"
> **Respuesta:** *"Porque una relación de muchos a muchos simple solo relaciona los IDs primarios. En un entorno médico real, la prescripción requiere atributos propios de la transacción: dosis (ej. 1 tableta), frecuencia (ej. cada 8 horas) y duración (ej. 5 días). Por ello creamos el modelo `DetalleReceta` y lo vinculamos mediante el parámetro `through='DetalleReceta'` en el `ManyToManyField`."*

### Pregunta 4: "¿Cómo gestionaron los 3 estados de las peticiones en React?"
> **Respuesta:** *"En el servicio centralizado `api.js` y en los componentes usamos hooks `useState` (`loading`, `error`, `data`). Mientras la promesa de Axios está pendiente, mostramos un componente `SkeletonLoader` que respeta la forma de la tabla; si la promesa se rechaza, mostramos una alerta contextual con el mensaje extraído del servidor; y al resolverse con éxito, renderizamos los datos y disparamos notificaciones tipo Toast."*
