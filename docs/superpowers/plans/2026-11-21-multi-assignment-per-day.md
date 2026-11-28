# Múltiples asignaciones por día — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un grupo y un día de plan pueden tener N asignaciones de tipos distintos, con horario opcional en cualquiera, sin `kind='rest'`, y sin dos presenciales superpuestas dentro del mismo grupo.

**Architecture:** `GroupCalendarDay` (una fila por `(group_id, date)`, `UNIQUE`) pasa a `GroupAssignment` (N filas, direccionadas por `id`); `PlanDay` pasa a `PlanActivity` (N por `sequence_no`). Las rutas de escritura dejan de ir por fecha y van por id de asignación. El trabajo avanza por rebanada vertical: para cada una, primero el backend con sus tests, después el frontend que la consume contra el backend local — nunca contra el mock.

**Tech Stack:** Backend Go 1.26 + Gin + GORM (PostgreSQL), testify, OpenSpec. Frontend Expo (React Native + React Native Web), NativeWind, TanStack Query, Jest.

**Spec:** `docs/superpowers/specs/2026-11-21-multi-assignment-per-day-design.md`

**Repos:** dos. Frontend: este worktree, `/home/adiazcriv/Paceron/paceron-frontend.worktrees/multi-assignment-per-day`, rama `feature/multi-assignment-per-day`. Backend: `/home/adiazcriv/Paceron/paceron-backend`, rama `feature/asignaciones-multiples-por-dia` a crear desde `develop`. Cada tarea dice en qué repo corre.

## Global Constraints

