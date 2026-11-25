# Spec de backend — Calendario y asignación de planes a grupos

> Documento para el equipo de backend (Go/Gin, repo separado). Describe cómo un plan de entrenamiento del catálogo se traduce en el calendario real de un grupo, y todo lo que pasa alrededor de eso (edición atómica, sesiones presenciales, cancelaciones, clonado por divergencia). No sigue la convención fechada de `docs/superpowers/specs/` — vive junto a `BACKEND_API_GAPS.md`/`BACKEND_TRAINING_PLANS_SPEC.md` y se actualiza in-place.
>
> **Subproyecto hermano:** `docs/BACKEND_TRAINING_PLANS_SPEC.md` cubre el catálogo reusable (Exercise/Session/TrainingPlan/PlanDay) — léase primero, este documento asume ese modelo y no lo repite. Convenciones generales (formato de respuesta, auth, IDs, nombres) son las mismas que ahí — no se listan de nuevo acá.

> **Actualización 2026-09-19 — RESUELTO:** `presencial_time` (single) pasó a `presencial_time_from`/`presencial_time_to` — toda sesión presencial necesita horario de inicio Y fin. El backend ya lo implementó y deployó (confirmado en la actualización de abajo, `FRONTEND_IMPACTO_INSTANCIACION.md` del repo backend: "los horarios viajan HH:MM (UTC) como siempre — sin cambio"). Gap 6 cerrado en `BACKEND_API_GAPS.md`.
>
> **Actualización 2026-09-20 — cambio de modelo confirmado en código (rama `feature/asignacion-por-instanciacion` del backend), rompe contrato, no es aditivo:** asignar una sesión a un día de calendario ya no guarda una referencia viva al catálogo (`session_id` como FK persistida) — el backend **instancia** (copia congelada) la sesión y sus ejercicios en tablas propias (`SessionInstance`/`ExerciseInstance`) en el momento del `PUT`, y la respuesta embebe esa copia bajo `session_instance` en vez de devolver un `session_id` crudo. Ver §3.1bis (nuevo) para el detalle completo. Consecuencias directas:
> - El **request** del `PUT` no cambia — sigue mandando `session_id` (id de catálogo) para indicar qué instanciar.
> - **Cada `PUT` con `kind=training` reinstancia de cero salvo que se omita `session_id`** — Gap 7 (`BACKEND_API_GAPS.md`) resuelto 2026-09-21: si el día ya tiene instancia y `session_id` viene `nil`, se conserva sin reinstanciar. `session_instance.session_id`/`exercises[].exercise_id` (origen de catálogo, informativo) también ya vienen poblados. `stamp` no cambia, ahí sigue siendo requerido.
> - El §5 de este documento (clonado por divergencia) queda **obsoleto** — el mecanismo que describía ya no existe, ver nota en esa sección.
> - Nuevo guard de "día cerrado": bloquea `PUT`/`DELETE`/`stamp`/`bulk`/`bulk-clear`/`shift` con `422` sobre fechas pasadas o presenciales ya empezadas — únic­a excepción, la transición a `kind=cancelled`. Ver §4.

## 1. Estado actual y por qué existe este documento

No existe ningún endpoint de calendario/asignación en el backend real — es dominio 100% nuevo, sin mock previo siquiera (a diferencia del catálogo, que corría contra mocks). El diseño reemplaza por completo un mecanismo anterior (`RunnerPlanAssignment` — asignación directa a un corredor individual, `CurrentPlanMark`, `Group.training_plan_id`) que había quedado documentado en `BACKEND_TRAINING_PLANS_SPEC.md` pero **nunca se implementó** — se descarta sin haber llegado a producción, no hace falta migración.

## 2. Decisión central: la asignación es una fila direccionada por id, no el calendario entero

**Actualización 2026-11-25 (change `asignaciones-multiples-por-dia`) — este título era cierto hasta acá, ya no.** Hasta esta fecha, un grupo tenía **una sola** entidad por fecha (`GroupCalendarDay`, `UNIQUE(group_id, date)`) y "la asignación" era, en los hechos, el día completo — no hacía falta un id propio para direccionar nada porque `(group_id, date)` ya identificaba la fila sin ambigüedad. Eso dejó de ser cierto: un grupo puede tener **N** asignaciones en la misma fecha (`GroupAssignment`, sin `UNIQUE(group_id, date)`), cada una con su propio `id`, y las rutas de escritura dejaron de ir por fecha para ir por ese id (§3.1, §4). Lo que sigue siendo cierto de la decisión original:

