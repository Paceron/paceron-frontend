# Spec de backend — Planes de entrenamiento, Sesiones y Ejercicios

> Documento para el equipo de backend (Go/Gin, repo separado). Describe el **catálogo** (ejercicios, sesiones, planes-template) tal como lo modela y necesita el frontend hoy, para implementar los endpoints reales que hoy no existen (ver `docs/BACKEND_API_GAPS.md`, Gap 4). No es una spec de frontend — no sigue la convención fechada de `docs/superpowers/specs/`, vive junto a `BACKEND_API_GAPS.md`/`BACKEND_DEFINITIONS.md` y se actualiza in-place a medida que el diseño evolucione.
>
> **Subproyecto hermano:** la asignación de planes a grupos (calendario, sesiones presenciales, cancelaciones, etc.) tiene spec propia en `docs/BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md` — este documento cubre únicamente el catálogo reusable (Exercise/Session/TrainingPlan/PlanDay), no cómo se asigna ni se calendariza.

## 1. Estado actual y por qué existe este documento

Todo el módulo de catálogo — planes, sesiones, ejercicios — corre 100% contra mocks in-memory (`services/__mocks__/*.js`). `services/exercises.js`, `services/sessions.js` y `services/trainingPlans.js` ya tienen las rutas REST esperadas escritas (mismo estilo que `services/teams.js`, que sí es real), pero son inalcanzables: `USE_MOCKS` siempre gana porque no hay ningún endpoint real que probar. Este documento formaliza ese contrato ya especulado por el frontend, completándolo donde hacía falta (reglas de validación, tipos exactos, qué pasa al borrar algo referenciado).

**Nota de reconciliación** (para quien mire el historial de git del frontend y encuentre versiones contradictorias): el modelo descripto acá combina dos cambios que se hicieron en ramas separadas y **nunca convivieron en una sola rama del frontend**:
- El modelo de **Sesión** con lista libre de ejercicios y rol por ejercicio (en vez de 3 bloques fijos) viene de la rama `feature/session-exercises-rework`.
- El modelo de **Ejercicio** con `intensity` opcional (independiente del tipo) viene de la rama `feature/exercise-name-auto-compose`. Esa rama tenía `description` obligatoria — la rama `feature/catalog-redesign` (2026-09-11) la volvió opcional (ver §3.1), como parte de un pulido más amplio del catálogo (ver también §4, clonar ejercicios/sesiones).

Ambas ramas seguían sin mergear a `develop` (ni entre sí) al momento de escribir esto. Lo que sigue es el diseño combinado — la versión realmente vigente del dominio — no lo que hoy corre en `develop`.

## 2. Convenciones a respetar

Ya establecidas por los dominios reales existentes (equipos, usuarios, tiers) — este dominio nuevo debe seguir el mismo estilo, no inventar uno propio:

| Convención | Detalle |
|---|---|
| Prefijo de ruta | `/api/v1/...` (parte de la base URL, no se repite en cada path de este documento) |
| Auth | Header `Authorization: Bearer <token>` en todos los endpoints |
| Formato de respuesta | JSON plano — un listado devuelve un array directo (`[ {...}, {...} ]`), sin envelope tipo `{data: [...]}` |
| Paginación | Ninguna — los listados devuelven todo, filtrable por un query param simple (`owner_id`, `user_id`, etc.) |
| Errores | Body `{ "message": "..." }` + status code semántico (`404` no encontrado, `422` violación de regla de negocio, `400` payload inválido) |
| IDs | Numéricos (`bigint`/`SERIAL`), no UUID — consistente con todo el resto del dominio |
| Nombres | DTO en `snake_case`, el frontend normaliza a `camelCase` (`services/normalizers.js`, mismo patrón `toXModel`/`toCreateXPayload` ya usado por equipos/tiers/pagos) |
| Timestamps | `created_at`/`updated_at` en toda entidad de nivel superior, formato ISO 8601 |

## 3. Entidades

### 3.1 `Exercise`