- **Backend: prohibido el live coding.** Todo desarrollo sigue OpenSpec paso a paso (`propose → specs → design → tasks → implement → archive`). Cada tarea se completa y verifica antes de avanzar. (`openspec/config.yaml`)
- **Backend: todo en español** — proposals, specs, designs, descripciones de tareas, comentarios de documentación.
- **Backend: `tasks.md` en chunks de 4 horas máximo**, checklist `- [ ]` / `- [x]`.
- **Backend: arquitectura en capas** Controllers → Delegates → Services → DAOs/RestClients → Infrastructure. Prohibido imports service-to-service y DAO directo desde controller. (`.agentics/CONVENTIONS.md`)
- **Backend: los errores de este dominio responden `{"message": "..."}`** vía `respondCatalogError` (`cmd/api/controllers/catalog_common.go`), **nunca** el `apierror.APIError` SCREAMING_SNAKE del resto del backend.
- **Backend: `AutoMigrate` no renombra ni borra.** Cada renombre de tabla o columna va con su `ALTER TABLE ... RENAME` explícito **antes** de arrancar el binario con los structs nuevos.
- **`presencial_time_from` / `presencial_time_to` son `timestamptz` con fecha `0000-01-01`, no `time`.** El renombre a `time_from`/`time_to` es solo de nombre; el tipo no cambia. Sigue vigente el caveat documentado en `cmd/api/domains/dbs/group_calendar_day.go`: llamar `.UTC()` antes de leer `Hour()`/`Minute()`, nunca confiar en `.Location()` del valor leído.
- **Frontend: `nativeID` y `testID` obligatorios** en todo componente visual, con valor kebab-case único en su contexto. Lo enforcea `local/require-native-id`.
- **Frontend: ningún archivo fuera de `components/forms/fields.jsx` y `responsive-select-field.jsx` importa `SelectField`/`PickerField`.** Lo enforcea `local/no-direct-select-field`.
- **Frontend: todo `Modal` con backdrop cierra al clickear afuera.** Lo enforcea `local/require-modal-backdrop-close`.
- **Frontend: sin tests de render de componentes.** La lógica testeable vive en módulos puros de `utils/`; los componentes se verifican a mano.
- **Frontend: responsive desde el día uno.** El breakpoint es `BREAKPOINTS.lg` de `theme/tokens.js` vía `useIsNarrowWeb()`, nunca un valor hardcodeado ni clases `lg:` de NativeWind para decidir estructura.
- **Commits: Conventional Commits**, subject en inglés, cuerpo en español solo si el "por qué" no se ve en el diff.
- **Un día está cerrado solo si su fecha es estrictamente anterior a hoy en hora argentina.** Regla vigente (Gap 39 + PR #133), no se toca. `isCalendarDayClosed` conserva firma e implementación.
- **Las asíncronas no colisionan nunca** — ni entre sí, ni con una presencial. El único rechazo duro mira `is_presencial`, no `kind`.
- **`cancelled` nunca participa de una colisión**, ni como origen ni como víctima.
- **Intervalos de superposición medio abiertos `[from, to)`**: bordes que se tocan no colisionan.
- Verde obligatorio antes de cerrar cualquier tarea: backend `go test ./...`; frontend `npm test` y `npm run lint`.

## Review Focus

Cinco cosas que la spec implica y que ningún test saldría a buscar solo. Cada una tiene su test agregado a la tarea que es dueña del código.

1. **Un `PUT` de una presencial se superpone consigo misma.** Si el chequeo de colisión no excluye el propio `id` de la asignación que se está editando, **toda** edición de una presencial devuelve `409` y la pantalla queda inservible. Es el más caro de los cinco porque rompe el camino feliz, no un borde. → Tarea 14.
2. **Una ventana contiene a la otra** (08:00–12:00 y 09:00–10:00). Un predicado escrito pensando en "se cruzan los bordes" no detecta contención. → Tareas 14 y 7.
3. **Llega `time_from` sin `time_to`** (o al revés). La spec pide `422`; sin el test, lo normal es que entre y quede una asignación con media ventana, que después hace `NaN` en la geometría de la grilla. → Tareas 13 y 7.
4. **Un día sin ninguna asignación con horario.** No hay ventana de horas que calcular. Si `day-grid-layout` devuelve `hourFrom`/`hourTo` basura, el componente dibuja una grilla de alto cero o una caja en `NaN`. → Tarea 7.
5. **`?assignmentId=` con un id ya borrado, o de otro grupo.** El link se pintó cuando la asignación existía. Tiene que caer a la grilla con un Toast, no a una pantalla en blanco — y comparar con `isSameId` (`utils/id-match.js`), porque de un deep link el id llega string y de la API number. → Tarea 8.

---

## File Structure

### Backend (`/home/adiazcriv/Paceron/paceron-backend`)

| Archivo | Responsabilidad |
|---|---|
| `openspec/changes/asignaciones-multiples-por-dia/{proposal,design,tasks}.md`, `.openspec.yaml`, `specs/group-assignments/spec.md` | El change de OpenSpec. Sin esto no se escribe código en este repo |
| `scripts/migrate_multi_assignment.sql` (crear) | Todo el SQL que `AutoMigrate` no hace: `DELETE` de `rest`, `RENAME TABLE`, `RENAME COLUMN`, `DROP INDEX` del unique, enum |
| `cmd/api/domains/dbs/group_assignment.go` (renombre de `group_calendar_day.go`) | El modelo. Pierde el `uniqueIndex` compuesto, gana `Position` |
| `cmd/api/domains/dbs/plan_activity.go` (renombre de `plan_day.go`) | `SequenceNo` deja de ser único, gana `Position` |
| `cmd/api/domains/dbs/training_plan.go` | Gana `DayCount` |
| `cmd/api/domains/constants/` | `GroupAssignmentKind` y `PlanActivityKind`, los dos sin `rest` |
| `cmd/api/domains/calendar/calendar_day_request.go` | El request: `Date`, horario sin prefijo `presencial_` |
| `cmd/api/domains/calendar/calendar_day_response.go` | El response: `Position`, horario sin prefijo |
| `cmd/api/daos/group_assignment_dao.go` (renombre) | Consultas por `(group_id, date)` devolviendo N; lookup por `id`; `MaxPosition` |
| `cmd/api/services/calendar_service.go` | `CreateAssignment` / `UpdateAssignment` / `DeleteAssignment` / `ClearDay`; colisión intra-grupo; `Bulk` aditivo |
| `cmd/api/services/training_plan_service.go` | `days` anidado, `day_count` autoritativo |
| `cmd/api/controllers/calendar_controller.go` | Handlers nuevos, `respondCatalogError` para los `409` |
| `cmd/api/app/url_mappings.go:168-182` | Rutas |
| `cmd/api/scripts/seed_*.go`, `delete_training_data.go` | Renombres + sembrar un día con 3 asignaciones y uno cancelado |
| `docs/CATALOGO_Y_CALENDARIO.md` | §3.3, §3.4, §3.6, §6.4, §7, §8 |
| `AGENTS.md`, `CLAUDE.md` | La excepción de herramienta de §12 de la spec |

### Frontend (este worktree)

| Archivo | Responsabilidad |
|---|---|
| `utils/assignment-overlap.js` (crear) | Predicado medio abierto y agrupado en cadenas de solapamiento. Puro |
| `utils/day-grid-layout.js` (crear) | Ventana de horas, `topPx`/`heightPx`, reparto en columnas. Puro |
| `components/calendar/day-grid.jsx` (crear) | La grilla. Franja sin horario + columna de horas + carril. Compartida por la vista de grupo y la agregada |
| `services/calendar.js` | Endpoints por id |
| `services/normalizers.js` | `toGroupAssignmentModel`, `toAssignmentPayload`, `toPlanActivityPayload` |
| `hooks/use-group-calendar.js` | Mutaciones por `assignmentId` |
| `components/team/group-calendar-screen.jsx` | `assignmentsByDate` (array), celda con N puntos |
| `components/team/group-calendar-day-screen.jsx` | Grilla + editor de una asignación, deep link `?assignmentId=` |
| `components/team/calendar-day-fields.jsx` | Sin `rest`; horario y presencialidad desacoplados de `kind` |
| `components/calendar/day-detail-modal.jsx` | Se reemplaza por la grilla |
| `utils/calendar-kind-colors.js`, `calendar-day-content.js`, `calendar-day-tooltip.js`, `calendar-month-summary.js` | Sin `rest`; cuentan asignaciones, no días |
| `utils/training-plan-days.js`, `hooks/use-training-plan-form.js`, `components/plans/training-plan-form-fields.jsx` | Slots con 0..N actividades |
| `services/__mocks__/calendar-mock.js`, `training-plans-mock.js` | Un día con 3 asignaciones y uno cancelado |
| `docs/BACKEND_API_GAPS.md` | Gap 45 |

---

### Task 1: Change de OpenSpec y Gap 45 abierto

**Repos:** los dos. **Sin código.**

**Files:**
- Backend, crear: `openspec/changes/asignaciones-multiples-por-dia/proposal.md`, `design.md`, `tasks.md`, `.openspec.yaml`, `specs/group-assignments/spec.md`
- Backend, modificar: `AGENTS.md`, `CLAUDE.md`
- Frontend, modificar: `docs/BACKEND_API_GAPS.md`

**Interfaces:**
- Produces: `openspec/changes/asignaciones-multiples-por-dia/tasks.md`, cuyos ítems las tareas 2–17 van tildando. Gap 45 con los ítems 45.A–45.G en abierto, que la tarea 19 cierra.

- [ ] **Step 1: Crear la rama del backend**

```bash
cd /home/adiazcriv/Paceron/paceron-backend
git checkout develop && git pull
git checkout -b feature/asignaciones-multiples-por-dia
```

- [ ] **Step 2: Escribir el change de OpenSpec**

Copiar el layout de `openspec/changes/calendario-zona-referencia-y-bypass-edicion/` (el change más cercano del mismo dominio). Todo en español. El `proposal.md` lleva las cuatro secciones obligatorias: "Objetivo", "Alcance", "No alcance", "Métrica de éxito". El `design.md` traslada §6 a §9 de la spec del frontend. El `tasks.md` lleva un ítem por cada tarea 2–17 de este plan que toque el backend, en chunks de 4 horas.

La métrica de éxito, textual: *un grupo puede tener dos asignaciones presenciales el mismo día en horarios que no se superponen, y el intento de superponerlas devuelve `409`.*

- [ ] **Step 3: Registrar la excepción de herramienta**

En `AGENTS.md` y `CLAUDE.md` del backend, debajo de la nota de que el repo se mudó a OpenCode: este change se escribió e implementó desde Claude Code por indicación explícita del usuario, porque es la contraparte de un cambio de modelo que se diseñó en `paceron-frontend` y la coherencia entre las dos puntas era el requisito. No cambia el default.

- [ ] **Step 4: Escribir Gap 45 en el frontend**

En `docs/BACKEND_API_GAPS.md`, después de Gap 44, siguiendo el formato de Gap 33 (un gap para un módulo entero, subdividido). Título: `## Gap 45 — múltiples asignaciones por día: modelo, rutas por id, sin \`rest\`, horario desacoplado y colisión intra-grupo`. Los siete ítems 45.A–45.G de §12.3 de la spec, cada uno con su forma de verificarse, todos en abierto.

- [ ] **Step 5: Commit en los dos repos**

```bash
cd /home/adiazcriv/Paceron/paceron-backend
git add openspec/ AGENTS.md CLAUDE.md
git commit -m "docs(calendar): propose multiple assignments per day change"

cd /home/adiazcriv/Paceron/paceron-frontend.worktrees/multi-assignment-per-day
git add docs/BACKEND_API_GAPS.md
git commit -m "docs(gaps): open gap 45 for multi-assignment model"
```

---

### Task 2: Backend — migración SQL y modelos

**Repo:** backend.

**Files:**
- Crear: `scripts/migrate_multi_assignment.sql`
- Renombrar: `cmd/api/domains/dbs/group_calendar_day.go` → `group_assignment.go`, `plan_day.go` → `plan_activity.go`
- Modificar: `cmd/api/domains/dbs/training_plan.go`
- Test: `cmd/api/daos/daos_indexes_test.go`

**Interfaces:**
- Produces: `dbs.GroupAssignment` con `Position int` (`gorm:"column:position;not null;default:1"`), sin el `uniqueIndex:idx_group_calendar_day_group_date`, con `index:idx_group_assignments_group_date` no único, y los campos `TimeFrom`/`TimeTo`/`Location` (antes `PresencialTimeFrom`/`PresencialTimeTo`/`PresencialLocation`). `PresencialOpenedAt`/`PresencialClosedAt` conservan nombre. `TableName()` devuelve `"group_assignments"`.
- Produces: `dbs.PlanActivity` con `Position int`, `SequenceNo` sin unicidad, `TableName()` → `"plan_activities"`.
- Produces: `dbs.TrainingPlan.DayCount int` (`gorm:"column:day_count;not null;default:7"`).

- [ ] **Step 1: Escribir el test de índices**

En `cmd/api/daos/daos_indexes_test.go`, agregar dos casos a la tabla existente: uno que afirma que **no** existe un índice único sobre `group_assignments (group_id, date)`, y uno que afirma que existe `idx_group_assignments_group_date` conteniendo `(group_id, date)`. Actualizar el caso existente `idx_group_calendar_days_source_plan_id` al nombre de tabla nuevo.

- [ ] **Step 2: Correr el test y verificar que falla**

Run: `go test ./cmd/api/daos/ -run TestIndexes -v`
Expected: FAIL — la tabla `group_assignments` no existe.

- [ ] **Step 3: Escribir `scripts/migrate_multi_assignment.sql`**

En este orden exacto, porque `AutoMigrate` no hace ninguno de estos pasos y correrlo antes deja columnas nuevas vacías con los datos en las viejas:

1. `DELETE FROM group_calendar_days WHERE kind = 'rest';` y `DELETE FROM plan_days WHERE kind = 'rest';`
2. `ALTER TABLE group_calendar_days RENAME COLUMN presencial_time_from TO time_from;` y lo mismo para `presencial_time_to` → `time_to` y `presencial_location` → `location`. **Solo renombre: el tipo sigue siendo `timestamptz`.**
3. `ALTER TABLE group_calendar_days RENAME TO group_assignments;` y `ALTER TABLE plan_days RENAME TO plan_activities;`
4. `DROP INDEX IF EXISTS idx_group_calendar_day_group_date;`
5. El enum de `kind` es una columna `text` con validación en Go, no un tipo enum de Postgres (confirmar con `\d group_assignments` antes de escribir un `ALTER TYPE`). Si es `text`, el paso 1 alcanza y no hay nada más que hacer acá.

Los `default_time_from`/`default_time_to`/`default_location` de `plan_activities` **conservan su nombre**: ese prefijo no miente, siguen siendo los valores que el stamp copia por defecto.

- [ ] **Step 4: Aplicar los modelos**

Renombrar los dos archivos y sus structs. Sacar el `uniqueIndex` compuesto de `GroupID` y `Date`, poner `index:idx_group_assignments_group_date` en los dos. Agregar `Position`. Renombrar los tres campos de horario conservando el comentario del caveat de UTC, que sigue aplicando palabra por palabra. Agregar `DayCount` a `TrainingPlan`.

- [ ] **Step 5: Correr la migración y los tests**

Run: `psql $DATABASE_URL -f scripts/migrate_multi_assignment.sql && go run cmd/api/main.go` (dejar que `AutoMigrate` agregue `position` y `day_count`), después `go test ./... 2>&1 | tail -30`
Expected: el test de índices PASA. El resto de la suite va a fallar en masa — todavía nadie compila contra los nombres nuevos. Eso es esperado en este paso y lo arreglan las tareas 3 y 4; no intentar arreglarlo acá.

- [ ] **Step 6: Backfill**

```sql
WITH ordenadas AS (
  SELECT id, ROW_NUMBER() OVER (
    PARTITION BY group_id, date ORDER BY time_from NULLS FIRST, id
  ) AS pos FROM group_assignments
)
UPDATE group_assignments a SET position = o.pos FROM ordenadas o WHERE a.id = o.id;

UPDATE plan_activities SET position = 1;
UPDATE training_plans p SET day_count = GREATEST(2, COALESCE(
  (SELECT MAX(sequence_no) FROM plan_activities WHERE plan_id = p.id), 7));
```

- [ ] **Step 7: Commit**

```bash
git add scripts/ cmd/api/domains/dbs/ cmd/api/daos/daos_indexes_test.go
git commit -m "refactor(calendar): drop one-per-day uniqueness and rename models

El nombre GroupCalendarDay afirmaba la invariante que este cambio elimina."
```

---

### Task 3: Backend — servicio de asignaciones por id

**Repo:** backend.

**Files:**
- Renombrar: `cmd/api/daos/group_calendar_day_dao.go` → `group_assignment_dao.go` (y los `_test.go` que lo acompañan)
- Modificar: `cmd/api/services/calendar_service.go`
- Test: `cmd/api/services/calendar_service_multi_test.go` (crear)

**Interfaces:**
- Consumes: `dbs.GroupAssignment`, `dbs.PlanActivity` de la Tarea 2.
- Produces, en el DAO: `GetByID(ctx, id int64) (*dbs.GroupAssignment, error)`, `MaxPosition(ctx, groupID int64, date time.Time) (int, error)`, `DeleteByID(ctx, id int64) error`. `GetRange` conserva su firma y pasa a devolver N filas por fecha, ordenadas por `date, time_from NULLS FIRST, position`.
- Produces, en el DAO: `InsertMany(ctx, rows []*dbs.GroupAssignment) ([]*dbs.GroupAssignment, error)` **reemplaza a `UpsertMany`**, y `Upsert` se elimina. Ver el Step 3bis — esto entró a esta tarea por una ruling, no estaba en el plan original.
- Produces, en el servicio: `CreateAssignment(ctx *gin.Context, groupID, callerID int64, req calendar.CalendarDayRequest) (*calendar.CalendarDayResponse, error)`, `UpdateAssignment(ctx *gin.Context, assignmentID, callerID int64, req calendar.CalendarDayRequest) (*calendar.CalendarDayResponse, error)`, `DeleteAssignment(ctx *gin.Context, assignmentID, callerID int64) error`, `ClearDay(ctx *gin.Context, groupID, callerID int64, date time.Time) error`. `UpsertDay` y `DeleteDay` se eliminan; `ClearDay` hereda el cuerpo de `DeleteDay`.

- [ ] **Step 1: Escribir los tests**

En `calendar_service_multi_test.go`, con testify y el patrón de mocks de `calendar_service_test.go`:

- `TestCreateAssignment_TresEnElMismoDia` — tres `CreateAssignment` sobre la misma `(groupID, date)` devuelven tres respuestas con `id` distinto y `position` 1, 2, 3.
- `TestCreateAssignment_NoPisaLasExistentes` — después de los tres, `GetRange` del día devuelve 3 filas.
- `TestUpdateAssignment_SoloLaSuya` — editar la segunda no cambia `id` ni `position` de las otras dos.
- `TestUpdateAssignment_OtroGrupo_403` — un `callerID` que no es dueño del grupo de esa asignación recibe el error de autorización. El guard se resuelve **mirando el `group_id` de la asignación**, no un `groupID` de la ruta, porque la ruta nueva no lo lleva.
- `TestUpdateAssignment_IDInexistente_404`.
- `TestDeleteAssignment_DejaLasOtras` — borrar una de tres deja 2.
- `TestClearDay_BorraTodas` — `ClearDay` sobre un día de 3 deja 0.
- `TestGetRange_OrdenaSinHorarioPrimero` — un día con una sin horario y una a las 18:00 devuelve primero la sin horario.

Y tres que entraron por la ruling del Step 3bis:

- `TestStamp_NoTira42P10` — estampar un plan sobre un grupo vacío escribe las filas sin error de Postgres.
- `TestBulk_NoTira42P10` — un `bulk` sobre tres fechas escribe sin error de Postgres.
- `TestShift_NoTira42P10` — un corrimiento escribe sin error de Postgres.

Los tres van contra la base de test real (`TEST_DB_HOST`), no contra mocks: el defecto que cubren es un error de Postgres, y un mock de DAO no lo puede producir.

- [ ] **Step 2: Correr y verificar que fallan**

Run: `go test ./cmd/api/services/ -run "TestCreateAssignment|TestUpdateAssignment|TestDeleteAssignment|TestClearDay|TestGetRange_Ordena" -v`
Expected: FAIL — `CreateAssignment` undefined.

- [ ] **Step 3: Implementar el DAO**

`GetByID`, `MaxPosition`, `DeleteByID`. `GetRange` suma el `ORDER BY date, time_from NULLS FIRST, position`.

- [ ] **Step 3bis: Sacar el `ON CONFLICT (group_id, date)` del write path**

**No estaba en el plan original — entró por una ruling del controller tras la review de la Tarea 2.** `UpsertMany` y `Upsert` hacen `INSERT ... ON CONFLICT (group_id, date) DO UPDATE`. La Tarea 2 dropeó ese índice único, así que **el conflict target ya no existe**: en cualquier base migrada, todo `stamp` y todo `bulk` devuelve `SQLSTATE 42P10` y un 500. No es solo suite roja. Y en el modelo nuevo "upsert por `(group_id, date)`" no significa nada: hay N filas por fecha.

`UpsertMany` pasa a `InsertMany` — inserción batch plana, sin cláusula `ON CONFLICT`. `Upsert` se elimina. Los cinco call sites de `calendar_service.go` (`:1041`, `:1099`, `:1488`, `:1593`, `:1702` en la numeración previa a esta tarea) se adaptan a borrar-y-insertar donde hoy dependen de que el upsert pise la fila existente — `Stamp` ya tiene su detección de conflicto y su `force`, así que ahí el cambio es chico.

Alcance acotado a propósito: **acá se arregla solo que no explote.** La semántica definitiva (`bulk` aditivo, `force` del stamp como vaciar-y-reemplazar, un `sequence_no` vacío que no limpia nada) es de la Tarea 17, con sus tests. No adelantarla.

- [ ] **Step 4: Implementar el servicio**

`CreateAssignment` resuelve `Position` con `MaxPosition + 1` y reusa `buildRow` e `instantiateSession` tal cual. `UpdateAssignment` carga la fila con `GetByID`, saca el `groupID` de ahí para `isGroupOwner`, y aplica `validateDayFields` con el `currentKind` de la fila cargada. Las dos conservan el guard de día cerrado con la firma actual de `isCalendarDayClosed`. Borrar `UpsertDay`/`upsertDayMock`/`DeleteDay` y renombrar el cuerpo de este último a `ClearDay`.

- [ ] **Step 5: Correr los tests**

Run: `go test ./cmd/api/services/ -v 2>&1 | tail -20`
Expected: los nuevos PASAN. Los que llamaban a `UpsertDay`/`DeleteDay` hay que portarlos a los nombres nuevos en este mismo paso — son ~20 archivos `calendar_service_*_test.go`, y es un cambio mecánico de nombre, no de aserciones.

- [ ] **Step 6: Tildar el ítem en OpenSpec y commitear**

```bash
git add cmd/api/daos/ cmd/api/services/ openspec/
git commit -m "feat(calendar): address assignments by id instead of by date"
```

---

### Task 4: Backend — rutas, DTOs y controller

**Repo:** backend.

**Files:**
- Modificar: `cmd/api/domains/calendar/calendar_day_request.go`, `calendar_day_response.go`, `cmd/api/controllers/calendar_controller.go`, `cmd/api/app/url_mappings.go:168-182`
- Test: `cmd/api/controllers/calendar_controller_multi_test.go` (crear)

**Interfaces:**
- Consumes: los cuatro métodos del servicio de la Tarea 3.
- Produces: `calendar.CalendarDayRequest` gana `Date *string` (`json:"date"`, `"YYYY-MM-DD"`, obligatorio en el `POST`, ignorado en el `PUT`) y renombra `PresencialTimeFrom`/`PresencialTimeTo`/`PresencialLocation` a `TimeFrom`/`TimeTo`/`Location` con tags `json:"time_from"`, `"time_to"`, `"location"`. `CalendarDayResponse` hace el mismo renombre y suma `Position int` (`json:"position"`).
- Produces, rutas: `POST /api/v1/groups/:id/calendar`, `PUT /api/v1/groups/:id/calendar/assignments/:assignmentId`, `DELETE /api/v1/groups/:id/calendar/assignments/:assignmentId`. `DELETE /api/v1/groups/:id/calendar/:date` queda. `PUT /api/v1/groups/:id/calendar/:date` se elimina.

- [ ] **Step 1: Escribir los tests del controller**

- `TestPostAssignment_201` — body con `date` y `kind: "training"` responde `201` con `id` y `position`.
- `TestPostAssignment_SinDate_400` — body sin `date` responde `400` con shape `{"message": ...}`.
- `TestPutAssignment_IDNoNumerico_400`.
- `TestDeleteAssignment_204`.
- `TestDeleteDay_204` — la ruta por fecha sigue respondiendo `204`.
- `TestRutaViejaPutPorFecha_404` — `PUT /groups/1/calendar/2026-03-24` ya no existe.

- [ ] **Step 2: Correr y verificar que fallan**

Run: `go test ./cmd/api/controllers/ -run "TestPostAssignment|TestPutAssignment|TestDeleteAssignment|TestDeleteDay|TestRutaVieja" -v`
Expected: FAIL.

- [ ] **Step 3: Implementar los DTOs, los handlers y las rutas**

Los handlers nuevos son `PostAssignment`, `PutAssignment`, `DeleteAssignment`, `ClearDay`. Todo error sale por `respondCatalogError` con el status que ya mapea `isCalendarValidationError`. El orden de registro en `url_mappings.go` importa: `calendar/assignments/:assignmentId` va **antes** de `calendar/:date`, si no Gin matchea `assignments` como fecha.

- [ ] **Step 4: Correr los tests y regenerar Swagger**

Run: `go test ./... 2>&1 | tail -10 && swag init -g cmd/api/main.go -o cmd/api/docs`
Expected: todo verde.

- [ ] **Step 5: Verificar a mano contra el backend local**

Levantar el backend y confirmar que tres `POST` sobre la misma fecha conviven:

```bash
go run cmd/api/main.go &
curl -s -X POST localhost:8080/api/v1/groups/1/calendar -H "Authorization: Bearer $TOKEN" \
  -d '{"date":"2026-03-24","kind":"other","other_name":"Movilidad"}'
curl -s "localhost:8080/api/v1/groups/1/calendar?from=2026-03-24&to=2026-03-24" -H "Authorization: Bearer $TOKEN"
```
Expected: el `GET` devuelve las tres, ordenadas, con `position` 1..3.

- [ ] **Step 6: Commit**

```bash
git add cmd/api/ openspec/
git commit -m "feat(calendar): add id-addressed assignment routes"
```

---

### Task 5: Frontend — servicio, normalizers y hook

**Repo:** frontend.

**Files:**
- Modificar: `services/calendar.js`, `services/normalizers.js:940-1040`, `hooks/use-group-calendar.js`
- Test: `__tests__/normalizers.test.js`

**Interfaces:**
- Consumes: las rutas de la Tarea 4.
- Produces, en `services/calendar.js`: `createAssignment(groupId, payload)`, `updateAssignment(groupId, assignmentId, payload)`, `deleteAssignment(groupId, assignmentId)`, `clearCalendarDay(groupId, date)`. `upsertCalendarDay` y `deleteCalendarDay` se eliminan.
- Produces, en `services/normalizers.js`: `toGroupAssignmentModel(dto)` → `{id, groupId, date, kind, otherName, sessionInstance, cancelledReason, isPresencial, timeFrom, timeTo, location, position, sourcePlanId}`; `toAggregatedAssignmentModel(dto)` suma `groupName`, `teamId`, `teamName`, `presencialCollision`; `toAssignmentPayload(assignment)` → el body de la Tarea 4. `KEEP_CURRENT_SESSION` no cambia.
- Produces, en `hooks/use-group-calendar.js`: `useGroupCalendar(groupId, from, to)` devuelve `{assignments, loading, isFetching, error}`; las mutaciones son `createAssignment({assignment})`, `updateAssignment({assignmentId, assignment})`, `deleteAssignment({assignmentId})`, `clearDay({date})`, más `stampPlan`/`bulkAssign`/`bulkClear`/`shiftCalendar` sin cambio de firma.

- [ ] **Step 1: Escribir los tests de normalizers**

En `__tests__/normalizers.test.js`:

- `toGroupAssignmentModel` mapea `time_from`/`time_to`/`location`/`position` y deja `timeFrom: null` cuando el DTO no los trae.
- `toAssignmentPayload` **omite** `session_id` cuando `sessionId === KEEP_CURRENT_SESSION` (regresión ya cubierta para el payload viejo, hay que conservarla).
- `toAssignmentPayload` incluye `date` solo cuando el assignment lo trae.
- `toAssignmentPayload` manda `time_from`/`time_to` con `kind: 'other'` y `isPresencial: false` — el caso que la spec desacopla (§7.2) y que el payload viejo descartaba.

- [ ] **Step 2: Correr y verificar que fallan**

Run: `npx jest __tests__/normalizers.test.js -t "toGroupAssignmentModel"`
Expected: FAIL — no está exportada.

- [ ] **Step 3: Implementar los tres módulos**

La invalidación por prefijo `['group-calendar', groupId]` no cambia. Las mutaciones conservan el patrón de devolver `{success, error}` en vez de lanzar.

- [ ] **Step 4: Correr tests y lint**

Run: `npm test && npm run lint`
Expected: verde. Los call sites de `upsertDay`/`deleteDay` van a romper el lint por variable inexistente — se arreglan en las tareas 6 y 8, no acá; si el lint falla solo por eso, seguir.

- [ ] **Step 5: Commit**

```bash
git add services/ hooks/ __tests__/normalizers.test.js
git commit -m "feat(calendar): consume id-addressed assignment endpoints"
```

---

### Task 6: Frontend — celda del mes con N asignaciones

**Repo:** frontend.

**Files:**
- Modificar: `components/team/group-calendar-screen.jsx:249`, `components/calendar/aggregated-month-view.jsx`, `utils/calendar-day-content.js`, `utils/calendar-day-tooltip.js`, `utils/calendar-month-summary.js`
- Test: `__tests__/calendar-day-content.test.js`, `__tests__/calendar-day-tooltip.test.js`, `__tests__/calendar-month-summary.test.js`

**Interfaces:**
- Consumes: `useGroupCalendar(...).assignments` de la Tarea 5.
- Produces: `hasAssignments(assignments)` → `boolean` en `utils/calendar-day-content.js` (reemplaza `hasCalendarDayContent`); `buildDayTooltipLabel(assignments)` → `string | null` en `utils/calendar-day-tooltip.js`; `summarizeMonthAssignments(assignments)` → `Record<kind, number>` en `utils/calendar-month-summary.js`.

- [ ] **Step 1: Escribir los tests**

- `hasAssignments([])` → `false`; con una, `true`. Ya no existe el caso "una de `kind: rest` cuenta como vacío".
- `buildDayTooltipLabel` con una asignación devuelve el label de siempre (`Entrenamiento · 18:00–19:30`); con tres devuelve el resumen por tipo (`2 entrenamientos · 1 otra actividad`); con `[]` devuelve `null`.
- `summarizeMonthAssignments` cuenta **asignaciones**: un día con 2 entrenamientos suma 2 a `training`, no 1.

- [ ] **Step 2: Correr y verificar que fallan**

Run: `npx jest __tests__/calendar-day-content.test.js __tests__/calendar-day-tooltip.test.js __tests__/calendar-month-summary.test.js`
Expected: FAIL.

- [ ] **Step 3: Implementar las tres utils**

- [ ] **Step 4: Cablear las dos vistas de mes**

`markingsByDate` pasa a `assignmentsByDate` (`Object.groupBy` por `date`, o un `reduce` equivalente). La celda muestra hasta 3 puntos de color y, si hay más, un `+N`. `isCalendarDayClosed(date, marking ?? {})` pasa a `isCalendarDayClosed(date)` — el segundo argumento era vestigial (ver Global Constraints).

- [ ] **Step 5: Verificar en el preview**

Levantar el dev server con el backend local (`EXPO_PUBLIC_USE_MOCKS=false`, `EXPO_PUBLIC_API_URL=http://localhost:8080/api/v1`), abrir el calendario del grupo donde la Tarea 4 dejó tres asignaciones el 24/03, y confirmar con `preview_snapshot` que la celda de ese día muestra tres puntos.

- [ ] **Step 6: Commit**

```bash
git add components/ utils/ __tests__/
git commit -m "feat(calendar): render month cells with multiple assignments"
```

---

### Task 7: Frontend — geometría de la grilla del día

**Repo:** frontend. Todo puro, sin React.

**Files:**
- Crear: `utils/assignment-overlap.js`, `utils/day-grid-layout.js`
- Test: `__tests__/assignment-overlap.test.js`, `__tests__/day-grid-layout.test.js` (crear)

**Interfaces:**
- Produces, en `utils/assignment-overlap.js`: `overlaps(a, b)` → `boolean` (medio abierto, `false` si alguna no tiene `timeFrom`/`timeTo`, `false` si alguna es `kind: 'cancelled'`); `groupOverlapping(assignments)` → `Array<Array<assignment>>`, cadenas de solapamiento.
- Produces, en `utils/day-grid-layout.js`: `HOUR_PX = 38`, `MIN_BOX_PX = 28`, y `buildDayGridLayout(assignments)` → `{untimed: Array<assignment>, timed: Array<{assignment, topPx, heightPx, column, columnCount}>, hourFrom: number|null, hourTo: number|null}`.

- [ ] **Step 1: Escribir los tests de solapamiento**

- Bordes que se tocan no solapan: `18:00–19:00` vs `19:00–20:00` → `false`. **Esta es la que fija el medio abierto.**
- Solapamiento parcial: `18:00–19:30` vs `18:30–19:30` → `true`.
- **Contención: `08:00–12:00` vs `09:00–10:00` → `true`** (Review Focus 2).
- Una sin horario nunca solapa: `{timeFrom: null}` vs cualquiera → `false`.
- Una cancelada nunca solapa, aunque tenga horario que se pise (Global Constraints).
- `groupOverlapping` con tres en cadena (`08:00–10:00`, `09:00–11:00`, `10:30–12:00`) devuelve **un** grupo de 3 — la primera y la tercera no se pisan entre sí, pero la segunda las encadena.

- [ ] **Step 2: Correr y verificar que fallan**

Run: `npx jest __tests__/assignment-overlap.test.js`
Expected: FAIL — módulo inexistente.

- [ ] **Step 3: Implementar `utils/assignment-overlap.js`**

Comparar los `'HH:MM'` como string alcanza y es más barato que parsear a minutos: con cero-padding de dos dígitos el orden lexicográfico y el cronológico coinciden. `groupOverlapping` recorre ordenado por `timeFrom` arrastrando el `timeTo` máximo de la cadena abierta.

- [ ] **Step 4: Escribir los tests de geometría**

- Una asignación `08:00–09:00` con la ventana arrancando en 07:00 → `topPx: 38`, `heightPx: 38`.
- `hourFrom` es una hora antes de la primera con horario y `hourTo` una después de la última: con una sola a las 18:00–19:30, `hourFrom: 17`, `hourTo: 20`.
- **Un día sin ninguna con horario devuelve `{timed: [], hourFrom: null, hourTo: null}` y todas en `untimed`** (Review Focus 4).
- **Una asignación con `timeFrom` y sin `timeTo` cae en `untimed`, no en `timed` con `heightPx: NaN`** (Review Focus 3).
- Una ventana de 20 minutos da `heightPx: MIN_BOX_PX`, no 12.
- Dos superpuestas dan `columnCount: 2` y `column` 0 y 1; una sola da `columnCount: 1`, `column: 0`.
- Las `untimed` salen ordenadas por `position`.

- [ ] **Step 5: Correr, implementar, volver a correr**

Run: `npx jest __tests__/day-grid-layout.test.js`
Expected: FAIL, después PASS. `buildDayGridLayout` reparte columnas con `groupOverlapping` de la Tarea 7 Step 3; nada de geometría vive en el componente.

- [ ] **Step 6: Commit**

```bash
git add utils/assignment-overlap.js utils/day-grid-layout.js __tests__/
git commit -m "feat(calendar): add day grid geometry and overlap helpers"
```

---

### Task 8: Frontend — la grilla del día y la pantalla del día

**Repo:** frontend.

**Files:**
- Crear: `components/calendar/day-grid.jsx`
- Modificar: `components/team/group-calendar-day-screen.jsx`, `components/calendar/day-detail-modal.jsx`, `components/team/group-day-content-modal.jsx`, `app/(tabs)/teams/[teamId]/groups/[groupId]/calendar/[date].jsx`

**Interfaces:**
- Consumes: `buildDayGridLayout` de la Tarea 7; las mutaciones de la Tarea 5.
- Produces: `<DayGrid assignments={...} variant="group"|"aggregated" onSelectAssignment={(assignment) => void} />`.

- [ ] **Step 1: Construir `day-grid.jsx`**

Estructura y estilo según §10.2 de la spec, que fija lo decidido sobre mockup: franja "sin horario" arriba repartiendo ancho; columna de horas a la izquierda; carril con las cajas en `position: absolute` usando `topPx`/`heightPx`; presencial con borde sólido e ícono `map-marker`, asíncrona con borde punteado e ícono `clock`; el color por `kind` sale de `KIND_CARD_CLASS`; una caja sola ocupa el 58% del carril alineada a la izquierda y las superpuestas reparten ese mismo ancho; cancelada con relleno rojo, título tachado y motivo; superposición con contorno rojo y el texto `se superpone`.

En mobile y web angosta, envolver el carril en un `ScrollView horizontal` con `persistentScrollbar` y `showsHorizontalScrollIndicator`, decidido con `useIsNarrowWeb()`.

`nativeID`/`testID` en todo: `day-grid`, `day-grid-untimed-strip`, `day-grid-hours-column`, `day-grid-lane`, `day-grid-box-{assignmentId}`.

- [ ] **Step 2: Reescribir `group-calendar-day-screen.jsx`**

`const existingDay = days[0] ?? null` y `useState('rest')` desaparecen. La pantalla queda: `<DayGrid>` arriba, editor de **una** asignación debajo. El editor se siembra con `seededRef` desde la asignación elegida, no desde el día, y conserva `useFormDirty`/`useUnsavedChangesGuard`/`bypassGuard(() => router.back())`.

Leer `assignmentId` de `useLocalSearchParams()`. **Resolverlo con `isSameId` de `utils/id-match.js`**, nunca con `===`: del deep link llega string y de la API number (Review Focus 5).

- [ ] **Step 3: Manejar el `assignmentId` que ya no existe**

Si `assignmentId` viene y no matchea ninguna asignación del día una vez cargado, mostrar la grilla sin editor y un `Toast.show({type: 'error', text1: 'Esa asignación ya no existe'})`, una sola vez. No navegar, no pantalla en blanco (Review Focus 5).

- [ ] **Step 4: Reemplazar `day-detail-modal.jsx` por la grilla**

Preservar dos cosas que ese archivo resolvió a costa de dos intentos fallidos documentados en sus comentarios: el `measureInWindow` contra `cardRef` para el menú de fila con offset horizontal **fijo** de 12px (no medido), y el `ClearDayConfirm` único a nivel modal en vez de uno por fila. El backdrop sigue cerrando (`local/require-modal-backdrop-close`).

- [ ] **Step 5: Actualizar los call sites que navegan al día**

Los cuatro pasan a mandar `?assignmentId=`: el menú de la celda del mes lo omite (el entrenador todavía no eligió), el menú de fila de la vista agregada y el banner del Home lo incluyen, y `?action=cancel` pasa a `?action=cancel&assignmentId={id}`.

- [ ] **Step 6: Verificar el flujo completo en el preview**

Con el backend local corriendo: abrir el día del 24/03, confirmar que las tres asignaciones se dibujan (la sin horario arriba, las dos con horario en el carril), tocar una y confirmar que el editor se siembra con esa; guardar y confirmar que las otras dos no cambiaron. Después abrir la URL con un `assignmentId` inventado y confirmar que aparece la grilla y el Toast, no una pantalla vacía. Cerrar con `preview_screenshot`.

- [ ] **Step 7: Commit**

```bash
git add components/ app/
git commit -m "feat(calendar): replace day detail modal with hour grid"
```

---

### Task 9: Backend — sin `rest`, `plan_activities` y `day_count`

**Repo:** backend.

**Files:**
- Modificar: `cmd/api/domains/constants/` (los dos enums), `cmd/api/daos/plan_activity_dao.go`, `cmd/api/services/training_plan_service.go`, `cmd/api/services/calendar_service.go:522` (`calendarRequestFromPlanDay`)
- Test: `cmd/api/services/training_plan_service_test.go`

**Interfaces:**
- Produces: `GroupAssignmentKind` con `training`/`other`/`cancelled`; `PlanActivityKind` con `training`/`other`. `calendarRequestFromPlanActivity(activity dbs.PlanActivity) (calendar.CalendarDayRequest, error)` reemplaza a `calendarRequestFromPlanDay`.

- [ ] **Step 1: Escribir los tests**

- `TestValidateKind_RestRechazado` — `kind: "rest"` en un `CreateAssignment` devuelve error de validación.
- `TestPlanActivity_DosEnElMismoSequenceNo` — un plan con dos actividades en `sequence_no: 1` se guarda y se lee con las dos.
- `TestPlanActivity_SequenceNoConHuecos` — un plan de `day_count: 7` con actividades solo en 1 y 3 se guarda; los días 2 y 4–7 quedan sin filas.
- `TestDayCount_NoSeDerivaDeLasFilas` — un plan con `day_count: 7` y actividades solo hasta `sequence_no: 5` se lee con `day_count: 7`, no 5. **Es el bug que la columna existe para evitar.**
- `TestDayCount_FueraDeRango_422` — `day_count: 1` y `day_count: 32` se rechazan.
- `TestSequenceNoMayorQueDayCount_422`.

- [ ] **Step 2: Correr y verificar que fallan**

Run: `go test ./cmd/api/services/ -run "TestValidateKind_Rest|TestPlanActivity|TestDayCount|TestSequenceNo" -v`
Expected: FAIL.

- [ ] **Step 3: Implementar**

Sacar `rest` de los dos enums y de `validateDayFields`; la tabla de combinación de campos por `kind` pierde su fila `rest`. El DAO de `plan_activities` ordena por `sequence_no, position`.

- [ ] **Step 4: Correr la suite completa**

Run: `go test ./... 2>&1 | tail -20`
Expected: verde. Los tests que sembraban `kind: "rest"` hay que portarlos a "sin fila" en este paso.

- [ ] **Step 5: Commit**

```bash
git add cmd/api/ openspec/
git commit -m "feat(catalog): remove rest kind and allow several activities per plan day"
```

---

### Task 10: Backend — `days` anidado en el contrato de planes

**Repo:** backend.

**Files:**
- Modificar: `cmd/api/domains/trainingplan/` (request y response), `cmd/api/services/training_plan_service.go`, `cmd/api/controllers/training_plan_controller.go`
- Test: `cmd/api/controllers/training_plan_controller_test.go`

**Interfaces:**
- Produces: el request y el response de `/training-plans` llevan `day_count int` (`json:"day_count" binding:"required"`) y `days []PlanDaySlot` donde `PlanDaySlot` es `{SequenceNo int json:"sequence_no"; Activities []PlanActivityPayload json:"activities"}`. `PlanActivityPayload` lleva `position`, `kind`, `other_name`, `session_id`, `default_presencial`, `default_time_from`, `default_time_to`, `default_location`.

- [ ] **Step 1: Escribir los tests**

- `TestPostPlan_DaysAnidado_201` — el body de §8.6 de la spec, textual, responde `201`.
- `TestGetPlan_DevuelveSlotsVacios` — un plan con el día 3 vacío devuelve `{"sequence_no": 3, "activities": []}` o lo omite; el test acepta las dos (son equivalentes por contrato) pero exige que `day_count` siga siendo 7.
- `TestPutPlan_ReemplazaTodo` — un `PUT` con un solo slot deja el plan con esa única actividad.

- [ ] **Step 2: Correr, implementar, volver a correr**

Run: `go test ./cmd/api/controllers/ -run TestPostPlan -v` → FAIL, después PASS.

- [ ] **Step 3: Verificar que el stamp sigue funcionando**

Run: `go test ./cmd/api/services/ -run TestStamp -v`
Expected: verde. El stamp recorre `(sequence_no, position)` y genera N asignaciones por fecha; un `sequence_no` sin actividades genera cero y **no cuenta como conflicto**.

- [ ] **Step 4: Regenerar Swagger y commitear**

```bash
swag init -g cmd/api/main.go -o cmd/api/docs
git add cmd/api/ openspec/
git commit -m "feat(catalog): nest plan activities under day slots"
```

---

### Task 11: Frontend — sacar `rest` de utils y campos

**Repo:** frontend.

**Files:**
- Modificar: `utils/calendar-kind-colors.js`, `components/team/calendar-day-fields.jsx:8-12`, `components/calendar/calendar-kind-legend.jsx`
- Test: `__tests__/calendar-mock.test.js`, `__tests__/build-stamp-draft.test.js`, `services/__mocks__/calendar-mock.js`

**Interfaces:**
- Produces: `KIND_DOT_COLORS`, `KIND_LABELS`, `KIND_ORDER`, `KIND_CARD_CLASS` sin la clave `rest`. `KIND_ORDER` queda `['training', 'other', 'cancelled']`.

- [ ] **Step 1: Sacar `rest` de los cuatro mapas y del selector**

`KIND_OPTIONS` de `calendar-day-fields.jsx` queda con `other` y `training`. La leyenda pierde su entrada.

- [ ] **Step 2: Actualizar los mocks**

`services/__mocks__/calendar-mock.js` siembra un día con **tres** asignaciones (una sin horario, dos presenciales que **no** se superponen) y otro con una cancelada — es lo que hace visible el caso nuevo en el preview sin backend. `training-plans-mock.js` siembra un plan con un `sequence_no` de dos actividades y un slot vacío.

- [ ] **Step 3: Correr tests y lint**

Run: `npm test && npm run lint`
Expected: verde. Buscar los que queden: `grep -rn "'rest'" utils components services hooks __tests__`.

- [ ] **Step 4: Commit**

```bash
git add utils/ components/ services/ __tests__/
git commit -m "refactor(calendar): drop rest kind from the frontend"
```

---

### Task 12: Frontend — form de plan con slots de N actividades

**Repo:** frontend.

**Files:**
- Modificar: `utils/training-plan-days.js`, `hooks/use-training-plan-form.js`, `components/plans/training-plan-form-fields.jsx`
- Test: `__tests__/training-plan-days.test.js`, `__tests__/use-training-plan-form.test.js`

**Interfaces:**
- Consumes: el contrato de la Tarea 10.
- Produces: `buildEmptyPlanDays(dayCount)` → `Array<{sequenceNo, activities: []}>`; el hook expone `days`, `dayCount`, `setDayCount`, `addActivity(sequenceNo)`, `updateActivity(sequenceNo, position, updates)`, `removeActivity(sequenceNo, position)`, `errors`, `validate`, `getValues`.

- [ ] **Step 1: Escribir los tests**

- `buildEmptyPlanDays(7)` devuelve 7 slots con `activities: []` y ningún `kind`.
- `addActivity(1)` deja el slot 1 con una actividad en `position: 1`; un segundo `addActivity(1)` la pone en `position: 2`.
- `removeActivity(1, 1)` **renumera**: la que estaba en 2 pasa a 1. Sin esto el backend recibe `position` con huecos.
- `setDayCount(5)` sobre un plan de 7 descarta los slots 6 y 7 con sus actividades, y sigue clampeando a `[2, 31]`.
- `validate` aplica los cuatro mensajes de error actuales **por actividad**: un entrenamiento sin sesión, una otra-actividad sin nombre, una presencial con horario inválido, una presencial sin ubicación. Los textos no cambian.
- `getValues()` devuelve `dayCount` y `days` en el shape anidado de la Tarea 10.

- [ ] **Step 2: Correr y verificar que fallan**

Run: `npx jest __tests__/use-training-plan-form.test.js __tests__/training-plan-days.test.js`
Expected: FAIL.

- [ ] **Step 3: Implementar el hook y la util**

- [ ] **Step 4: Cablear el form**

Cada día pasa de un bloque de campos a una lista de actividades con "Agregar actividad" y un quitar por fila, reusando `CalendarDayFields` por actividad. **Un slot con cero actividades se rotula "Descanso"** — es donde el concepto sobrevive (§7.3 de la spec).

- [ ] **Step 5: Verificar en el preview**

Crear un plan con el día 1 en dos actividades y el día 3 vacío, guardarlo, reabrirlo y confirmar que vuelve igual y que el día 3 dice "Descanso".

- [ ] **Step 6: Commit**

```bash
git add utils/ hooks/ components/ __tests__/
git commit -m "feat(plans): allow several activities per plan day"
```

---

### Task 13: Backend — horario y presencialidad desacoplados

**Repo:** backend.

**Files:**
- Modificar: `cmd/api/services/calendar_service.go:452` (`validateDayFields`), `:493` (`buildRow`)
- Test: `cmd/api/services/calendar_service_multi_test.go`

**Interfaces:**
- Consumes: el request de la Tarea 4.
- Produces: `validateDayFields` acepta `time_from`/`time_to` con cualquier `kind` y cualquier `is_presencial`, y acepta `is_presencial` con `kind: 'other'`.

- [ ] **Step 1: Escribir los tests**

- `TestHorario_AsincronaConVentana_OK` — `kind: 'training'`, `is_presencial: false`, `08:00`–`09:00` se guarda.
- `TestHorario_OtraActividadPresencial_OK` — `kind: 'other'`, `is_presencial: true`, con horario y ubicación, se guarda.
- **`TestHorario_SoloDesde_422`** y **`TestHorario_SoloHasta_422`** (Review Focus 3).
- `TestHorario_HastaIgualADesde_422` — `18:00`–`18:00` se rechaza; el `to > from` es estricto.
- `TestHorario_PresencialSinHorario_422` — con `is_presencial: true`, los dos son obligatorios.
- `TestHorario_PresencialSinUbicacion_422`.
- `TestHorario_AsincronaSinVentana_OK` — sin ninguno de los dos se guarda.

- [ ] **Step 2: Correr y verificar que fallan**

Run: `go test ./cmd/api/services/ -run TestHorario -v`
Expected: FAIL.

- [ ] **Step 3: Implementar**

Al escribir y leer `TimeFrom`/`TimeTo` sigue valiendo el caveat de UTC del modelo: llamar `.UTC()` antes de leer `Hour()`/`Minute()`.

- [ ] **Step 4: Correr la suite y commitear**

Run: `go test ./... 2>&1 | tail -10`

```bash
git add cmd/api/ openspec/
git commit -m "feat(calendar): decouple time window from presencial flag"
```

---

### Task 14: Backend — colisión presencial intra-grupo

**Repo:** backend.

**Files:**
- Modificar: `cmd/api/services/calendar_service.go:181` (`findPresencialCollisions`), `:315` (`detectPresencialCollisions`)
- Test: `cmd/api/services/calendar_service_intragroup_test.go` (crear)

**Interfaces:**
- Consumes: `presencialRangesOverlap(fromA, toA, fromB, toB string) bool` y `classifyPresencialConflicts(...)`, los dos ya existentes.
- Produces: `findPresencialCollisions` suma las del **mismo** grupo y mismo día al resultado, excluyendo la propia fila por `id`. El `409` sale con `newCalendarPresencialCollisionError(conflicts)`, que ya mapea al shape `{message, conflicts}` por `respondCatalogError`.

- [ ] **Step 1: Escribir los tests**

- `TestIntraGrupo_Solapan_409` — dos presenciales del mismo grupo el mismo día, `18:00–19:30` y `18:30–19:30`, la segunda devuelve `409`.
- `TestIntraGrupo_BordesSeTocan_OK` — `18:00–19:00` y `19:00–20:00` se guardan las dos.
- **`TestIntraGrupo_Contenida_409`** — `08:00–12:00` y `09:00–10:00` (Review Focus 2).
- **`TestIntraGrupo_PutDeSiMisma_OK`** — editar la ubicación de una presencial sin tocarle el horario **no** devuelve `409`. Si falla, toda edición de una presencial queda bloqueada (Review Focus 1).
- `TestIntraGrupo_UnaAsincrona_OK` — una presencial `18:00–19:30` y una asíncrona `18:00–19:00` del mismo grupo conviven.
- `TestIntraGrupo_Cancelada_OK` — una cancelada que se pisa con una presencial activa no bloquea.
- `TestIntraGrupo_OtraActividadPresencial_409` — una charla presencial `19:00–20:00` y un entrenamiento presencial `19:30–20:30` del mismo grupo colisionan. **El chequeo mira `is_presencial`, no `kind`.**
- `TestIntraGrupo_Bulk_TodoONada` — un `bulk` de tres fechas donde una colisiona no escribe ninguna y lista las tres fechas conflictivas.

- [ ] **Step 2: Correr y verificar que fallan**

Run: `go test ./cmd/api/services/ -run TestIntraGrupo -v`
Expected: FAIL.

- [ ] **Step 3: Implementar**

El predicado y la clasificación ya existen: lo que se agrega es incluir el propio grupo en el conjunto consultado, y el `WHERE id <> ?` cuando viene de un `UpdateAssignment`. No duplicar `presencialRangesOverlap`.

- [ ] **Step 4: Correr la suite y commitear**

Run: `go test ./... 2>&1 | tail -10`

```bash
git add cmd/api/ openspec/
git commit -m "feat(calendar): reject overlapping presencial assignments in a group"
```

---

### Task 15: Frontend — campos desacoplados y error de colisión

**Repo:** frontend.

**Files:**
- Modificar: `components/team/calendar-day-fields.jsx:94-153`, `components/team/group-calendar-day-screen.jsx`
- Test: ninguno nuevo (es cableado de UI; la lógica ya está testeada en las tareas 7 y 13)

**Interfaces:**
- Consumes: el `409 {message, conflicts}` de la Tarea 14.

- [ ] **Step 1: Sacar el horario y el toggle del bloque de `training`**

`PresencialToggle` y los dos `TimeField` salen del `kind === 'training' &&`. El `LocationPicker` queda gateado por `isPresencial`. Los `TimeField` quedan visibles para cualquier `kind`, rotulados "Hora desde (opcional)" / "Hora hasta (opcional)" cuando `!isPresencial`.

- [ ] **Step 2: Mostrar el error de colisión**

Cuando la mutación devuelve `presencialCollision`, mostrar los `conflicts` con el horario de cada uno, no el `message` pelado — el entrenador necesita saber **con qué** choca. Reusar el formato de la tarjeta de colisión que ya existía en `day-detail-modal.jsx`.

- [ ] **Step 3: Verificar en el preview**

Con el backend local: cargar una presencial `18:00–19:30`, intentar cargar otra `18:30–19:30` en el mismo grupo y día, confirmar que aparece el error con el horario de la primera y que **no** se guardó. Después editarle la ubicación a la primera y confirmar que guarda sin error.

- [ ] **Step 4: Commit**

```bash
git add components/
git commit -m "feat(calendar): allow optional time window on any assignment kind"
```

---

### Task 16: Backend — `presencial_collision` para el corredor y orden de los banners

**Repo:** backend.

**Files:**
- Modificar: `cmd/api/services/calendar_service.go:2194` (`MemberCalendar`), `:1946` (`NextSession`), `:2029` (`NextPresencialSession`)
- Test: `cmd/api/services/calendar_service_member_collision_test.go` (crear)

**Interfaces:**
- Consumes: `detectPresencialCollisions` y el DTO `calendar.PresencialCollision`, los dos ya existentes y ya usados por `AdministeredCalendar`.
- Produces: `AggregateCalendarDayResponse.PresencialCollision` poblado también en `MemberCalendar`. `NextSession`/`NextPresencialSession` ordenan por `date, time_from NULLS FIRST, position`.

- [ ] **Step 1: Escribir los tests**

- `TestMemberCalendar_ColisionCrossTeam` — un corredor en dos grupos de equipos distintos con presenciales que se pisan recibe `presencial_collision` con `type: "cross_team"` en las dos.
- `TestMemberCalendar_SinColision_Ausente` — sin solapamiento, el campo no viene.
- `TestMemberCalendar_NoBloquea` — el `GET` responde `200`, nunca `409`. **Es un aviso de lectura, no un guard de escritura** (§9.3 de la spec).
- `TestMemberCalendar_MismoGrupo_NoCuenta` — dos presenciales del mismo grupo no pueden colisionar (la Tarea 14 lo impide al escribir), así que no se reporta.

Y dos para el orden de los banners (§8.5 de la spec):

- `TestNextSession_SinHorarioPrimero` — un día con una asignación sin horario y una a las 18:00 devuelve la sin horario como `next_training`. Una asignación sin horario es "en cualquier momento del día", así que va antes.
- `TestNextPresencialSession_PrimeraDelDia` — dos presenciales el mismo día devuelven la de `time_from` menor.

- [ ] **Step 2: Correr, implementar, volver a correr**

Run: `go test ./cmd/api/services/ -run "TestMemberCalendar|TestNextSession|TestNextPresencial" -v` → FAIL, después PASS. Reusar `detectPresencialCollisions` tal cual; lo único que cambia es el conjunto de grupos de entrada (los que el usuario es miembro, no los que administra). Para el orden, el `ORDER BY` va en el DAO, no ordenando en memoria después del fetch — si no, el `LIMIT 1` del banner trae la fila equivocada antes de llegar al sort.

- [ ] **Step 3: Commit**

```bash
git add cmd/api/ openspec/
git commit -m "feat(calendar): flag member collisions and order banners by time"
```

---

### Task 17: Backend — `bulk` aditivo y `force` del stamp

**Repo:** backend.

**Files:**
- Modificar: `cmd/api/services/calendar_service.go:1526` (`Bulk`), `:1312` (`Stamp`)
- Test: `cmd/api/services/calendar_service_bulk_additive_test.go` (crear)

**Interfaces:**
- Produces: `Bulk` agrega una asignación por fecha sin borrar nada. `Stamp` con `force: true` vacía el día y escribe el del plan; un `sequence_no` sin actividades no genera filas, no cuenta como conflicto y no vacía ese día.

- [ ] **Step 1: Escribir los tests**

- `TestBulk_Agrega_NoPisa` — un `bulk` sobre una fecha que ya tiene 2 asignaciones la deja con 3.
- `TestBulk_NoVaciaNada` — después del `bulk`, las 2 originales siguen con el mismo `id`.
- `TestStampForce_VaciaYReemplaza` — `force: true` sobre un día con 2 asignaciones propias lo deja solo con las del plan.
- `TestStampSinForce_Conflicto_409` — una fecha con al menos una asignación dispara el `409` con la lista de fechas.
- `TestStamp_SequenceNoVacio_NoLimpia` — un plan con el día 3 vacío, estampado con `force`, **deja intacto** lo que el grupo tenía el día 3. El plan no dice nada sobre ese día.
- `TestStamp_SequenceNoVacio_NoEsConflicto` — ese mismo día no aparece en el `409` sin `force`.

- [ ] **Step 2: Correr, implementar, volver a correr**

Run: `go test ./cmd/api/services/ -run "TestBulk_|TestStamp" -v` → FAIL, después PASS.

- [ ] **Step 3: Actualizar los scripts de seed**

`cmd/api/scripts/seed_dashboard.go`, `seed_runner1.go` y `delete_training_data.go` al nombre de tabla nuevo. Los dos primeros tienen que **generar** un día con 3 asignaciones y uno con una cancelada: si solo compilan, nadie ve el caso nuevo en el demo.

- [ ] **Step 4: Verificar el demo end-to-end**

Run: `make demo-reset && go test ./... 2>&1 | tail -10`
Expected: verde, y el día sembrado con 3 asignaciones visible en `GET /groups/{id}/calendar`.

- [ ] **Step 5: Commit**

```bash
git add cmd/api/ openspec/
git commit -m "feat(calendar): make bulk additive and clarify stamp force"
```

---

### Task 18: Frontend — orden del banner, copy de bulk/stamp y colisión

**Repo:** frontend.

**Files:**
- Modificar: `utils/next-training-banner.js`, `utils/upcoming-trainings.js`, `utils/session-start-window.js`, `components/team/bulk-edit-days-modal.jsx`, `components/team/stamp-plan-modal.jsx`, `components/calendar/my-calendar-screen.jsx`
- Test: `__tests__/next-training-banner.test.js`, `__tests__/upcoming-trainings.test.js`, `__tests__/build-stamp-draft.test.js`

**Interfaces:**
- Consumes: la semántica de la Tarea 17, el `presencial_collision` y el orden de la Tarea 16.

- [ ] **Step 1: Escribir los tests de orden**

- `selectNextTrainingCandidates` ordena por `(date, timeFrom)` con las sin horario primero dentro de la misma fecha.
- `selectNextTrainingGroup` sigue devolviendo **todas** las de la fecha más próxima, ahora pudiendo ser varias del mismo grupo (antes solo podían ser de grupos distintos). El carrusel del Home ya las soporta.
- `isStillUpcoming` mira `timeTo` sin importar `isPresencial`: una asíncrona con ventana `08:00–09:00` ya pasada no es "el próximo entrenamiento". Hoy esa rama solo aplicaba a presenciales.
- `selectUpcomingTrainings` ordena igual.
- `canStartSession` recibe una **asignación**, no un día, y sigue devolviendo `true` para `kind: 'training'` en la fecha de hoy. Confirmar que el call site de `StartSessionButton` le pasa la asignación.

- [ ] **Step 2: Correr y verificar que fallan, implementar, volver a correr**

Run: `npx jest __tests__/next-training-banner.test.js __tests__/upcoming-trainings.test.js` → FAIL, después PASS.

- [ ] **Step 3: Corregir el copy**

`bulk-edit-days-modal.jsx` dice que **agrega** una asignación a las fechas elegidas y que no toca lo que ya está. `stamp-plan-modal.jsx` explica `force` como "vaciar y reemplazar el día", y aclara que un día vacío del plan **no limpia** ese día del grupo.

- [ ] **Step 4: Actualizar el preview por fila del stamp**

Cada fila expandida muestra las N actividades de su `sequence_no`, no una. `build-stamp-draft` y su test se actualizan al shape anidado.

- [ ] **Step 5: Pintar la colisión en la vista del corredor**

`my-calendar-screen.jsx` ya recibe `presencialCollision` por el normalizer de la Tarea 5; la grilla ya lo dibuja (Tarea 8). Confirmar que llega y no hace falta nada más.

- [ ] **Step 6: Correr tests, lint y verificar**

Run: `npm test && npm run lint`

- [ ] **Step 7: Commit**

```bash
git add utils/ components/ __tests__/
git commit -m "fix(calendar): order banners and correct bulk and stamp copy"
```

---

### Task 19: Documentación y cierre de Gap 45

**Repos:** los dos. **Sin código.**

**Files:**
- Backend, modificar: `docs/CATALOGO_Y_CALENDARIO.md`, `AGENTS.md`
- Frontend, modificar: `docs/BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md`, `docs/BACKEND_TRAINING_PLANS_SPEC.md`, `docs/BACKEND_API_GAPS.md`, `CLAUDE.md`

- [ ] **Step 1: Enmendar la doc del backend**

`docs/CATALOGO_Y_CALENDARIO.md`: §3.3 (`plan_days` → `plan_activities`, `sequence_no` sin unicidad, `position`), §3.4 (`group_calendar_days` → `group_assignments`, sin `UNIQUE(group_id, date)`, sin `idx_group_calendar_day_group_date`, con `position`, horario renombrado), §3.6 (la tabla de enums, los dos sin `rest`), §6.4 (la fila `rest` se va), §7 y §8 (stamp e instanciación con N por fecha).

- [ ] **Step 2: Enmendar la doc del frontend**

`BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md`: §3.1, la tabla de endpoints de §4, el guard de día cerrado, Gap 9 (que ahora convive con la regla intra-grupo) y §7, donde multi-sesión-por-día figura como diferido y pasa a resuelto. `BACKEND_TRAINING_PLANS_SPEC.md`: §3.5 y §4.

- [ ] **Step 3: Cerrar Gap 45**

Marcar 45.A a 45.G como resueltos, cada uno con el commit que lo cierra, para que el compañero pueda verificar de a uno sin leer la spec completa.

- [ ] **Step 4: Actualizar `CLAUDE.md` del frontend**

La sección de calendario al modelo nuevo, y una línea en "Quirks conocidos": `AutoMigrate` de GORM no renombra columnas ni tablas — un `RENAME` omitido crea la columna nueva vacía y deja los datos en la vieja, sin ningún error.

- [ ] **Step 5: Commit en los dos repos**

```bash
cd /home/adiazcriv/Paceron/paceron-backend
git add docs/ AGENTS.md openspec/
git commit -m "docs(calendar): update domain reference for multi-assignment model"

cd /home/adiazcriv/Paceron/paceron-frontend.worktrees/multi-assignment-per-day
git add docs/ CLAUDE.md
git commit -m "docs(calendar): close gap 45 and update calendar conventions"
```

- [ ] **Step 6: Archivar el change de OpenSpec**

Mover `openspec/changes/asignaciones-multiples-por-dia/` a `openspec/changes/archive/` según la convención del repo, y commitear.
