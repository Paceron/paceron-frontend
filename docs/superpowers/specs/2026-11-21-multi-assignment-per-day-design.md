# Múltiples asignaciones por día — diseño

Rama: `feature/multi-assignment-per-day` (worktree, cortada de `fix/ux-audit-improvements`).
Amenda: `docs/BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md`, `docs/BACKEND_TRAINING_PLANS_SPEC.md`.

## 1. Intención y por qué

Hoy un grupo tiene **una** actividad por día: `GroupCalendarDay` con `UNIQUE(group_id, date)`.
Un `PlanDay` del catálogo también es uno por `sequence_no`.

El supervisor del proyecto viene de entrenar en un equipo de running donde el plan repartía
contenido **por momento del día**: a la mañana una sesión de fuerza, a la tarde una de cardio.
Ese es el caso que el modelo actual no puede representar — y no es un caso de borde, es cómo
trabaja cualquier plan con más de un estímulo diario.

El objetivo es levantar esa restricción de uno-por-día en los tres lugares donde hoy está
cableada (calendario de grupo, plan del catálogo, vistas agregadas de corredor y entrenador),
y mostrar el día resultante de una forma que no se vuelva ilegible cuando haya 6 cajas.

Dos cambios que vienen pegados al mismo pedido:

- **"Descanso" deja de ser una opción.** Un día sin asignaciones **es** un día de descanso. No
  tiene sentido ver una caja que dice "Descanso" en el calendario: no significa nada que la
  ausencia no diga ya.
- **El horario deja de ser exclusivo de las presenciales.** Una asíncrona sigue siendo
  "hacelo cuando puedas en el día", pero el entrenador puede opcionalmente acotarle una ventana
  ("esto, entre 8 y 9"). Es lo que hace que el caso mañana/tarde se pueda expresar sin obligar a
  que todo sea presencial.

El proyecto apunta a uso amateur, no semiprofesional. Esto no cambia eso: es profundidad
opcional, no obligatoria. Un entrenador que asigna una cosa por día sigue trabajando igual.

## 2. Objetivos

1. Un grupo puede tener N asignaciones en una misma fecha, de tipos distintos.
2. Un día de un plan puede tener N actividades, de tipos distintos, y el stamp las baja todas.
3. Dentro de un mismo grupo, dos presenciales no pueden superponerse en horario. Rechazo duro.
4. Entre asíncronas no hay restricción de superposición, con o sin ventana horaria.
5. Las vistas de un día (grupo y agregada) muestran una grilla horaria tipo Google Calendar:
   franja superior para lo que no tiene horario, columna de horas para lo que sí, con la caja
   abarcando el alto de su ventana.
6. "Descanso" desaparece como asignación elegible y como fila almacenada.
7. Todo lo que hoy se ve sigue viéndose: actividades no tipificadas (`other`) y sesiones
   canceladas entran en la grilla como cualquier otra asignación.

## 3. No objetivos

- **No** se rediseña el ancho del shell de escritorio ni se recuperan las franjas laterales
  desperdiciadas. El usuario lo quiere, es trabajo aparte, en su propia rama.
- **No** se toca el módulo de sesión en vivo, el registro de feedback, la asistencia ni el
  dashboard. Todos cuelgan de `session_instance_id`, que sigue viviendo en la asignación — no
  en el día — así que no se enteran del cambio.
- **No** se agrega drag-and-drop en la grilla del día (mover una caja arrastrándola). La grilla
  es de lectura + tap para editar. Arrastrar es el sub-proyecto de calendario ya anotado en
  `docs/DRAG_AND_DROP_GUIDE.md`.
- **No** se agrega recurrencia ("todos los martes a las 18"). Hoy eso se hace con `bulk` sobre
  fechas seleccionadas y sigue igual.
- **No** se agrega colisión bloqueante para el corredor entre equipos distintos (ver §6.3).

## 4. Anti objetivos

Cosas que harían fracasar el cambio aunque funcione:

- Que el entrenador que asigna una cosa por día tenga que pasar por pasos nuevos. El flujo de
  "un día, una sesión" tiene que quedar igual de corto que hoy.
- Que la grilla del día se vuelva el único camino y en mobile haya que hacer zoom para leer un
  título.
- Que queden dos representaciones del mismo estado (un día vacío y un día con una fila
  `kind='rest'`), obligando a cada consumidor a chequear las dos.
- Que un día con 6 asignaciones necesite 6 requests para armarse.

## 5. Restricciones

- Backend Go/Gin + GORM con `AutoMigrate`, repo separado (`Paceron/paceron-backend`, rama
  `develop`). No hay migraciones SQL manuales: el cambio de schema se expresa en los structs, y
  los borrados de datos (las filas `rest`) van como script o SQL puntual, no como migración
  versionada.
- `AutoMigrate` **no borra columnas ni constraints** por su cuenta: eliminar
  `UNIQUE(group_id, date)` y el valor `rest` del enum necesita SQL explícito.
- El frontend es Expo (RN + RN Web). La grilla tiene que funcionar en nativo y en web a
  cualquier ancho (regla de responsive web obligatoria, `CLAUDE.md`).
- Sin tests de render de componentes (convención del repo). Toda la lógica nueva que se pueda
  testear tiene que vivir en módulos puros (`utils/`), separada del componente.
- `nativeID` + `testID` obligatorios en todo componente visual nuevo (regla de lint
  `local/require-native-id`).
- Los selects van por `ResponsiveSelectField` (regla de lint `local/no-direct-select-field`).
- Cambio **rompe contrato**: no hay convivencia de las rutas viejas y nuevas. Backend y frontend
  tienen que desplegarse juntos.

## 6. Enfoques

### 6.1 Los tres que se consideraron

**A — Asignación como fila propia, direccionada por id.** Se cae `UNIQUE(group_id, date)`;
la tabla pasa a ser una lista plana de asignaciones, cada una con su `id`. Las rutas de
escritura dejan de ir por fecha y van por id de asignación. `PlanDay` igual: N filas por
`sequence_no`.

**B — Día contenedor + hijos.** Una tabla de día (una fila por grupo+fecha, con metadata del
día) y una tabla de asignaciones colgando. Gana si el día necesita datos propios: una nota del
día, o un "descanso explícito" distinto de "vacío".

**C — Una fila por día con las asignaciones en un `jsonb`.** Migración casi nula y el `PUT`
sigue yendo por fecha (se manda el día completo).

### 6.2 La elegida: A