| Campo | Tipo | Nullable | Notas |
|---|---|---|---|
| `id` | bigint PK | no | |
| `owner_id` | bigint FK → user | no | el entrenador dueño del catálogo |
| `name` | varchar | no | texto libre |
| `description` | text | **sí** | opcional (decisión 2026-09-11, reemplaza el modelo anterior donde era obligatoria junto con `name` — ver nota de reconciliación en §1 y §6) |
| `kind` | enum | no | `walking` \| `jogging` \| `elongation` \| `cruising` \| `running` |
| `intensity` | enum | sí | `light` \| `moderate` \| `vigorous` — **independiente del `kind`**, cualquier tipo puede tener cualquier intensidad o ninguna |
| `minutes` | int | sí | |
| `distance_m` | int | sí | metros |
| `speed_kph` | numeric(4,1) | sí | km/h |
| `muscle_group` | enum | sí | `cuadriceps` \| `isquiotibiales` \| `gemelos` \| `gluteos` \| `aductores` \| `psoas` \| `lumbares` \| `core` |
| `video_url` | text | sí | reservado a futuro, hoy siempre `null` — no migrar el shape cuando se implemente |
| `created_at` / `updated_at` | timestamptz | no | |

**Regla de negocio clave — nada de esto depende del `kind`**: `intensity`, `minutes`, `distance_m`, `speed_kph` y `muscle_group` son **todos opcionales y válidos para cualquier tipo**, sin ninguna combinación obligatoria u prohibida por `kind`. Se llegó a esto después de intentar (y descartar) mapear qué campo corresponde a cada tipo — terminaba siendo más complejidad de la que valía dado lo variado que es un ejercicio real. El backend no debe agregar sus propios CHECK constraints acoplando `kind` a estos campos.

### 3.2 `Session`

| Campo | Tipo | Nullable | Notas |
|---|---|---|---|
| `id` | bigint PK | no | |
| `owner_id` | bigint FK → user | no | |
| `name` | varchar | no | |
| `description` | text | sí | a diferencia de `Exercise.description`, acá es opcional |
| `created_at` / `updated_at` | timestamptz | no | |

### 3.3 `SessionExercise` (tabla propia, no un array embebido)

| Campo | Tipo | Nullable | Notas |
|---|---|---|---|
| `id` | bigint PK | no | |
| `session_id` | bigint FK → session | no | `ON DELETE CASCADE` (si se borra la sesión, se borran sus filas de esta tabla) |
| `exercise_id` | bigint FK → exercise | no | ver §5 sobre qué pasa si se borra el ejercicio referenciado |
| `role` | enum | no | `warmup` \| `main` \| `cooldown` |
| `repeat_count` | int | no, default `1` | `1` = "una sola vez" |
| `rest_minutes` | int | no, default `0` | |

**Regla de negocio clave**: una sesión puede tener **cualquier cantidad de ejercicios por rol** (no es 1 slot fijo por rol) — la única regla es que al guardar debe haber **al menos 1 ejercicio de cada uno de los 3 roles**. El orden de las filas dentro de un `role` no tiene un campo explícito de posición — el frontend siempre reenvía la lista completa en el orden que quiere mostrar, así que **`PUT` reemplaza el conjunto entero de `SessionExercise` de esa sesión**, no lo parchea fila por fila; conviene preservar el orden de inserción del array recibido (ej. autoincremental `id` como desempate de orden).

### 3.4 `TrainingPlan`

| Campo | Tipo | Nullable | Notas |
|---|---|---|---|
| `id` | bigint PK | no | |
| `owner_id` | bigint FK → user | no | el entrenador dueño — el plan es reusable/asignable a cualquiera de sus equipos/grupos/corredores, no pertenece a un equipo |
| `name` | varchar | no | |
| `description` | text | sí | |
| `day_count` | bigint | no | **nuevo (2026-11-25, change `asignaciones-multiples-por-dia`)** — cantidad de días del plan, entre 2 y 31. **Mandado por el cliente, autoritativo, nunca derivado de las filas de `PlanActivity`** (§3.5) |
| `created_at` / `updated_at` | timestamptz | no | |

**Sin caducidad propia** (decisión 2026-09-10, reemplaza el modelo
anterior de `duration_days` 7/14 con `status` derivado) — un plan es un
template puro, reusable indefinidamente. La noción de "vigencia" se
resuelve en el calendario de cada grupo (`docs/BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md`),
no en el plan en sí.

### 3.5 `PlanActivity` (hasta 2026-11-25, `PlanDay`) — N filas por `sequence_no`, entre 2 y `day_count` slots por plan

**Actualización 2026-11-25 (change `asignaciones-multiples-por-dia`):** renombrada de `PlanDay`. Antes había **a lo sumo una** fila por `sequence_no` (direccionada por `(plan_id, sequence_no)`); ahora puede haber **N**, cada una con su propio `id` y un `position` que ordena dentro del slot. Un `sequence_no` puede repetirse (varias actividades el mismo día del plan) o no tener ninguna fila (día de descanso del plan — sin representación `rest`, ver abajo).