- Un corredor que se suma a un grupo no "recibe" una asignación — ve el calendario que ya existe, tal cual está, sin ciclo propio ni fecha de alta.
- Un plan "estampado" (drag del entrenador sobre el calendario) no queda como grupo rígido ligado al plan — copia sus datos a filas de `GroupAssignment` normales (una por actividad del `sequence_no`, pueden ser varias), indistinguibles después de cualquier fila cargada a mano. El plan es un atajo de carga masiva, no una relación persistente.
- No hay "cuántas asignaciones tiene un corredor" como concepto — hay "de cuántos grupos es miembro", y cada uno tiene su propio calendario (ahora con N asignaciones posibles por fecha).

## 3. Entidades

### 3.1 `GroupAssignment` (hasta 2026-11-25, `GroupCalendarDay`) — tabla dispersa, N filas por fecha

**Actualización 2026-11-25 (change `asignaciones-multiples-por-dia`):** renombrada de `GroupCalendarDay`, perdió `UNIQUE(group_id, date)` y ganó `position`. El nombre viejo afirmaba la invariante "una por día" que este cambio elimina.

| Campo | Tipo | Nullable | Notas |
|---|---|---|---|
| `id` | bigint PK | no | identifica la fila — con N por fecha, es lo único que la direcciona (ver §4) |
| `group_id` | bigint FK → group | no | `ON DELETE CASCADE` |
| `date` | date | no | fecha real de calendario — **no** `sequence_no` (eso es del template, esto es el calendario en sí). **Ya no `UNIQUE(group_id, date)`** — puede haber N filas con la misma `date` |
| `kind` | enum | no | `other` \| `training` \| `cancelled` — **sin `rest`** (eliminado; un día sin filas es descanso) |
| `other_name` | varchar | sí | obligatorio *solo* si `kind = 'other'` |
| `session_id` (request) / `session_instance` (response) | bigint (request) / objeto embebido (response) | sí | **asimetría real, no error de tipeo** — el `POST`/`PUT` siguen recibiendo `session_id` (id de catálogo, bigint), obligatorio si `kind = 'training'` y sin instancia previa; la fila en sí guarda `session_instance_id` (FK a la copia congelada, no a la sesión de catálogo) y la respuesta expone el objeto completo bajo `session_instance`, nunca un id crudo. Ver §3.1bis. Si `kind` pasa a `cancelled`, la instancia **se mantiene** (contexto de qué sesión era) |
| `cancelled_reason` | text | sí | obligatorio *solo* si `kind = 'cancelled'` |
| `is_presencial` | bool | no, default `false` | válido para **cualquier** `kind` (ya no exclusivo de `training`/`cancelled` — una actividad `other` presencial también es válida, ver abajo) |
| `time_from` | timestamptz | sí | **renombre de `presencial_time_from`** (solo nombre — nunca fue columna `time` de Postgres, siempre `timestamptz` con fecha centinela). Ya **no gateado por `is_presencial`**: válido para cualquier asignación, presencial o no |
| `time_to` | timestamptz | sí | **renombre de `presencial_time_to`**, misma regla — `time_to > time_from` estricto si vienen los dos |
| `location` | jsonb `{lat, lng, label?}` | sí | **renombre de `presencial_location`** — mismo shape que `PlanActivity.default_location` (ver `BACKEND_TRAINING_PLANS_SPEC.md` §3.5), obligatorio *solo* si `is_presencial = true` |
| `position` | smallint | no | **nuevo** — orden entre las asignaciones **sin horario** de un mismo día (las con horario se ordenan por `time_from`). Lo asigna el backend (`max(position)+1`), no hay endpoint de reordenamiento |
| `source_plan_id` | bigint FK → training_plan | sí | **informativo, no vinculante** — de qué plan vino el stamp que originó (o pisó) esta fila. `ON DELETE SET NULL` si se borra el plan. Nunca se usa para bloquear ediciones ni para "romper" el vínculo con el plan — ver §2 |
| `created_at` / `updated_at` | timestamptz | no | |