**C se descarta** por tres razones concretas, no de estilo: `session_instance_id` es una FK
real que `workout_feedback`, `runner_sessions` y la asistencia ya referencian — dentro de un
`jsonb` no hay a dónde apuntar; el horario no se puede indexar, así que la detección de
superposición pasaría a ser un scan en memoria; y dos ediciones del mismo día se pisan entre sí
porque el `PUT` manda el día entero.

**B se descarta** porque hoy el contenedor no tiene qué guardar. La única metadata de día
candidata era el "descanso explícito", y la decisión del producto es justamente que descanso no
es un dato (§7.3). Dos tablas y un join de más para una fila sin columnas propias.

**A se elige.** Además de ser el modelo correcto, es el más baratо del lado del frontend de lo
que parece: las vistas agregadas **ya consumen un día como lista de asignaciones** —
`DayDetailModal({ assignments })` renderiza una fila por `assignment.id`, y el banner del Home
ya carrusela todos los entrenamientos de la fecha más próxima
(`selectNextTrainingGroup`). Existe porque un corredor puede estar en varios grupos. Lo nuevo
es N dentro de **un** grupo, no N por día.

El costo de A es que rompe el contrato de escritura: `PUT`/`DELETE /groups/{id}/calendar/{date}`
dejan de alcanzar. Se asume: no hay forma de direccionar una de varias asignaciones por fecha.

## 7. Modelo de datos (backend)

### 7.1 `group_assignments` (hoy `group_calendar_days`)

| Columna | Tipo | Null | Notas |
|---|---|---|---|
| `id` | bigint PK | no | ya existe, ya se usa como key en el frontend |
| `group_id` | bigint FK → group | no | `ON DELETE CASCADE` |
| `date` | date | no | **se cae `UNIQUE(group_id, date)`**; queda índice no único `(group_id, date)` |
| `kind` | enum | no | `training` \| `other` \| `cancelled`. **`rest` eliminado** |
| `other_name` | varchar | sí | obligatorio si `kind='other'` |
| `session_instance_id` | bigint FK | sí | obligatorio al crear con `kind='training'`; se conserva al pasar a `cancelled` |
| `cancelled_reason` | text | sí | obligatorio si `kind='cancelled'` |
| `is_presencial` | boolean | no | default `false` |
| `time_from` | timestamptz (ver nota) | sí | **renombre de `presencial_time_from`**; ya no depende de `is_presencial` (ver 7.2) |
| `time_to` | timestamptz (ver nota) | sí | **renombre de `presencial_time_to`**; ídem |
| `location` | jsonb | sí | **renombre de `presencial_location`**; `{lat, lng, label?}`; obligatorio si `is_presencial` |
| `presencial_opened_at` / `presencial_closed_at` | timestamp | sí | **conservan el nombre y el prefijo**: apertura/cierre de una sesión presencial en vivo (Gap 26) sí son exclusivos de la presencialidad. Sin cambios de semántica |
| `position` | smallint | no | orden dentro del día entre las asignaciones **sin horario** (ver 7.4) |
| `source_plan_id` | bigint FK → training_plan | sí | informativo, `ON DELETE SET NULL`. Sin cambios |

> **Nota sobre el tipo de `time_from`/`time_to` — el renombre es SOLO de nombre, nunca de tipo.**
> No son columnas `time` de Postgres: son `timestamptz`. Verificado leyendo
> `cmd/api/domains/dbs/group_calendar_day.go` del backend, donde `PresencialTimeFrom` y
> `PresencialTimeTo` están declarados `*time.Time` **sin ningún tag `type:`** (GORM los mapea a
> `timestamptz` por default en Postgres), y el comentario del modelo lo dice textual: *"horarios
> sueltos (sin fecha real) persistidos como timestamptz con fecha 0000-01-01 — Postgres siempre
> devuelve timestamptz convertido al TimeZone de la sesión, y el driver lo escanea en time.Local,
> así que estos valores SIEMPRE se escriben y leen en UTC por convención (nunca confiar en
> .Location() del valor leído, llamar .UTC() antes de leer Hour()/Minute())"*.
>
> Consecuencia para la migración de §11: va `ALTER TABLE ... RENAME COLUMN` y **nada más**. Un
> `ALTER COLUMN ... TYPE time` truncaría el componente de fecha y destruiría el centinela
> `0000-01-01` del que depende el modelo actual — pérdida de datos silenciosa, en el único paso
> de este plan que puede perder datos. No hay ningún cambio de tipo en todo el cambio. El
> comentario del caveat de UTC se preserva palabra por palabra al renombrar los campos.

Índice adicional para la detección de superposición: `(group_id, date, is_presencial)`.

Nombre de tabla y modelo: el renombre de `GroupCalendarDay` a `GroupAssignment` es **parte del
cambio, no cosmética** — el nombre viejo afirma la invariante que se está eliminando, y dejarlo
garantiza que alguien dentro de seis meses asuma uno-por-día leyendo el modelo. El payload de la
API sigue hablando de `calendar` en las rutas (el recurso de lectura sigue siendo el calendario
de un grupo), pero el item se llama `assignment`.

**Los renombres son end-to-end: columna, DTO de la API y modelo del frontend.** Vale la pena ser
explícito sobre el costo, porque es grande y se paga una sola vez: `group_calendar_days` aparece
en ~112 archivos Go, incluidos 10 DAOs que no son de calendario (dashboard, leaderboard,
achievements, KPIs del home del entrenador, asistencia, comparación de actividades) y toda la
familia de scripts de seed/demo (`seed_dashboard`, `seed_runner1`, `delete_training_data`, los
que usa `make demo-reset`/`restore`). Del lado del front, `presencial_time_from`/`_to`/
`presencial_location` viajan además en los DTOs de `next-session`,
`next-presencial-session`, `member-calendar` y `administered-calendar`, y se leen en
`normalizers.js`, `start-session-button`, `session-start-window`, `next-training-banner`,
`upcoming-trainings`, los mocks y 11 archivos de test.

Se evaluó **no** renombrar los tres campos de horario (dejarlos con el prefijo `presencial_`
aunque ahora apliquen a asíncronas) para ahorrar ese barrido, y se descartó: el radio de
explosión ya está pagado por el renombre de tabla en la misma PR, y un campo que se llama
`presencial_time_from` y se usa en una asignación no presencial es exactamente la clase de
nombre que miente y hace que alguien escriba un guard de más. `AutoMigrate` **no renombra
columnas** — cada renombre va con su `ALTER TABLE ... RENAME COLUMN` explícito, antes de que
GORM vea el struct nuevo (si no, agrega la columna nueva vacía y deja la vieja con los datos).