| Campo | Tipo | Nullable | Notas |
|---|---|---|---|
| `id` | bigint PK | no | **nuevo** — antes la fila se direccionaba por `(plan_id, sequence_no)`, ahora por `id` propio |
| `plan_id` | bigint FK → training_plan | no | `ON DELETE CASCADE` |
| `sequence_no` | bigint | no | `1`..`day_count`. **Ya no único por plan** — puede repetirse (N actividades el mismo día) y tener huecos (día sin actividad) |
| `position` | bigint | no | **nuevo** — orden entre las actividades de un mismo `sequence_no`. `UNIQUE(plan_id, sequence_no, position)` |
| `kind` | enum | no | `other` \| `training` — **sin `rest`** (eliminado; un `sequence_no` sin filas es descanso, ver abajo) |
| `other_name` | varchar | sí | obligatorio *solo* si `kind = 'other'` |
| `session_id` | bigint FK → session | sí | obligatorio *solo* si `kind = 'training'` |
| `default_presencial` | bool | no, default `false` | ver `docs/BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md` §3 — válido para **cualquier** `kind` (ya no exclusivo de `training`, mismo desacople que `GroupAssignment.is_presencial`) |
| `default_time_from` | timestamptz | sí | horario default de inicio (24h) que hereda la asignación de calendario al estamparse este plan — **ya no gateado por `default_presencial`**: válido con cualquier valor (si vienen los dos, `to > from`; uno solo es inválido) |
| `default_time_to` | timestamptz | sí | horario default de fin (24h), misma lógica que `default_time_from`, posterior a él |
| `default_location` | jsonb `{lat, lng, label?}` | sí | ubicación default — obligatoria *solo* si `default_presencial = true` |

Los nombres `default_*` **no se renombraron** (a diferencia de los de `GroupAssignment`, que perdieron el prefijo `presencial_`) — siguen siendo exactamente lo que dicen: valores que el stamp copia, no datos en vigencia. Son puramente informativos para el momento del stamp (ver doc de asignaciones) — no afectan nada del catálogo en sí, y cambiarlos después no toca calendarios ya estampados con el valor anterior.

**Sin `day_of_week`** (decisión 2026-09-10) — un plan-template ya no se
ata a un día real de la semana; los días son puramente secuenciales
(`sequence_no`). Esto reemplaza el modelo anterior de exactamente 7
filas, una por cada día de la semana.

**`day_count` en `TrainingPlan` (nuevo, §3.4) es autoritativo — ya no se deriva de las filas.** Con `sequence_no` no único y con huecos, la cantidad de días del plan no se puede inferir de `max(sequence_no)` de las filas existentes: un plan de 7 días con el día 7 vacío no tiene fila `sequence_no=7`, y derivar lo acortaría a 6.

**Validación al crear/editar un plan** (ya implementada del lado mock,
el backend debe re-validarla, nunca confiar solo en el frontend):
- `day_count` entre 2 y 31 (mandado por el cliente, no derivado).
- Todo `sequence_no` cae en `1..day_count`. **Ya no se exige "sin huecos ni repetidos"** — puede haber huecos (slot sin actividad) y repetidos (N actividades el mismo slot).
- `kind = 'training'` ⇒ `session_id` no nulo (y `other_name` nulo).
- `kind = 'other'` ⇒ `other_name` no nulo (y `session_id` nulo).
- **Sin `kind = 'rest'`** (eliminado) — enviar un slot con `activities: []` u omitirlo del array son equivalentes, los dos significan "sin actividad ese día" (ver §4, shape anidado del body).

### 3.6 Asignación — no vive en este documento

**Superado 2026-09-12.** Este documento tuvo hasta esta fecha un §3.6 (`RunnerPlanAssignment`, asignación directa a un corredor individual) y un §3.7 (`CurrentPlanMark`) más un campo `Group.training_plan_id` — los tres describían un mecanismo de asignación simple que **nunca se llegó a implementar en el backend real** (siempre `null`/mock) y que el usuario reemplazó por un diseño distinto antes de que se implementara. Se ven todavía en el historial de git de este archivo si hace falta contexto, pero no son una referencia válida.

El modelo vigente — asignación siempre a un **grupo** (nunca a un corredor individual), calendario por grupo con días editables atómicamente, sesiones presenciales, cancelaciones — vive en `docs/BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md`. `CurrentPlanMark` no tiene reemplazo directo: en el modelo nuevo "la asignación" de un corredor es, para cada grupo del que es miembro, el calendario de ese grupo — no hay un concepto de "marcar un plan como actual" entre varias asignaciones.

## 4. Endpoints