**Horario desacoplado de la presencialidad (change `asignaciones-multiples-por-dia`):** antes `presencial_time_from`/`_to`/`presencial_location` solo tenían sentido con `is_presencial = true`. Ahora `time_from`/`time_to` son válidos con cualquier `is_presencial` — una asíncrona puede llevar una ventana sugerida ("hacelo entre 8 y 9") sin ser presencial. `location` sigue exclusivo de `is_presencial = true`. Esto es lo que permite expresar dos asíncronas el mismo día con horarios distintos (mañana/tarde) sin tener que marcarlas presenciales.

**Validación al guardar (crear/editar/estampar), servidor nunca confía solo en el frontend:**
- `kind = 'other'` ⇒ `other_name` no nulo.
- `kind = 'training'` ⇒ `session_id` no nulo (salvo instancia previa a conservar, §3.1bis), `other_name` y `cancelled_reason` nulos.
- `kind = 'cancelled'` ⇒ `cancelled_reason` no nulo. Solo se puede transicionar a `cancelled` **desde** `kind = 'training'` — cancelar un día de descanso o vacío no tiene sentido, `422`.
- **Sin `kind = 'rest'`** (eliminado) — un día/slot sin ninguna fila es el equivalente, por ausencia.
- `time_from`/`time_to`: o vienen los dos, o ninguno — uno solo es `422`. Si vienen, `time_to > time_from` estricto.
- `is_presencial = true` ⇒ además de lo anterior, `time_from`/`time_to` pasan a ser **obligatorios** y `location` también. `is_presencial = false` ⇒ `location` se limpia a `null` (el horario puede quedar, ver arriba).
- **Nueva: superposición presencial intra-grupo (§9.1 de la spec de diseño, Gap 45.E).** Dos asignaciones presenciales del mismo grupo y la misma fecha no pueden superponerse en horario (`[from, to)` medio abierto) — `409 {message, conflicts}`, sin `force` que lo salve. `cancelled` nunca participa; una asignación no colisiona consigo misma al editarse. Convive con la colisión cross-equipo que ya existía (Gap 9, §4) — son dos chequeos distintos, uno intra-grupo y otro inter-grupo.

### 3.1bis Instanciación de sesiones (`SessionInstance`/`ExerciseInstance`)

Al hacer `PUT` con `kind='training'`, el backend copia el contenido completo de la `Session` de catálogo (nombre, descripción) y de cada `Exercise` referenciado (todos sus campos) a tablas propias — `SessionInstance`/`ExerciseInstance` — y vincula la fila de calendario a esa copia (`session_instance_id`, no `session_id`). Esa copia queda **congelada**: editar o borrar la `Session`/`Exercise` de catálogo después nunca la vuelve a tocar. Consecuencia directa: **la UI de "mostrá qué grupos tienen esta sesión asignada antes de editar" (§5, ver nota de obsolescencia) perdió su razón de ser** — editar el catálogo ya no puede afectar ninguna asignación existente.

Shape de la respuesta (`session_instance`, `null` si `kind` no es `training`/`cancelled`) — **actualizado 2026-09-21, Gap 7 resuelto:** `session_id`/`exercise_id` (origen de catálogo) ya vienen poblados en instancias nuevas, `null` en instancias creadas antes de este cambio (sin backfill):

```json
{
  "session_instance": {
    "id": 123,
    "name": "Fartlek 5K",
    "description": null,
    "session_id": 42,
    "created_at": "2026-09-20T10:00:00Z",
    "exercises": [
      {
        "id": 456, "name": "Trote", "kind": "jogging", "description": null,
        "intensity": null, "minutes": 10, "distance_m": null, "speed_kph": null,
        "muscle_group": null, "video_url": null, "exercise_id": 7,
        "role": "warmup", "repeat_count": 1, "rest_minutes": 0
      }
    ]
  }
}
```

`exercises` es siempre array (vacío posible, nunca `null`). Cada elemento combina el detalle congelado del ejercicio con `role`/`repeat_count`/`rest_minutes` del vínculo. `session_id`/`exercise_id` son **informativos, no una FK garantizada** (el origen puede estar soft-deleted) — mismo criterio que `source_plan_id` en `GroupCalendarDay`.