El renombre entra en la misma PR que el resto, scripts de seed incluidos. Y los seeds tienen que
**generar** al menos un día con 3 asignaciones y uno con una cancelada, igual que los mocks del
front (§10.3): si solo compilan, nadie ve el caso nuevo en el demo.

### 7.2 Horario desacoplado de la presencialidad

`time_from`/`time_to` pasan a ser válidos para cualquier `kind` y cualquier valor de
`is_presencial`. Reglas:

- O vienen los dos o ninguno. Uno solo → `422`.
- Si vienen los dos, `time_to > time_from` estricto. Igual → `422`. No se soportan ventanas que
  cruzan la medianoche: una asignación vive dentro de su `date`.
- Si `is_presencial = true`, los dos son **obligatorios** (es el comportamiento de hoy) y
  `location` también.
- Si `is_presencial = false`, los dos son **opcionales**. Sin ellos la asignación es "en algún
  momento del día" y vive en la franja superior de la grilla.

Esto es lo que hace expresable el caso del supervisor: dos asíncronas el mismo día, una
`08:00–09:00` y otra `18:00–19:00`, sin obligar a que ninguna sea presencial.

**`is_presencial` tampoco sigue gateado por `kind`.** Hoy el toggle de presencial, el horario y
el `LocationPicker` viven adentro del bloque `kind === 'training'` de `calendar-day-fields.jsx`,
y `toCalendarDayPayload` solo manda `is_presencial` para `training`. Pasa a valer para `other`
también: una charla de nutrición a las 19 en el club es presencial en todo sentido útil, y el
mockup aprobado la muestra con pin y horario. `cancelled` hereda lo que tenía la asignación
antes de cancelarse y no se edita.

Consecuencia directa en la validación: **el rechazo duro de §9.1 mira `is_presencial`, no
`kind`.** Una charla presencial 19:00–20:00 y un entrenamiento presencial 19:30–20:30 del mismo
grupo colisionan y se rechazan. La restricción es física —el cuerpo del corredor en un lugar—, y
no le importa de qué tipo sea la actividad que lo tiene ocupado.

### 7.3 Qué pasa con `rest`

El valor `rest` **se elimina del enum y de la base**. La migración es
`DELETE FROM group_calendar_days WHERE kind = 'rest'` y lo equivalente en `plan_days`: una fila
`rest` no tiene contenido propio (no hay sesión, no hay nombre, no hay horario), así que no se
pierde nada al borrarla. Un día sin filas es un día de descanso.

**El concepto sobrevive donde sí comunica algo: el formulario del plan.** Ahí un slot con cero
actividades se renderiza con la etiqueta "Descanso", porque el plan es una grilla de N días
donde el entrenador necesita ver que el día 3 está vacío *a propósito*. En el calendario y en
la vista del día no se renderiza nada: la ausencia de cajas ya lo dice.