### Exercise

| Método | Path | Body | Respuesta |
|---|---|---|---|
| `GET` | `/exercises?owner_id={id}` | — | `200` array de `Exercise` |
| `GET` | `/exercises/{id}` | — | `200` `Exercise` \| `404` |
| `POST` | `/exercises` | `{owner_id, name, description?, kind, intensity?, minutes?, distance_m?, speed_kph?, muscle_group?}` | `201` `Exercise` — solo `owner_id`/`name`/`kind` son obligatorios (ver §3.1) |
| `PUT` | `/exercises/{id}` | igual shape que `POST` | `200` `Exercise` \| `404` — reemplazo completo, el frontend siempre manda el form entero |
| `DELETE` | `/exercises/{id}` | — | `204` \| `404` — ver §5, no bloquear por estar en uso |
| `POST` | `/exercises/{id}/clone` | — | `201` nuevo `Exercise` (mismo `owner_id`, copia de todos los campos, nombre con sufijo `" (copia)"`) — no hereda usos: una sesión que referenciaba el original sigue apuntando al original, no al clon |

### Session

| Método | Path | Body | Respuesta |
|---|---|---|---|
| `GET` | `/sessions?owner_id={id}` | — | `200` array de `Session` (con `exercises` embebido en la respuesta) |
| `GET` | `/sessions/{id}` | — | `200` `Session` \| `404` |
| `POST` | `/sessions` | `{owner_id, name, description?, exercises: [{exercise_id, role, repeat_count?, rest_minutes?}]}` | `201` `Session` — validar ≥1 ejercicio por rol (§3.3) |
| `PUT` | `/sessions/{id}` | igual shape | `200` `Session` \| `404` — `exercises` reemplaza el conjunto entero. **Si la sesión tiene ≥1 asignación en algún calendario de grupo**, ver el flujo de clonado por divergencia en `docs/BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md` §5 antes de aplicar este `PUT` a ciegas |
| `DELETE` | `/sessions/{id}` | — | `204` \| `404` — ver §5 |
| `POST` | `/sessions/{id}/clone` | — | `201` nueva `Session` (mismo `owner_id`, copia profunda de `exercises`, nombre con sufijo `" (copia)"`) — no hereda usos en planes |

### TrainingPlan

**Actualización 2026-11-25 (change `asignaciones-multiples-por-dia`) — `days` anidado, no plano.** Las rutas no cambian, pero el shape de `days` pasa de un array plano de `PlanDayRequest` (uno por `sequence_no`) a un array de **slots** `{sequence_no, activities: [...]}`, porque un `sequence_no` ahora puede tener N actividades. Ejemplo:

```json
{
  "name": "Base 4 semanas",
  "description": "…",
  "day_count": 7,
  "days": [
    { "sequence_no": 1, "activities": [
        { "position": 1, "kind": "training", "session_id": 12,
          "default_presencial": false, "default_time_from": "08:00", "default_time_to": "09:00" },
        { "position": 2, "kind": "training", "session_id": 31,
          "default_presencial": true, "default_time_from": "18:00", "default_time_to": "19:30",
          "default_location": { "lat": -31.4, "lng": -64.2, "label": "Pista municipal" } }
      ] },
    { "sequence_no": 3, "activities": [] }
  ]
}
```

Un `sequence_no` puede omitirse del array o traer `activities: []` — son equivalentes, los dos dicen "este día no tiene actividad" (ya no hay `kind: 'rest'`). `day_count` viaja siempre, en el `POST`/`PUT`/respuesta, y es autoritativo (§3.4) — no se deriva de `days`.

| Método | Path | Body | Respuesta |
|---|---|---|---|
| `GET` | `/training-plans?owner_id={id}` | — | `200` array de `TrainingPlan` (con `day_count` y `days` anidado embebidos) |
| `GET` | `/training-plans/{id}` | — | `200` `TrainingPlan` \| `404` |
| `POST` | `/training-plans` | `{owner_id, name, description?, day_count, days: [...slots]}` (`day_count` entre 2 y 31) | `201` — validar §3.5 |
| `PUT` | `/training-plans/{id}` | parcial — solo las claves presentes se actualizan; si viene `days`, debe ser el set completo (reemplaza todas las actividades del plan, no un patch fila por fila) y válido de nuevo contra `day_count` | `200` \| `404` |
| `DELETE` | `/training-plans/{id}` | — | `204` \| `404` — un plan borrado puede tener calendarios de grupo que lo estamparon en el pasado; esas filas de calendario NO se tocan (ya copiaron los datos físicamente), solo se les pone `source_plan_id = null` (ver `docs/BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md` §3) |
| `POST` | `/training-plans/{id}/clone` | — | `201` nuevo `TrainingPlan` (mismo `owner_id`, copia profunda de `days`/`day_count`) |