**Reglas confirmadas:**
- **`PUT`/`bulk` con `kind='training'` reinstancian solo si llega `session_id`** — si la asignación ya tiene instancia y se omite, se conserva tal cual (sin reinstanciar, sin borrar la vieja). Si no hay instancia previa y se omite, `422` (`ErrCalendarFieldMismatch`). En `bulk`, un `training` sin `session_id` **ya no hereda la instancia de una fila existente de esa fecha** (`bulk` es aditivo desde `asignaciones-multiples-por-dia` — la candidata siempre es nueva, copiar la instancia existente dejaría dos filas compartiendo `session_instance_id`): entra siempre al `422` de "sin instancia", tenga o no contenido previo esa fecha. **`stamp` no cambia** — ahí `session_id` sigue siendo requerido siempre. Reinstanciar (cuando sí llega `session_id`) borra la instancia vieja al reemplazarse, salvo que ya tenga feedback enganchado (se conserva huérfana).
- **`kind='cancelled'` (solo alcanzable desde `training`) conserva la instancia** — `session_instance` sigue embebido, no se manda `session_id` en ese `PUT` (ver `toAssignmentPayload` del frontend, `KEEP_CURRENT_SESSION`). **En `bulk` se rechaza siempre** (cancelar es por `assignmentId`, no por lote).

### 3.2 Shape de ubicación (`{lat, lng, label?}`)

Mismo shape en `PlanActivity.default_location` y `GroupAssignment.location` — `lat`/`lng` numéricos (float), `label` opcional (varchar, texto libre que el entrenador puede escribir además del pin, ej. "Punto de encuentro — entrada norte"). No hay geocoding del lado del backend — el frontend resuelve la posición inicial vía GPS del dispositivo y el pin final vía el picker de mapa (OpenFreeMap/MapLibre, resuelto 100% en el cliente, sin dependencia de backend para los tiles en sí). El backend solo persiste el par de coordenadas + label, no valida que el punto "exista" en ningún sentido geográfico.

## 4. Endpoints

**Actualización 2026-11-25 (change `asignaciones-multiples-por-dia`) — direccionamiento por id de asignación, no por fecha.** Con N asignaciones por `(group_id, date)`, la fecha dejó de identificar una fila. El viejo `PUT /groups/{id}/calendar/{date}` (upsert por fecha, el único camino de escritura individual que existía) **se eliminó sin convivencia** — no hay forma de direccionar "la" asignación de una fecha porque puede haber varias.

**Permisos (no cubierto por la tabla de convenciones general, se aclara acá porque es todo dato sensible/escribible):**
- `GET /groups/{id}/calendar` — el entrenador dueño del grupo, o cualquier corredor miembro (lectura). `403` para cualquier otro usuario autenticado.
- `POST`/`PUT`/`DELETE`/`stamp`/`bulk`/`bulk-clear`/`shift` (todo lo que escribe) — **solo** el entrenador dueño del grupo. `403` para corredores, incluso miembros.
- `stamp` además valida que el `plan_id` sea del mismo `owner_id` que administra el grupo — `403` si el entrenador intenta estampar un plan que no es suyo.
- `/users/{id}/next-session`, `/users/{id}/next-presencial-session`, `/users/{id}/calendar-summary`, `/users/{id}/member-calendar` y `/users/{id}/administered-calendar` — `{id}` debe ser el propio usuario autenticado (del token), `403` si no coincide. Son endpoints de "mis datos", no una consulta abierta sobre cualquier `user_id`.