Se evaluó guardar la fila `rest` como marcador explícito y se descartó: tendría exactamente la
misma pinta que un día vacío en pantalla, y a cambio cada consumidor (conteos del mes, "¿este
día tiene contenido?", el guard de día cerrado, el stamp, el banner de próximo entrenamiento)
tendría que tratar dos estados como uno. **Esta es la lectura que elegí de "que deje de ser
elegible y pase a ser el default" — confirmala al leer, porque es la única parte del pedido que
admitía otra interpretación.**

### 7.4 Orden dentro del día

- Las asignaciones **con horario** se ordenan por `time_from`, y a horario igual por `position`.
- Las asignaciones **sin horario** se ordenan solo por `position`, y van siempre antes que las
  que tienen horario en cualquier listado lineal (CSV, PDF, respuesta del `GET`).
- `position` se asigna en el `POST` como `max(position) + 1` dentro de `(group_id, date)`. No se
  expone un endpoint de reordenamiento: en un día con 2–4 asignaciones el orden de las sin
  horario no es una decisión que el entrenador vaya a querer tocar. Si después hace falta, es
  aditivo.

### 7.5 `plan_activities` (hoy `plan_days`)

| Columna | Tipo | Null | Notas |
|---|---|---|---|
| `id` | bigint PK | no | nuevo — hoy `plan_days` se direcciona por `(plan_id, sequence_no)` |
| `plan_id` | bigint FK | no | `ON DELETE CASCADE` |
| `sequence_no` | smallint | no | 1..`day_count`. **Ya no es único por plan** |
| `position` | smallint | no | orden dentro del slot |
| `kind` | enum | no | `training` \| `other`. Sin `rest` y sin `cancelled` (no hay nada que cancelar en una plantilla) |
| `other_name` | varchar | sí | obligatorio si `kind='other'` |
| `session_id` | bigint FK → session | sí | obligatorio si `kind='training'`. Referencia **viva** al catálogo: la plantilla no instancia, instancia el stamp |
| `default_presencial` | boolean | no | |
| `default_time_from` / `default_time_to` | timestamptz (ver nota) | sí | **mismas reglas que 7.2** — ya no gateadas por `default_presencial` |
| `default_location` | jsonb | sí | obligatorio si `default_presencial` |

> **Misma nota de tipo que §7.1.** `DefaultTimeFrom`/`DefaultTimeTo` son `*time.Time` **sin tag
> `type:`** en `cmd/api/domains/dbs/plan_day.go` del backend (o sea `timestamptz`, no `time`), y su
> comentario remite explícitamente al mismo caveat: *"mismo caveat de UTC que
> `GroupCalendarDay.PresencialTimeFrom/To` — siempre leer con `.UTC()` antes de extraer
> `Hour()`/`Minute()`, nunca confiar en el `time.Local` del valor leído"*. Estas tres columnas
> `default_*` **no se renombran** en esta migración (el prefijo `default_` no miente: siguen siendo
> los valores que el stamp copia), así que no hay ni un `RENAME COLUMN` ni un cambio de tipo que
> las toque.

`UNIQUE(plan_id, sequence_no, position)`.

**`training_plans` necesita una columna `day_count` smallint (2..31).** Hoy la cantidad de días
de un plan se deriva de las filas (`sequence_no` cubre `1..N` sin repetidos ni huecos). Con
slots que pueden quedar vacíos eso deja de funcionar: un plan de 7 días con los días 3 y 6
vacíos tiene filas solo para 5 `sequence_no`. Sin `day_count` explícito el plan se "acorta"
solo al vaciar el último día. Esto no estaba en el pedido y es un requisito derivado.

## 8. Contrato de API

### 8.1 Rutas

| | Antes | Ahora |
|---|---|---|
| Listar | `GET /groups/{id}/calendar?from&to` | igual, pero ahora puede devolver **varias** entradas con la misma `date` |
| Crear | `PUT /groups/{id}/calendar/{date}` | `POST /groups/{id}/calendar` → `201` |
| Editar | (el mismo `PUT`) | `PUT /groups/{id}/calendar/assignments/{assignmentId}` → `200` |
| Borrar una | — | `DELETE /groups/{id}/calendar/assignments/{assignmentId}` → `204` |
| Vaciar el día | `DELETE /groups/{id}/calendar/{date}` | **igual** — borra todas las asignaciones de esa fecha |
| Lote | `POST /groups/{id}/calendar/bulk` | igual, semántica distinta (8.3) |
| Vaciar lote | `POST /groups/{id}/calendar/bulk-clear` | sin cambios |
| Stamp | `POST /groups/{id}/calendar/stamp` | igual, semántica de `force` precisada (8.4) |
| Corrimiento | `POST /groups/{id}/calendar/shift` | sin cambios de shape |
| Agregadas | `GET /users/{id}/member-calendar`, `/administered-calendar` | mismo shape, N por fecha; `member-calendar` suma `presencial_collision` (§9.3) |

Permisos: sin cambios. Lectura para el entrenador dueño del grupo o cualquier corredor miembro;
toda escritura solo para el entrenador dueño.

El `POST` de creación lleva `date` en el body (no en la ruta): la fecha es un campo de la
asignación como cualquier otro, y ponerla en la ruta sugeriría que el día es el recurso.

### 8.2 Body de creación y edición

```json
{
  "date": "2026-03-24",
  "kind": "training",
  "session_id": 12,
  "other_name": null,
  "cancelled_reason": null,
  "is_presencial": false,
  "time_from": "08:00",
  "time_to": "09:00",
  "location": null
}
```

- `date` solo en el `POST`. El `PUT` **no** permite mover una asignación de fecha: para eso se
  borra y se crea. Mover de fecha reabriría la validación de superposición y el guard de día
  cerrado contra dos fechas distintas en la misma operación, por un caso que el usuario resuelve
  igual de rápido con dos acciones.
- `session_id` sigue siendo el id de **catálogo** y sigue instanciando al escribir (§3.1bis de
  la spec de calendario, sin cambios). La respuesta sigue embebiendo `session_instance`, nunca
  un `session_id` crudo.
- `KEEP_CURRENT_SESSION` del frontend sigue valiendo: omitir `session_id` en un `PUT` de una
  asignación que ya tiene instancia la conserva sin reinstanciar (Gap 7, sin cambios).
- `kind='cancelled'` sigue siendo alcanzable **solo** desde `training`, y conserva la instancia.

### 8.3 `bulk` pasa a ser aditivo

Hoy `bulk` escribe el mismo contenido en N fechas y **pisa** lo que haya. Con multi-asignación
"pisar" es ambiguo: ¿reemplaza la asignación equivalente, o vacía el día?

Decisión: **`bulk` agrega una asignación a cada fecha listada y no toca lo que ya está.**
Reemplazar es `bulk-clear` + `bulk`, dos acciones explícitas que el frontend ya puede encadenar.
Un `bulk` que vacía días en silencio es destructivo y hoy lo es solo porque no podía ser otra
cosa.

All-or-nothing se mantiene: si alguna fecha falla validación (superposición intra-grupo,
colisión cross-equipo, día cerrado), no se escribe ninguna, y el `409`/`422` lista todas las
fechas conflictivas.

### 8.4 `stamp`

Sin cambios de shape (`{plan_id, start_date, force?, exclude_dates?}`). Precisiones:

- El conflicto que dispara el `409` sigue siendo "esta fecha ya tiene contenido", ahora definido
  como "tiene al menos una asignación".
- `force: true` significa **vaciar el día y escribir el del plan**, no fusionar. Fusionar
  dejaría al entrenador con duplicados silenciosos cada vez que reestampa un plan corregido.
- Un `sequence_no` vacío en el plan produce **cero filas** para esa fecha. Esa fecha no cuenta
  como conflicto y no se vacía con `force`: el plan no dice nada sobre ese día. Esto es
  deliberado y hay que documentarlo en la UI del stamp — un plan con el día 3 vacío no limpia el
  día 3 del grupo.

### 8.5 `next-session` / `next-presencial-session`

Siguen existiendo y siguen devolviendo "la próxima". Dos ajustes: el orden pasa a ser
`ORDER BY date, time_from NULLS FIRST` (una asignación sin horario es "en cualquier momento del
día", así que se considera antes que una de las 18:00 del mismo día), y `rest` sale de los
filtros. **Ninguno de los dos tiene consumidor en el frontend hoy** — el banner del Home se
arma con `member-calendar`/`administered-calendar` y lo resuelve en cliente
(`selectNextTrainingGroup`). No se eliminan, pero tampoco se les agrega nada.

### 8.6 Planes del catálogo

Las rutas no cambian (`POST`/`PUT`/`GET /training-plans`, `POST /training-plans/{id}/clone`).
Cambia el shape de `days`, que pasa a ser **anidado, no plano**:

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

- **Anidado y no plano** porque es la forma que ya tiene el estado del formulario
  (`use-training-plan-form.js` maneja una lista de slots) y la que necesita el preview del stamp.
  Un array plano obligaría a reagrupar en los dos lados del cable.
- **`day_count` lo manda el cliente y es autoritativo.** El server valida `2..31` y que todo
  `sequence_no` caiga en `1..day_count`, pero no lo deriva de las filas. Derivarlo es
  exactamente el bug que §7.5 describe: un plan de 7 días con el día 7 vacío se acortaría a 6
  solo.
- Los `sequence_no` **pueden tener huecos** (el día 2 sin entrada en `days` es un día de
  descanso). Mandar el slot con `activities: []` y omitirlo son equivalentes.
- El `PUT` sigue siendo **set completo**: reemplaza todas las actividades del plan. No hay
  endpoints por actividad. Un plan es una plantilla chica y el form ya trabaja con el objeto
  entero.

### 8.7 Cómo se direcciona UNA asignación desde afuera

Hoy cuatro call sites navegan a `/teams/{teamId}/groups/{groupId}/calendar/{date}`, y dos
agregan `?action=cancel`: el menú de la celda del mes, el menú de fila de la vista agregada
(`day-detail-modal.jsx`) y el banner del Home. Con N por día, `?action=cancel` dejó de
identificar qué cancelar.

La ruta gana un query param opcional: `?assignmentId={id}`.

- Sin él, la pantalla abre la grilla del día (el caso del menú de la celda del mes: el
  entrenador todavía no eligió cuál).
- Con él, abre la grilla **y** el editor de esa asignación ya sembrado — un solo toque desde la
  vista agregada y desde el Home, igual de corto que hoy. `?action=cancel&assignmentId={id}`
  sigue funcionando para el atajo "Cancelar sesión".
- Tiene que ser **deep-linkable y tolerante a un id que ya no existe**: si la asignación se
  borró entre que se pintó el link y se abrió, la pantalla muestra la grilla y un Toast, no una
  pantalla en blanco. Mismo criterio que ya usa `isSameId` (`utils/id-match.js`) para el
  número-vs-string que llega de un deep link.

## 9. Validación

### 9.1 Superposición presencial dentro del mismo grupo — nueva, bloqueante

`POST`/`PUT`/`bulk`/`stamp`/`shift` rechazan con `409 {message, conflicts}` cuando la asignación
que queda `is_presencial=true` se superpone en horario con otra presencial **del mismo grupo en
la misma fecha**. Sin `force` que lo salve.

- Intervalos **medio abiertos**: `[from, to)`. Una que termina 19:00 y otra que arranca 19:00 no
  colisionan. Mismo criterio que el guard cross-equipo ya existente, no se inventa uno nuevo.
- `kind='cancelled'` **nunca participa**, ni como origen ni como víctima.
- Una asignación no colisiona consigo misma: el `PUT` excluye su propio `id`.

### 9.2 Superposición entre asíncronas — ninguna

No se chequea, ni entre dos sin horario, ni entre dos con ventana superpuesta, ni entre una con
y una sin. El motivo es el que dio el usuario y es correcto: una asíncrona no implica estar en un
lugar físico en un momento dado. Dos ventanas que se pisan son dos sugerencias que se pisan, y
el corredor las resuelve solo.

Una asíncrona **tampoco** colisiona con una presencial. Caso real: "fuerza en casa entre 8 y 9"
y "pista a las 8:30" no es un error del entrenador que valga bloquear — el corredor mueve la de
casa.

### 9.3 Colisión entre grupos — qué cambia y qué no

| Caso | Hoy | Ahora |
|---|---|---|
| Dos grupos del **mismo equipo**, mismo dueño | se guarda + `same_team_warnings` | sin cambios |
| Dos grupos de **equipos distintos**, mismo dueño | `409` duro, sin `force` | sin cambios |
| Dos grupos de **equipos distintos**, dueños distintos, con un **corredor** en los dos | no se chequea | **aviso de lectura, no bloqueo** |

El tercer caso es el que el usuario señaló ("no se puede estar en dos lugares al mismo tiempo,
como corredor y como entrenador"). No puede ser bloqueante: el entrenador del equipo A no tiene
visibilidad del calendario del equipo B, y bloquear le daría a la agenda de B poder de veto sobre
la de A por un conflicto que no es de ninguno de los dos, sino de un corredor en particular.

Se resuelve del lado de la lectura: `GET /users/{id}/member-calendar` suma
`presencial_collision: {type, conflicts: [...]}` en cada asignación presencial que se superpone
con otra presencial de otro grupo del mismo corredor. Es exactamente el campo y el shape que
`administered-calendar` **ya devuelve** para el entrenador — se replica, no se diseña de cero. La
grilla lo pinta con el borde rojo y el texto "se superpone" (§10.2).

### 9.4 Guard de día cerrado — no cambia de regla, sí de granularidad

**Corrección sobre una versión anterior de este documento**, que describía el guard como
"cerrada pasado `time_from`". No es así hoy y no debe volver a serlo: desde el fix de Gap 39 y
`fix/calendar-day-argentina-timezone` (PR #133 del backend), un día está cerrado **solo si su
fecha es estrictamente anterior a hoy en hora argentina**. Todo el día de hoy queda escribible
hasta medianoche, presencial ya empezada incluida — fue un cambio deliberado, y
`utils/calendar-day-closed.js` incluso conserva `presencialTimeFrom` en la firma con un `void`
para documentar que ya no participa.

Esa regla **se mantiene tal cual**. Lo que cambia es sobre qué se evalúa:

- Para crear, editar o borrar **una** asignación: se evalúa su `date`. Nada más.
- Para las operaciones de día o de lote (`DELETE .../{date}`, `bulk`, `bulk-clear`, `stamp`,
  `shift`): se evalúa cada fecha afectada, igual que hoy, y el lote se rechaza completo listando
  las fechas cerradas.
- Única excepción, sin cambios: la transición a `kind='cancelled'`.

Como la fecha es lo único que define el cierre, **no hace falta derivar un "cerrado" de día a
partir de N asignaciones**: el candado de la celda del mes, `canAddToSelection` y el habilitado
de `bulk`/`bulk-clear`/`shift` siguen preguntándole a la fecha, no a las asignaciones.
`isCalendarDayClosed` conserva su firma y su implementación; lo único que se puede limpiar es el
segundo argumento vestigial en los call sites.

Consecuencia que sí aplica y vale verificar: en un día de hoy con la asignación de las 08:00 ya
corrida, se puede seguir creando y editando la de las 18:00 — pero eso ya es cierto hoy a nivel
de día, no es algo que este cambio habilite.

## 10. Frontend

### 10.1 Piezas nuevas

- **`utils/day-grid-layout.js`** — geometría pura, sin React. Entrada: lista de asignaciones de
  una fecha. Salida: `{ untimed: [...], timed: [...], hourFrom, hourTo }`, donde cada `timed`
  trae `{ assignment, topPx, heightPx, column, columnCount }`.
  - Ventana de horas: una hora antes de la primera asignación con horario, una hora después de
    la última. Sin asignaciones con horario, no hay grilla (solo la franja superior). El motivo
    de recortar: un día con una sola sesión a las 18:00 son 18 horas de vacío para scrollear.
  - Columnas para las superpuestas: agrupar por cadenas de solapamiento (half-open, mismo
    predicado que §9.1) y repartir el ancho del carril entre los miembros del grupo.
  - Alto mínimo de caja: una ventana de 20 minutos no puede renderizar un título. Piso de
    `MIN_BOX_PX` (el equivalente a ~45 minutos), dejando que la caja se pase de su fin real.
    Toda la aritmética vive acá, no en el componente.
- **`utils/assignment-overlap.js`** — el predicado de solapamiento medio abierto y el agrupado
  en cadenas. Separado de la geometría porque también lo usa el aviso de colisión (que no dibuja
  nada) y porque es lo que hay que testear contra los casos de borde (bordes que se tocan, una
  contenida en otra, cadenas de tres).
- **`components/calendar/day-grid.jsx`** — el componente. Franja superior + columna de horas +
  carril absoluto. Lo comparten la pantalla del día del grupo y la vista agregada; se diferencian
  por props (`variant`), no por dos árboles.

Las dos `utils/` son puras y van con tests de Jest. El componente se verifica a mano (convención
del repo: no hay tests de render).

### 10.2 La grilla

Decidido sobre mockup, con el usuario:

- **Franja "sin horario" arriba**, con las asignaciones sin ventana repartiendo **ancho**, no
  alto. Equivalente a la fila de "todo el día" de Google Calendar.
- **Presencial vs asíncrona por borde + ícono**: borde sólido con `map-marker`, borde punteado
  con `clock`. El color **no** lo distingue — el color sigue siendo el `kind`, igual que hoy
  (`utils/calendar-kind-colors.js`): verde entrenamiento, ámbar otra actividad, rojo cancelada.
- **Las cajas no llenan el ancho del carril.** Una caja sola ocupa ~58% y queda alineada a la
  izquierda; el resto es aire. Dos superpuestas reparten ese mismo ancho. Pedido explícito del
  usuario sobre la primera versión del mockup, que las estiraba de borde a borde.
- **Cancelada**: relleno rojo, título tachado, motivo en la segunda línea. **Superposición**:
  contorno rojo sobre el relleno del `kind` + texto "se superpone". Son dos usos del mismo color
  distinguidos por relleno vs contorno; **queda anotado como riesgo de legibilidad a mirar en
  la verificación visual**, no resuelto de antemano.
- **Una caja de una hora son 38px**: entra el título y una línea de meta. Todo el resto
  (ejercicios, ubicación, acciones) vive en el tap, no en la caja.
- **Mobile**: la misma grilla, con **scroll horizontal** cuando el contenido no entra, y la
  barra de scroll **visible de forma permanente** como señal de que hay más a los costados. No
  se apilan las superpuestas rompiendo la escala horaria, y no se cae a una lista vertical.
  Decisión del usuario entre las tres opciones planteadas.
- **La grilla reemplaza a `day-detail-modal.jsx` en las dos vistas** (calendario del grupo y
  agregada), porque las dos pasan a ser N por día.

### 10.3 Archivos que cambian

Escritura y datos:

- `services/calendar.js` — `createAssignment`, `updateAssignment`, `deleteAssignment` por id;
  `clearDay` conserva la ruta por fecha. Los dos shapes de `409` de `stampPlan`/`shiftCalendar`
  (`data.dates` vs `data.conflicts`) siguen discriminándose igual, y se suma el nuevo `409` de
  superposición intra-grupo, que llega con `conflicts`.
- `hooks/use-group-calendar.js` — las mutaciones dejan de ser `{date, day}` y pasan a
  `{assignment}` / `{assignmentId, assignment}` / `{assignmentId}`. La invalidación por prefijo
  `['group-calendar', groupId]` no cambia.
- `services/normalizers.js` — `toGroupAssignmentModel` (reemplaza `toGroupCalendarDayModel`),
  `toAggregatedAssignmentModel`, `toAssignmentPayload`. `KEEP_CURRENT_SESSION` sobrevive sin
  cambios. `toPlanActivityPayload` reemplaza a `toPlanDayPayload` y suma `position`.

Calendario de grupo:

- `components/team/group-calendar-screen.jsx` — `markingsByDate` (un marking por fecha) pasa a
  `assignmentsByDate` (array). La celda del mes muestra hasta N puntos de color + un contador
  cuando hay más de los que entran. Los tres guards `marking.kind !== 'rest'` se caen; el
  reemplazo es `assignments.length > 0`. `isCalendarDayClosed(date, marking ?? {})` pasa a
  evaluarse por asignación.
- `components/team/group-calendar-day-screen.jsx` — el cambio más grande. `days[0] ?? null` y
  `useState('rest')` desaparecen. La pantalla pasa a ser: grilla del día arriba, y el editor de
  **una** asignación (crear o editar) debajo o en modal. El patrón de sembrado único
  (`seededRef`) se mantiene, pero ahora siembra desde la asignación elegida, no desde el día.
  `useFormDirty`/`useUnsavedChangesGuard`/`bypassGuard` siguen aplicando al editor.
- `components/team/calendar-day-fields.jsx` — `KIND_OPTIONS` pierde `{ id: 'rest' }`; los
  `TimeField` de desde/hasta salen de adentro del `kind === 'training' && isPresencial` y pasan
  a ser opcionales para cualquier `kind`, con el `LocationPicker` todavía gateado por
  `isPresencial`.
- `components/team/group-day-content-modal.jsx` — hoy muestra el contenido de **un** día
  asumiendo una asignación. Se reemplaza por la grilla; las acciones (editar, vaciar, cancelar,
  stampear, desplazar) pasan a ser por asignación salvo "vaciar el día", "stampear" y
  "desplazar", que siguen siendo del día.
- `components/team/bulk-edit-days-modal.jsx` — el texto tiene que decir que **agrega**, no que
  reemplaza (§8.3).
- `components/team/stamp-plan-modal.jsx` — el preview por fila pasa a mostrar las N actividades
  de cada `sequence_no`; `force` se explica como "vaciar y reemplazar el día".

Vistas agregadas:

- `components/calendar/day-detail-modal.jsx` — se reemplaza por la grilla. Lo que sobrevive y
  hay que preservar: el patrón de `measureInWindow` contra `cardRef` para el menú de fila (con
  su offset horizontal fijo de 12px, documentado ahí mismo tras dos intentos fallidos de
  medirlo) y el `ClearDayConfirm` compartido a nivel modal.
- `hooks/use-aggregated-calendar.js` — sin cambios de forma (ya devuelve una lista plana).
- `components/calendar/aggregated-month-view.jsx` — mismos puntos/contador que la celda del mes
  del grupo.

Planes:

- `hooks/use-training-plan-form.js` — `days` pasa de lista de N objetos a lista de N **slots**
  con `activities: []`. `updateDay(sequenceNo, updates)` se parte en
  `addActivity(sequenceNo)` / `updateActivity(sequenceNo, position, updates)` /
  `removeActivity(sequenceNo, position)`. `setDayCount` sigue clampeando a `[2, 31]` y ahora
  escribe `dayCount` explícito.
- `utils/training-plan-days.js` — `buildEmptyPlanDays` deja de sembrar `kind: 'rest'`: un slot
  vacío es `{ sequenceNo, activities: [] }`.
- `components/plans/training-plan-form-fields.jsx` — cada día pasa de un bloque de campos a una
  lista de actividades con "Agregar actividad" y un quitar por fila. Un slot vacío se rotula
  "Descanso" (§7.3).
- La validación de `use-training-plan-form.js` se aplica por actividad, no por día. Los cuatro
  mensajes de error actuales se conservan textuales; cambia a qué se le aplican.

Utils compartidas:

- `utils/calendar-kind-colors.js` — `rest` sale de `KIND_DOT_COLORS`, `KIND_LABELS`,
  `KIND_ORDER` y `KIND_CARD_CLASS`.
- `utils/calendar-day-content.js` — `hasCalendarDayContent(day)` pasa a
  `hasAssignments(assignments)`.
- `utils/calendar-day-tooltip.js` — de "el label de este marking" a "el resumen de N
  asignaciones" (ej. `2 entrenamientos · 1 otra actividad`).
- `utils/calendar-month-summary.js` — `summarizeMonthDays` cuenta **asignaciones** por `kind`,
  no días. El comentario de "sin fila no es sin dato" sigue valiendo igual.
- `utils/calendar-day-closed.js` — recibe una asignación, no un día (§9.4).
- `utils/next-training-banner.js` y `utils/upcoming-trainings.js` — el orden pasa a ser
  `(date, time_from)` con las sin horario primero. `isStillUpcoming` ya mira
  `presencialTimeTo`; ahora mira `timeTo` sin importar la presencialidad.
- `utils/session-start-window.js` — `canStartSession` ya opera sobre una asignación, no sobre un
  día. Sin cambios funcionales; confirmar que el call site le pasa la asignación y no el día.

Tests a actualizar (11 archivos ya identificados): `calendar-month-summary`,
`training-plans-mock`, `next-training-banner`, `calendar-mock`, `session-start-window`,
`upcoming-trainings`, `calendar-day-content`, `training-plan-days`, `normalizers`,
`calendar-day-tooltip`, `build-stamp-draft`. Nuevos: `day-grid-layout`, `assignment-overlap`.

Mocks: `services/__mocks__/calendar-mock.js` y `training-plans-mock.js` tienen que sembrar al
menos una fecha con 3 asignaciones (una sin horario, dos presenciales que **no** se superponen) y
una fecha con una cancelada, para que la grilla se pueda ver en el preview sin backend.

### 10.4 Lo que no se entera del cambio

Confirmado leyendo el código, no asumido: el módulo de sesión en vivo
(`store/session-runtime-store.js`, `components/session-runtime/`), el registro/revisión de
feedback, la asistencia y el dashboard cuelgan todos de `session_instance_id`, que sigue viviendo
en la asignación. `StartSessionButton` ya recibe `assignment`, no el día. El banner del Home ya
carrusela N entrenamientos de la misma fecha.

## 11. Migración y despliegue

El orden importa, porque `AutoMigrate` ni renombra ni borra: todo lo que no sea "agregar" va en
SQL explícito **antes** de que GORM vea los structs nuevos.

1. **SQL, antes de arrancar el binario nuevo:**
   - `DELETE FROM group_calendar_days WHERE kind = 'rest'` y el equivalente en `plan_days`.
   - `ALTER TABLE ... RENAME COLUMN presencial_time_from TO time_from` y los otros dos
     (`presencial_time_to`, `presencial_location`). Si se omite, GORM crea las columnas nuevas
     vacías y deja los datos en las viejas, sin ningún error.
   - `ALTER TABLE group_calendar_days RENAME TO group_assignments`,
     `ALTER TABLE plan_days RENAME TO plan_activities`. Igual que arriba: sin esto, `AutoMigrate`
     crea tablas nuevas vacías en paralelo.
   - Bajar `UNIQUE(group_id, date)` (hoy `idx_group_calendar_day_group_date`) y sacar `rest` del
     enum.
2. **Arrancar con los structs nuevos** para que `AutoMigrate` agregue lo que sí es aditivo:
   `position`, `id` en `plan_activities`, `day_count` en `training_plans`.
3. **Backfill:** `position` por `(group_id, date)` ordenando por `time_from` con nulls primero y
   después por `id`; `position` en `plan_activities` todo en 1; `day_count` por
   `max(sequence_no)` de cada plan.
4. Rutas nuevas + frontend.
5. Frontend y backend se despliegan **juntos**: el contrato de escritura no convive con el
   viejo.

No hay datos de producción reales todavía, así que la migración no necesita ventana ni rollback
coordinado. Si eso cambia antes de implementar, revisar este punto.

**Rama y PR.** El worktree salió de `fix/ux-audit-improvements` (pedido explícito, para no pisar
el trabajo de UX en curso en otra sesión), que a su vez está adelantada de `origin/develop` y sin
mergear. Este trabajo **no depende de ningún commit de esa rama**, así que la PR apunta a
`develop` y se rebasea antes de abrirla. Si `fix/ux-audit-improvements` todavía no entró en ese
momento, se rebasea igual: lo único que se pierde es la base compartida, no código de este
cambio.

## 12. Alcance de repos, reglas de cada uno y trazabilidad

**Los dos repos se trabajan acá**, decisión explícita del usuario y acotada a este cambio: es
una actualización grande de un módulo ya construido donde la coherencia entre las dos puntas es
el requisito, y partirla en dos conversaciones la pone en riesgo. No cambia la propiedad del
repo ni el default para el próximo cambio de backend.

Esto incluye una excepción que hay que dejar escrita, no asumida: el `CLAUDE.md` de
`paceron-backend` dice que ese repo se mudó a OpenCode y que **"Claude Code queda reservado para
`paceron-frontend`"**. Se trabaja igual por indicación del usuario, y la excepción se registra en
`AGENTS.md`/`CLAUDE.md` de ese repo como parte del cambio — si no, el próximo que lea esa línea
no entiende por qué hay un change de OpenSpec escrito desde Claude Code.

### 12.1 Reglas del backend que aplican

De `openspec/config.yaml`, `AGENTS.md` y `docs/CATALOGO_Y_CALENDARIO.md` de ese repo:

- **Flujo OpenSpec completo, sin saltos**: `propose → specs → design → tasks → implement →
  archive`. Change nuevo en `openspec/changes/asignaciones-multiples-por-dia/`, con
  `proposal.md`, `design.md`, `tasks.md`, `.openspec.yaml` y `specs/<capability>/spec.md`. Mismo
  layout que `calendario-zona-referencia-y-bypass-edicion`, que es el change más cercano.
- **El `proposal.md` lleva las cuatro secciones obligatorias**: "Objetivo", "Alcance", "No
  alcance", "Métrica de éxito".
- **Todo en español**, incluido código de documentación y descripciones de tareas.
- **`tasks.md` en chunks de 4 horas máximo**, checklist `- [ ]`, y **prohibido el live coding**:
  cada tarea se completa y se verifica antes de pasar a la siguiente.
- **Arquitectura en capas**: Controllers → Delegates → Services → DAOs/RestClients →
  Infrastructure. Sin imports service-to-service, sin DAO directo desde un controller.
- **La convención de error de este dominio es `{"message": "..."}` vía
  `respondCatalogError`**, deliberadamente distinta del `apierror.APIError` SCREAMING_SNAKE del
  resto del backend. Los `409` nuevos de superposición intra-grupo **tienen que seguir esa
  convención**, no la general — es un pedido explícito del frontend que ya está en la spec
  original del dominio.
- Rama `feature/asignaciones-multiples-por-dia` desde `develop` actualizado. `auto-pr.yml` abre
  la PR en draft al pushear; CI (`ci.yml`) en verde antes de mergear; `go test ./...` verde.
- Renombres de enum, además de los de tabla: `GroupCalendarDayKind` → `GroupAssignmentKind` y
  `PlanDayKind` → `PlanActivityKind`, los dos sin `rest`. Hoy están documentados en §3.6 de
  `docs/CATALOGO_Y_CALENDARIO.md` con `PlanDayKind` descripto como subconjunto de
  `GroupCalendarDayKind`; esa relación se mantiene (`cancelled` sigue existiendo solo en la
  asignación).

### 12.2 Documentos a enmendar

Backend:
- `docs/CATALOGO_Y_CALENDARIO.md` — §3.3 (`plan_days`), §3.4 (`group_calendar_days`, donde está
  escrito el `UNIQUE(group_id, date)` y el índice `idx_group_calendar_day_group_date`), §3.6
  (tabla de enums), §6.4 (combinación de campos por `kind`, que hoy tiene una fila `rest`), y
  §7/§8 (stamp e instanciación).
- `AGENTS.md` y `CLAUDE.md` — la excepción de herramienta de §12, y cualquier quirk que salga de
  la migración.
- `docs/DEUDA_TECNICA_Y_PENDIENTES.md` — solo si algo queda diferido.

Frontend:
- `docs/BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md` — es el contrato vigente y queda obsoleto en §3.1,
  §4 (tabla de endpoints), el guard de día cerrado, Gap 9 y §7 (donde multi-sesión-por-día está
  listado como diferido y pasa a estar resuelto).
- `docs/BACKEND_TRAINING_PLANS_SPEC.md` — §3.5 (`PlanDay`) y §4.
- `docs/BACKEND_API_GAPS.md` — Gap 45 (§12.3).
- `CLAUDE.md` — la sección de calendario, más una línea en "Quirks conocidos" sobre el
  `ALTER ... RENAME COLUMN` que `AutoMigrate` no hace.

### 12.3 Gap 45 — un solo gap, con ítems verificables

Va **un gap, no varios**: todo el cambio es un modelo coherente, y partirlo en seis gaps
sueltos haría imposible leer "esto responde a aquello". Mismo criterio con el que se documentó
Gap 33 (competencias), que también fue un módulo entero en una entrada.

Adentro va subdividido en ítems independientes, cada uno con su forma de verificarse, para que
el compañero pueda chequear de a uno sin leer la spec completa:

- **45.A** — `UNIQUE(group_id, date)` eliminado; `GET /groups/{id}/calendar` devuelve N entradas
  por fecha.
- **45.B** — `POST /groups/{id}/calendar` y `PUT`/`DELETE .../calendar/assignments/{id}`;
  `DELETE .../calendar/{date}` sigue vaciando el día.
- **45.C** — `rest` fuera de los dos enums y de la base; `plan_activities` con `sequence_no` no
  único y `training_plans.day_count`.
- **45.D** — horario (`time_from`/`time_to`) válido para cualquier `kind` y cualquier valor de
  `is_presencial`; `is_presencial` ya no gateado por `kind`.
- **45.E** — `409` de superposición presencial intra-grupo, medio abierto, con la convención de
  error de este dominio.
- **45.F** — `presencial_collision` en `GET /users/{id}/member-calendar` (réplica del que
  `administered-calendar` ya devuelve).
- **45.G** — `bulk` aditivo; `force` del `stamp` = vaciar y reemplazar; `sequence_no` vacío no
  cuenta como conflicto ni limpia el día.

El gap se escribe **antes** de implementar, con los ítems en abierto, y se va marcando. Así
funciona tanto si el compañero lo continúa como si solo tiene que verificar lo que quedó hecho.

### 12.4 Orden de trabajo

Intercalado, por rebanada vertical, no las dos puntas en paralelo a ciegas: para cada rebanada
(45.A+B, después C, después D+E, después F+G) va primero el backend —con su ciclo de OpenSpec y
sus tests— y recién después el frontend que lo consume. Así cada pieza del frontend se verifica
contra un backend real corriendo en local (`EXPO_PUBLIC_USE_MOCKS=false`,
`EXPO_PUBLIC_API_URL=http://localhost:8080/api/v1`) en vez de contra un mock que puede estar
mintiendo, que es exactamente el modo en que se escaparon el `concept` del split de pagos y el
`items` vs `series` del detalle de series.

Los mocks del frontend se actualizan igual (§10.3), pero como segunda red, no como la
verificación principal.

## 13. Lo que queda a criterio de quien implemente

- Si el editor de una asignación en `group-calendar-day-screen.jsx` va en modal sobre la grilla
  o apilado debajo. Las dos cumplen; la decisión la gana la que menos pelee con el teclado en
  mobile.
- El valor exacto de `MIN_BOX_PX` y del ancho de caja (el ~58% del mockup es una referencia, no
  un requisito).
- Cómo se ve la celda del mes con más asignaciones de las que entran (N puntos + contador, o un
  badge con el total). El requisito es que se distinga "una" de "varias" sin abrir el día.
- Si la franja "sin horario" scrollea horizontalmente cuando hay más de 3 asignaciones, o si
  envuelve en dos filas.
- Qué ícono concreto usa cada `kind` en la caja, más allá del `map-marker`/`clock` que distingue
  presencialidad.