## 5. Borrar algo que está referenciado en otro lado

El frontend **permite** borrar un `Exercise`/`Session` en uso (con una confirmación que lista dónde se usa, no un bloqueo duro — ver `docs/superpowers/specs/2026-09-03-exercises-sessions-catalog-design.md`). Esto es distinto de borrar un `TrainingPlan` (§4 — no hay cascada real, solo se limpia `source_plan_id` en el calendario). Para `Exercise`/`Session`, **no se recomienda un DELETE físico con `ON DELETE RESTRICT`** (rompería el flujo ya decidido del frontend) ni `CASCADE`/`SET NULL` silencioso (corrompería sesiones/planes existentes sin avisar). Recomendación: **borrado lógico** (`deleted_at`/`archived` en `Exercise`/`Session`) — el catálogo activo filtra por no-borrado, pero las filas siguen resolviendo correctamente en sesiones/planes ya creados que las referencian. Queda como decisión abierta del equipo de backend, no algo que el mock actual resuelva bien (hoy simplemente filtra el array en memoria, sin backend real detrás).

## 6. Fuera de alcance / decisiones diferidas

Ya señaladas en las specs de frontend, documentadas acá para que el backend no las de por sentado:
- Unidad de `speed_kph` — hoy siempre km/h, se evaluó y descartó introducir min/km para no arriesgar bugs de parseo.
- `holdSeconds` (segundos de sostenimiento) para ejercicios de elongación — no existe todavía.
- Carga real de `video_url` (foto/video del ejercicio) — el campo existe reservado, sin flujo de subida.
- Versionado de plan al editar — editar un plan NO afecta calendarios ya estampados (el stamp copia los datos físicamente, ver `docs/BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md` §3), así que no hace falta snapshot. Distinto es el caso de `Session` editada con asignaciones activas, que sí tiene su propio mecanismo de clonado — ver ese mismo doc §5, no confundir los dos.
- Notificaciones al estampar/editar un calendario de grupo.
- Tracking de progreso/completado de una sesión o un día (ver `docs/BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md` §7).
- Por qué `name` es texto libre y no se deriva de `kind`/`intensity`/etc.: se probó (y se descartó) un nombre 100% auto-compuesto por características — terminaba siendo más complejidad de la que valía dado lo variado que es un ejercicio real. `description` nació en ese momento como el lugar para contexto adicional, obligatoria; pasó a opcional en 2026-09-11 al notar que en la práctica se dejaba vacía casi siempre — no se le pide al entrenador un campo que no aporta si no quiere completarlo.
- **Selección múltiple/acciones en bloque del catálogo de ejercicios** (clonar N, eliminar N, adjuntar N a una sesión existente) son **client-side**: el frontend repite la request individual (`POST .../clone`, `DELETE`, `PUT` de la sesión destino) una vez por ítem seleccionado — no hay ni se espera un endpoint de batch (`POST /exercises/bulk-delete` o similar).

## 7. Diagrama de relaciones

```mermaid
erDiagram
    EXERCISE {
        bigint id PK
        bigint owner_id FK
        varchar name
        text description
        varchar kind
        varchar intensity
        int minutes
        int distance_m
        numeric speed_kph
        varchar muscle_group
        text video_url
    }
    SESSION {
        bigint id PK
        bigint owner_id FK
        varchar name
        text description
    }
    SESSION_EXERCISE {
        bigint id PK
        bigint session_id FK
        bigint exercise_id FK
        varchar role
        int repeat_count
        int rest_minutes
    }
    TRAINING_PLAN {
        bigint id PK
        bigint owner_id FK
        varchar name
        text description
    }
    PLAN_DAY {
        bigint plan_id FK
        int sequence_no
        varchar kind
        varchar other_name
        bigint session_id FK
        bool default_presencial
        time default_time_from
        time default_time_to
        jsonb default_location
    }

    SESSION ||--o{ SESSION_EXERCISE : contiene
    EXERCISE ||--o{ SESSION_EXERCISE : "referenciado por"
    TRAINING_PLAN ||--|{ PLAN_DAY : "tiene entre 2 y 31"
    SESSION ||--o{ PLAN_DAY : "referenciada (kind=training)"
```

Asignación/calendario (`GroupCalendarDay` y relacionados) vive en el diagrama de `docs/BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md`, no acá.