| Método | Path | Body | Respuesta |
|---|---|---|---|
| `GET` | `/groups/{id}/calendar?from={date}&to={date}` | — | `200` array de `GroupAssignment` en el rango (ambos límites inclusive, obligatorios) — **puede devolver varias entradas con la misma `date`** |
| `POST` | `/groups/{id}/calendar` | `{date*, kind, other_name?, session_id?, cancelled_reason?, is_presencial?, time_from?, time_to?, location?}` | `201` `GroupAssignment` — crea una asignación nueva, **no pisa** las que ya hay en esa fecha, valida §3.1 |
| `PUT` | `/groups/{id}/calendar/assignments/{assignmentId}` | mismo shape, **sin `date`** (no se puede mover de fecha — borrar y crear) | `200` `GroupAssignment` — edita esa asignación puntual, valida §3.1 |
| `DELETE` | `/groups/{id}/calendar/assignments/{assignmentId}` | — | `204` — borra esa asignación puntual, deja las demás del día |
| `DELETE` | `/groups/{id}/calendar/{date}` | — | `204` — vacía el día completo (borra todas las filas de esa fecha, no un soft-delete) — **sin cambios** |
| `POST` | `/groups/{id}/calendar/stamp` | `{plan_id, start_date, force?, exclude_dates?}` | `201 {days: [...], same_team_warnings: [...]}` (Gap 9, wrapper) — copia cada `PlanActivity` del plan a partir de `start_date` (día 1 del plan → `start_date`, etc.), **N filas por fecha si el `sequence_no` tiene N actividades**. Si algún día del rango ya tiene **al menos una** asignación y `force` no es `true`, `409` con la lista de fechas en conflicto. **`force: true` vacía el día y reescribe con el del plan — nunca fusiona.** Un `sequence_no` sin actividades produce **cero filas**, no cuenta como conflicto y, con `force`, no vacía esa fecha. Colisión presencial cross-equipo (Gap 9) → `409 {message, conflicts}`, sin `force` que la salve (excluye las filas que el propio `force` va a reemplazar); same-team → se guarda, `same_team_warnings` en la respuesta |
| `POST` | `/groups/{id}/calendar/bulk` | `{dates: [...], kind, session_id?, other_name?, is_presencial?, time_from?, time_to?, location?}` | `200 {days: [...], same_team_warnings: [...]}` (Gap 9, wrapper) — **aditivo desde `asignaciones-multiples-por-dia`: agrega una asignación a cada fecha listada sin tocar lo que ya había** (reemplazar es `bulk-clear` + `bulk`, dos acciones explícitas). Un `training` sin `session_id` ya no hereda instancia existente (la candidata siempre es nueva) — entra siempre al `422` de sin-instancia. `kind=cancelled` se rechaza siempre (cancelar es por `assignmentId`). All-or-nothing: colisión cross-equipo o intra-grupo en cualquier fecha → `409 {message, conflicts}` con TODAS las fechas conflictivas, no se escribe nada |
| `POST` | `/groups/{id}/calendar/bulk-clear` | `{dates: [...]}` | `204` — multi-select bulk-clear, borra **todas** las asignaciones de esas fechas |
| `POST` | `/groups/{id}/calendar/shift` | `{from_date, days}` | `200 {days: [...], same_team_warnings: [...]}` (Gap 9, wrapper) — todas las filas con `date >= from_date` pasan a `date + days`. `days` entero positivo, elegido por el entrenador (no fijo a 1). All-or-nothing: `409` si el corrimiento choca dos fechas existentes, o si alguna fecha nueva colisiona en presencial (cross-equipo o intra-grupo, `{message, conflicts}`) |
| `GET` | `/users/{id}/next-session` | — | `200 {next_cancelled, next_training}` (Gap 10, resuelto), ambos nullable de forma independiente, cada uno `{group_id, group_name, date, session_name}` — `next_training` suma `is_presencial, presencial_time_from?, presencial_time_to?, presencial_location?` (`{lat, lng, label?}` — **estos campos del banner conservan el prefijo `presencial_`, no se renombraron**: este endpoint sigue sin consumidor en el frontend, ver §7. El banner de "próximo entrenamiento" SÍ existe, pero se calcula client-side (`utils/next-training-banner.js`, Tarea 16/18) sobre lo que devuelven `member-calendar`/`administered-calendar` — que sí usan los nombres sin prefijo — así que el rename no hace falta hasta que alguien consuma este endpoint). El más próximo cronológicamente de cada `kind` (`cancelled`/`training`) entre TODOS los grupos de los que es miembro, `date >= hoy` (hoy cuenta si el presencial todavía no arrancó); orden `date, time_from NULLS FIRST` (una asignación sin horario cuenta antes que una con horario el mismo día). Para el banner de "próximo entrenamiento" del home del corredor |
| `GET` | `/users/{id}/next-presencial-session` | — | `200 {group_id, group_name, team_id, team_name, date, session_name, presencial_time_from, presencial_time_to, presencial_location}` (Gap 10, resuelto; mismo prefijo sin renombrar) \| `204` si ninguno de los grupos que ADMINISTRA (`owner_id`) tiene una próxima asignación con `kind='training'`, `is_presencial=true` y `date >= hoy` (no cerrada) — la primera cronológicamente entre todos sus grupos administrados, sin importar equipo. Para el banner de "próxima sesión presencial" del home del entrenador |
| `GET` | `/users/{id}/calendar-summary` | — | `200` array de `{group_id, group_name}` — un ítem por cada grupo del que es miembro, para poblar "Mis asignaciones" (cada ítem abre `GET /groups/{id}/calendar` filtrado). Sin paginación ni detalle embebido — la pantalla de detalle pega el `GET` de calendario aparte |
| `GET` | `/users/{id}/member-calendar?from={date}&to={date}` | — | `200` array de `GroupAssignment` (Gap 11, resuelto) de TODOS los grupos de los que es miembro en el rango, cada item con `group_id`/`group_name`/`team_id`/`team_name` sumados. `400` si falta `from`/`to`, formato inválido, o `from > to`. **Desde `asignaciones-multiples-por-dia` (Gap 45.F) suma `presencial_collision`** igual que `administered-calendar` de abajo — antes nunca lo traía. Vista agregada de calendario del corredor (pieza 2) |
| `GET` | `/users/{id}/administered-calendar?from={date}&to={date}` | — | `200` mismo shape (Gap 11, resuelto), de TODOS los grupos que administra (`owner_id`). Cada día presencial que colisiona trae `presencial_collision: {type: 'same_team'\|'cross_team', conflicts: [...]}` (`cross_team` gana si hay de ambos) — incluye colisiones same-team (permitidas) y viejas de antes del guard de Gap 9; ausente si no colisiona. Misma validación de `from`/`to` que `member-calendar`. Vista agregada de calendario del entrenador (pieza 2) |

**Guard de día cerrado (`422`, confirmado en código 2026-09-20; granularidad actualizada 2026-11-25):** aplica a `POST`/`PUT`/`DELETE`/`stamp`/`bulk`/`bulk-clear` y a `shift`. Un día está "cerrado" si su fecha ya pasó en hora argentina — **no** si es hoy y el presencial ya arrancó: desde el fix de Gap 39, todo el día de hoy queda escribible hasta medianoche argentina, presencial ya empezada incluida (corrección sobre una versión anterior de este documento, que describía el guard como "cerrado pasado `presencial_time_from`" — eso dejó de ser así). **Con N asignaciones por fecha, la regla no cambió, solo sobre qué se evalúa**: crear/editar/borrar **una** asignación evalúa su propia `date`; las operaciones de día o lote evalúan cada fecha afectada, igual que antes. Mensaje siempre incluye la(s) fecha(s), incluso en el caso individual:

```json
HTTP 422
{"message": "el día de calendario está cerrado: 2026-09-19, 2026-09-22"}
```

En `bulk`/`bulk-clear`/`shift` es **todo-o-nada** — se validan todas las fechas antes de escribir y si alguna está cerrada se rechaza el lote completo, listando todas las fechas conflictivas (no solo la primera). **Única excepción: la transición a `kind=cancelled`** (desde `training`) — permitida incluso sobre un día cerrado, no repuntea nada, solo marca `cancelled_reason` y conserva la instancia.

**Colisión presencial cross-grupo (Gap 9, `BACKEND_API_GAPS.md`, RESUELTO 2026-09-22) — ahora convive con la colisión intra-grupo (Gap 45.E, `asignaciones-multiples-por-dia`):** `POST`/`PUT`/`stamp`/`bulk`/`shift` rechazan con `409 {message, conflicts}` sin `force` posible en dos casos distintos, ambos sobre overlap medio-abierto (bordes que se tocan no colisionan) y con `cancelled` nunca participando:
- **Cross-grupo (Gap 9, sin cambios):** una asignación que queda `is_presencial=true` colisiona en horario con otra presencial de un grupo de OTRO equipo del mismo `owner_id`. Colisión con un grupo del MISMO equipo no bloquea — se guarda y suma `same_team_warnings` (mismo shape que `conflicts`) a la respuesta.
- **Intra-grupo (Gap 45.E, nueva):** dos asignaciones presenciales **del mismo grupo y la misma fecha** se superponen — antes no podía pasar (una sola fila por día), ahora sí. Mismo `409`, **sin same-team warning posible** (es el mismo grupo). El chequeo mira `is_presencial`, no `kind` — una charla (`other`) presencial y un entrenamiento presencial del mismo grupo colisionan igual. Una asignación nunca colisiona consigo misma al editarse.

Ver tabla de arriba para el shape exacto por endpoint (rompió el shape de respuesta de `stamp`/`bulk`/`shift`, ahora wrapeado).

## 5. [OBSOLETO] Editar una `Session` con asignaciones activas — clonado por divergencia

> **Eliminado del backend, confirmado en código (rama `feature/asignacion-por-instanciacion`, 2026-09-20).** Esta sección describía un mecanismo que ya no existe — dejaba de tener sentido apenas se implementó la instanciación (§3.1bis): una sesión asignada al calendario ya no mantiene ninguna referencia viva al catálogo, así que editar la sesión de origen no puede "repuntear" nada que ya esté asignado. Consecuencias concretas para el frontend:
> - `PUT /sessions/{id}` ya **no acepta** `exclude_group_ids`/`clone_name`/`clone_description` — si se mandan, se ignoran en silencio (sin `400`, sin warning).
> - `GET /sessions/{id}/assigned-groups` fue **eliminado**, responde `404`. Sin reemplazo — no hace falta, no hay nada que repuntear.
> - Cualquier UI de catálogo que mostrara "esta sesión está asignada en estos grupos, ¿desmarcás alguno antes de editar?" queda descartada — no aplica más.
>
> Se mantiene el contenido original abajo solo como referencia histórica de un diseño ya no vigente — no implementar nada de lo que sigue.

Una sesión asignada en el calendario de un grupo **mantiene referencia viva** al catálogo (`GroupCalendarDay.session_id`) — editar la sesión en el catálogo (`PUT /sessions/{id}`, ver `BACKEND_TRAINING_PLANS_SPEC.md` §4) actualiza automáticamente lo que ve cualquier grupo que la tenga asignada, salvo que el entrenador pida explícitamente lo contrario para algunos grupos.

**Flujo (histórico, ya no vigente):**

1. Antes de mostrar el form de edición de una sesión, el frontend pide `GET /sessions/{id}/assigned-groups` → `200` array de `{group_id, group_name}` (distinct, de cualquier `GroupCalendarDay.session_id` = esa sesión, sin importar la fecha). Si viene vacío, edición normal, sin checklist.
2. Si no viene vacío, el frontend muestra el checklist (todos tildados por default) y el entrenador destilda 0+ grupos.
3. Al confirmar, `PUT /sessions/{id}` recibe 3 campos adicionales opcionales en su body — `{..., exclude_group_ids?: [...], clone_name?, clone_description?}`. `clone_name`/`clone_description` son **del `PUT`**, no del endpoint público `POST /sessions/{id}/clone` (que sigue sin body, ver doc de catálogo) — son la forma en que el frontend manda lo que el entrenador haya editado en los campos "nombre y descripción" del clon que se le muestran en el momento de destildar grupos.
   - Si `exclude_group_ids` viene vacío u omitido: `PUT` normal, todos los grupos ven el cambio (comportamiento ya descripto en el doc de catálogo). `clone_name`/`clone_description` se ignoran si vienen igual (no hay clon que crear).
   - Si trae ids, el backend, **antes** de aplicar el update:
     a. crea un clon de la sesión tal como está *antes* de este `PUT` (mismo mecanismo interno que `POST /sessions/{id}/clone`, pero con `name`/`description` = `clone_name`/`clone_description` si vinieron, o el sufijo default `" (copia)"` si no),
     b. hace `UPDATE GroupCalendarDay SET session_id = <clon.id> WHERE group_id IN (exclude_group_ids) AND session_id = {id}` (todas las fechas, no solo una),
     c. recién ahí aplica el resto del `PUT` (los campos normales de sesión) a la sesión original — la comparten los grupos que quedaron tildados (los no listados en `exclude_group_ids`) más el catálogo en general (nuevas asignaciones futuras).
   - Todo el paso 3 es una transacción — si el `PUT` final falla, se revierte también el clonado/repunteo.

**Un solo clon compartido**: si se destildan 3 grupos en la misma edición, los 3 pasan a apuntar al mismo clon nuevo (no 3 clones independientes).

## 6. Borrado de `Session` con calendarios activos

> **Actualización 2026-09-20:** con la instanciación (§3.1bis), esto ya no requiere ningún cuidado especial de parte del backend en relación al calendario — una vez asignado un día, la fila de calendario referencia una `SessionInstance` congelada, totalmente independiente de la `Session` de catálogo. Borrar (o editar) la `Session` original no afecta ninguna asignación existente, pasada o futura, sin necesidad de borrado lógico pensado para este caso puntual. El borrado lógico del catálogo (`deleted_at`/`archived`, `BACKEND_TRAINING_PLANS_SPEC.md` §5) puede seguir existiendo por otras razones del catálogo en sí, pero no es un requisito que imponga el calendario.

## 7. Fuera de alcance / decisiones diferidas

- **Tracking de completado**: el detalle de "Mis asignaciones" del corredor por ahora solo muestra el calendario (§4, `GET /groups/{id}/calendar`) — "cumplido/pendiente" y logros/estadísticas quedan sin mecanismo, a diseñar cuando se aborde tracking real de sesiones.
- **Monitoreo en tiempo real** de la ubicación de los participantes durante una sesión presencial (puntos en un mapa en vivo) — mencionado como idea a futuro por el usuario, no es parte de este diseño. Cuando se aborde, es un feature completamente distinto (streaming de ubicación, consentimiento/privacidad, vista de mapa en vivo), no una extensión de `presencial_location`.
- **Reuso del `LocationPicker`** para ubicación de equipo o de usuario (perfil) — el componente se construye pensado para ser reusable, pero ningún otro dominio lo consume todavía. No agregar columnas de ubicación a `Team`/`User` como parte de este trabajo.
- **Multi-sesión por día — RESUELTO 2026-11-25 (change `asignaciones-multiples-por-dia`).** Hasta esa fecha estaba listado acá como diferido: cada `GroupCalendarDay` tenía una sola sesión/actividad, anotado como pendiente desde el rediseño de catálogo. Ya no aplica — un grupo puede tener N asignaciones (`GroupAssignment`) en la misma fecha, cada una direccionada por su propio `id` (§3.1, §4). Detalle completo en `docs/superpowers/specs/2026-11-21-multi-assignment-per-day-design.md`.
- **Notificaciones** al estampar un plan, editar un día, o cancelar una sesión — ninguna todavía.
- **Concurrencia**: dos entrenadores editando el calendario del mismo grupo al mismo tiempo no tiene ningún mecanismo de lock — last-write-wins, aceptable para el tamaño de equipo actual.

## 8. Diagrama de relaciones

**Actualización 2026-11-25:** `GROUP_CALENDAR_DAY` → `GROUP_ASSIGNMENT`; `presencial_time_from`/`presencial_time_to`/`presencial_location` → `time_from`/`time_to`/`location`; sumó `position`; perdió la unicidad implícita de `(group_id, date)` (la relación `GROUP ||--o{ GROUP_ASSIGNMENT` ya era "uno a muchos" en la notación, pero hasta este cambio en la práctica el `GET` siempre devolvía a lo sumo una fila por fecha — ahora puede devolver N).

```mermaid
erDiagram
    GROUP_ASSIGNMENT {
        bigint id PK
        bigint group_id FK
        date date
        varchar kind
        varchar other_name
        bigint session_instance_id FK
        text cancelled_reason
        bool is_presencial
        timestamptz time_from
        timestamptz time_to
        jsonb location
        smallint position
        bigint source_plan_id FK
    }

    SESSION_INSTANCE {
        bigint id PK
        varchar name
        varchar description
        timestamptz created_at
    }

    GROUP ||--o{ GROUP_ASSIGNMENT : "tiene calendario (N por fecha)"
    GROUP_ASSIGNMENT ||--o| SESSION_INSTANCE : "asignada en (kind=training/cancelled) — copia congelada, session_id/exercise_id informativos hacia SESSION/EXERCISE (Gap 7)"
    TRAINING_PLAN ||--o{ GROUP_ASSIGNMENT : "estampó (informativo, source_plan_id)"
```

`GROUP` y `TRAINING_PLAN` están definidos en `BACKEND_TRAINING_PLANS_SPEC.md` (y `GROUP` en el dominio de equipos, ya real) — no se repiten acá. `SESSION_INSTANCE` (y `EXERCISE_INSTANCE`, no diagramada por brevedad) son tablas internas del backend, propias de la instanciación (§3.1bis) — la relación con `SESSION`/`EXERCISE` de catálogo es informativa (`session_id`/`exercise_id`, Gap 7 resuelto), nunca vinculante.
