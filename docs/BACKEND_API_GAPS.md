# Huecos de backend detectados integrando equipos/grupos/invitaciones

Doc de seguimiento interno — refleja únicamente los gaps de backend **actualmente abiertos y accionables**. El historial completo (gaps ya resueltos, y los excluidos temporalmente) vive en el historial de git de este archivo (`git log -p -- docs/BACKEND_API_GAPS.md`).

**Actualización 2026-08-02:** limpieza de la doc por pedido del usuario, para dejarla enfocada en lo que hay que resolver ahora del lado del backend:
- Se sacaron los gaps ya resueltos (eran 7: sin endpoint "mis equipos", `show_groups_to_runners`, listar invitaciones pendientes de un equipo, aceptar/rechazar invitación, `DELETE /teams/{id}` rechazando al dueño, endpoint de invitaciones propias del invitado, `group_id` al invitar) — quedan documentados en el historial de git, no acá.
- Se excluyen **deliberadamente, hasta que el usuario lo indique**, los gaps referidos a foto de equipo y a plan de entrenamiento en el grupo — no son prioridad de backend por ahora (el equipo prioriza otro trabajo). El frontend ya refleja esa decisión: el selector de plan queda en la UI sin opciones (`TRAINING_PLAN_OPTIONS = []` en `store/team-store.js`), y la foto de equipo sigue sin persistir entre sesiones. Cuando el usuario retome alguno de los dos, se vuelve a documentar acá como gap propio.

**Actualización 2026-08-02 (roster real):** `hooks/use-team-roster.js` arrancó a consumir `GET /teams/{id}/users` + `GET /groups/{id}/users` (reemplaza el roster mock) — ninguno de los dos trae nombre/email, solo `user_id`, así que hace falta un fan-out N+1 contra `GET /auth/user?id=` por cada corredor único (cacheado/dedupeado con TanStack Query, no bloqueante, pero motivó el gap 2 nuevo de abajo).

**Actualización 2026-08-03:** gap 3 (`InvitationResponse` sin quién invita) — **RESUELTO**, el backend sumó `inviter_id`/`inviter_name` directo. Se sacó el workaround de 2 requests (`GET /teams/{id}` → `GET /auth/user?id=`) de `received-invitations-screen.jsx`, ahora usa `invite.inviterName` directo (`services/normalizers.js#toInvitationModel`).

**Actualización 2026-08-07:** gap 1 (búsqueda de usuarios) — **RESUELTO**, `GET /users/search?q=` existe (mínimo 3 caracteres, hasta 5 resultados). Implementado el autocomplete al invitar (`services/user.js#searchUsers`, dropdown de sugerencias en `components/forms/fields.jsx#EmailInviteForm`, debounced 300ms).

**Actualización 2026-08-08:** gap 2 (lookup de usuarios en lote) — **RESUELTO**, `GET /users?ids=1,2,3` existe (hasta 50 ids). `hooks/use-team-roster.js` dejó el fan-out N+1 contra `GET /auth/user?id=` y pasa a resolver todo el roster en una sola llamada (`services/user.js#batchLookupUsers`).

**Actualización 2026-08-26:** el usuario retomó plan de entrenamiento (ver
`docs/superpowers/specs/2026-08-26-training-plans-design.md`) — se abre
como gap propio:

**Actualización 2026-09-12: Gap 4 — RESUELTO del lado del backend.** El
backend implementó catálogo (`Exercise`/`Session`/`TrainingPlan`, 18
endpoints) y calendario por grupo (`GroupCalendarDay`, 10 endpoints) —
rama `feature/planes-entrenamiento-y-calendario`, mergeada a `develop`
del backend, desplegada en Render. Specs completas en
`docs/BACKEND_TRAINING_PLANS_SPEC.md` y
`docs/BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md`.

Del lado del frontend, cableado en 2 etapas:
- **Catálogo — hecho** (esta misma actualización): `services/exercises.js`,
  `services/sessions.js`, `services/trainingPlans.js` (solo las 6
  funciones de plan/día, no las de asignación) sacaron `FORCE_MOCKS` y
  pegan contra el backend real vía `USE_MOCKS` estándar.
- **Calendario/asignación — pendiente**, sub-proyecto propio a futuro.
  Las funciones de asignación individual (`assignPlanToRunner`,
  `markPlanAsCurrent`, etc. en `services/trainingPlans.js`) siguen
  mockeadas — no es un gap de backend (esas rutas nunca se
  implementaron, quedaron descartadas antes de llegar a producción, ver
  `docs/BACKEND_TRAINING_PLANS_SPEC.md` §3.6), es reescritura de
  frontend pendiente contra el calendario nuevo. El campo
  `trainingPlanId` en `toGroupModel` (`store/team-store.js`), siempre
  `null` hasta hoy, tampoco tiene reemplazo directo en el modelo nuevo —
  se revisa cuando arranque esa reescritura.

Sin gap abierto de foto de equipo — sigue deliberadamente excluido hasta que el usuario lo retome (ver actualización 2026-08-02 arriba).

**Actualización 2026-09-02:** arrancó el trabajo de Fase 0 de pagos (ver
`docs/superpowers/specs/2026-09-02-payments-fase0-frontend-design.md`) —
se abre un gap propio detectado en el camino:

## Gap 5 — sin endpoint para listar los permisos de un tier ajeno [RESUELTO]

**Actualización 2026-10-09 — RESUELTO, mergeado a `develop` del backend y corriendo en stage
local.** `GET /api/v1/tiers/{id}/permissions` — autenticado, sin ownership. `200
{"permissions":[{"permission_id","permission_name"}]}` ordenado ASC; `200 []` si el tier no tiene
permisos activos (los soft-deleted se omiten); `404` tier inexistente. Sin acción de frontend
pendiente todavía — integrarlo a la pantalla "Mejorar tier" (reemplazar/enriquecer el
`description` de texto libre) queda como mejora futura, no bloqueante.

`POST /api/v1/tiers/{id}/permissions` (asignar un permiso a un tier)
existe, pero no hay `GET /api/v1/tiers/{id}/permissions` (listar). El
único lugar donde se resuelven permisos por tier es
`GET /auth/permissions`, y solo trae los del tier **actual** del usuario
autenticado. Impacto: la pantalla "Mejorar tier" no puede mostrar la
lista de beneficios/permisos de un tier al que el usuario todavía no
accedió — usa el `description` de texto libre del tier como único
contenido de "beneficios". No bloqueante (la pantalla funciona con
`description`), pero limita qué tan rica puede ser esa lista sin este
endpoint.

**Actualización 2026-09-19:** arrancó el frontend del calendario de
asignaciones (sub-proyecto 2 de `docs/BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md`,
ver también `docs/superpowers/specs/`) — se abre un gap propio detectado
en el diseño, sobre un campo que el backend **ya tiene deployado** (no es
un endpoint faltante, es un cambio de schema sobre algo que ya existe):

**Actualización 2026-09-20: Gap 6 — RESUELTO.** El backend implementó
`presencial_time_from`/`presencial_time_to` (`GroupCalendarDay`) y
`default_time_from`/`default_time_to` (`PlanDay`), con validación
`*_to > *_from` y las columnas viejas ya dropeadas — confirmado en
`docs/BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md` (nota de actualización) y en
`FRONTEND_IMPACTO_INSTANCIACION.md` del repo backend ("los horarios
viajan HH:MM (UTC) como siempre — sin cambio"). Sin acción pendiente.

## Gap 6 — `presencial_time` necesita ser rango (desde/hasta), no un horario único [RESUELTO]

Toda sesión presencial necesita horario de **inicio y fin**, no un solo
horario puntual — decisión del usuario al diseñar la pantalla de edición
de días del calendario. Afecta dos campos ya deployados:

- `GroupCalendarDay.presencial_time` → `presencial_time_from` +
  `presencial_time_to` (`docs/BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md` §3.1,
  ya actualizado con el modelo nuevo).
- `PlanDay.default_time` → `default_time_from` + `default_time_to`
  (`docs/BACKEND_TRAINING_PLANS_SPEC.md` §3.5, ídem — se copia al
  `GroupCalendarDay` correspondiente al estampar un plan, mismo cambio
  necesario ahí por consistencia).

Validación nueva en ambos: `*_time_to` posterior a `*_time_from`,
obligatorio *solo* si `is_presencial`/`default_presencial = true` (mismo
criterio que ya aplicaba al campo único). El resto de `GroupCalendarDay`
(días sin presencial, `kind`/`session_id`/`cancelled_reason`) ya funciona
real contra el backend deployado, sin mocks — el frontend nuevo pega
directo contra los 10 endpoints reales. Guardar específicamente un día
**presencial** va a fallar (`422`, `presencial_time` sigue siendo el
campo viejo del lado del backend) hasta que se aplique este cambio —
error real y visible, no un mock que tape el gap.

**Actualización 2026-09-20:** el backend implementó instanciación de
sesiones en el calendario (rama `feature/asignacion-por-instanciacion`,
ver `FRONTEND_IMPACTO_INSTANCIACION.md` del repo backend y
`docs/BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md` §3.1bis, ya actualizado). No
es un gap — es un cambio de contrato ya deployado que el frontend tiene
que adaptar. En el camino se detectaron 2 mejoras deseables que sí son
gaps propios, pedidas por el usuario al revisar el impacto:

## Gap 7 — instancias de sesión sin referencia al catálogo de origen, y reinstanciación obligatoria en cada guardado [RESUELTO]

**Actualización 2026-09-21: RESUELTO.** El backend cerró los dos puntos,
ambos aditivos: (1) `session_instance.session_id`/`exercises[].exercise_id`
ya vienen en la respuesta (`null` en instancias creadas antes del cambio,
sin backfill — poblado siempre en instancias nuevas); (2) `PUT`/`bulk` con
`kind=training` ya no requieren `session_id` si el día ya tiene instancia
— omitirlo la conserva sin reinstanciar. `stamp` no cambia, ahí sigue
siendo requerido. Frontend adaptado: `services/normalizers.js` exporta
`KEEP_CURRENT_SESSION` (sentinel `'__keep__'`), el select de sesión de
`group-calendar-day-screen.jsx` lo ofrece como opción por default cuando
el día ya tiene una instancia — reemplaza por completo el match-por-nombre
que se había armado como mejor esfuerzo mientras esto no existía
(`utils/session-instance-match.js`, ya eliminado). Detalle original del
pedido, dejado como referencia histórica abajo.

Confirmado en código (`cmd/api/services/calendar_service.go`,
`cmd/api/domains/instance/instance_response.go`, repo backend):

1. **`SessionInstanceResponse`/`InstanceExerciseResponse` no tienen
   ninguna referencia de vuelta al catálogo.** Una vez creada una
   instancia (al asignar una sesión a un día), no hay forma de saber de
   qué `Session`/`Exercise` de catálogo salió — ni para mostrarlo en la
   UI, ni para preseleccionar con certeza "la sesión que ya tenía este
   día" en un selector. Pedido: agregar `session_id` nullable a
   `SessionInstanceResponse` y `exercise_id` nullable a
   `InstanceExerciseResponse`, apuntando a la `Session`/`Exercise` de
   catálogo que las originó, `ON DELETE SET NULL` — mismo patrón ya
   usado en `GroupCalendarDay.source_plan_id`.

2. **`validateDayFields` exige `session_id` en every `PUT` con
   `kind=training`** (`calendar_service.go:191-194`), y `UpsertDay`
   **siempre reinstancia** cuando `kind=training`
   (`calendar_service.go:488-503`) — no hay forma de guardar un día ya
   asignado sin volver a elegir sesión, ni siquiera para tocar solo el
   horario presencial. Pedido: si `session_id` viene `nil` en el `PUT` y
   el día ya tiene `SessionInstanceID` cargado, **conservar la instancia
   actual sin reinstanciar** — mismo mecanismo que ya existe para
   `kind=cancelled` (línea 494-496, preserva
   `txExisting.SessionInstanceID`), extendido a `kind=training`. Solo
   debería fallar (`ErrCalendarFieldMismatch`) si `session_id` viene
   `nil` y no hay ninguna instancia previa que conservar (alta nueva sin
   elegir sesión).

**Impacto en frontend (histórico, ya no vigente):** mientras este gap
estuvo abierto, el selector de sesión de la pantalla de edición de un día
no podía sumar "la instancia actual" como opción — se construyó con
match-por-nombre como mejor esfuerzo. Ver actualización 2026-09-21 arriba
para el estado real ya resuelto.

**Actualización 2026-09-21:** al encarar "evitar pisar selectivo" dentro
del flujo de estampado (sub-pieza 3 de la serie de gestión avanzada del
calendario — menú de día y selección múltiple ya implementados y
probados), se abre un gap propio:

## Gap 8 — `stamp` no permite excluir fechas puntuales del rango [RESUELTO]

**Actualización 2026-10-09 — RESUELTO, confirmado por backend.** `exclude_dates` (array de fechas
`YYYY-MM-DD`) ya existe en el body de `POST /groups/{id}/calendar/stamp` -- formato inválido da
`422`; fechas fuera del rango se ignoran; un rango totalmente excluido devuelve `201 {"days":[]}`.
Semántica tal cual se pidió originalmente (ver detalle abajo). Sin acción de frontend pendiente más
allá de integrar el campo en `stamp-plan-modal.jsx` cuando se retome "evitar pisar selectivo".


Hoy `POST /groups/{id}/calendar/stamp {plan_id, start_date, force}` es
atómico y todo-o-nada sobre el rango completo del plan: si `force` es
`true`, pisa TODOS los días del rango que ya tengan contenido: no hay
forma de decirle "estampá este rango, pero dejá estos días puntuales tal
como están".

Caso de uso real: el entrenador arma el preview de estampado (ya
implementado en el frontend, `stamp-plan-modal.jsx`), ve que algunos días
del rango ya tienen contenido, y quiere estampar el resto del plan igual
pero conservando esos días puntuales sin tocar — hoy la única opción es
pisar todo el rango o no estampar nada.

**Pedido:** sumar un campo opcional `exclude_dates` (array de fechas
`YYYY-MM-DD`) al body de `POST /groups/{id}/calendar/stamp`:

```json
{ "plan_id": 5, "start_date": "2026-10-05", "force": true, "exclude_dates": ["2026-10-07", "2026-10-09"] }
```

Semántica propuesta:
- Toda fecha en `exclude_dates` se salta por completo — no se crea, no
  se modifica, sin importar si tenía contenido previo o no. Si esa fecha
  ya tenía una fila, queda exactamente como estaba.
- `force` sigue aplicando igual que hoy para el resto del rango (las
  fechas NO excluidas) — si alguna de esas tiene conflicto y `force` no
  es `true`, sigue rechazando con `409` y la lista de conflictos, mismo
  comportamiento actual.
- Una fecha en `exclude_dates` no debería contarse ni para el `409` de
  conflictos ni para el guard de día cerrado (`422`) — se ignora por
  completo, es exactamente "no tocar este día".
- La respuesta (`201`, array de `GroupCalendarDay`) simplemente no
  incluye las fechas excluidas (no se tocaron, no hay nada nuevo que
  devolver de ellas).
- Campo opcional, aditivo — omitirlo mantiene el comportamiento actual
  exacto (compatible con lo que ya usa el frontend hoy).

**Impacto en frontend:** hasta que este campo exista, el frontend no
puede implementar "evitar pisar selectivo" sin recurrir a un rodeo (2
escrituras: `force=true` + restaurar después con `PUT` individual los
días excluidos) — descartado como solución definitiva a pedido del
usuario, se prefiere esperar este campo. Sin acción de frontend
pendiente mientras este gap sigue abierto.

## Gap 9 — sin validación de colisión presencial entre grupos/equipos de un mismo entrenador [RESUELTO]

> **Actualización 2026-09-22 — RESUELTO, confirmado en código real del
> backend (`cmd/api/services/calendar_service.go`,
> `cmd/api/domains/calendar/presencial_{conflict,collision}.go`,
> `cmd/api/controllers/calendar_controller.go`).** Implementado tal cual
> se pidió: `409 {message, conflicts: [...]}` sin `force` posible para
> colisión cross-equipo; `same_team_warnings` (mismo shape) no bloqueante
> para colisión dentro del mismo equipo. Overlap medio-abierto (bordes que
> se tocan no colisionan) y `cancelled` excluido de la detección en ambos
> lados, ninguno de los dos pedido explícitamente pero consistente con el
> resto del guard. **Breaking real para el frontend:** `stamp`/`bulk`/
> `shift` ahora devuelven `{days: [...], same_team_warnings: [...]}` en
> vez del array crudo (`PUT` individual se mantuvo plano, con
> `same_team_warnings` opcional agregado) — pendiente de adaptar
> `services/calendar.js`/`hooks/use-group-calendar.js`/
> `stamp-plan-modal.jsx`/`bulk-edit-days-modal.jsx`/`shift-day-modal.jsx`.

Un entrenador puede administrar varios equipos, cada uno con varios
grupos. Hoy nada impide cargar dos días presenciales en la misma fecha
con horario superpuesto en dos grupos distintos — ni `PUT`/`stamp`/
`bulk`/`shift` lo detectan. Si son grupos de equipos DISTINTOS, el
entrenador termina con dos compromisos físicos simultáneos que no puede
cumplir — un problema real, no solo de datos.

**Pedido:** antes de confirmar una escritura que deja un día con
`is_presencial=true` (en cualquiera de los 4 endpoints de escritura:
`PUT /groups/{id}/calendar/{date}`, `POST /groups/{id}/calendar/stamp`,
`POST /groups/{id}/calendar/bulk`, `POST /groups/{id}/calendar/shift`),
el backend busca, entre TODOS los grupos que administra el mismo
`owner_id` (no solo el grupo de este request), si existe otro día
presencial en la misma fecha con rango horario superpuesto
(`presencial_time_from`/`presencial_time_to` cruzados).

Semántica según a quién pertenece el grupo colisionante:

- **Equipo distinto al del grupo que se está escribiendo:** rechazar
  con `409`, sin ningún `force` que lo salve (a diferencia del conflicto
  de `stamp`, acá no existe forma de forzar el guardado) —
  ```json
  HTTP 409
  {
    "message": "colisión presencial con otro equipo",
    "conflicts": [
      { "group_id": 7, "group_name": "Elite AM", "team_id": 3, "team_name": "Runners Norte",
        "date": "2026-10-05", "presencial_time_from": "08:00", "presencial_time_to": "09:30" }
    ]
  }
  ```
- **Mismo equipo que el grupo que se está escribiendo:** la escritura
  se guarda igual (no bloquea — puede ser intencional, el entrenador
  reparte su tiempo entre grupos del mismo cliente), pero la respuesta
  exitosa suma un campo opcional `same_team_warnings` con la misma forma
  que `conflicts` de arriba, para que el frontend muestre un aviso no
  bloqueante. Campo ausente u array vacío si no hay superposición.
- Aplica únicamente cuando el día escrito (o movido, en el caso de
  `shift`) queda con `is_presencial=true` — un día no presencial nunca
  puede colisionar en este sentido.
- `bulk`/`shift` corren la validación por cada fecha afectada, todo-o-
  nada igual que el guard de día cerrado existente: si CUALQUIER fecha
  del lote colisiona con un equipo distinto, se rechaza el lote entero
  con `409` listando todas las fechas conflictivas (no solo la primera).

**Impacto en frontend:** sin acción pendiente mientras este gap sigue
abierto — es la base necesaria antes de integrar cualquier manejo de
este `409`/`same_team_warnings` en los flujos de escritura existentes
(`group-calendar-day-screen.jsx`, `stamp-plan-modal.jsx`,
`bulk-edit-days-modal.jsx`, `shift-day-modal.jsx`).

## Gap 10 — endpoints livianos de "próximo entrenamiento" para los banners del home (corredor y entrenador) [RESUELTO]

> **Actualización 2026-09-22 — RESUELTO, confirmado en código real
> (`cmd/api/domains/calendar/next_session_response.go`,
> `cmd/api/services/calendar_service.go`).** Implementado tal cual el
> shape pedido: `GET /users/{id}/next-session` siempre `200`, ambos
> campos (`next_cancelled`/`next_training`) nullable de forma
> independiente; `GET /users/{id}/next-presencial-session` nuevo, `200`
> con el shape pedido o `204` si no hay ninguna. Único detalle: el
> ejemplo JSON que relayó el backend para `presencial_location` usaba
> `latitud`/`longitud`/`texto` — typo del mensaje, el campo real (y el
> que ya usa el frontend) sigue siendo `{lat, lng, label}`
> (`trainingplan.Location`, sin cambios). Sin acción de frontend
> pendiente más allá de consumir estos dos endpoints cuando se implemente
> la pieza 3 (banners del home).

Sub-proyecto de vista agregada de calendario (pieza 3, banners del
home): tanto el corredor como el entrenador necesitan un endpoint
liviano que resuma su "próximo compromiso" sin traer el detalle
completo (ejercicios, etc.) — el banner solo necesita lo justo para
mostrarse y linkear a la vista de detalle (que sí trae todo, vía
`GET /groups/{id}/calendar`). `next-session`/`calendar-summary` ya
estaban documentados en `BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md` §4 pero
nunca implementados — este gap termina de cerrar su shape antes de
pedir la implementación.

**Corredor — `GET /users/{id}/next-session`, shape final:**

Un corredor puede pertenecer a varios grupos/equipos, y a diferencia
del entrenador, una colisión de horario en su calendario NO es un
problema a resolver por el backend — es su decisión a cuál sesión
asistir. Por eso este endpoint no valida nada, solo informa.

```json
200
{
  "next_cancelled": {
    "group_id": 4, "group_name": "Elite AM", "date": "2026-10-06",
    "session_name": "Fondo suave"
  },
  "next_training": {
    "group_id": 7, "group_name": "Trote libre", "date": "2026-10-09",
    "session_name": "Series de velocidad", "is_presencial": true,
    "presencial_time_from": "08:00", "presencial_time_to": "09:30",
    "presencial_location": { "lat": -34.6, "lng": -58.4, "label": "Plaza" }
  }
}
```

- `next_cancelled` y `next_training` son **independientes** — cada uno
  es el más próximo cronológicamente de su propio `kind` (`cancelled`/
  `training`) entre TODOS los grupos de los que el usuario es miembro,
  o `null` si no hay ninguno. No hace falta que uno exista para que el
  otro aparezca — pueden venir los dos, uno solo, o ninguno (los dos en
  `null`, siempre `200`, nunca `204`, para no tener que distinguir "no
  hay nada" de "hay uno de los dos" con dos códigos de status distintos).
  Motivo: un corredor puede tener su próxima sesión cancelada Y, aparte,
  una sesión real más adelante — el home debería poder mostrar ambas
  cosas (un aviso chico de "cancelado" + el banner principal del
  próximo entrenamiento real), no una sola.
- `date >= hoy`, mismo criterio de "día cerrado" ya usado en el resto
  del calendario: si `date` es hoy y es presencial, solo cuenta si
  `presencial_time_from` todavía no pasó.
- `is_presencial`/`presencial_time_from`/`presencial_time_to`/
  `presencial_location` solo aplican a `next_training` (un `training`
  asincrónico los omite/null). `next_cancelled` no los necesita — es
  solo el aviso de que había algo y se canceló.
- `session_name` en ambos, para mostrar el banner sin una segunda
  consulta.

**Entrenador — `GET /users/{id}/next-presencial-session`, endpoint nuevo:**

A diferencia del corredor, el entrenador es quien decide cancelar — no
necesita que el banner le recuerde sus propias cancelaciones. Un solo
campo alcanza: la próxima sesión presencial activa entre TODOS los
grupos que administra (`owner_id`), sin importar de qué equipo.

```json
200
{
  "group_id": 7, "group_name": "Elite AM", "team_id": 3, "team_name": "Runners Norte",
  "date": "2026-10-05", "session_name": "Fondo suave",
  "presencial_time_from": "08:00", "presencial_time_to": "09:30",
  "presencial_location": { "lat": -34.6, "lng": -58.4, "label": "Plaza" }
}
```
`204` si no hay ninguna (`kind='training'`, `is_presencial=true`,
`date >= hoy` con el mismo criterio de día cerrado de arriba) entre los
grupos que administra. `team_id`/`team_name` para poder mostrar con qué
equipo es el compromiso, dado que el entrenador puede tener varios.

**Impacto en frontend:** sin acción pendiente mientras este gap sigue
abierto — bloquea el armado de los banners del home de ambos roles
(pieza 3 del sub-proyecto de calendario agregado, todavía sin
implementar).

## Gap 11 — endpoints agregados de calendario cross-grupo (pieza 2, vista mensual de corredor/entrenador) [RESUELTO]

> **Actualización 2026-09-22 — RESUELTO, confirmado en código real
> (`cmd/api/domains/calendar/aggregate_calendar_day_response.go`,
> `cmd/api/controllers/calendar_controller.go`).** `GET
> /users/{id}/member-calendar`/`administered-calendar` implementados tal
> cual pedido — `AggregateCalendarDayResponse` embebe `CalendarDayResponse`
> completo más `group_id`/`group_name`/`team_id`/`team_name` planos.
> `administered-calendar` suma `presencial_collision` (`type`
> `same_team`/`cross_team`, `cross_team` gana si hay de ambos tipos;
> incluye colisiones viejas de antes del guard) — ausente si el día no
> colisiona. `from`/`to` obligatorios, `400` si faltan/formato
> inválido/`from > to`, `403` si `{id}` no es el propio usuario. Sin
> acción de frontend pendiente más allá de consumir estos dos endpoints
> cuando se implemente la pieza 2 (vista agregada + detalle de día).

Sub-proyecto de vista agregada de calendario (pieza 2, sección nueva
"Calendario" en el header + modal de detalle de día). Un corredor
puede ser miembro de varios grupos/equipos, y un entrenador puede
administrar varios — armar una vista mensual con TODOS sus días,
sin este endpoint, implicaría 1 `GET /groups/{id}/calendar` por cada
grupo (N+1) y mergear client-side. Se pide un endpoint agregado por
rol que devuelva todo en una sola consulta.

**Corredor — `GET /users/{id}/member-calendar?from={date}&to={date}`:**
array de `GroupCalendarDay` (mismo shape que el endpoint por grupo) de
TODOS los grupos de los que es miembro en el rango, cada item con
`group_id`/`group_name`/`team_id`/`team_name` sumados (el endpoint por
grupo no los necesita porque el caller ya sabe de qué grupo pide, este
sí — es la fuente de la vista agregada y del modal de detalle de día,
que puede tener que mostrar más de una asignación el mismo día si dos
grupos coinciden en fecha).

**Entrenador — `GET /users/{id}/administered-calendar?from={date}&to={date}`:**
mismo shape, pero de TODOS los grupos que administra (`owner_id`,
sin importar de qué equipo). Además, cada día con `is_presencial=true`
viene marcado si colisiona en horario con otro día presencial de otro
grupo administrado en la misma fecha — no solo las que el guard de
Gap 9 bloquearía (cross-equipo), sino también las de mismo equipo
(permitidas por el guard) y cualquier colisión vieja guardada antes de
que el guard existiera:

```json
{
  ...campos normales de GroupCalendarDay...,
  "group_id": 7, "group_name": "Elite AM", "team_id": 3, "team_name": "Runners Norte",
  "presencial_collision": {
    "type": "same_team",
    "conflicts": [
      { "group_id": 9, "group_name": "Elite PM", "team_id": 3, "team_name": "Runners Norte",
        "presencial_time_from": "08:30", "presencial_time_to": "10:00" }
    ]
  }
}
```
`presencial_collision` ausente/`null` si no colisiona con nada. `type`
es `"same_team"` o `"cross_team"` (este último no debería aparecer en
datos nuevos gracias al guard de Gap 9, pero sí puede aparecer en datos
viejos ya guardados antes de que el guard existiera — la vista agregada
es también la forma de detectar y limpiar esos casos).

**Impacto en frontend:** sin acción pendiente mientras este gap sigue
abierto — bloquea la vista agregada de calendario (pieza 2) para ambos
roles, todavía sin implementar.

## Gap 12 — persistencia de la actividad realizada + historial (registro en vivo)

Sin resolver, sin endpoints todavía. El nuevo módulo de registro de actividad en vivo (ver
`docs/superpowers/specs/2026-09-23-live-session-base-design.md`) va a necesitar, cuando se
construya la interfaz real (fuera del alcance de esa spec, que solo cubre la navegación hasta la
pantalla previa al inicio):

- Un endpoint para persistir la actividad finalizada de un `GroupCalendarDay`: por ejercicio y por
  serie, estado (`completado`/`skippeado`/`terminado`), tiempos, y puntos GPS tomados en background
  (para reconstruir el recorrido). El registro se arma primero en almacenamiento local nativo
  durante la sesión (para no depender de conectividad mientras corre) y se sube recién al
  finalizar.
- Endpoints de historial multiplataforma: listar actividades finalizadas, ver el detalle de una,
  editar valores puntuales (tiempos, distancias), eliminar una actividad.

**Impacto en frontend:** sin acción pendiente mientras este gap sigue abierto — bloquea el guardado
real y el historial del módulo de registro en vivo, todavía sin implementar (la base de navegación
sí está resuelta, ver spec citada arriba).

> **Actualización 2026-09-27 — primer bullet RESUELTO, distinto de lo previsto.** El compañero que
> encaró el registro de actividad en vivo implementó la persistencia con un modelo normalizado
> (`workout_feedback` — una fila por serie/set, no un blob por actividad como se había anotado
> arriba): `POST /workout-feedback` (crear), `PUT /workout-feedback/:id` (editar tiempos/distancia),
> `POST /workout-feedback/:id/points` + `GET /workout-feedback/:id/points` (puntos GPS de una
> serie), `GET /session-instances/:id/feedback?athlete_user_id=` (feedback de una sesión puntual).
> Ver `services/workoutFeedback.js`, `services/runnerSession.js`,
> `services/normalizers.js#toSessionFeedbackModel` para el shape exacto ya consumido por el
> frontend. El segundo bullet (historial multiplataforma: listar/filtrar/paginar) sigue sin
> resolver — el endpoint de sesión puntual de arriba no alcanza para eso (no cruza equipos/grupos,
> no filtra por rango de fechas ni por corredor/ejercicio, no pagina). Se abre como Gap 13 propio,
> con el contrato concreto que hace falta.

## Gap 13 — endpoints de historial de entrenamientos realizados (piezas 2/3 del sub-proyecto de calendario)

**[RESUELTO 2026-09-27, PR #84 del backend hacia `develop`].** Contrato final, confirmado contra
el swagger real (`docs/FRONTEND_IMPACTO_INSTANCIACION.md` §9 del repo backend) — reemplaza el
borrador de abajo en los puntos donde difiere:

- **`exercise_id` (filtro) y `available_exercises` matchean por FAMILIA de catálogo, no por
  instancia** — este es el único punto donde el contrato final difiere del borrador original (se
  pidió el ajuste tras revisar que, sin esto, la misma "Trote" hecha en sesiones distintas
  aparecía duplicada N veces en el dropdown de segundo nivel). `available_exercises[].id` =
  `catalog_exercise_id` (fallback al id de instancia solo para instancias legado sin origen de
  catálogo). Al filtrar con ese `id`, el backend matchea TODAS las instancias de ese ejercicio de
  catálogo — sigue siendo grid granular (una fila por serie), sin sumarizar nada; el filtro
  simplemente amplía el `WHERE`. Cada ítem de `items` sigue trayendo `exercise_id` (id de
  instancia, por fila) y además `catalog_exercise_id` (nullable, para agrupar client-side si hace
  falta).
- Huérfanos (día de calendario borrado, instancia sin equipo, sesión/ejercicio ya no existente):
  se conservan las filas con `group_id`/`team_id`/`session_name`/`exercise_name`/
  `catalog_exercise_id` en `null`, nunca se excluyen.
- Todos los campos de cada ítem del contrato de abajo se devuelven siempre (nunca omitidos,
  nullable cuando corresponde) — sin cambios respecto al borrador en esto.
- Validaciones de error (`400`/`403`/`404`) confirmadas tal cual el borrador de abajo las pedía.
- `GET /workout-feedback/search` (endpoint de una sesión puntual, Gap 12) sigue vivo sin cambios —
  no hace falta migrarlo.
- Sumarización sigue sin existir del lado del servidor (decisión ya tomada, ver abajo) — queda
  100% client-side sobre `items`, sin agregados reales por ahora.

Resto del contrato (query params, shape de response, semántica de `available_athletes`/
`available_exercises` sobre filtros de primer nivel únicamente) queda tal cual el borrador
original documentado abajo.

**Adenda 2026-09-27 — acción de fila (menú de 3 puntitos, eliminar + ir a revisión):** al diseñar
esta parte surgieron dos necesidades más, no cubiertas por el contrato de arriba:

1. **`session_instance_id` por ítem — RESUELTO 2026-09-27.** Presente en ambos endpoints (int64,
   siempre >0). Para la pantalla de revisión: `GET /session-instances/{session_instance_id}/feedback`
   con el `athlete_user_id` del ítem. Si la instancia fue borrada físicamente (día reasignado
   después), el id sigue viniendo pero esa request da `404` — esperado, el feedback se conserva
   por diseño aunque la instancia no.
2. **`DELETE /workout-feedback/{id}` — YA EXISTÍA, confirmado 2026-09-27.** Ruta real
   `DELETE /api/v1/workout-feedback/:id` (`url_mappings.go:209`), autorización en `SoftDelete`
   (atleta dueño, o reportante, o owner del team del feedback → exactamente el criterio que pide
   el frontend), 403/404 correctos, baja lógica (no física). Sin acción pendiente acá.

**Adenda 2026-09-27 (2) — rango de fechas abierto: DESCARTADO por ahora, mejora futura.** Se
había pedido aceptar `date_from`/`date_to` de forma independiente (uno solo = rango abierto).
Decisión del usuario: mantener el comportamiento actual (ambos campos de a par, `400` si viene
uno solo) — mantener simple, backend ya estable con Gap 13. Sin acción pendiente sobre el
backend. Queda anotado junto a otras mejoras futuras del historial (sumarización, agrupación
visual) para una eventual ronda conjunta más adelante.

Backend real de `workout_feedback` ya existe (Gap 12, resuelto) pero solo permite
consultar **una sesión puntual a la vez** (`GET /session-instances/:id/feedback`). El historial
(corredor y entrenador, ver `docs/superpowers/specs/2026-09-26-trainings-tabs-shell-design.md` y
la pestaña "Historial" que quedó en stub) necesita una consulta **cruzada** (todas las
sesiones/equipos/grupos en un rango) con filtros, orden y paginación — mismo tipo de brecha que
ya resolvió Gap 11 para el calendario agregado (`member-calendar`/`administered-calendar`), acá
aplicado a `workout_feedback` en vez de `GroupCalendarDay`.

**Decisión ya tomada con el usuario:** sin sumarización server-side por ahora (ni client-side
real tampoco) — se anota como mejora futura, no bloquea esta pieza. El frontend puede como mucho
agrupar visualmente filas ya traídas (por ejercicio o por corredor) sin calcular agregados
(promedios/sumas), pero eso no requiere nada del backend.

**Corredor — `GET /users/{id}/workout-feedback-history`**, `{id}` = propio usuario autenticado
(403 si no coincide, mismo criterio que `member-calendar`).

Query params:
- `team_id`, `group_id` (opcionales, `group_id` requiere `team_id`).
- `date_from`, `date_to` (opcionales, iguales = un solo día).
- `exercise_id`, `set_number` (opcionales — segundo nivel de filtro).
- `sort` (`feedback_date` | `set_number` | `exercise_name`, default `feedback_date`), `order`
  (`asc`|`desc`, default `desc` — más recientes primero).
- `page` (default 1), `page_size` (default 20, tope sugerido 100).

Sin filtros: los N más recientes del corredor en TODOS sus equipos/grupos (mismo criterio que
"fetchear N datos más recientes" del pedido original).

**Entrenador — `GET /users/{id}/administered-workout-feedback-history`**, `{id}` = propio usuario
autenticado, **`team_id` obligatorio** (403 si el `id` no administra ese equipo) — sin team_id,
`400`.

Query params: mismos que arriba (`group_id`, `date_from`/`date_to`, `exercise_id`/`set_number`,
`sort`/`order`, `page`/`page_size`) más `athlete_user_id` (segundo nivel de filtro, opcional).

**Response, ambos endpoints:**

```json
200
{
  "items": [
    {
      "id": 501, "athlete_user_id": 12, "athlete_name": "Juan Pérez",
      "team_id": 3, "team_name": "Runners Norte", "group_id": 7, "group_name": "Elite AM",
      "date": "2026-09-25", "session_name": "Series de velocidad",
      "exercise_id": 44, "exercise_name": "Series 400m", "set_number": 2,
      "completion_status": "completed", "duration_ms": 95000, "active_duration_ms": 90000,
      "distance_meters": 412.5, "started_at": "2026-09-25T08:15:00Z", "ended_at": "2026-09-25T08:16:35Z"
    }
  ],
  "total": 137,
  "page": 1,
  "page_size": 20,
  "available_athletes": [{ "id": 12, "name": "Juan Pérez" }],
  "available_exercises": [{ "id": 44, "name": "Series 400m" }]
}
```

- `athlete_name`/`athlete_user_id` en la respuesta del corredor son redundantes (siempre el mismo
  usuario) pero se devuelven igual — mismo shape para las dos vistas, sin ternarios de campos
  opcionales en el frontend.
- `available_athletes`/`available_exercises`: **distinct** de TODO el resultado que matchea los
  filtros de primer nivel (equipo/grupo/rango de fechas), **sin** aplicar todavía el filtro de
  segundo nivel (corredor/ejercicio) ni la paginación — así el dropdown de segundo nivel no pierde
  opciones a medida que el usuario lo va usando. Esto es lo que resuelve "pool de corredores/
  ejercicios según los resultados a priori" del pedido original sin depender de qué página esté
  cargada en el cliente.
- `400` si falta `date_from`/`date_to` cuando se manda solo uno de los dos, o si `date_from >
  date_to`. `group_id` sin `team_id` → `400` (aplica a ambos endpoints, aunque en el de entrenador
  `team_id` ya es obligatorio de por sí).

**Impacto en frontend:** sin acción pendiente mientras este gap sigue abierto — bloquea el
contenido real de la pestaña "Historial" en ambos roles (hoy stub, `trainings-history-tab.jsx`).

## Gap 14 — GET /session-instances/{id} standalone (hand-off historial → pantalla de revisión)

**[RESUELTO 2026-09-27].** Surgió al construir el menú "Ver/editar registro" del historial (Gap
13): la pantalla de revisión existente (`session-review-screen.jsx`) necesita el objeto completo
de la instancia de sesión (`sessionInstance.exercises`) para renderizar, pero una fila del
historial solo trae `session_instance_id` — los demás puntos de entrada a esa pantalla (calendario,
pre-start) ya traían el objeto completo en memoria desde los datos del día.

`GET /api/v1/session-instances/{id}` — mismo shape que ya embebe el calendario (Gap 9/11):
`{ id, session_id, name, description, created_at, exercises: [{ id, name, role, repeat_count,
rest_minutes, exercise_id }] }`. Autorización dual: miembro activo del grupo del día con esa
instancia u owner del equipo, O feedback activo sobre la instancia como atleta/reportante/owner
del equipo. `403` en otro caso, `404` si la instancia fue borrada físicamente.

Frontend: `services/sessionInstances.js#getSessionInstance`, `hooks/use-session-instance.js`,
consumido por `session-review-screen.jsx#ReviewFlow` (fetch solo si `slot.sessionInstance` no vino
ya en memoria — el resto de los flujos existentes no cambia).

## Gap 15 — `membership_fee` no viene en el listado de búsqueda ni en las invitaciones [RESUELTO]

**Actualización 2026-10-09 — RESUELTO, mergeado a `develop` del backend y corriendo en stage
local.** `membership_fee` agregado a `TeamSearchResult` (`GET /teams/search`) y a las respuestas
de invitación — es la fee VIGENTE del equipo (puede cambiar después; lo único congelado sigue
siendo `init_amount` al momento de pagar, sin cambios ahí). **Pendiente de frontend:** borrar
`hooks/use-team-fees.js` y leer el precio directo del listado/invitación, sin el fan-out de
`useQueries` contra `['team', id]` por equipo.

Detectado al cablear el pago de membresía de equipo
(`docs/superpowers/specs/2026-09-26-team-subscription-join-payment-design.md`). El requisito de
producto es que el corredor vea la cuota **justo donde decide unirse**: en la tarjeta de la búsqueda
pública, al lado del botón de unirse, y en la invitación dentro de la app. Pero:

- `TeamSearchResult` (`GET /teams/search`) devuelve `level`/`location`/`member_count`/`max_members`/
  `owner_name`/`icon_url`/`is_public` — **sin `membership_fee`**.
- `InvitationResponse` (`GET /invitations`) devuelve `team_id`/`team_name` — **sin `membership_fee`**
  (mismo tipo de hueco que el `group_name` del Gap 9).

`GET /teams/{id}` sí lo devuelve y lo puede leer cualquier autenticado, así que el frontend resuelve
el precio con un fetch por equipo (`hooks/use-team-fees.js`, `useQueries` sobre la key `['team', id]`
que ya usa `useTeam`, así el fetch se comparte y se cachea). Funciona, pero son hasta 20 requests
extra por página de búsqueda.

**Pedido:** agregar `membership_fee` a los dos DTOs. **Impacto en frontend cuando exista:** se borra
`hooks/use-team-fees.js` y el precio sale del listado directo, sin fan-out.

## Gap 16 — `POST /payments/preference` colapsa todos sus errores a 500 [RESUELTO]

**Actualización 2026-10-09 — RESUELTO, mergeado a `develop` del backend y corriendo en stage
local.** Ahora devuelve errores reales: `409` con `code: "SELLER_NOT_CONNECTED"` en el body JSON
(mismo patrón de `error.data` que ya usamos con `utils/mp-connect-messages.js`; incluye también el
caso "trainer conectado pero sin public key", mensaje de reconectar), `404` equipo/cuota
inexistente, `400` datos inválidos; cualquier otro error sigue `500` genérico (se descartó un 502
explícito, no aporta nada distinto del lado UI). **Pendiente de frontend:** reemplazar el mensaje
vago fijo de `team-subscription-screen.jsx` (`components/team/team-subscription-screen.jsx:106-117`)
por un branch sobre `error.status`/`error.data?.code`, mapeando `SELLER_NOT_CONNECTED` a un mensaje
concreto en vez del genérico "puede que el equipo todavía no esté listo para cobrar".

`payment_controller.go` respondía `500 "Error al crear la preferencia"` para **cualquier** fallo del
service. En particular, cuando el entrenador del equipo no conectó su cuenta de Mercado Pago, el
service devuelve `SELLER_NOT_CONNECTED` (`"el entrenador debe conectar su cuenta de Mercado Pago"`)
y su propia documentación (`docs/CU/02-pago-participacion-equipo.md`) promete un **409** — pero el
409 nunca llega al cliente. Confirmado en la práctica contra el backend local el 2026-09-26: con un
entrenador sin MP conectado, `POST /payments/preference` responde 500 con el mensaje genérico.

**Impacto en frontend:** no se puede decirle al corredor por qué falló. La pantalla de pago muestra
un mensaje deliberadamente vago ("puede que el equipo todavía no esté listo para cobrar") en vez de
afirmar una causa que no podemos verificar. **Pedido:** propagar el código/status real.

## Gap 17 — no hay forma de saber si un entrenador *ajeno* tiene Mercado Pago conectado [RESUELTO]

**Actualización 2026-10-09 — RESUELTO, mergeado a `develop` del backend y corriendo en stage
local.** `can_receive_payments` (bool) agregado a TODAS las respuestas de equipo (`GET
/teams/search`, el GetAll de pantalla, `GetByID`, `Create`, `Update`, `UpdateAddress`) y también a
`InvitationResponse` (pedido explícitamente para simetría con `membership_fee` del Gap 15 — unirse
por invitación es la otra vía de entrar a un equipo, misma necesidad de avisar antes). Derivado
server-side; si el lookup de MP falla devuelve `false` honesto, nunca bloquea la respuesta.
**Pendiente de frontend:** mostrar el aviso antes de unirse/pagar — todavía sin UI que lo consuma
(ni en `team-search-screen.jsx`, ni en la pantalla de invitaciones), queda para cuando se retome
esta pantalla.

`GET /mercadopago/connect/status` es self-only: saca el usuario del JWT y no acepta `user_id` ni
`team_id`. `TeamResponse`/`TeamSearchResult` tampoco exponen nada sobre la conexión del dueño.

Así que un corredor no puede saber, antes de intentar pagar, si el equipo al que se unió puede
cobrarle — se entera cuando falla la creación de la preferencia (y encima sin poder distinguir la
causa, ver Gap 16). Agrava que el requisito de MP conectado para activar el rol entrenador es
**enforcement solo de UI**: un cliente viejo o una llamada directa a la API pueden dejar un
entrenador activo sin MP, así que el caso es real, no teórico.

**Pedido:** un flag de "puede recibir pagos" en el payload del equipo (o en el de búsqueda), para
poder avisar antes de que el corredor se una a un equipo que no va a poder cobrarle.

## Gap 18 — gateway WebSocket genérico + broadcast de eventos de sesión [RESUELTO]

**Resuelto (confirmado 2026-11-08 releyendo el código, no solo memoria).** `services/realtime-client.js`
es el cliente real (singleton, JWT en `?token=`, heartbeat, backoff de reconexión, ACK de
`subscribe`) contra `/ws` derivado de `API_BASE_URL` (`utils/realtime-message.js#buildWsUrl`) —
sin rama de mocks, siempre real. `update:set_event` se consume en
`hooks/use-trainer-session-runtime.js`; `presence:position` y `control:session_paused`/
`control:session_finished` en `hooks/use-live-session-runtime.js`/`use-trainer-session-runtime.js`.
El `impacto en frontend` de abajo queda resuelto: posición en vivo y feed casi-en-vivo del
entrenador ya andan.

Pedido de infraestructura de tiempo real, mismo patrón que Gap 13/14 (contrato deseado, backend
confirma o ajusta) — ver
`docs/superpowers/specs/2026-09-28-presencial-live-session-transport-runner-design.md` para el
diseño completo del lado frontend.

- Gateway WebSocket genérico (`/ws`), autenticado por JWT en query param (`?token=`), con soporte
  de `subscribe`/`unsubscribe` por canal string arbitrario y reenvío de mensajes `presence`/
  `control` a los demás suscriptores del mismo canal, aplicando la autorización que ya existe para
  el recurso que el canal nombra (para `session:{id}`, la misma regla de "atleta asignado o
  entrenador/owner del equipo" que ya protege los endpoints REST de esa sesión).
- Al persistir vía `POST /workout-feedback` (creación de una serie ya terminada/salteada/
  interrumpida), backend emite además un mensaje `update:set_event` al canal
  `session:{sessionInstanceId}` correspondiente con el mismo payload persistido +
  `athleteUserId` — puramente informativo, no cambia la respuesta HTTP existente.
  `POST /workout-feedback/:id/points` no necesita broadcast propio.
- Heartbeat: servidor espera `ping` cada 20-30s, cierra conexiones inactivas más allá de eso (a
  confirmar el valor exacto con backend según límites de Render).

**Impacto en frontend:** sin acción pendiente mientras este gap sigue abierto — bloquea la
posición en vivo y el feed casi-en-vivo de registros de la spec 2 (pantalla del entrenador). El
cliente corredor de esta spec (piezas transporte + corredor) funciona igual sin este gap resuelto,
salvo que sus mensajes `presence`/`control` no llegan a ningún destinatario real todavía.

## Gap 19 — `runner_session` necesita un tercer estado `interrupted` (cancelar ≠ nunca empezó) [RESUELTO]

**Resuelto (confirmado 2026-11-08 releyendo el código, no solo memoria).** `services/runnerSession.js#interruptRunnerSession`
hace el `PATCH /session-instances/:id/runner {status: 'interrupted'}` real (idempotente,
`finished`→`interrupted` inválido, 400 del backend) — ya no hay rama solo-local. `cancelSession()`
y el `handleCancelConfirmed` de la asíncrona llaman a este estado; el pre-start
(`session-pre-start-screen.jsx`) y `start-session-button.jsx` lo tratan igual que `finished` para
el gate Play/Registro, y `utils/trainer-participant-state.js` lo expone como estado propio
(`PARTICIPANT_STATUS.INTERRUPTED`) en el feed del entrenador.

Detectado probando cancelación en la sesión presencial en vivo (2026-09-30), pero el problema es
preexistente y compartido con la sesión asíncrona — `cancelRun` (`services/session-db.js`) ya
existe y se usa igual en ambas pantallas.

Hoy `runner_session` solo tiene dos estados (`wip`/`finished`, ver `POST`/`PATCH
/session-instances/:id/runner`). Cancelar una sesión a mitad de camino (botón "mantener para
cancelar") marca el run **local** como `cancelled` (con su `ended_at`), pero no tiene ningún
reflejo remoto — el `runner_session` del atleta se queda en `wip` para siempre. Consecuencias:

- Desde otro dispositivo (o tras reinstalar la app / perder la DB local), la sesión cancelada
  sigue apareciendo como si nunca se hubiera empezado — Play vuelve a estar disponible y se puede
  rejugar desde cero, aunque ya haya series completadas y sincronizadas.
- El entrenador (pantalla de la spec 2) no tiene forma de distinguir "todavía no empezó" de
  "empezó y la cortó a mitad de camino" — ambos casos se ven como `wip` sin más contexto.

**Concepto correcto (confirmado con el usuario, 2026-09-30):** cancelar una sesión en curso es
**terminarla de forma temprana**, no "deshacerla" — el feedback de las series ya hechas hasta ese
punto debe quedar guardado tal cual (esto YA funciona: `syncRun` sube lo que llegó a
completarse/saltearse antes de la cancelación), y el estado final de la sesión debe reflejar que
se cortó antes de tiempo, en qué momento, y que NO está disponible para volver a intentarse.

**Pedido:** un tercer valor de `status` para `runner_session`, `interrupted` (o el nombre que el
backend prefiera), aceptado por el mismo `PATCH /session-instances/:id/runner` que ya recibe
`{status: 'finished'}` — idealmente con la misma idempotencia y con un guard de transición
análogo al que ya existe para `finished` (nunca debería poder "bajarse" de `finished` a
`interrupted`, y una vez `interrupted` tampoco debería poder pasar a `finished` sin una acción
explícita nueva). El `end_date` que ya maneja el servidor para `finished` aplicaría igual acá.

**Impacto en frontend, una vez resuelto:** el frontend ya calcula el momento de cancelación
localmente (`cancelRun` guarda `ended_at`) — solo falta que `cancelSession()`
(`hooks/use-live-session-runtime.js`) y el `handleCancelConfirmed` de la sesión asíncrona llamen a
este nuevo status en vez de dejar el `runner_session` remoto en `wip`, y que el pre-start trate
`interrupted` igual que `finished` para el gate de Play/Registro (ambas pantallas comparten esa
lógica en `session-pre-start-screen.jsx`). Sin este gap resuelto, el frontend puede en el
mientras tanto aplicar un bloqueo solo-local (mismo dispositivo) sin esperar al backend, pero
queda fuera de esta rama a pedido del usuario -- por ahora cancelar sigue permitiendo rejugar la
sesión, igual que ya pasa hoy en la asíncrona.

## Gap 20 — RESUELTO (2026-10-01): contrato real del bus de tiempo real para el cliente entrenador

Las 3 asunciones de este gap se confirmaron leyendo el backend local
(`cmd/api/realtime/protocol.go`, `notifier.go`, `docs/REALTIME_WS.md`) durante una ronda de
bugfixing en dispositivo real — **dos de las tres asunciones originales eran incorrectas**, y el
código del entrenador (Task 7) las tenía mal, en silencio (sin error, sin romper nada, pero sin
atribuir ningún mensaje a nadie). Ya corregido en frontend:

1. **`from` es un número plano (`"from":12`), NUNCA un objeto `{userId, role}`.** Confirmado contra
   `outboundMessage.From int64` y el ejemplo de `docs/REALTIME_WS.md`
   (`{"type":"presence","from":12,"payload":{...}}`). `utils/trainer-participant-state.js` leía
   `msg.from?.userId`, que para un número siempre da `undefined` -- el reducer ignoraba el 100% de
   los mensajes `presence` de cualquier corredor. Corregido a `String(msg.from)`.
2. **El tipo de `update:set_event` es el STRING LITERAL `"update:set_event"`**, no `type:"update"` +
   un campo `event:"set_event"` separados. Confirmado contra `UpdateSetEventType = TypeUpdate + ":"
   + EventSetEvent` y el ejemplo de la doc. `hooks/use-trainer-session-runtime.js` chequeaba
   `msg.type === 'update' && msg.event === 'set_event'`, que nunca matcheaba -- los registros de
   series de un corredor nunca llegaban al feed en vivo del entrenador.
3. **El feedback real viaja en `data.data`, no en `payload`.** El campo del frame es `data` (no
   `payload`) y contiene el `MutationResponse` completo del endpoint HTTP (`{message, data}`) --
   `data.data` es el DTO de feedback (`athlete_user_id`, etc.), confirmado contra
   `MarshalUpdateSetEvent`/`workout_feedback_controller.go` y el ejemplo de la doc. Casing es
   siempre snake_case (nunca camelCase) -- el fallback defensivo de leer ambas variantes se
   eliminó, ya no hace falta.

**`GET /session-instances/:id/feedback` sin `?athlete_user_id=` (si devuelve todos los atletas)
sigue sin confirmar** -- el fan-out de `useQueries` (Task 7) sigue siendo el camino, sin cambios.

## Gap 21 — RESUELTO en frontend (2026-10-02): `event` y `channel` no sobreviven el relay de presence/control

Encontrado con logs reales de dispositivo (bloques `[realtime] recibido canal=undefined
type=presence event=undefined from=N` de ambos lados, corredor y entrenador) tras el fix del Gap
20 -- `from` ya se parseaba bien, pero `presence`/`control` seguían sin atribuirse a nadie.
Confirmado leyendo `cmd/api/realtime/protocol.go` y `connection.go`:

1. **`clientMessage` (decode de lo que manda el cliente) solo tiene `Type`/`Channel`/`Payload`.**
   Cualquier otro campo de nivel raíz que el frontend mande (`event`, `to`, `ts`) lo descarta el
   propio `json.Unmarshal` de Go al no existir ese campo en el struct -- se pierde ANTES de llegar
   siquiera al Hub.
2. **El relay server→cliente arma el frame saliente con solo `{type, from, payload}`**
   (`connection.go#apply`: `&outboundMessage{Type: msg.Type, From: sc.userID, Payload: msg.Payload}`)
   -- nunca incluye `channel` (a diferencia de `update:set_event`, que sí lo trae). Confirma el
   ejemplo de `docs/REALTIME_WS.md` (`{"type":"presence","from":12,"payload":{...}}`, sin
   `channel` ahí tampoco).

**Consecuencia:** el diseño original del frontend (spec 2026-09-28) ponía `event` como hermano de
`payload` a nivel raíz del frame (`{type, channel, event, payload}`) -- ese campo nunca sobrevivía
ni la ida (se descarta al decodificar en el servidor) ni la vuelta (el relay no lo reconstruye).
`presence`/`control` llegaban con type/from intactos pero sin ninguna otra información útil --
"No se unió" para TODOS los corredores en TODAS las condiciones, sin importar los fixes de `from`.

**Fix en frontend, sin tocar el backend** (`services/realtime-client.js`):
- `send()` ahora pliega `event` DENTRO de `payload` antes de mandar (`{event, ...payloadReal}`) --
  `payload` es el único campo que el backend retransmite intacto (opaco, nunca lo toca).
- `dispatchMessage()` deshace el pliegue al recibir (saca `event` de `payload`, lo vuelve a exponer
  como `msg.event` de nivel raíz) para que el resto del código (reducers) no tenga que saber de
  este detalle del wire format.
- Cuando el servidor no manda `channel` (presence/control), se resuelve a la única suscripción
  activa de la conexión (`subscribedChannels`, tamaño 1 -- el caso real de esta app hoy, una sesión
  en vivo a la vez). Con más de un canal activo simultáneo el mensaje queda sin destino resoluble y
  se descarta (no se adivina a cuál pertenece) -- documentado para cuando se agregue multi-canal
  real a futuro.

**Posible mejora futura del lado backend** (no urgente, no bloquea nada hoy): si el gateway alguna
vez necesita soportar más de un canal activo simultáneo por conexión, el relay de presence/control
va a necesitar empezar a incluir `channel` en el frame saliente (mismo criterio que ya usa
`update:set_event`) -- la resolución por "única suscripción" deja de alcanzar ahí.

## Gap 22 — un 409 en `POST /workout-feedback` nunca dispara `update:set_event` (ni aunque el valor cambie)

No es un bug, es consecuencia directa de "Solo Create emite" (`docs/REALTIME_WS.md` §5) + el índice
único `unique_feedback_per_set` -- documentado acá porque generó confusión real probando en vivo:
repetir la MISMA sesión/atleta/ejercicio/serie entre varios intentos de prueba (cada uno con un
`run` local nuevo, ya que el `run` es puramente local a SQLite) siempre pega contra la fila que ya
existe del lado del backend (la unicidad es por `assigned_session_id` + `exercise_instance_id` +
`athlete_user_id` + `set_number`, ninguno de los cuales depende del `run` local) → 409 → `syncRun`
lo marca `synced` y sigue (`services/session-sync.js`, sin PATCH de respaldo acá, a diferencia del
flujo manual de la pantalla de revisión) → ningún evento en vivo para el entrenador, aunque el
corredor haya "completado la serie" en su pantalla. **No hay nada que arreglar en el cliente** --
para probar el feed en vivo de punta a punta hace falta una sesión/atleta/ejercicio que nunca se
haya sincronizado antes contra ese backend, o resetear la base entre pruebas. Si a futuro se
quisiera que una actualización (PATCH) también notifique en vivo, es un cambio de backend (el
`Notifier.Emit` del controller solo se dispara en el branch de `Create`).

## Gap 23 — `GET /users?ids=` (batch lookup) no trae `photo_url` [RESUELTO]

**Actualización 2026-10-09 — RESUELTO, confirmado por backend contra swagger actual.** `GET
/users?ids=` y `GET /users/search` ya incluyen `photo_url` (nullable). Si en la práctica algún
corredor sigue viéndose con iniciales en el mapa/listas del entrenador, ya no es por falta del
campo -- revisar el fallback de imagen solo para 404s reales (URL rota), no asumir que el dato no
llega. Sin acción de frontend pendiente -- `hooks/use-team-roster.js` ya estaba listo para
consumirlo sin cambios.


El roster de equipo/grupo (`hooks/use-team-roster.js`, usado por la pantalla en vivo del
entrenador para los marcadores/listas con foto+color) resuelve nombre vía
`batchLookupUsers`/`GET /users?ids=1,2,3`. Confirmado leyendo el backend
(`cmd/api/domains/user/batch_lookup_response.go` + `search_response.go`): `BatchLookupResponse`
tiene el mismo shape que `SearchResultItem` --

```go
type SearchResultItem struct {
	UserID  int64  `json:"user_id"`
	Name    string `json:"name"`
	Surname string `json:"surname"`
	Email   string `json:"email"`
}
```

-- **sin `photo_url`**, a propósito (el propio comentario del endpoint dice "resuelve nombre/
apellido/email", nunca mencionó foto). No es un bug ni un problema de permisos del lado del
frontend -- el dato simplemente no está en esta respuesta. Por eso un corredor con foto de perfil
real sigue viéndose con iniciales en el mapa/listas del entrenador: `photoUrl` cae a `null` siempre
para cualquier roster resuelto por este camino.

**Pedido concreto para backend:** agregar `photo_url` (puede ser `""`/`null` si no tiene) a
`SearchResultItem`/`BatchLookupResponse`. Es un campo más en un struct ya existente, sin impacto en
otros consumidores de `GET /users?ids=` que ya ignoran campos nuevos. Frontend ya está listo para
consumirlo apenas aparezca (`photoUrl: user.photo_url ?? null` en `hooks/use-team-roster.js`, sin
cambios necesarios ahí).

## Gap 24 — `WorkoutFeedbackResponse` tampoco trae `exercise_name` (ya resuelto client-side)

Mismo tipo de ausencia que el Gap 23 pero sin pedido de cambio -- el feedback de una serie
(`POST`/`GET /workout-feedback`) solo trae `assigned_exercise_id`, nunca un nombre. El feed en vivo
del entrenador (`hooks/use-trainer-session-runtime.js`) lo resuelve contra la lista de ejercicios
de la sesión (`utils/trainer-participant-progress.js#exerciseNameById`, ya disponible en memoria,
sin request extra) -- documentado acá solo para que quien toque este código de nuevo no asuma que
`exercise_name` puede llegar algún día del lado de `workout_feedback` y lo lea directo del DTO.

## Gap 25 — asistencia en vivo (`GET /attendance/session/{id}`) no refleja a todos los corredores sin confirmar [RESUELTO]

**Actualización 2026-10-09 — RESUELTO, confirmado por backend.** Era la hipótesis 1: la ventana de
membresía ahora compara por FECHA (no por timestamp) -- corredores con alta el mismo día de la
sesión ya aparecen en el roster y son elegibles para registrar asistencia. Mergeado en PR #93 del
backend. Sin acción de frontend pendiente.

Detectado probando la asistencia durante una sesión presencial en vivo (2026-10-03): con 3
corredores del grupo, el modal mostró "1 confirmada, 0 sin confirmar" cuando en realidad faltaban
2 por confirmar (deberían haber aparecido como `not_confirmed`).

**Confirmado del lado frontend (no es diffing ni filtro local):** `useSessionAttendance`
(`hooks/use-attendance.js`) y `AttendanceSessionModal` (consumidor durante la sesión en vivo, vía
`trainer-session-live-screen.jsx`) muestran `summary.attended`/`summary.not_confirmed` y la lista
`roster` **tal cual los devuelve el backend**, sin ningún cálculo ni reconciliación contra el
roster del equipo/grupo (`use-team-roster.js`) de por medio -- `AttendanceMetricCards` solo hace
`toCount(summary?.attended)`/`toCount(summary?.not_confirmed)`, sin aritmética propia. Si faltan
corredores en "sin confirmar", es porque `roster`/`summary` del response ya vienen así.

**Dos hipótesis, ninguna descartada todavía:**
1. **Backend:** la resolución de "miembros con membresía activa en la fecha de la sesión"
   (comentario propio del endpoint, `services/attendance.js`) no está trayendo bien a esos 2
   corredores -- posible bug de join/rango de fechas en el query real.
2. **Frontend, a verificar antes de pedir cambio de backend:** confirmar que
   `AttendanceSessionModal` le pasa a `useSessionAttendance` el `teamId`/`groupId`/
   `sessionInstanceId` correctos de la sesión en vivo (no un id resuelto mal desde
   `pendingSession`/`sessionInstanceId`) -- un id equivocado también produciría un roster
   incompleto sin que sea un bug de backend.

**Pedido concreto para backend (si la hipótesis 1 se confirma):** revisar la query de
`GET /attendance/session/{session_instance_id}` que arma `roster`/`summary.not_confirmed` --
debería incluir TODOS los miembros con membresía activa en la fecha de la sesión, no solo los que
ya tienen alguna fila de asistencia. Antes de encarar el fix, reproducir contra el backend local
con un caso controlado (grupo con N miembros, 1 solo confirmado) y loguear el response crudo para
confirmar cuál de las dos hipótesis es la real.

## Gap 26 — sesión presencial controlada por el entrenador (apertura/cierre), no solo por franja horaria [RESUELTO]

Mejora futura (roadmap, no se empieza sin confirmación explícita, ver conversación 2026-10-03) --
documentada ahora para que el backend pueda ir evaluando el alcance en paralelo.

**Idea:** hoy la sesión presencial "vive" dentro de su franja horaria (`presencial_time_from`/
`presencial_time_to`) sin importar si el entrenador presionó Play -- cada corredor se une de forma
independiente con su propio Play. El cambio propuesto da control real al entrenador: los
corredores llegan al pre-start (que pasa a actuar como sala de espera) pero solo pueden unirse
**entre** el momento en que el entrenador abre la sesión (su Play) y el momento en que la cierra
(su slide-to-finish) -- el entrenador puede abrir/cerrar antes o después de la franja planificada,
la franja queda como guía, no como regla dura.

**Piezas que tocarían backend:**
- Un concepto de "sesión abierta/cerrada" del lado del servidor (hoy el `control:session_finished`
  que ya manda el entrenador es solo un mensaje de WebSocket efímero, sin persistencia -- si un
  corredor se conecta después de que el entrenador cerró, hoy no hay forma de que el backend se lo
  diga de entrada, sin depender de que el WS siga vivo).
- Posiblemente un campo de estado en `session_instance` o similar (`open`/`closed`,
  `opened_at`/`closed_at`) para que un corredor que recién abre el pre-start sepa si puede unirse
  sin depender de haber estado conectado por WS en el momento exacto en que el entrenador abrió.
- Validaciones de advertencia (no bloqueantes) ya resueltas 100% client-side: avisar al entrenador
  si abre/cierra con más de 15 minutos de diferencia respecto a la franja planificada, y si cierra
  habiendo corredores en vivo sin completar todo -- no requieren nada nuevo de backend, se resuelven
  con los datos que el entrenador ya tiene en pantalla (franja del día + estado de participantes).

**Impacto en frontend:** sin acción pendiente -- esto es roadmap, no entra en esta rama todavía.
Documentado para que el backend pueda pensar el modelo de "sesión abierta/cerrada" mientras se
cierran primero los gaps de WS ya abiertos (26-28) y la base de la versión actual.

**Actualización 2026-10-04 -- backend implementó el gate ANTES de que el frontend hiciera el resto
del roadmap, y eso rompió el flujo existente (regresión real, no un gap nuevo).** El backend
resolvió Gap 26 completo del lado servidor (apertura/cierre persistido en `group_calendar_day`,
`presencial_open`/`opened_at`/`closed_at` en `GET /session-instances/:id`, 409
`session_not_opened`/`session_closed` en `POST .../runner` del no-owner, `update:session_state` por
WS) -- pero el frontend nunca llegó a construir la sala de espera ni ningún aviso para el corredor,
porque esa parte quedó marcada "roadmap, no entra en esta rama todavía" más arriba. El gate del
backend aplica igual, sin que el frontend lo supiera: el Play del ENTRENADOR nunca llamaba a
`POST /session-instances/:id/runner` (no tiene SQLite propio, nunca necesitó ese endpoint antes de
Gap 26) -- o sea que ninguna sesión presencial se "abría" nunca, y el primer `POST .../runner` de
CUALQUIER corredor (su propio Play) caía siempre en 409 `session_not_opened`. Sin esa apertura,
`syncRun` corta en el primer paso (`create_runner_session`) y nunca llega a mandar ni una sola
serie -- esto rompía el registro completo del corredor (ni feed en vivo del entrenador, ni
"Registro de Sesión" con datos al revisar después), no solo el caso de cancelación que se estaba
probando cuando se encontró.

**Fix ya aplicado en frontend (sin esperar el resto del roadmap):** el Play del entrenador
(`trainer-session-pre-start-screen.jsx`) ahora llama `createRunnerSession(sessionInstanceId)` (self,
sin `athleteUserId` -- el owner autenticado) antes de navegar, abriendo la sesión igual que
describía la opción (a) ya acordada. El slide-to-finish (`finalize()` en
`hooks/use-trainer-session-runtime.js`) ahora también llama `finishRunnerSession(sessionInstanceId)`
(self) además del `control:session_finished` por WS que ya mandaba, para que `closed_at` quede
seteado. Ninguna de las dos espera su resultado para bloquear la navegación (el entrenador no tiene
cola de reintento local si falla, así que solo se loguea).

**Actualización 2026-10-04 (2) -- Gap 26 completo, incluida la sala de espera del corredor y la
confirmación del entrenador.** Ya no queda roadmap pendiente de este gap:

- **Sala de espera (`session-pre-start-screen.jsx`):** mientras el corredor no arrancó nada (ni
  `runner_session` remoto `wip`, ni un run local `in_progress` -- alguien que ya estaba corriendo
  antes de un cierre queda exento, es resumir, no un ingreso nuevo), se hace polling cada 5s a
  `GET /session-instances/:id` (`hooks/use-session-instance.js`, nuevo parámetro opcional
  `refetchInterval`, mismo criterio que `AttendanceSessionModal`) para leer `openedAt`/`closedAt`
  (`services/normalizers.js#toSessionInstanceModel`, 3 campos nuevos). `openedAt` null → "Sala de
  espera"; `closedAt` seteado sin haber arrancado nunca → mensaje de sesión ya cerrada sin Play (caso
  límite, sin alternativa de carga manual por ahora); ninguno de los dos → Play normal. Sin WS acá
  todavía (mismo tipo de mejora futura que Gap 28 para asistencia -- `update:session_state` ya existe
  del lado del backend, el polling es la versión simple antes de cablear el evento).
- **Confirmación al finalizar (`trainer-session-live-screen.jsx`):** el slide-to-finish ya no cierra
  directo -- `utils/trainer-participant-state.js#unfinishedParticipants` calcula quién se presentó
  (`status !== NOT_JOINED`) y no quedó en un estado terminal (ni `COMPLETED` ni `INTERRUPTED`,
  incluye conectado/en curso/pausado/desconectado-sin-terminar). Si hay alguno, un modal
  (`ConfirmDestructiveModal` reusado) lista los nombres antes de confirmar; cancelar devuelve el
  thumb del slider a su posición inicial (`DragToFinishButton` pasó a `forwardRef` con un `reset()`
  imperativo).

## Gap 27 — mensajería en sesión en vivo: persistencia + evento liviano de aviso [RESUELTO]

**Actualización 2026-10-09 (2) — RESUELTO, mergeado a `develop` del backend y corriendo en stage
local.** Contrato final confirmado (rama backend `feature/tiers-fees-pagos-y-mensajeria`):

- `POST /api/v1/session-instances/{id}/messages` → `201` con el mensaje creado completo: `{id,
  session_instance_id, sender_user_id, sender_role, type, recipient_mode, recipient_user_ids,
  body, reply_to_message_id, created_at}` (`recipient_user_ids: []` cuando `recipient_mode: all`).
  `body` trim no vacío, tope 2000 caracteres. `reply_to_message_id`, si viene, debe ser `>0`, existir,
  ser de la misma sesión y visible para el emisor — cualquiera de las 4 violaciones (inexistente,
  otra sesión, no visible, `<=0`) da `400` (`ErrSessionMessageInvalid`, body `{code:"Bad request",
  message:"..."}`, mensaje específico por caso). Destinatarios duplicados en `recipient_user_ids` →
  `400`. Destinatario que no es participante de la sesión → `400` (distinto del 403 de abajo: este
  es "tenés acceso pero nombraste a alguien que no está en la tabla").
- `GET /api/v1/session-instances/{id}/messages?since=<messageId>` → `{"messages": [...]}` (objeto
  envolvente, no array crudo — ojo al normalizar), id ASC, sin paginación (`since` omitido o `0` =
  desde el primero). Visibilidad aplicada server-side: ves lo tuyo, lo `all`, y lo que tengas en
  `recipient_user_ids` — un DM corredor-corredor no lo ve el entrenador, sin caso especial.
- **Autorización (POST y GET, idéntica para los dos):** `404` primero si `session_instance_id` no
  existe. `403` (`code:"Forbidden"`, message `"no autorizado"`) si la instancia existe pero el
  usuario autenticado no tiene acceso a ELLA — mismo guard dual que ya protege `POST
  /workout-feedback` y `GET /session-instances/{id}` (miembro activo del grupo, owner del team, o
  atleta/reportante con feedback activo). El `sender_user_id` siempre sale del token — nunca hay un
  403 por "intentar mandar siendo otro", eso no es un vector posible acá. Con acceso confirmado, el
  usuario SIEMPRE puede escribir; todo lo de contenido/destinatarios/reply cae en `400`, nunca `403`.
- Al persistir, el backend emite al canal `session:{id}`: `{"type":"control:message_created",
  "channel":"session:{id}","payload":{"sessionMessageId":N}}` — literal único (no `type:"control"`
  + `event` separado), igual que `update:set_event`. Sin contenido, confirma la nota de privacidad
  de abajo.
- Sin edición ni borrado (fuera de alcance, ver spec).

**Pendiente de frontend:** arrancar la implementación en `feature/live-session-messaging` sobre la
spec ya aprobada (`docs/superpowers/specs/2026-10-09-live-session-messaging-design.md`) — era lo
único que bloqueaba este gap, ya resuelto.

---

**Actualización 2026-10-09 (1) — de roadmap a pedido concreto (histórico, superado por la
actualización de arriba).** Spec de frontend ya escrita:
`docs/superpowers/specs/2026-10-09-live-session-messaging-design.md` (branch
`feature/live-session-messaging`, implementación todavía no arrancada). El diseño descartó
resolver esto ampliando el relay de WS genérico (lo que pedía la versión anterior de este gap,
abajo como referencia histórica) -- en cambio el WS no lleva contenido, solo avisa "hay algo
nuevo, pedilo por REST". Esto evita pedirle al backend un cambio de alcance mayor al gateway
genérico (filtrado por destinatario a nivel de conexión), aprovechando que la privacidad de un
mensaje dirigido ya la puede aplicar el backend en el mismo lugar que aplica cualquier filtro de
autorización: una query REST autenticada.

**Pedido concreto:**

1. Tabla nueva `session_messages` (nombre sugerido, backend ajusta si prefiere): `id`,
   `session_instance_id`, `sender_user_id`, `sender_role` (`trainer`|`runner`), `type`
   (`info`|`aviso`|`alerta`), `recipient_mode` (`all`|`multiple`|`direct`), `recipient_user_ids`
   (array o tabla join -- decisión interna de backend, no cambia el contrato que ve el frontend),
   `body`, `reply_to_message_id` (nullable, FK a otro `session_messages.id`), `created_at`.
2. `POST /session-instances/:id/messages` -- body `{type, recipient_mode, recipient_user_ids,
   body, reply_to_message_id}`. `403` si el emisor no es participante de esa sesión (misma regla
   de autorización que ya protege el resto de los endpoints de la sesión).
3. `GET /session-instances/:id/messages?since=<id>` -- devuelve los mensajes visibles para el
   usuario autenticado posteriores a `since` (omitido o `0` = todo el historial). Visibilidad: un
   usuario ve un mensaje si es el emisor, O `recipient_mode = 'all'`, O su `userId` está en
   `recipient_user_ids` -- el backend filtra, el frontend no vuelve a filtrar nada.
4. Al persistir un `POST` exitoso, el backend reenvía por el canal `session:{id}` (ya existente,
   Gap 18) un `control: message_created` con payload mínimo `{sessionMessageId}` -- SIN contenido,
   a propósito (ver nota de privacidad abajo). Mismo patrón ya usado para `update:set_event`.

**Nota de privacidad, por qué el aviso de WS no lleva contenido:** confirmado en Gap 21, el relay
actual reenvía `presence`/`control` a TODOS los suscriptores del canal sin filtrar por
destinatario. Mandar el cuerpo de un mensaje privado (ej. un DM corredor-a-corredor) por ese canal
rompería su privacidad apenas hubiera un tercer suscriptor conectado. Por eso el WS solo avisa
"revisá" -- el contenido siempre sale del `GET` autenticado del punto 3, que es el único lugar que
aplica el filtro de verdad.

**Impacto en frontend (histórico, ya resuelto — ver actualización 2026-10-09 (2) arriba):** este
bloqueo ya no aplica.

---

<details>
<summary>Versión anterior de este gap (roadmap, antes de la spec de 2026-10-09) -- dejada como referencia histórica, ya no vigente</summary>

Mejora futura (roadmap, no se empieza sin confirmación explícita) -- necesaria para el próximo
feature de "el entrenador manda mensajes (info/advertencia/alerta/crítico) a todos los corredores
de la sesión o a uno puntual."

El gateway actual (Gap 18, ya implementado) retransmite `presence`/`control` a **todos** los
suscriptores del canal -- no hay forma de dirigir un mensaje a un `userId` puntual. Además,
confirmado en Gap 21: ningún campo fuera de `type`/`channel`/`payload` sobrevive el relay (ni
`to`, aunque el frontend ya lo manda hoy para `control:session_finished` con `to:'all'` -- ese
valor nunca se usa realmente del lado servidor, es decorativo). Para mensajería dirigida hace
falta:

- Que el relay del backend respete un `to` (userId) dentro de `payload` (mismo patrón que ya usa
  `event`, plegado adentro del payload opaco) y entregue el mensaje SOLO a esa conexión, en vez de
  a todos los suscriptores del canal.
- Definir si un mensaje de severidad alta (`crítico`/`alerta`) necesita persistencia -- hoy todo el
  bus es fire-and-forget (si el corredor no está conectado en ese instante, el mensaje se pierde
  para siempre, sin reintentos ni cola). Si un mensaje crítico necesita llegar aunque el corredor
  esté momentáneamente desconectado, hace falta algún mecanismo de persistencia/entrega diferida
  (ej. guardar el mensaje y reenviarlo si el corredor se reconecta durante la sesión, o degradar a
  una notificación push si ya existe infraestructura de push -- a definir con backend).

Resuelto en el diseño final (ver pedido concreto arriba): no se necesita tocar el relay genérico ni
decidir persistencia especial por severidad -- todo mensaje persiste igual en `session_messages`
(no solo los críticos), y el WS nunca lleva contenido, así que el problema de "filtrar por
destinatario en el relay" no llega a existir.

</details>

## Gap 28 — sin evento de WebSocket para asistencia registrada (QR o manual) [RESUELTO del lado backend, pendiente de cablear en frontend]

**Actualización 2026-10-09 — backend RESUELTO, confirmado.** El backend emite
`update:attendance_event` al canal `session:{id}` en los 3 casos: alta por QR (`source:"qr"`, SOLO
si se creó -- el `200` idempotente de un QR repetido no emite nada), carga manual (UN evento por
corredor creado O actualizado, `source:"manual"`), y borrado (fila de baja: `status:"not_confirmed"`,
resto de campos `null`). El payload es exactamente la fila de la grilla: `{user_id, status, source,
registered_at, attendance_id}`. No excluye al emisor (si el propio entrenador carga manualmente,
también le llega su propio evento).

**Pendiente en frontend:** reemplazar el `refetchInterval: 6000` de `AttendanceSessionModal` (vía
`useSessionAttendance`) por un listener del evento en el canal de la sesión ya suscripto (mismo
patrón que `update:set_event`, Gap 18) -- al recibirlo, invalidar/refetchear la query de asistencia
en vez de esperar el próximo tick del polling. Mapa de resolución entre backend-dicho (`Gap
28`) y cómo cablearlo: ver `hooks/use-trainer-session-runtime.js`'s `handleChannelMessage` existente
como referencia del dispatch pattern ya usado para `update:set_event`.

## Gap 29 — reemplazar los selects anidados de país/provincia/localidad por `LocationPicker` en registro y equipos: guardar lat/lng, definir representación de país/provincia [RESUELTO]

**Contexto.** Hoy registro de usuario (`register-screen.jsx`), edición de perfil
(`edit-profile-screen.jsx`) y creación/edición de equipo (`create-team-screen.jsx`/
`edit-team-screen.jsx`) capturan la dirección con 3 `<select>` en cascada (país → provincia →
localidad, `hooks/use-address-cascade.js`) sobre un dataset hardcodeado en el frontend
(`data/locations.js`) + inputs de texto libre para calle/altura (solo usuario, equipos no los
tiene). El usuario pidió reemplazar esto por `LocationPicker` (mapa + buscador de dirección, ya
usado para la ubicación de sesiones presenciales) en los 4 forms — más preciso, y en su defecto
(cuando el geocoder no resuelve bien) se puede buscar por dirección en el picker en vez de tipear a
mano. `LocationPicker` ya devuelve, además de `lat`/`lng`, un desglose de Nominatim (calle, altura,
localidad, provincia, país — ver `services/geocoding.js`, agregado en esta misma rama para mejorar
el resumen visual del picker).

**Lo que falta para que esto sea sostenible, no solo un cambio de UI:**

1. **Guardar `lat`/`lng`.** Ni `users` ni `teams` tienen columnas para esto hoy — el frontend
   calcula el pin pero no hay dónde persistirlo. Sin esto, cada vez que se necesite el punto exacto
   (mapas, "equipos cerca de mí" a futuro) hay que re-geocodificar la dirección guardada, con el
   riesgo de que no dé el mismo punto. Propuesta: `lat double precision null`, `lng double
   precision null` en ambas tablas, devueltos en `GET`/aceptados en `POST`/`PUT` igual que
   `country`/`province`/`city` hoy.

2. **Decidir qué pasa con `country`/`province` — esto es lo que más importa confirmar antes de
   tocar la UI de los 4 forms.** Revisando el código: hoy esos campos NO son texto libre del lado
   del frontend — `country` manda el código ISO-3 interno (`"ARG"`, de `data/locations.js`, no el
   nombre) y `province` manda un id interno de 2-3 letras (`"BA"`, `"CABA"`, etc.), ambos de un
   dataset hardcodeado en el cliente. `city` sí es más libre (nombre desde un dataset por
   provincia). El picker nuevo, en cambio, resuelve estos 3 campos desde Nominatim como **nombre
   legible** (`"Argentina"`, `"Buenos Aires"`, no códigos) — un formato distinto al que hoy vive en
   la base.

   **Decidido (2026-10-11) — opción (a), confirmado contra backend.** El backend no valida
   `country`/`province` contra ningún enum (acepta cualquier string) — el único acoplamiento real
   es el filtro exacto de `GET /teams/search` (`teams.country = ?`). Con eso confirmado: **el
   frontend sigue mandando los códigos internos de `data/locations.js`** (resueltos a partir del
   nombre que devuelve Nominatim), **el backend solo suma `lat`/`lng`** — sin backfill, cero riesgo
   para el search existente. Se descarta la opción (b) (migrar todo a nombre legible) por ahora:
   suma backfill + mapa de traducción server-side + tocar el buscador, sin beneficio claro hoy.
   Caso borde aceptado: si el nombre de Nominatim no matchea ninguna fila del dataset interno (ej.
   variante de escritura), esa fila puntual queda con el nombre crudo en vez del código — formato
   mixto aislado, no afecta al resto.

   Con esto resuelto, el reemplazo de los 4 forms queda habilitado para arrancar: cada confirmación
   del picker necesita, además de `lat`/`lng`/`label`, resolver `addressLines`/`province`/`country`
   (ya vienen como nombre de `services/geocoding.js`) contra `COUNTRIES`/`PROVINCES` de
   `data/locations.js` para obtener el código a mandar — función nueva a sumar ahí mismo (algo como
   `resolveCountryCode(name)`/`resolveProvinceCode(countryCode, name)`, con fallback al nombre crudo
   si no hay match, según lo aceptado arriba).

3. **Equipos no tienen `street`/`number` hoy** (solo usuarios) — se decidió NO sumarlos junto con
   esto (el backend no los mencionó al cerrar el punto 1, y el picker ya resuelve calle/altura solo
   para usuarios sin que haga falta tocar equipos). Queda abierto para una decisión futura aparte si
   hace falta.

**Resuelto (2026-10-11).** Backend entregó el punto 1 (`lat`/`lng` aditivo y nullable en
usuario/equipo, charset de dirección relajado para nombres de Nominatim) en la rama
`latlng-optimizaciones-y-endurecimiento`. Con eso, se completó el swap de los 4 forms
(`register-screen.jsx`, `edit-profile-screen.jsx`, `create-team-screen.jsx`/`edit-team-screen.jsx`
vía `team-general-info-fields.jsx` compartido) de los selects en cascada a `LocationPicker`
(variante `card`). Piezas nuevas: `utils/location-to-address-fields.js` (picker → payload, resuelve
nombre→código vía `resolveCountryCode`/`resolveProvinceCode` de `data/locations.js`),
`utils/address-fields-to-location.js` (inverso, para precargar el picker al editar) +
`hasLegacyAddressWithoutCoordinates`/`formatLegacyAddressLabel` para las filas existentes sin
`lat`/`lng` (sin backfill) — no se inventa un punto en el mapa para esas filas: se muestra la
dirección guardada como texto informativo y el picker arranca vacío, listo para precisarla la
próxima vez que se edite. `edit-profile-screen.jsx` necesitó un flag `locationTouched` aparte (no
alcanza con `locationValue === null`, que también es el resultado de un "Quitar ubicación"
deliberado) porque `toUpdatePayload` manda el set completo y sin eso un simple cambio de nombre
hubiera borrado la dirección existente; `toAddressPayload` (equipos) ya omite campos vacíos por su
cuenta, así que ese caso no necesitó el mismo tracking.

## Gap 30 — módulo de gamificación: rachas del corredor (cálculo server-side, dos métricas independientes) [RESUELTO]

**Contexto.** Primer bloque del módulo de gamificación (rachas, logros/trofeos, leaderboards,
competencias — doc fuente: prompt maestro de gamificación compartido por el usuario, 2026-10-12).
Dos rachas por usuario (no por equipo), suman entrenamientos en **todos** sus equipos, calculadas
sobre `runner_session`/calendario ya existentes. El frontend nunca recalcula ni lleva contador
local — solo consulta y muestra.

**Resuelto 2026-11-08 (confirmado releyendo el código, no solo memoria).** `services/streaks.js`
pega contra `GET /users/{id}/streaks?days=` real (`USE_MOCKS=false`) — mismo contrato acordado
abajo. Consumido por `hooks/use-streaks.js` y la card de rachas del Home.

- **Racha A (constancia estricta):** días de calendario consecutivos donde **todas** las sesiones
  asignadas (`GroupCalendarDay.kind='training'`) de ese día terminaron con `runner_session.status
  = 'finished'` (series salteadas no importan — alivianado a propósito, decisión del usuario
  2026-10-12: la racha premia terminar, no la perfección). Días `rest`/`other`/`cancelled`, o sin
  fila asignada, se **saltan** (no cuentan ni cortan). Cualquier día con sesión training que no
  haya quedado `finished` (incluye `interrupted`, Gap 19, o nunca iniciada) corta la racha a 0.
- **Racha B (constancia flexible):** días consecutivos con **al menos una** sesión `finished` ese
  día. Cualquier día sin ninguna completada (incluye `rest`/`other`/`cancelled`/sin sesión/hoy sin
  entrenar todavía) corta a 0.
- Ambas devuelven: racha actual, mejor racha histórica (récord personal), e historial de estado
  por día (`completed`/`failed`/`skipped`) para los últimos N días.

**Pedido concreto** (shapes en snake_case, como el resto de los DTOs del backend — ver
`services/normalizers.js`, que ya convierte todo a camelCase del lado cliente):

1. `GET /users/{id}/streaks` (nombre a criterio de backend) → `{strict: {current, best},
   flexible: {current, best}, days: [{date, strict_status, flexible_status}, ...]}`, con `days`
   parametrizable (`?days=42`, default a definir) y "día" = fecha date-only del
   `GroupCalendarDay`, agnóstico a zona horaria (no una ventana relativa de 24h). `strict_status`/
   `flexible_status` son un enum nuevo (`completed`/`failed`/`skipped`) — no existen hoy, los
   introduce este gap.
2. Cálculo y persistencia 100% server-side, recalculado en cada mutación relevante:
   `runner_session.status` pasa a `finished`/`interrupted` (únicos 3 valores reales hoy, junto con
   el implícito `wip` inicial — ver `services/runnerSession.js`), un día de calendario se cancela
   (`kind='cancelled'`), o cambia de `kind` (`training`/`rest`/`other`/`cancelled`, enum ya
   existente en `GroupCalendarDay`, sin variantes) estando ya en el pasado.
3. El logro con nivel "Entrenamientos Consecutivos" (Gap 31) comparte la misma noción de racha A —
   backend decide si reusa este mismo cálculo internamente o lo deriva aparte.

**Actualización 2026-10-13 — consenso con backend, habilita trabajo en paralelo:**

1. **"Hoy" en la racha actual — confirmado (a):** el cálculo corre hasta **ayer** inclusive; hoy
   nunca corta por sí solo. El día de hoy aparece en `days` con un cuarto estado, `pending` (no
   `completed`/`failed`/`skipped`), hasta que termine. La racha recién se corta si el día ya
   cerrado no se cumplió — evita el falso positivo de "racha rota" mientras el corredor todavía
   tiene el día por delante. `?days=42` confirmado como default.
2. **Persistencia — confirmado cálculo bajo demanda en cada `GET`,** sin tabla de rachas ni
   recálculo disparado por mutación. El resultado observable es idéntico (lectura exacta por
   construcción) y evita el riesgo de deriva entre una tabla cacheada y la realidad — se retira el
   punto 2 original de este gap ("recalculado en cada mutación") como requisito; no lo era.

## Gap 31 — módulo de gamificación: logros con niveles, logros únicos, logros contador y vitrina de estampas/trofeos [RESUELTO]

**Contexto.** Catálogo 100% server-side — el frontend no hardcodea logros ni progreso. Tres
familias excluyentes: **únicos** (se desbloquean una vez, sin nivel), **con niveles** (5 niveles
fijos con nombre propio — Chispa/Fuego/Imparable/Máquina/Leyenda — que no se pierden al dejar de
cumplirse la condición), y **contador** (cada ocurrencia suma una estampa, sin nivel). Post-Leyenda
el contador sigue creciendo y cada N ocurrencias extra por encima del umbral máximo otorga un
**trofeo acumulable**. Los umbrales de cada nivel ya están confirmados por el usuario (tabla
completa en el doc fuente — ej. "Entrenamientos Consecutivos": 5/10/20/40/100) pero tienen que
vivir como config/seed en backend, no en el cliente.

**Resuelto 2026-11-08 (confirmado releyendo el código).** `services/achievements.js` pega contra
los 3 endpoints reales (`GET /achievements/catalog`, `GET /users/{id}/achievements`,
`GET /users/{id}/stamps`) con `USE_MOCKS=false` — contrato final según el "pedido concreto" de
abajo, con `icon_key` ya incorporado.

**Addendum 2026-11-13 — `icon_key` nunca fue un glyph real, `icon_name` lo resuelve.**
`icon_key` es la clave semántica del logro (igual a `id`, ej. `streak_7`), nunca un nombre válido
de `MaterialCommunityIcons` — el frontend venía usándolo directo como `name` del ícono, así que
cada logro mostraba el glyph "que caía" según si la clave coincidía por casualidad con un nombre
real. Backend sumó `icon_name` a `GET /achievements/catalog` (glyph real, compatible con
`@expo/vector-icons@^15.0.3` — confirmado contra el glyphMap instalado, no solo de palabra).
Frontend: `toAchievementCatalogItemModel` lleva `iconName` crudo; `utils/achievement-icon.js
#resolveAchievementIconName` es el único punto que lo valida contra el glyphMap real y cae a un
fallback (`trophy-outline`, también confirmado válido) si falta o no existe — cubre tanto un
backend viejo sin el campo como un glyph que dejara de existir en una futura versión de la
librería. Los 3 call sites que mostraban el ícono de un logro (`achievements-tab.jsx`,
`achievement-detail-modal.jsx`, `achievement-highlight-card.jsx`) pasan por esa función en vez de
usar el campo crudo. La vitrina de estampas/trofeos (`GET /users/{id}/stamps`,
`trophy-case-tab.jsx`) queda fuera de este addendum — no estaba en el pedido del backend, sigue
usando `icon_key` tal cual hasta que se confirme si tiene el mismo problema.

**Pedido concreto** (shapes en snake_case):

1. `GET /achievements/catalog` → config, no cambia por usuario: `{id, family:
   'once'|'leveled'|'counter', name, description, icon_key, once_threshold? (family=once), levels?:
   [{level, name, threshold}] (family=leveled, 5 niveles con nombre), counter_trophy_every? (N de
   ocurrencias extra por encima del umbral máximo, o N del contador si la familia es counter sin
   nivel)}`.
2. `GET /users/{id}/achievements` → progreso real: `{achievement_id, current_level? (leveled),
   count, unlocked_at, last_unlocked_at}` — **corrección 2026-10-14, antes de empezar el frontend
   de este gap:** `count` tiene que viajar SIEMPRE, también para `family=leveled`, no solo para
   `counter`. El doc fuente pide una barra de progreso al siguiente nivel ("barra/porcentaje de
   progreso al siguiente nivel si aplica") — sin el contador crudo detrás del nivel actual, el
   frontend no tiene con qué calcular ese porcentaje (`count / levels[nextLevel].threshold`), solo
   podría mostrar el nivel ya alcanzado. Es el mismo contador interno que ya hace subir de nivel,
   así que no debería ser trabajo nuevo del lado backend, solo no omitirlo cuando la familia es
   `leveled`.
3. `GET /users/{id}/stamps` → estampas y trofeos emitidos, entidad transversal (sección "estampas y
   trofeos" del doc fuente): `{id, type: 'achievement_counter'|'post_legend'|'competition',
   source_id, source_name, icon_key, granted_at, count}` — ver punto 4 de la actualización de abajo
   sobre por qué `icon_key` y no `logo_url`.
4. Marcador de "novedad por ver" → mecanismo transversal, ver Gap 34 (no uno aparte por logro).
5. Recalculado en cada mutación relevante (sesión finalizada, racha actualizada — Gap 30 —,
   competencia ganada — Gap 33). Depende de datos que ya existen: `runner_session`,
   `workout_feedback` (`distance_meters`/`duration_ms`/`active_duration_ms` — confirmado que hoy no
   persiste pace/velocidad, solo distancia y duración), asistencia, rachas.
6. **Push notifications:** el payload de push ya viaja con `data.route` para deep-link
   (`hooks/use-push-notifications.js`) — si el backend ya dispara pushes, confirmar que pueda
   emitir uno al desbloquear un logro/trofeo con `data.route` apuntando a la sección de Logros
   (el frontend ya sabe navegar con ese campo, no hace falta infraestructura nueva de ese lado).

**Actualización 2026-10-13 — consenso con backend, habilita trabajo en paralelo:**

3. Catálogo como constants seeded en Go vs. tabla + seed idempotente: decisión 100% backend, sin
   impacto en el contrato que consume el frontend — sin objeción.
4. **`icon_key` en vez de `logo_url` — confirmado.** Las vitrinas las dibuja la app (assets del
   bundle, mismo patrón que `components/plans/exercise-kind-meta.js`); no hace falta URL de
   storage. El shape de `GET /users/{id}/stamps` del punto 3 arriba queda con `icon_key` en vez de
   `logo_url` (ya corregido ahí). Si una estampa de competencia en el futuro quisiera mostrar el
   ícono del equipo en vez de uno genérico, el frontend ya tiene el `team_id` por otro lado — no
   hace falta un campo de imagen en la estampa para eso.
5. **Push confirmado** para: logro desbloqueado, trofeo otorgado, y (ver Gap 33) competencia
   aprobada/rechazada/ganada. `data.route` propuesto — **a confirmar con el valor real recién
   cuando la ruta exista** (las pantallas de este módulo todavía no están construidas), pero como
   referencia de formato esperado: `/achievements` para logros/trofeos/rachas (hub único con
   pestañas internas), `/teams/{team_id}/competitions/{competition_id}` para eventos de una
   competencia puntual. Si el backend necesita el valor antes de que el frontend tenga las rutas
   listas, usar un placeholder (`/achievements`, sin query) — es un string libre, de bajo costo
   ajustar después.

## Gap 32 — módulo de gamificación: leaderboards por equipo (métricas, períodos, récords históricos) [RESUELTO]

**Contexto.** Ranking por equipo (alcanza a corredores de cualquier grupo + entrenador viendo sin
fila propia), server-side, recalculado bajo demanda (no tiempo real). Sin esto no es viable
agregar client-side el historial completo de un equipo por período.

**Resuelto 2026-11-08 (confirmado releyendo el código).** `services/leaderboard.js` pega contra
`GET /teams/{id}/leaderboard?...` real (`USE_MOCKS=false`), mismo contrato que abajo (incluido el
encoding numérico plano de `value` de la corrección del punto 10).

**Pedido concreto** (shapes en snake_case):

1. `GET /teams/{id}/leaderboard?metric=distance|duration|pace|peak_speed|sessions_count|attendance_count&period=week|month|year|custom|all&from=&to=`
   → `{rows: [{user_id, name, avatar_url, value, rank}], viewer_rank: {user_id, value, rank} |
   null, record?: {user_id, name, value, achieved_at}}`. `rows` = top 5. `viewer_rank` = posición
   del usuario autenticado aunque no esté en el top 5 (`null` si el viewer es entrenador, que no
   participa). `record` solo con `period=all` (histórico = récord del equipo para esa métrica).
2. **Desempate:** a igual valor, gana quien usó **menos entrenamientos** para alcanzarlo — se
   resuelve server-side, el frontend no reimplementa el criterio.
3. Métricas dependientes de GPS (`pace`, `peak_speed`) solo tienen datos reales en sesiones con
   tracking real (presenciales en vivo, Gap 20 — `utils/distance.js#acceptGpsLeg` calcula
   velocidad instantánea solo para filtrar ruido, hoy no la persiste como métrica). **Pregunta
   para backend:** ¿las sesiones asíncronas también generan puntos GPS utilizables para estas dos
   métricas, o quedan `null`/excluidas de esas dos métricas para ese tipo de sesión? Si la
   respuesta es sí, confirmar también si `pace`/`peak_speed` se van a empezar a persistir en
   `workout_feedback` (hoy solo tiene `distance_meters`) o se calculan aparte para el leaderboard.

**Actualización 2026-10-13 — consenso con backend, habilita trabajo en paralelo:**

6. **Confirmado desde el frontend:** hoy las sesiones asíncronas **no suben puntos GPS** — el
   tracking en vivo (`acceptGpsLeg`, `training-session-active-screen.jsx`) solo corre en
   presenciales en vivo (Gap 20); una sesión asíncrona se completa con feedback manual/editado,
   sin captura de GPS. Esto es comportamiento actual de frontend, no una limitación de la tabla de
   `workout_feedback_point` del lado backend (que sí la soporta por feedback sin importar el tipo
   de sesión, según confirma backend). Conclusión: `pace`/`peak_speed` quedan **excluidas para
   sesiones asíncronas** por ahora (el usuario que solo entrena async ve esas dos métricas sin
   datos, nunca en 0) — reabrir si alguna vez se suma tracking a sesiones asíncronas.
7. **Definiciones confirmadas:**
   - `distance` = suma de `distance_meters` del período.
   - `duration` = suma de `duration_ms` (reloj total de la sesión, **no** `active_duration_ms`) —
     elegido porque es lo que el corredor ya ve en su propio historial; tiempo pausado incluido,
     sin segunda definición de "duración" compitiendo en la UI.
   - `pace` = ritmo agregado del período en **min/km**, calculado como
     `suma(duration_ms) / suma(distance_meters)` del período completo — **no** el promedio de los
     ritmos por sesión, para no desvirtuar el resultado con sesiones muy cortas. Menor valor =
     mejor ritmo.
   - `peak_speed` = velocidad máxima en km/h, el máximo entre los máximos por sesión del período
     (de ahí la sugerencia del punto 8 de persistir un máximo por sesión en vez de rebarrer puntos
     crudos en cada consulta).
   - `sessions_count` = cantidad de `runner_session` en `finished`, acotadas a sesiones de grupos
     de ese equipo, en el período.
   - `attendance_count` = filas de asistencia confirmadas (QR o manual) de ese equipo, en el
     período.
   - Ninguna métrica adicional por ahora — "mejor racha del período"/"constancia" quedan como
     futuro explícito, ya señalado así en el doc fuente, no hace falta agregarlas a esta primera
     versión.
8. **Persistir `pace`/`peak_speed` en `workout_feedback`** (2 columnas nullable, calculadas al
   recibir los points): sin objeción — es decisión interna de backend, no cambia el contrato de
   `GET /teams/{id}/leaderboard`.
9. **Desempate — criterio confirmado:** cantidad de entrenamientos **que contribuyeron al valor**
   de esa métrica en el período (ej. para `distance`/`duration`/`pace`/`peak_speed`: sesiones
   `finished` con `workout_feedback` registrado; para `sessions_count` el desempate no aplica —
   mismo valor implica mismo conteo). Para `attendance_count`, al no ser "entrenamientos" sino
   filas de asistencia, el criterio análogo queda a elección de backend entre "menos asistencias
   usadas para llegar al valor" o "quién llegó primero a ese valor" — el frontend no tiene
   preferencia fuerte ahí, cualquiera de las dos es un desempate razonable.
10. **Corrección 2026-10-14, antes de empezar el frontend de este gap — encoding exacto de
    `value`.** El punto 7 fija la unidad de cada métrica en prosa (min/km, km/h) pero no el
    encoding JSON — necesario para que el frontend formatee sin adivinar. `value` (en `rows[]`,
    `viewer_rank` y `record`) es siempre un **número plano**, nunca un string formateado, en la
    unidad que corresponda: `distance` → metros (entero), `duration` → milisegundos (entero,
    mismo criterio que `duration_ms` en el resto de la API), `pace` → **minutos por km, decimal**
    (ej. `5.4167` para un ritmo de 5:25/km — `(duration_ms/60000) / (distance_meters/1000)`),
    `peak_speed` → km/h (decimal), `sessions_count`/`attendance_count` → entero. El frontend
    formatea cada unidad a texto legible (`mm:ss/km` para `pace`, etc.) — el backend nunca manda
    el string ya formateado.

## Gap 33 — módulo de gamificación: competencias entre corredores (CRUD, aprobación, cierre automático, trayectoria en mapa) [RESUELTO]

**Contexto.** Desafíos dentro de un equipo (todos-contra-todos por defecto, 1v1 o N,
cross-grupo o acotado a un grupo). El entrenador crea directo; el corredor propone y queda
pendiente de aprobación del entrenador. El entrenador nunca participa. Dos tipos: **por métrica**
en una ventana de tiempo, o **por trayectoria** dibujada en el mapa (el que la corre pasa por
pre-start → en vivo → resultado, igual que un entrenamiento). Gana quien maximice la métrica o
complete mejor la trayectoria; el ganador se calcula automático y recibe un trofeo (Gap 31).

**Resuelto 2026-11-08 (confirmado releyendo el código).** `services/competitions.js` pega contra
los endpoints reales de CRUD/aprobación/cierre/intentos (`USE_MOCKS=false`) — incluye además las
rondas posteriores de este mismo gap (Gap 36 session_instance_id sintético, Gap 37 intentos
múltiples), ya mergeadas a `develop`.

**Pedido concreto** (shapes en snake_case):

1. **Modelo** `competition`: `{id, name, team_id, group_id?, type: 'metric'|'route', metric?
   (type=metric), start_at, end_at? (type=metric), route? (GeoJSON LineString, type=route),
   acceptance_radius_meters? (type=route), participant_user_ids: [], created_by_user_id,
   created_by_role: 'trainer'|'runner', status:
   'pending_approval'|'active'|'finished'|'rejected'|'cancelled', approved_by_user_id?,
   rejection_reason?, winner_user_id?, finished_at?}`. Definido 100% por backend — el frontend
   consume este shape, no lo diseña. (`status='cancelled'` sumado en la actualización de abajo —
   ver punto 13. `name` sumado en la corrección del punto 16, abajo.)
2. `POST /teams/{id}/competitions` → crea. `created_by_role='runner'` → `status='pending_approval'`;
   `trainer` → `status='active'` directo.
3. `PATCH /competitions/{id}/approve` / `/reject` (solo entrenador del equipo) — `reject` con body
   `{reason?}`. Notifica al creador el resultado.
4. `GET /teams/{id}/competitions?status=&group_id=` → listado (filtro por grupo para "iniciar desde
   las opciones de un grupo").
5. `GET /competitions/{id}` → detalle + progreso en vivo por participante (valor actual de la
   métrica, o % de trayectoria completada).
6. **Cierre automático:** backend decide si usa job programado por fecha o evaluación a demanda al
   consultar — el frontend es agnóstico, solo necesita que `status`/`winner_user_id` reflejen el
   estado real al pedirlo.
7. **Verificación de ruta** (`type='route'`): matching de los puntos GPS del intento contra la
   polilínea, con `acceptance_radius_meters`, resultado = `% de coincidencia` + métrica lograda
   (tiempo/velocidad). **Pregunta para backend:** ¿se resuelve server-side (recomendado — mismo
   criterio que leaderboards: no es viable mandar el historial completo a comparar client-side) o
   el frontend manda los puntos crudos y el backend hace el match bajo demanda?
8. Al cerrar con ganador: emite trofeo (`stamps` del Gap 31, `type='competition'`) + dispara los
   logros relacionados (participar/ganar, general y por tipo).
9. **WS:** si la trayectoria se corre como una `runner_session` normal, reusar el canal
   `session:{id}` ya existente (Gap 18/20) para el progreso en vivo, con el mismo formato de
   envelope `{type, channel, payload}` y `type` en el estilo colon-separado ya usado
   (`update:set_event`, `control:message_created`) — ej. `update:competition_progress` /
   `control:competition_finished`, payload mínimo (solo IDs, no contenido — mismo criterio de
   privacidad del Gap 27). No se pide canal nuevo.
10. Los intentos cuentan solo entrenamientos completados **dentro de la app** (mismo criterio que
    rachas/logros). **Pregunta para backend:** ¿la asociación entrenamiento↔competencia se hace
    con un `competition_id` explícito en `runner_session`, o se infiere por rango de fecha +
    participante + equipo/grupo?
11. **Push notifications:** igual que Gap 31 — si el backend ya dispara pushes, que "competencia
    ganada"/"competencia aprobada" use `data.route` para que el frontend navegue directo al
    detalle de la competencia sin infraestructura nueva.

**Actualización 2026-10-13 — consenso con backend, habilita trabajo en paralelo:**

10. **Confirmado — `competition_id` explícito.** Campo nullable en `runner_session`, mandado por
    el frontend en `POST /session-instances/{id}/runner` cuando el Play arranca desde una
    competencia (si no viene, es una sesión normal). Evita la inferencia frágil por rango de
    fecha + participante cuando dos competencias se solapan en el tiempo para el mismo corredor.
11. **Confirmado — verificación de ruta 100% server-side:** matching Haversine de los puntos del
    intento contra el `route` (GeoJSON LineString) + `acceptance_radius_meters`, resultado
    `% de coincidencia` + tiempo/velocidad lograda. El frontend solo manda la ruta objetivo una
    vez, al crear la competencia, y sube los puntos GPS del intento con el mecanismo ya existente
    (sesión en vivo normal, con `competition_id` seteado).
12. **Tie-break y umbral mínimo de ruta — decidido:** a igual `% de coincidencia`, gana menor
    tiempo (confirmado). **Sin umbral mínimo de coincidencia** — se descarta un piso tipo "70%"
    porque no estaba en el diseño original y agrega un parámetro configurable sin necesidad clara:
    gana quien tenga el `%` más alto entre los que completaron un intento, sea alto o bajo. Único
    caso sin ganador: **cero intentos finalizados** contra esa competencia → `status='finished'`,
    `winner_user_id=null`.
13. **Cancelación — confirmado por backend, se suma al contrato:** el corredor puede cancelar su
    propia propuesta en `pending_approval`, y el creador de una competencia (cualquier rol) puede
    cancelar la suya ya activa. Nuevo endpoint `PATCH /competitions/{id}/cancel` → `status=
    'cancelled'` (agregado al enum del modelo, punto 1 arriba). Además, confirmado: quien crea una
    competencia puede excluirse a sí mismo de la lista de participantes al crearla (relevante para
    un entrenador que arranque el flujo — aunque nunca participa, esto cubre también al corredor
    creador que quiera armar el desafío sin anotarse).
14. **Push de propuesta pendiente — confirmado por backend:** al crear una competencia con
    `created_by_role='runner'` (queda `pending_approval`), el entrenador del equipo recibe push
    además del punto rojo/inbox — mismo `data.route` del punto 11 de la sección anterior.
15. **Corrección 2026-10-14, antes de empezar el frontend de este gap — forma exacta de listado
    vs. detalle.** El punto 4/5 no distinguían qué trae cada uno:
    - `GET /teams/{id}/competitions?status=&group_id=` → lista de competencias con **todos los
      campos del modelo del punto 1, sin progreso por participante** (liviano — el frontend solo
      necesita id/tipo/métrica/ventana/estado/ganador para la lista, no recalcular progreso de
      cada una en cada fetch).
    - `GET /competitions/{id}` → los mismos campos del modelo **más** `participants:
      [{user_id, name, avatar_url, value, rank}]` — mismo shape de fila que usa el leaderboard
      (Gap 32), con `value` en la unidad de la `metric` de la competencia (mismo encoding del Gap
      32, corrección 2026-10-14: número plano, nunca string formateado). Para `type='route'`
      este shape de `participants` queda pendiente de definir en el gap de la Spec 4b (trayectoria
      en mapa) — no bloquea el tipo `metric`, que es autosuficiente con esto.
    - Autorización de `GET /competitions/{id}`: mismo criterio dual ya usado en el resto de
      endpoints de equipo (miembro activo del roster, u owner del team) — no solo el creador.
16. **Corrección 2026-10-14 — falta `name` en el modelo.** El punto 1 no incluía un campo de
    nombre, pero una estampa de trofeo de competencia (Gap 31, `type='competition'`) necesita un
    `source_name` mostrable en la vitrina, y la lista/detalle de competencias necesitan un título
    para cada fila — no alcanza con "competencia de distancia del 1 al 7 de octubre" armado del
    lado cliente, el creador tiene que poder titularla (ej. "Desafío de octubre", mencionado como
    ejemplo en el doc fuente). Se agrega `name` (string, obligatorio) al modelo del punto 1 y a
    `POST /teams/{id}/competitions` del punto 2 — el frontend lo pide en el formulario de
    creación, no lo infiere.

**Actualización 2026-10-14 (2) — implementación real reportada por backend, confirmaciones y
correcciones antes de construir el frontend de este gap:**

**Confirmado sin cambios:** creación (`trainer`→`active` directo, `runner`→`pending_approval`),
`PATCH /approve`/`/reject` con `{reason?}`, verificación de ruta 100% server-side sin umbral
mínimo (Haversine + `acceptance_radius_meters`), `competition_id` opcional en `POST
/session-instances/:id/runner` (400 con mensaje específico si la competencia no está `active`, el
caller no es participante, o el instante cae fuera de `[start_at, end_at]`), trofeo + logros al
cerrar con ganador, `has_unseen` embebido en `GET /teams/{id}/competitions` (por `team_id`, el OR
entre equipos lo sigue haciendo el frontend — Gap 34).

**Correcciones al contrato de arriba:**

17. **Cancelación — el punto 13 estaba mal.** No es `PATCH .../cancel` con status `'cancelled'`,
    ni "cualquier rol, también activa". La implementación real: **`DELETE /competitions/{id}/cancel`**,
    **solo el corredor que propuso** la competencia, **solo mientras está `pending_approval`** —
    borrado físico, sin fila que quede en `'cancelled'`. **Una competencia `active` NO tiene forma
    de cancelarse, para ningún rol.** El único camino para terminarla antes de tiempo es que el
    entrenador la cierre (punto 18) — y el cierre exige que `end_at` ya haya pasado. Se retira
    `status='cancelled'` del enum del modelo (punto 1) — no existe en la práctica, al cancelar la
    fila se borra. **Impacto en frontend:** el botón "Cancelar" solo aparece en filas
    `pending_approval` del propio proponente corredor; no hay ninguna acción de cancelación para
    una competencia `active`, sea quien sea.
18. **Cierre — pieza nueva, no estaba en el pedido original.** `PATCH /competitions/{id}/close`
    — solo el entrenador creador o el owner, solo con `status='active'`, y **solo si `end_at` ya
    pasó** (400 si no). Es el único mecanismo de cierre — no hay job automático (deuda conocida,
    aceptada). Al cerrar: `status='finished'`, `finished_at`, y se calculan los ganadores.
    **Impacto en frontend:** agregar un botón "Cerrar" visible para el entrenador en filas
    `active` cuya `end_at` ya pasó.
19. **`winner_user_id` (singular) está mal — es `winner_user_ids: []` (array).** Empate exacto en
    el valor ganador (métrica) o en el `%` de coincidencia + tiempo (ruta) → **todos los que
    empataron ganan**, no se desempata más allá de lo ya descripto en los puntos 9 (leaderboard) y
    12 (ruta) de arriba. Sin intentos finalizados contra la competencia → `finished` con
    `winner_user_ids: []` (vacío, no `null`). Se corrige el modelo del punto 1:
    `winner_user_id?` → `winner_user_ids: []`. Cada ganador recibe su propia estampa (plural
    también en la emisión de trofeos del punto 8).
20. **WS — casing mixto entre los dos eventos, documentado para no asumir uniformidad.**
    `update:competition_progress` (al terminar un intento con `competition_id`) → payload
    `{competition_id, user_id}` **snake_case**. `control:competition_finished` (al cerrarse con
    ganador) → payload `{competitionId}` **camelCase**. No es un error — es así como quedó
    implementado — pero quien cablee el listener (Spec 4b, ya que el WS solo importa para
    `type='route'` corrido como sesión en vivo) tiene que leer cada payload con el casing que le
    corresponde, no asumir que los dos son iguales.
21. **Preguntas abiertas, pendientes de confirmar antes de construir la Spec 4b (no bloquean la
    4a, que es CRUD/moderación sin progreso en vivo):**
    - El campo de detalle (punto 15 arriba) se llama `progress`, no `participants` como se había
      pedido — ¿trae el mismo shape de fila que el leaderboard (`user_id, name, avatar_url, value,
      rank`), o es distinto? El reporte solo confirma el *contenido* (acumulado de la métrica, o
      % de coincidencia) sin confirmar la forma exacta del array.
    - ¿El campo `name` (punto 16) ya se implementó, o el backend sigue generando
      `"Competencia N"` automático para la estampa? El reporte de implementación no lo menciona
      en la validación de `POST /teams/{id}/competitions`, así que probablemente todavía no —
      confirmar antes de que el formulario de creación dependa de mandarlo.
    - ¿`GET /teams/{id}/competitions` envuelve la lista en `{data: [...], has_unseen}`, o
      `has_unseen` es un campo sibling a otra forma de respuesta? (mismo patrón de envoltura que
      ya confirmó el Gap 31 para catálogo/estampas — confirmar que acá es igual).
22. **Alcance de frontend dividido en Spec 4a/4b a partir de este hallazgo:** `competition_id`
    aplica igual para `type='metric'` que para `type='route']` (punto 10/confirmado arriba) — una
    competencia por métrica **tampoco** suma progreso sin que el corredor arranque su
    entrenamiento marcado con ese `competition_id`, y eso requiere tocar el flujo de
    pre-start/Play del corredor (`session-pre-start-screen.jsx` o equivalente). Por eso esa pieza
    se mueve entera a la Spec 4b (que ya iba a tocar session-runtime para el tipo ruta) — la Spec
    4a construye CRUD + aprobación + cancelación + cierre + listado/detalle sin esa integración:
    una competencia de tipo métrica se puede crear/aprobar/ver en 4a, pero su progreso queda en
    cero hasta que 4b cablee el intake de sesión. Interinidad aceptada a propósito, no es un bug.

**Actualización 2026-10-14 (3) — respuestas de backend a las 3 preguntas del punto 21, verificadas
contra código (`cmd/api/domains/competition/competition.go`):**

23. **`progress` (detalle) confirmado MÁS CHICO que una fila de leaderboard:** `[{user_id,
    value}]` únicamente — sin `name`/`avatar_url`/`rank`. `value` es `null` para `type='route'`
    por ahora. El frontend tiene que resolver `name`/`avatar_url` contra el roster ya cargado
    (mismo patrón ya usado en la Spec 4a para la lista de participantes — `memberName(members,
    userId)` en `components/team/competitions-tab.jsx`), no esperar que el backend los mande. Si
    la Spec 4b necesitara el shape completo (con rank, por ejemplo para ordenar a los
    participantes por progreso), backend ofreció sumarlo como cambio acotado al builder del
    detalle — pedirlo en el momento si hace falta, no está prometido de antemano.
24. **`name` confirmado SIN implementar — no es una omisión del reporte, es una decisión real
    (D8):** el modelo no tiene columna `title`/`name`, no entra por `POST`, y el único nombre que
    existe hoy es el `source_name: "Competencia N"` autogenerado de la estampa (Gap 31). El
    frontend (Spec 4a, ya corregido 2026-10-14) dejó de mandarlo y arma un título client-side
    (métrica + ventana, `utils/competition-title.js#buildCompetitionTitle`) para cada fila.
    Backend ofreció sumar el campo real (columna + `POST`/DTO + título en el push) "en la próxima
    ronda" si se pide — no está en el roadmap sin pedirlo explícitamente.
25. **Envoltura confirmada — coincide con lo ya implementado en el frontend, sin cambios:**
    `GET /teams/{id}/competitions` → `{data: [...], has_unseen}` (mismo patrón `{data}` que
    catálogo/estampas del Gap 31). `GET /competitions/{id}` → `{data: {...}}` (objeto único, no
    lista) — relevante recién para la Spec 4b, que todavía no construye esa llamada.

**Actualización 2026-10-14 (4) — hueco de arquitectura encontrado al arrancar el diseño de la
Spec 4b (`type='route'`), antes de escribir una sola línea de UI. Preguntas nuevas, no bloquean
`type='metric'` (ver punto 29):**

26. **No existe hoy ningún `session_instance` "libre"/ad-hoc.** Todo `session_instance` nace de un
    día de calendario de grupo (`PUT /groups/{id}/calendar/{date}`, ver
    `docs/BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md`) — atado a un plan/grupo, con fecha fija. El
    contrato confirmado (punto 10/22 arriba) dice que `competition_id` viaja en
    `POST /session-instances/{id}/runner`, es decir el intento de una competencia **usa ese mismo
    mecanismo** — para `type='metric'` esto encaja perfecto (cualquier entrenamiento programado
    normal, dentro de la ventana, cuenta). Para `type='route'` no hay ningún día de calendario al
    que atar el intento — una competencia por trayectoria no vive en el calendario de ningún
    grupo. **Pregunta para backend:** ¿cómo arranca un intento de ruta? Tres hipótesis, a elegir o
    corregir:
    - (a) Backend suma un endpoint nuevo para crear un `session_instance` ad-hoc/standalone (sin
      `group_id`/`plan_day_id`), pensado para este caso — el frontend lo crea al tocar "Correr
      esta trayectoria" y recién ahí hace el `POST .../runner` con `competition_id`.
    - (b) El intento de ruta NO pasa por `session_instance`/`runner_session` en absoluto — tiene su
      propio endpoint de intake (ej. `POST /competitions/{id}/attempts`) con su propio ciclo de
      vida, y el frontend solo reusa la UI de pre-start/en vivo/resultado, no el backend de
      sesiones.
    - (c) Otra idea del lado backend que no contemplamos.
27. **Competencias `type='route'` no tienen `end_at` (confirmado, Gap 34 punto 15) — ¿entonces
    cómo se cierran?** `PATCH /competitions/{id}/close` (punto 18 arriba) exige `end_at` ya pasado,
    así que tal como está no aplica a ruta. **Pregunta para backend:** ¿el cierre de una
    competencia de ruta es manual sin ese requisito (el entrenador cierra cuando quiere, sin
    validar fecha), automático al primer intento finalizado (le ganás a quien sea que compita
    después), o algún otro criterio? Afecta directo si la pestaña de Competencias necesita un
    botón de cierre distinto para ruta.
28. **¿Un corredor puede reintentar una ruta más de una vez?** Si sí, ¿el resultado final usa el
    mejor intento (mayor % de coincidencia, o menor tiempo entre los que llegaron al mismo %) o
    solo el primero/último? Afecta el copy de la pantalla de resultado ("tu mejor intento" vs "tu
    intento") y si hace falta mostrar historial de intentos en el detalle.
29. **Alcance de la Spec 4b dividido en dos a partir de este hallazgo (26-28 no bloquean esto):**
    el wiring de `competition_id` en el Play/pre-start del corredor (`session-pre-start-screen.jsx`
    o equivalente) para que una competencia `type='metric'` ya activa sume progreso real **no
    depende de ninguna de las preguntas de arriba** — usa el mismo `session_instance` de siempre,
    solo había que agregar el campo al body. Esa pieza puede construirse ya, en paralelo mientras
    se espera la respuesta de 26-28. El dibujo de ruta en el mapa + el flujo de "correr una
    trayectoria" + la verificación/cierre de ruta quedan en una Spec 4c separada, bloqueada hasta
    tener respuesta.
30. **Dibujo de ruta — límites a confirmar antes de construir el picker de mapa (no bloquea nada
    de arriba, pero hace falta antes de la 4c):** ¿hay un máximo de puntos/vértices que acepta el
    `route` (GeoJSON LineString), o longitud máxima de la ruta? ¿El creador puede editar la ruta de
    una competencia ya creada, o es inmutable una vez creada (como el resto de los campos del
    modelo)?
31. **`acceptance_radius_meters` — rango/default.** ¿Hay un mínimo/máximo que el backend valide, o
    el frontend puede mandar cualquier entero positivo? ¿Hay un valor sugerido por default en el
    formulario, o el backend no opina?
32. **WS en vivo durante un intento de ruta — ¿progreso de OTROS participantes llega en tiempo
    real, o solo al finalizar?** `update:competition_progress` (punto 20 arriba) se dispara "al
    terminar un intento" — confirmar si eso significa que mientras un corredor corre la ruta, el
    resto NO ve su avance hasta que termina (ningún leaderboard en vivo durante la ventana de
    intentos), o si hay algún evento intermedio. Afecta si la pantalla en vivo de ruta muestra solo
    la trayectoria propia, o también la de otros corriendo en simultáneo.

**Actualización 2026-10-14 (5) — resueltos los 7 puntos de arriba, consenso con backend, confirmado
desde frontend. Ronda backend `competencias-ruta-intake` (3-4 tasks) en curso, frontend construye
en paralelo contra mocks mientras tanto — no bloquea:**

26. **Resuelto — instancia sintética por competencia (hipótesis a, ganó por reuso).** Al crear una
    competencia `type='route'`, backend auto-crea **una sola** `session_instance` sintética
    (sin `group_id`/día de calendario, no aparece en ningún listado de calendario existente),
    con **un ejercicio sintético** ("Corrida"). Todos los participantes comparten esa instancia.
    **Intake nuevo: `POST /competitions/{id}/attempts`** — valida `active` + caller participante +
    sin intento previo, y hace el `POST .../runner` internamente. **Impacto en frontend:** el
    botón "Correr esta trayectoria" de la pestaña Competencias llama a este único endpoint nuevo;
    de ahí en adelante reusa el flujo de pre-start/en vivo/resultado **tal cual existe hoy**, sin
    tocar nada de `session-runtime` salvo el punto de entrada. Canal WS se hereda
    (`session:{instanceId}`, nueva rama de autorización del lado backend).
27. **Resuelto — cierre manual sin `end_at`.** Para `type='route'`, `PATCH /competitions/{id}/close`
    exige solo creador-entrenador/owner + `status=active` (sin el chequeo de fecha que sí aplica a
    `type='metric'`).
28. **Resuelto — sin reintentos en v1.** Un intento por corredor por ruta (índice único
    `(session_instance_id, athlete_user_id)` en `runner_session`), un segundo intento devuelve
    `400`. **Impacto en frontend:** copy de resultado es "tu intento" (no "tu mejor intento"); el
    botón "Correr esta trayectoria" desaparece/deshabilita una vez que el corredor ya tiene un
    intento registrado contra esa competencia. El tie-break por tiempo (punto 12 arriba) sigue
    vivo entre corredores distintos — solo el caso "mismo corredor, dos intentos" queda sin efecto.
29. (ya resuelto arriba, sin cambios)
30. **Resuelto — límites de ruta:** máx **500 vértices** por LineString, máx **100 km** de largo
    total (Haversine sumado), validados en `Create` → `400` si excede. **Ruta inmutable** una vez
    creada la competencia — para cambiarla, cancelar la propuesta (solo posible en
    `pending_approval`, punto 17) y crear otra. **Impacto en frontend:** el picker de mapa de la
    Spec 4c valida estos dos límites client-side antes de permitir enviar (UX, no reemplaza la
    validación real del backend).
31. **Resuelto — radio de aceptación:** rango válido `[5, 500]` metros (`400` fuera de rango).
    **Default sugerido del formulario: 50m** (decisión de frontend, el backend solo acota el
    rango).
32. **Resuelto — sin WS en vivo durante el intento, v1.** Único evento en vivo es
    `update:competition_progress` al TERMINAR el intento + `control:competition_finished` al
    cierre. Mientras un corredor corre, el resto no ve su avance (sin leaderboard en vivo
    intermedio por ruta) — **impacto en frontend:** la pantalla en vivo de un intento de ruta
    (Spec 4c) muestra solo la trayectoria propia superpuesta a la ruta marcada, no la de otros
    participantes corriendo en simultáneo. Queda anotado como mejora futura, no se construye ahora.

## Gap 34 — módulo de gamificación: mecanismo transversal de "novedad por ver" (punto rojo) [RESUELTO]

**Contexto.** Rachas, logros/trofeos y competencias necesitan un **mismo** mecanismo de "hay algo
nuevo" para alimentar el punto rojo del header/sidebar/home — no 3 implementaciones ad hoc por
sección. No existe hoy un precedente genérico: el único mecanismo de "novedad" parecido en el repo
es `usePendingRequestsCount`/`useTeamsJoinRequestsMap` (`hooks/use-join-requests.js`), que es
específico de solicitudes de ingreso, no transversal.

**Resuelto 2026-11-08 (confirmado releyendo el código).** El `has_unseen` embebido (sin endpoint
umbrella, como se pidió abajo) ya llega en los 3 recursos reales y el frontend lo consume —
`team-detail-screen.jsx` usa `useCompetitions(team?.id).hasUnseen` para el punto rojo de la
pestaña Competencias, mismo patrón para rachas/logros.

**Pedido concreto — preferir embeber el flag en los 3 endpoints existentes antes que sumar un
endpoint umbrella nuevo** (menos superficie nueva, mismo espíritu que el precedente de arriba: el
dato de "novedad" vive junto al recurso que la genera, no en un servicio aparte):

1. `GET /users/{id}/streaks` (Gap 30), `GET /users/{id}/achievements` (Gap 31) y la futura consulta
   de competencias del usuario (Gap 33) devuelven, cada uno, su propio `has_unseen: boolean` —
   el frontend hace el OR de los 3 para pintar el punto rojo del header/sidebar/home, y cada
   sección interna (pestaña Rachas/Logros/Competencias) puede mostrar su propio punto individual
   con el mismo campo.
2. Un único `POST /users/{id}/gamification/seen` — body `{section: 'streaks'|'achievements'|
   'competitions'}` — marca como visto al abrir esa sección (este sí conviene compartido: es
   un simple "update timestamp", no necesita vivir en 3 endpoints distintos).
3. Dispara con: racha rota, racha que cruza un hito (10/20/50/100...), logro nuevo, trofeo nuevo,
   competencia próxima a cerrar.
4. Si el backend prefiere el endpoint umbrella (`GET /users/{id}/gamification/unseen` →
   `{streaks, achievements, competitions}`) en vez de embeber el flag en cada recurso, también
   sirve — es una decisión de ergonomía de API del lado backend, el frontend se adapta a
   cualquiera de las dos.

**Actualización 2026-10-13 — consenso con backend, habilita trabajo en paralelo:**

15. **Triggers confirmados y corregidos:**
    - **"Competencia próxima a cerrar"** = dentro de las **24hs** antes de `end_at`. Solo aplica a
      competencias `type='metric'` (las únicas con `end_at`) — las de `type='route'` no tienen
      ventana de cierre por fecha, así que no disparan este trigger puntual (sí disparan por
      "trofeo nuevo" al cerrarse con ganador, eso ya está cubierto).
    - **Rachas — corrección respecto al doc fuente original: solo 2 triggers, no 3.** El doc
      original mencionaba también "día marcado nuevo" como disparador — se retira acá: marcaría
      el punto rojo casi todos los días (progreso normal, no una novedad real) y le quita sentido
      a la señal. Quedan **racha rota** y **racha que cruza un hito** (10/20/50/100...) únicamente.
16. **Punto rojo de Competencias — confirmado: no hace falta endpoint nuevo.** El punto rojo
    GLOBAL (header/sidebar/home, que combina rachas+logros+competencias según el doc fuente) lo
    resuelve el frontend haciendo el OR del `has_unseen` que ya devuelve `GET
    /teams/{id}/competitions` (punto 1 de este gap) sobre la lista de equipos que el usuario ya
    tiene cargada (`useTeams`/`useMyMemberTeams`, hooks existentes) — sin pedir un endpoint
    cross-team aparte. El punto rojo de la pestaña Competencias DENTRO de un equipo puntual usa
    directamente el `has_unseen` de ESE equipo, sin agregación.

## Gap 35 — comparación planificado vs realizado: objetivos de cada ejercicio y cumplimiento por sesión y por rango [RESUELTO del lado backend, rama `feature/comparacion-planificado-realizado`]

> Numeración: los Gaps 30-34 son los del módulo de gamificación (arriba).

**Contexto.** HU "Comparar planificado vs realizado": el corredor quiere ver si cumplió lo que tenía planificado, sesión por sesión y en un rango de fechas, con un % de cumplimiento, un gráfico, filtros por tipo y período, y exportación a PDF y CSV. El front no puede armarlo solo:

1. `GET /session-instances/:id` trae de cada ejercicio solo `repeat_count`, `role` y `rest_minutes`. Los objetivos (`minutes`, `distance_m`, `speed_kph`, `kind`, `intensity`) viven en `exercise_instances` y no tienen endpoint para el corredor.
2. El historial (`/users/{id}/workout-feedback-history`) trae lo realizado pero no lo planificado, y no incluye las sesiones que no se hicieron.
3. Cruzar las dos cosas tiene trampas de datos: `workout_feedback.assigned_exercise_id` es el `exercise_instance_id` (no el id de `session_exercise_instances`, aunque en 62 de 95 filas coinciden por casualidad), las filas anteriores al 2026-09-30 tienen `set_number` en base 0, y una misma serie puede tener una fila del corredor y otra del entrenador.

**Contrato** (change de OpenSpec `comparacion-planificado-realizado`):

```
GET /api/v1/activities/comparison/:sessionInstanceId?athlete_user_id=
→ 200 { session_instance_id, athlete_user_id, date, session_name, team_id, team_name,
        group_id, group_name, is_presencial, started_at, ended_at,
        status (finished|wip|interrupted|none), kinds[],
        exercises: [{ exercise_instance_id, name, role, kind, intensity, has_target,
                      planned: { sets, minutes, distance_m, speed_kph, pace_sec_per_km },
                      sets: [{ set_number, status (completed|skipped|unregistered), extra,
                               feedback_id, duration_ms, distance_meters, pace_sec_per_km,
                               rpe, compliance_pct, deviation_duration_ms, deviation_distance_m }],
                      completed_sets, skipped_sets, compliance_pct }],
        totals: { planned_sets, completed_sets, skipped_sets, unregistered_sets,
                  planned_duration_ms, actual_duration_ms, planned_distance_m, actual_distance_m },
        compliance_pct }
→ 400 INVALID_QUERY · 401 · 403 · 404 · 500 ("error interno")

GET /api/v1/activities/comparison?date_from=YYYY-MM-DD&date_to=YYYY-MM-DD&team_id=&group_id=&kind=&athlete_user_id=
→ 200 { date_from, date_to,
        sessions: [{ session_instance_id, date, session_name, team_id, team_name, group_id,
                     group_name, is_presencial, kinds[], status, planned_sets, completed_sets,
                     skipped_sets, unregistered_sets, planned_duration_ms, actual_duration_ms,
                     planned_distance_m, actual_distance_m, compliance_pct, counts_for_average }],
        summary: { sessions_planned, sessions_with_activity, sessions_averaged, avg_compliance_pct } }
→ 400 INVALID_QUERY (rango faltante, invertido, > 366 días o posterior a hoy; kind desconocido;
  group_id sin team_id; otro atleta sin team_id) · 401 · 403 · 500
```

Reglas que importan del lado del front:

- **Cumplimiento por serie, con tope de 100%:** con minutos, duración (activa si existe) / planificada; si no, distancia / planificada; sin objetivo, 100% si se completó. Salteada o sin registro: 0%. Ejercicio y sesión: promedio de sus series planificadas, a 1 decimal. Las series de más vienen con `extra: true` y `compliance_pct: null`.
- `deviation_*` y `planned_duration_ms`/`planned_distance_m` son `null` cuando no hay objetivo de ese tipo: se muestran como "sin objetivo", nunca como 0.
- La lista incluye los días de entrenamiento donde el corredor era miembro **en esa fecha** aunque no haya registrado nada (0%, `status: none`), más las sesiones con feedback suyo que no tengan un día así.
- **El promedio del rango no cuenta las sesiones de hoy sin terminar** (2026-10-17, pedido del equipo): una sesión de hoy que no está `finished` viene con `counts_for_average: false` y no entra en `avg_compliance_pct` ni en `sessions_averaged` (el divisor). Las de días anteriores cuentan siempre, aunque no se hayan ejecutado. `sessions_planned` sigue contando todas. Backend: design.md D9.
- Sin `athlete_user_id` compara al usuario autenticado. Un entrenador puede pasar el de un corredor suyo (en la lista, con `team_id` de un equipo propio).

**Impacto en frontend:** `services/activity-comparison.js`, `hooks/use-activity-comparison.js`, pantallas `/training-comparison` y `/training-comparison/session` (spec `docs/superpowers/specs/2026-10-13-training-comparison-design.md`). Entradas: botón en el historial, opción en el menú de cada fila y "Ver comparación" al terminar la ejecución.

## Gap 36 — `CompetitionResponse` no expone el `session_instance_id` sintético de una competencia de ruta [RESUELTO y mergeado a `develop`]

**Actualización 2026-10-23 — corrección de la nota de abajo, que había quedado desactualizada:**
confirmado (`cmd/api/domains/competition/competition.go`, campo `SessionInstanceID` presente en
los 3 structs de respuesta) que esto SÍ está mergeado a `develop` -- la nota original decía lo
contrario, probablemente escrita antes de que el merge terminara de aterrizar. El frontend ya
está cableado contra este campo (no es un mock) desde la spec de
`route-attempt-detail-screen.jsx` (`services/normalizers.js#toCompetitionModel`, campo
`sessionInstanceId`) -- este gap está 100% resuelto, backend y frontend, sin pendientes.

**Actualización 2026-10-20:** backend confirma implementado — `GET /teams/{id}/competitions` (cada
fila) y `GET /competitions/{id}` ahora incluyen `session_instance_id: number` (>0) para
competencias de ruta, `null` para métrica. El id coincide con el que ya devuelve el intake (`POST
/competitions/{id}/attempts`) — "sobrevive al SQLite local".

**Contexto (original).** Confirmado leyendo el frontend (2026-10-20): un intento de competencia de ruta
corre por el mismo pipeline que una sesión de entrenamiento normal — `POST
/competitions/{id}/attempts` crea el `session_instance` sintético (Gap 33 punto 26) y el
frontend guarda localmente un `run`/`set` (SQLite) contra ese `session_instance_id`, sincronizado
después con el `syncRun()` genérico (`POST /workout-feedback` + `POST /workout-feedback/:id/points`).
Mientras el intento está recién hecho, el frontend tiene ese id en memoria (vino de la respuesta
del intake). El propio texto de la Spec 4b ya anticipaba el problema: "No la expone en
`CompetitionResponse` (si algún día necesitan suscribirse antes de abrir intento, se puede
exponer)".

**Pedido concreto:** ese día llegó — **`GET /competitions/{id}` necesita devolver el
`session_instance_id` sintético** (ej. campo `session_instance_id` en el body, o anidado si
en algún momento se expone el objeto completo). Sin esto, no hay forma de pedir
`GET /session-instances/:id/feedback` ni `GET /workout-feedback/:id/points` para un intento VIEJO
ya sincronizado (y por lo tanto ya borrado de SQLite local) — solo funciona mientras el id sigue
vivo en memoria del dispositivo que corrió el intento.

**Impacto en frontend:** bloquea la pantalla de detalle de intento (`route-attempt-result-screen.jsx`,
en rediseño hacia una vista de detalle genérica, reusable fuera del flujo "recién terminado") para
el caso "ver un intento pasado desde cualquier dispositivo/plataforma, sin el estado local que lo
originó" — ver `docs/superpowers/specs/2026-10-20-route-attempt-detail-screen-design.md`. El caso
"intento recién terminado, todavía en este mismo dispositivo" no depende de este gap (usa el id
que ya tiene en memoria/SQLite).

## Gap 37 — competencias de ruta: intentos múltiples configurables (`max_attempts`) [RESUELTO del lado backend, mergeado a `develop`]

**Actualización 2026-10-23 — implementado y confirmado contra código real** (backend
pasó el detalle completo, ver `docs/FRONTEND_IMPACTO_INSTANCIACION.md` §19 del repo
`paceron-backend`, change `competencias-ruta-intentos-multiples`, ya en `develop`).
2 diferencias reales respecto al pedido original de abajo, a tener en cuenta cuando
el frontend deje de construirse contra mocks (ver
`docs/superpowers/specs/2026-10-21-route-competition-multi-attempt-design.md`, hoy
implementado contra mocks con *otro* comportamiento default):

1. **`max_attempts` ausente/null = SIN LÍMITE, no 1.** El pedido original asumía
   default 1 (mismo comportamiento que sin esta feature); el backend implementó lo
   contrario — ausente = ilimitado. El mock de este repo (`competitions-mock.js`)
   hoy default-ea a 1 cuando no viene en el payload — hay que invertir ese default
   (y el form de creación, que hoy siempre manda un número 1-10, sin opción de "sin
   límite") antes de integrar contra el backend real.
2. **`attempts_used`/`can_attempt` SON campos reales y garantizados** (no el
   "nice-to-have" que pedíamos) — vienen en el detalle, el listado, y las
   mutaciones de aprobar/rechazar/cerrar (no en cancel). `can_attempt` reemplaza
   por completo la lógica que el frontend tuvo que inventar client-side
   (`useCompetitionAttempts` + resta contra `maxAttempts` en
   `competitions-tab.jsx`) para decidir si mostrar/deshabilitar "Correr esta
   trayectoria" — al integrar, usar directo ese campo en vez de la cuenta propia.

El resto (instancia nueva por intento 2+, endpoint de lista, shape de `progress`,
reglas de `winner_user_ids`) coincide con lo pedido — ver el documento del backend
para los shapes exactos (algunos nombres de campo en el endpoint de lista difieren
de lo que el frontend asumió al mockear: `id` no `runner_session_id`, `ended_at` no
`finished_at` — corregir el normalizer al integrar).

**Pedido concreto (original).** Hoy una competencia `type='route'` admite un solo intento por
corredor (Gap 33 punto 28, `400` en el segundo). Se pide hacerlo configurable: el
creador de la competencia elige un `max_attempts` al crearla, y cada participante
puede correr la ruta hasta esa cantidad de veces. El ranking usa, para cada
corredor, el mejor de sus intentos propios (mayor % de cumplimiento de la
trayectoria, empate por menor duración).

**Arquitectura elegida (ver spec completa en
`docs/superpowers/specs/2026-10-21-route-competition-multi-attempt-design.md`):
un `session_instance` nuevo por cada intento, no uno compartido por toda la
competencia.** Hoy `CreateAttempt` (`competition_service.go`) reusa la única
`session_instance` sintética de la competencia (`comp.RouteSessionInstanceID`,
Gap 33 punto 26) para el primer y único intento permitido. Para intentos
adicionales del MISMO atleta, hace falta crear una `session_instance` nueva (la
compartida ya quedó "ocupada" por ese atleta en su primer intento, y el índice
único genérico de `runner_session` — `session_instance_id, athlete_user_id` —
rige TODAS las sesiones del sistema, no solo competencias, así que no se toca).
El primer intento de CUALQUIER atleta sigue reusando la instancia compartida
sin cambios — el comportamiento de hoy para "un solo intento" queda intacto.

**Campo nuevo en `Competition`:** `max_attempts: number`, solo para
`type='route'` (`null`/ausente para `type='metric'`). Pregunta abierta: ¿cuál es
el rango mínimo/máximo válido? El frontend valida client-side `[1, 10]` con
default 3 mientras no haya respuesta (mismo criterio que
`acceptance_radius_meters`, Gap 33 punto 31).

**`CreateAttempt` cambia de regla:** de "¿existe ya un intento de este atleta
contra esta competencia? → 400" a "`COUNT(runner_session WHERE competition_id=X
AND athlete_user_id=Y) >= max_attempts` → 400". El primer intento de un atleta
(count=0) sigue usando `comp.RouteSessionInstanceID`; el segundo en adelante
crea una `session_instance` nueva.

**Endpoint nuevo: `GET /competitions/{id}/attempts?athlete_user_id=X`**
(`athlete_user_id` opcional, default = caller) → lista de intentos de ESE
atleta contra esa competencia, mismo criterio de visibilidad que el ranking
(cualquiera que vea la competencia puede pedir los intentos de cualquier
participante, no solo los propios):

```json
[{
  "runner_session_id": 123,
  "session_instance_id": 9001,
  "status": "finished",
  "started_at": "2026-10-21T10:00:00Z",
  "finished_at": "2026-10-21T10:15:00Z",
  "distance_meters": 2850,
  "duration_ms": 900000,
  "compliance_ratio": 94.2
}]
```

**`progress` del detalle de competencia (`GET /competitions/{id}`) deja de ser
inútil para `type='route'`.** Hoy `progress: [{user_id, value}]` con `value`
siempre sin semántica real para ruta. Pasa a llevar, por atleta, el MEJOR
intento (mismo comparador de arriba): `{user_id, compliance_ratio, duration_ms,
session_instance_id}` en vez de `value` — el `session_instance_id` es el de ESE
mejor intento, imprescindible para que la navegación desde el ranking (que no
elige un intento específico) pueda seguir pidiendo
`GET /session-instances/:id/feedback` sin depender del endpoint de lista.

**Nice-to-have, no bloqueante:** exponer `attempts_used`/`remaining_attempts`
del caller en la fila de la competencia misma (listado o detalle), para que el
frontend no tenga que pedir el endpoint de lista completo solo para decidir si
mostrar el botón "Correr esta trayectoria". El frontend de esta ronda (ver
spec) resuelve esto pidiendo el endpoint de lista igual, filtrado al usuario
actual — funciona sin este campo, pero es más barato con él si en algún
momento se agrega.

**Impacto en frontend:** bloquea la versión real (no-mock) de todo el flujo de
intentos múltiples — mismo patrón que Gap 18/36, el frontend ya está
construido y probado contra mocks (branch `feature/route-competitions-polish`,
ver el plan de implementación en
`docs/superpowers/plans/2026-10-21-route-competition-multi-attempt.md`) y
solo falta el flip a datos reales cuando esto se mergee.

## Gap 38 — `/dashboard/comparisons/periods` restringido al dueño del equipo (bloquea la comparación por período del corredor)

**Contexto.** La card "Frente al período anterior" de la pantalla de rendimiento
(`components/dashboard/comparison-strip.jsx`) consume `POST /dashboard/comparisons/periods`.
El endpoint responde **403** cuando el llamador no es el dueño del equipo — mismo criterio que
`/dashboard/leaderboard` y `/dashboard/comparisons`, que sí exponen datos de **otros** corredores.

La diferencia es que éste *no necesita* exponer a nadie más: es el mismo scope de
`/summary`/`/timeseries`, agregado por período. Si el backend lo recorta al usuario que pregunta
(el mismo `athleteIdsFor` que ya usan esas tres), el resultado para un corredor sería "mis series
ahora contra mis series antes" — datos propios, sin riesgo de privacidad. Da la impresión de que
quedó owner-only por arrastre de los otros dos, no por decisión de datos. **Hoy no está recortado
por usuario**: en el mock espejo (`services/__mocks__/dashboard-mock.js#mockPostDashboardPeriods`)
las dos ventanas se seleccionan con `athleteIds: null`, o sea todas las series del team — abrir el
endpoint sin ese recorte le mostraría a un corredor los números del equipo entero.

**Pedido concreto.** (1) Abrir `POST /dashboard/comparisons/periods` a **miembros** del equipo y
(2) scoping por usuario cuando el llamador no es el dueño, igual que `/summary`, `/timeseries` y
`/distribution`. `/leaderboard` y `/comparisons` quedan como están (owner-only: esos sí muestran a
otros corredores).

**Estado del frontend — listo para cuando abra.** La decisión está aislada en un interruptor:
`MEMBER_PERIOD_COMPARISON_ENABLED` (`utils/dashboard-capabilities.js`, hoy `false`). La sección
(`PeriodComparisonSection` en `components/dashboard/dashboard-screen.jsx`) ya se monta sola cuando
la capacidad devuelve `true`; el cambio pendiente es ese flag + el caso del test
`__tests__/dashboard-capabilities.test.js` que lo fija. No hay que tocar la pantalla.

## Comparación A/B de ejercicios entre sesiones — contrato backend

**Actualización 2026-10-26 — endpoint implementado y API local reiniciada contra la base de testing, con mocks apagados y seeding desactivado; falta merge/deploy en Render.**
El contrato es `POST /api/v1/dashboard/comparisons/sessions`. OpenSpec coordinado:
`paceron-backend/openspec/changes/comparacion-sesiones-ejercicios/`.

Request: `team_id`, rango inclusivo `from`/`to`, y referencias `a`/`b`, cada una con
`group_id`, `athlete_user_id`, `session_instance_id` y `exercise_id` (ID del catálogo, no de la
instancia). Entrenadores pueden comparar el mismo atleta o dos atletas dentro de su scope; un
corredor solo puede enviar su propio ID en ambos lados. Cada referencia se valida por separado y
una inválida rechaza toda la respuesta.

Cada lado devuelve identidad de grupo/corredor/sesión/ejercicio, `kind`, `series_count`,
`valid_series`, `total_distance_m`, `mean_speed_kph`, `mean_rpe`/`rpe_count`, `best`, `worst` y
`series[]` con número de serie, tiempos, distancia, velocidad derivada, RPE y objetivos congelados.
`delta.direction` es `b_minus_a`; las diferencias de velocidad y distancia son B−A. `units` declara
duración (ms), distancia (m), velocidad (km/h) y RPE (1–10). Métricas no calculables vienen `null`.

El backend excluye `wip`, `warmup` y `cooldown`, conserva feedback legacy sin `runner_session`, y
resuelve ejercicios históricos sin `source_exercise_id` por nombre normalizado del mismo owner.
Mejor/peor: ritmo continuo por tiempo con distancia lograda; velocidad-distancia por velocidad;
velocidad-tiempo por distancia. RPE faltante no invalida otras métricas.

## Gap 39 — política de asignación same-day: async-hoy debería quedar a discreción del entrenador (RESUELTO 2026-11-05)

**Resuelto del lado backend 2026-11-05.** El día asíncrono de HOY ya no se
considera cerrado para escritura (`PUT`, `DELETE`, `bulk`, `bulk-clear`,
`stamp`, `shift`), sin bloqueo duro. Presencial de hoy sin cambios (sigue
cerrando al pasar `presencial_time_from`), días pasados siguen cerrados,
futuros abiertos. Sin cambios de contrato/DTOs/endpoints.

**Sí hubo un ajuste de frontend, a diferencia de lo que decía la nota
original de abajo** ("el frontend no necesita ningún cambio de código"):
esa afirmación cubría la pantalla de asignación (que efectivamente nunca
bloqueaba localmente, solo dejaba pasar la request), pero no cubría
`utils/calendar-day-closed.js` — una réplica frontend del `isCalendarDayClosed`
VIEJO del backend, usada de forma puramente advisory para atenuar
(`opacity`) días cerrados en `group-calendar-screen.jsx`/`aggregated-month-view.jsx`,
ocultar la acción de edición en `day-detail-modal.jsx`, mostrar el banner
"día cerrado" en `group-calendar-day-screen.jsx`, y excluir fechas de
`utils/build-stamp-draft.js#findClosedDraftDates` al estampar un plan. Esa
réplica todavía tenía `if (!isPresencial) return true` (cerrado) para hoy
— stale contra el nuevo comportamiento del backend, seguía atenuando/
bloqueando visualmente async-hoy aunque el backend ya lo aceptara. Corregido
a `return false` (abierto), con sus tests actualizados
(`__tests__/calendar-day-closed.test.js`, `__tests__/build-stamp-draft.test.js`).

---

**Contexto.** Decidido con el usuario junto con el fix de symptom #4 de
`route-attempt-orphaned-attempt-bug-2026-10-31` (ver memoria de sesión): el bloqueo
actual de asignación same-day no distingue presencial de asíncrono, y para
asíncrono es más estricto de lo que el entrenador necesita.

**Estado actual, confirmado** (`calendar_service.go#isCalendarDayClosed`, otro repo):
una sesión asíncrona del día de HOY está cerrada para asignar, exactamente igual que
un día ya pasado -- bloqueo duro, sin excepción. Una sesión presencial de hoy sigue
abierta hasta que pasa su horario planificado (`presencial_time_from`); ese
comportamiento ya es el correcto, sin cambios pedidos ahí.

**Pedido:** que async-hoy sea asignable, a discreción del entrenador -- sin un
bloqueo duro del sistema. "Es muy tarde en el día para asignar esto" no lo decide
una regla nuestra: el entrenador ve el día de hoy en el calendario y decide si
igual quiere asignar la sesión o esperar a mañana.

**Alcance:** cambio de backend únicamente, en `isCalendarDayClosed`
(`calendar_service.go`). Confirmado que el frontend no necesita ningún cambio de
código una vez que el backend lo habilite -- la pantalla de asignación ya intenta la
request tal cual hoy, el bloqueo es 100% del lado backend. Sin trabajo de frontend
pendiente más allá de esta nota.

## Gap 40 — `workout-feedback-history` no trae `is_presencial` por item (RESUELTO 2026-11-06)

**Contexto.** El widget de entrenamientos recientes del Home
(`components/home/recent-trainings-card.jsx`) y el historial de entrenamientos
(`Entrenamientos > Historial`, `components/calendar/trainings-history-row.jsx`)
muestran datos parecidos -- fecha, sesión, equipo -- pero el primero sale de
`/activities/comparison` (Gap 35, ya resuelto) y el segundo de
`GET /users/{id}/workout-feedback-history` /
`GET /users/{id}/administered-workout-feedback-history`
(`services/trainingsHistory.js`). El primero trae `is_presencial` por sesión;
el segundo no lo trae en absoluto (`toWorkoutFeedbackHistoryItemModel`,
`services/normalizers.js`).

**Pedido:** sumar `is_presencial` a la respuesta de esos dos endpoints, por
item (o por sesión agrupada, cualquiera de los dos formatos sirve del lado
frontend).

**Por qué importa.** Sin el campo, el historial de entrenamientos no puede
mostrar el mismo badge presencial/async que ya muestra el widget del Home ni
el resto de la app (`next-training-banner.jsx`, el calendario), y tampoco se
puede cruzar con lo planificado para traer `compliance_pct` ahí sin pegarle a
un segundo endpoint (`/activities/comparison`, que ya tiene ese cruce hecho
server-side).

**Alcance:** cambio de backend únicamente. Mientras no esté, el historial de
entrenamientos se queda con distancia/duración nomás (ya sumadas por sesión
en `utils/trainings-history-grouping.js`, sin depender de este gap) -- el
badge y el % de cumplimiento quedan reservados al widget del Home, que sí
tiene la fuente completa.

**Resuelto.** Los dos endpoints ya devuelven `is_presencial` (boolean) por
item, mismo valor para todas las series de una sesión; un huérfano (sin
día/equipo/grupo) viene `false`, se ve como async. Mapeado en
`toWorkoutFeedbackHistoryItemModel` (`isPresencial`, `?? false` cubre además
un backend viejo sin el campo) y propagado por
`groupHistoryItemsBySession` (toma el valor del primer item del grupo, ya
que es constante por sesión). El historial de entrenamientos muestra el
mismo ícono presencial/async que el resto de la app
(`trainings-history-row.jsx`). El % de cumplimiento ahí sigue sin estar --
ese necesita cruzar con lo planificado, que `/activities/comparison` ya
hace pero este endpoint no, y queda fuera de este gap.

## Gap 41 — sin endpoint batch/para-entrenador de estado de cuota por corredor [RESUELTO 2026-11-08]

**Contexto.** La pestaña Corredores de un equipo (`team-detail-screen.jsx`) quiere
mostrar el estado de la cuota de membresía (al día / vencida / pendiente de primer
pago) de cada corredor en su propia fila, visible para el entrenador que gestiona
el equipo.

**Estado actual, confirmado.** `GET /users/{id}/teams/{team_id}/subscription`
(`services/team-subscriptions.js`) es **self-only por construcción** — el backend
ignora el `:id` del path y siempre usa el del JWT del llamador. Un entrenador no
puede pedir la suscripción de OTRO corredor con este endpoint, ni hay ningún otro
endpoint que devuelva el estado de cuota de varios miembros de un equipo a la vez.

**Pedido:** un endpoint (nuevo, o una variante del existente habilitada para el
entrenador dueño del equipo) que devuelva, en una sola consulta por equipo, el
estado de cuota de cada corredor — mismo criterio de estados que ya usa
`team-subscription-screen.jsx` (al día / vencida / pendiente de primer pago).
Tiene que ser **batch** (uno por equipo, no uno por corredor) para no convertir
el roster en N requests.

**Alcance:** cambio de backend únicamente. El frontend ya tiene el campo
`subscriptionStatus` en el modelo de roster (`hooks/use-team-roster.js`), hoy
hardcodeado a `null` — conectarlo de verdad es trabajo frontend directo una vez
que el endpoint exista, no cubierto en esta rama.

**Resuelto 2026-11-08.** Backend entregó `GET /teams/{id}/subscriptions`
(batch, owner/entrenador-only, 403 para el resto) — contrato exacto en el
pedido del backend, pegado tal cual arriba al cerrar este gap. Frontend
cableado en la misma rama: `services/team-subscriptions.js#getTeamSubscriptions`,
`toTeamSubscriptionsListModel` (`services/normalizers.js`),
`hooks/use-team-subscriptions.js#useTeamSubscriptions` (TanStack Query, gateado
por `activeRole === 'trainer'` — mismo criterio laxo que `canManageTeam` en
`team-detail-screen.jsx`, el 403 real lo hace cumplir el backend). El `status`
de cada miembro llega listo para el badge; `team-detail-screen.jsx` solo lo
traduce a las keys en español de `SUBSCRIPTION_META` (`SUBSCRIPTION_STATUS_FROM_BACKEND`)
y pisa `member.subscriptionStatus` del roster cuando hay dato real.

## Gap 42 — tiers reservados a entrenador, sin tiers de corredor

**Contexto.** Decisión de producto 2026-11-09: el catálogo de tiers
(`GET /tiers?role_id=`, `services/tiers.js`) deja de tener sentido para el
rol corredor — queda exclusivo del entrenador. Hoy existen 2 tiers por rol
(uno gratis, uno pago) con `role_id` 1=corredor / 2=entrenador (ver
`services/__mocks__/tiers-mock.js`), y el flujo completo de catálogo +
suscripción + cambio de tier (`services/tier-subscriptions.js`:
`PUT /users/{id}/roles/{role_id}/tier`, `GET .../subscriptions/current`,
`GET .../subscriptions/next`) ya pega contra el backend real para los dos
roles por igual.

**Confirmado con el usuario (no es producción todavía):**
- No hay plan de migración de suscripciones existentes — cualquier fila de
  tier/suscripción de corredor en la base se purga directo, sin usuarios
  reales que proteger.
- El corredor deja de mostrar cualquier indicador de tier (hoy "Corredor ·
  BASE" en el switch de rol) — sin sufijo, sin badge, nada que lo reemplace.

**Pedido concreto al backend:**
1. Purgar (o dar de baja) las filas de `tiers` con `role_id` de corredor y
   cualquier suscripción de corredor a esos tiers.
2. Confirmar que `GET /tiers?role_id=<corredor>` sigue devolviendo `[]`
   (lista vacía), no un error — mismo contrato que ya usa el filtro
   `role_id` hoy, sin código nuevo esperado salvo que la tabla quede vacía
   para ese `role_id`.
3. **Pregunta abierta para backend:** ¿algún flujo (asignación de rol,
   onboarding, lo que sea) asume que todo rol tiene al menos un tier por
   defecto al crearse/activarse? Si corredor queda sin ninguna fila de
   tier, confirmar que eso no rompe nada río abajo (ej. un join que espere
   encontrar siempre un tier asociado).

**Respondido por backend 2026-11-09 — SÍ, hay dependencia estructural, la
purga literal rompe cosas:**
- `AssignRole` (`user_role_service.go:58-229`) usa `FindLowestByRole`
  cuando no viene `TierID` explícito — sin tier base para corredor, falla
  con *"el tier por defecto 'base' no existe para este rol"*. El registro
  no asigna roles directo; el corredor se asigna por el endpoint genérico,
  que pasa por acá.
- `GET /auth/permissions` (`permissions_query_service.go:90-187`) resuelve
  el tier efectivo por rol — sin tier base, devuelve *"tier base no
  configurado"* en vez de datos.
- `UserRole.TierID` y `UserRoleTierSubscription.TierID` son `NOT NULL` en
  el schema.

**Decisión tomada con backend — Opción A (tier base interno oculto, bajo
riesgo):**
- Se conserva un tier base de corredor, pero solo para que `AssignRole` y
  `/auth/permissions` sigan resolviendo sin romper — nunca se expone.
- Se purgan los tiers PAGOS de corredor y sus suscripciones (eso sí, sin
  restricción — no hay usuarios reales que proteger, confirmado arriba).
- `GET /tiers?role_id=<corredor>` filtra ese tier base en el catálogo
  público → sigue devolviendo `[]`, contrato sin cambios para el frontend.
- Contra, documentado a propósito para no redescubrirlo: internamente
  sigue existiendo un tier de corredor — no es "cero tiers" literal a
  nivel de datos, es "cero tiers visibles". El frontend no necesita saber
  nada de esto; el contrato que ya consume (`[]`) no cambia.

**Alcance frontend** (aparte, no bloqueado por lo de arriba — el catálogo
ya devuelve `[]` para un `role_id` sin filas hoy, así que el frontend se
puede adelantar con mocks): sacar el acceso a "Mejorar tier" y el badge de
tier del lado corredor en `role-switch-toggle.jsx`. `tier-upgrade-screen.jsx`
no se toca — no hay ruta vieja real que proteger todavía.

**Cerrado por backend 2026-11-09 — contrato final, confirmado en producción:**
- `GET /tiers?role_id=<corredor>` responde `200 []` (no error). `GET /tiers`
  sin filtro ya no incluye tiers de corredor. `GET /tiers/{id}` y
  `/tiers/by-name` siguen vivos por compatibilidad pero no van en la UI de
  corredor.
- Crear/editar/borrar un tier de corredor, asignar el rol con `tier_id`
  explícito, o `PUT /users/{id}/roles/{role_id}/tier` para corredor →
  `400` (`"el rol corredor no admite tiers"` / `"...no admite cambios de
  tier"`). Asignar el rol SIN `tier_id` sigue funcionando (resuelve el tier
  base oculto de la Opción A) — `assignRole` (`services/roles.js:32`) ya
  nunca manda `tier_id`, confirmado sin cambios necesarios ahí.
- Pagos/membresía de equipo sin cambios — esto es solo tiers.

**Resuelto en el frontend el mismo día, un paso más que lo ya hecho
arriba:** `tier-upgrade-screen.jsx` SÍ se tocó al final — con corredor
activo (o `?role=corredor` de un link viejo) ahora redirige a `/profile`
en vez de mostrar una grilla vacía (guard al final del componente, después
de todos los hooks, para no romper las Rules of Hooks si el rol cambia
con la pantalla ya montada). `/profile/tier-upgrade` salió de
`SHARED_ROLE_SCREENS` (`role-switch-overlay.jsx`) por el mismo motivo: dejó
de "adaptarse" al rol activo, ahora es contenido exclusivo de entrenador.
Gap cerrado — sin acción pendiente de ningún lado.

## Gap 43 — `best_time_ms` del dashboard no filtra por objetivo cumplido [RESUELTO 2026-11-12]

**Contexto (2026-11-11).** El KPI "Mejor tiempo" del dashboard de
rendimiento (`totals.best_time_ms`) hoy es "el menor tiempo entre las
series válidas del período" (ver `FORMULAS.best_time_ms`,
`components/dashboard/palette-with-target.jsx`) — pedido del usuario: debería
ser el mejor tiempo **entre las series que cumplieron el objetivo**, no
cualquier serie válida.

**Por qué no se resolvió en el front.** `GET /dashboard/exercises/{id}/series`
(la única fuente con `met_target` por serie) exige un `exerciseId` puntual —
no hay forma de pedirlo para el scope agregado (varios ejercicios del mismo
`kind`, sin un ejercicio elegido) que es como se arma `totals` hoy. Derivarlo
en el front desde ahí daría un número con un scope distinto (y a veces vacío)
al resto de los KPIs del mismo tile, peor que el bug actual.

**Pedido concreto:** que `totals.best_time_ms` (o un campo nuevo al lado,
ej. `best_time_met_ms`) se calcule ya filtrado a series con
`band === 'met'` (o `met_target === true`) en el propio agregado del
backend, al mismo nivel de scope que el resto de `totals`.

**Hecho mientras tanto (frontend, 2026-11-11):** `best_time_ms` en 0 (o
negativo) se trata como "sin dato" (`utils/dashboard-format.js#normalizeBestTimeMs`)
en vez de mostrarse como "00:00" — no toca el filtro por objetivo cumplido,
solo evita un cero fantasma si el agregado llega en 0 en vez de `null`.

**Cerrado 2026-11-12.** Backend propuso mantener `totals.best_time_ms` con
su semántica actual (cualquier serie válida) y agregar `totals.best_time_met_ms`
(menor tiempo entre series con `met_target=true`, con la tolerancia de la
consulta) — confirmado `met_target` como referencia (no `band`, que no es
equivalente para ejes de doble criterio). Frontend lo consume en
`components/dashboard/palette-with-target.jsx` (KPI renombrado "Mejor
tiempo cumplido", fórmula del tooltip actualizada) y en el modelo del PDF
(`dashboard-screen.jsx`, que elige `best_time_met_ms` o `best_time_ms`
según `summary.has_target`, igual que la paleta que de verdad se mostró).
La paleta sin objetivo sigue con `best_time_ms` sin tocar. Mock actualizado
(`services/__mocks__/dashboard-mock.js#bestTimeMetMsOf`) con tests
cruzados en `__tests__/dashboard-mock.test.js`.

## Gap 44 — sin agregado de distancia-objetivo para el eje "Volumen" del radar [RESUELTO 2026-11-12]

**Contexto (2026-11-11).** El eje "Volumen" del perfil de 5 ejes
(`utils/dashboard-chart.js`, `RADAR_AXES`) hoy normaliza la distancia total
del período contra un techo fijo de 100 km, sin relación con ningún
objetivo. Pedido del usuario: debería ser el volumen logrado contra el
volumen ESPERADO (km objetivo), en ejercicios donde ese objetivo de
distancia existe.

**Por qué no se resolvió en el front.** El backend ya calcula internamente
la suma de distancia-objetivo por serie (`sumTargetDistanceM` en el mock,
espejo de lo que hace el backend real) para otro cálculo (`delta_pct` en el
eje "distance"), pero **no la expone como campo propio en `totals`** — no
hay forma de reconstruir "km logrados ÷ km esperados" como ratio 0-100 sin
ese agregado. Igual que el Gap 43, reconstruirlo desde
`/dashboard/exercises/{id}/series` requeriría un ejercicio puntual elegido,
scope distinto al resto del radar.

**Pedido concreto:** exponer en `totals` (o en el payload que alimenta el
radar) un agregado de distancia-objetivo across el scope filtrado — ej.
`totals.target_distance_m` — para que el eje Volumen pueda calcularse como
`distancia lograda ÷ distancia esperada` en vez de contra un techo fijo,
restringido a series donde la distancia es parte del objetivo del
ejercicio.

**Sin cambios en el frontend todavía:** el eje sigue con el techo fijo de
100 km hasta que el campo exista — no se intentó una aproximación parcial
para no mostrar un número que pareciera correcto sin serlo.

**Cerrado 2026-11-12.** Backend propuso DOS campos (no uno): `totals.target_distance_m`
y `totals.achieved_target_distance_m`, ambos sobre el mismo conjunto de
series donde la distancia es parte del objetivo — evita el ratio engañoso
de mezclar un solo campo nuevo con `totals.distance_m` (que incluye series
sin objetivo de distancia). Pregunta abierta de backend, confirmada con el
frontend: una serie SIN medición válida (saltada/sin registro) SÍ aporta su
objetivo esperado al denominador, con logrado en 0 — mismo criterio que
`band_counts`/`compliance_rate` en el resto del dashboard (lo no evaluado
cuenta en contra, nunca se excluye del denominador; si no, saltear una
sesión podría "mejorar" el ratio). `target_distance_m`/`achieved_target_distance_m`
null cuando no hay ninguna serie con objetivo de distancia en el scope.

Frontend: `utils/dashboard-chart.js#normalizeRadarAxes` reemplaza el techo
fijo de 100 km por `achieved_target_distance_m / target_distance_m * 100`
(recortado a [0, 100]); `target_distance_m` null o ≤ 0 deja el eje sin dato
(`available: false`), positivo con logrado 0 deja el eje en 0 (disponible,
no "sin dato" — es una respuesta real). `RADAR_VOLUME_MAX_KM`/`RADAR_VOLUME_MAX_M`
eliminados (dead code). Hint del eje actualizado. Mock actualizado
(`services/__mocks__/dashboard-mock.js#targetDistancePairOf`) con tests
cruzados en `__tests__/dashboard-mock.test.js`, incluido el caso de serie
saltada con objetivo.

## Gap 45 — múltiples asignaciones por día: modelo, rutas por id, sin `rest`, horario desacoplado y colisión intra-grupo [RESUELTO 2026-11-25]

**Contexto (2026-11-21).** Hoy un grupo tiene una sola actividad por día
(`GroupCalendarDay` con `UNIQUE(group_id, date)`) y un día de un plan del
catálogo (`PlanDay`) es uno solo por `sequence_no`. Un entrenador que reparte
contenido por momento del día (fuerza a la mañana, cardio a la tarde) no puede
representarlo. El diseño completo, con las decisiones de modelo, contrato de
API y validación, vive en
`docs/superpowers/specs/2026-11-21-multi-assignment-per-day-design.md`; el
change de OpenSpec espejo del lado backend es
`openspec/changes/asignaciones-multiples-por-dia/` en `paceron-backend`
(rama `feature/asignaciones-multiples-por-dia`).

Va como un solo gap, no varios — todo el cambio es un modelo coherente, y
partirlo en entradas sueltas haría imposible leer "esto responde a aquello"
(mismo criterio que Gap 33). Se abrió **antes** de implementar, con los siete
ítems en abierto, para poder verificar de a uno sin releer la spec completa.
**Cerrado 2026-11-25** — cada ítem abajo nombra el/los commits de
`paceron-backend` que lo cierran (verificados con `git show --stat <sha>`,
no inferidos del subject) y el commit equivalente de `paceron-frontend` que
lo consume. `go build`/`go vet` del backend y `npm test`/`npm run lint` del
frontend en verde al cerrar (detalle en el report de Tarea 19,
`.superpowers/sdd/2026-11-21-multi-assignment-per-day/task-19-report.md`).

- **45.A — `UNIQUE(group_id, date)` eliminado. [RESUELTO]** `GroupCalendarDay` se
  renombra a `GroupAssignment` (`group_calendar_days` → `group_assignments`)
  y pierde la restricción de unicidad por `(group_id, date)`.
  **Verificación:** `GET /groups/{id}/calendar?from&to` devuelve N entradas
  con la misma `date` después de crear más de una asignación en esa fecha.
  **Backend:** `8942638` (`refactor(calendar): drop one-per-day uniqueness
  and rename models` — quita el `uniqueIndex` compuesto, agrega
  `idx_group_assignments_group_date` no único). **Frontend:** `24a96fc`
  (`fix(calendar): rename stale presencial_ fields and dedupe
  representative-assignment pick`) y `1a42d2d` (`feat(calendar): render
  month cells with multiple assignments`) consumen el array con N por fecha.
- **45.B — rutas por id de asignación, no por fecha. [RESUELTO]** `POST
  /groups/{id}/calendar` crea; `PUT`/`DELETE
  /groups/{id}/calendar/assignments/{assignmentId}` edita/borra una
  asignación puntual; `DELETE /groups/{id}/calendar/{date}` sigue vaciando
  el día completo. El `PUT /groups/{id}/calendar/{date}` viejo deja de
  existir. **Verificación:** tres `POST` seguidos sobre la misma fecha
  conviven con tres `id` distintos; un `PUT`/`DELETE` por `assignmentId` solo
  afecta a esa fila; el `PUT` viejo por fecha responde `404`. **Backend:**
  `c57cced` (`feat(calendar): address assignments by id instead of by date`
  — service `CreateAssignment`/`UpdateAssignment`/`DeleteAssignment`/
  `ClearDay`) + `b09bb8e` (`feat(calendar): add id-addressed assignment
  routes` — controller/rutas, `TestRutaViejaPutPorFecha_404`). **Frontend:**
  `f75c08c` (`feat(calendar): consume id-addressed assignment endpoints` —
  `createAssignment`/`updateAssignment`/`deleteAssignment` en
  `services/calendar.js`).
- **45.C — `rest` eliminado; `plan_activities` con `sequence_no` no único y
  `training_plans.day_count`. [RESUELTO]** El valor `rest` sale de los dos enums
  (`GroupAssignmentKind`, `PlanActivityKind`) y de la base. `PlanDay` se
  renombra a `PlanActivity` (`plan_days` → `plan_activities`), con
  `sequence_no` ya no único por plan y un `id` propio. `training_plans` suma
  `day_count`, mandado por el cliente y autoritativo (no derivado de las
  filas). **Verificación:** crear con `kind: "rest"` se rechaza por
  validación; un plan con `day_count: 7` y actividades solo hasta
  `sequence_no: 5` se lee con `day_count: 7`, no 5; dos actividades en el
  mismo `sequence_no` conviven. **Backend:** `2a9f0e7` (`feat(catalog):
  remove rest kind and allow several activities per plan day` —
  `TestDayCount_NoSeDerivaDeLasFilas`, `TestCalendarService_Stamp_
  EmptySlotProducesNoPhantomRow`) + `474ee09` (`feat(catalog): nest plan
  activities under day slots` — shape anidado `days[].activities[]`).
  **Frontend:** `a4426d7` (`refactor(calendar): drop rest kind from colors,
  labels and selectors`) + `0a01e12`/`d9e7d2c`/`5e8c92e` (modelo de slots
  con N actividades en `use-training-plan-form.js`/formulario del plan).
- **45.D — horario desacoplado de la presencialidad. [RESUELTO]** `time_from`/`time_to`
  válidos para cualquier `kind` y cualquier valor de `is_presencial` (deben
  venir los dos juntos o ninguno, `time_to > time_from` estricto).
  `is_presencial` deja de estar gateado por `kind='training'` — una
  actividad `other` también puede ser presencial, con horario y ubicación
  obligatorios en ese caso. **Verificación:** una asignación `kind:
  'training'`, `is_presencial: false` con `time_from`/`time_to` se guarda;
  una `kind: 'other'`, `is_presencial: true` con horario y ubicación se
  guarda igual que una presencial de entrenamiento; mandar solo uno de los
  dos horarios responde `422`. **Backend:** `b9c78b6` (`feat(calendar):
  decouple time window from presencial flag` — `validateDayFields` valida
  el par completo/ninguno antes de mirar `is_presencial`). **Frontend:**
  `2f91815` (`feat(calendar): allow optional time window on any assignment
  kind` — `PresencialToggle`/`TimeField` salen del bloque
  `kind === 'training'`) + `857755d` (test de ambas direcciones del
  intervalo medio abierto).
- **45.E — `409` de superposición presencial intra-grupo. [RESUELTO]** Dos asignaciones
  presenciales del mismo grupo y la misma fecha no pueden superponerse en
  horario (intervalos medio abiertos `[from, to)`), sin `force` que lo salve.
  El chequeo mira `is_presencial`, no `kind`; `cancelled` nunca participa;
  una asignación no colisiona consigo misma al editarla. El error sigue la
  convención de este dominio (`{"message": "...", "conflicts": [...]}` vía
  `respondCatalogError`), no el `apierror.APIError` general del backend.
  **Verificación:** dos presenciales `18:00–19:30` y `18:30–19:30` del mismo
  grupo y fecha, la segunda responde `409`; `18:00–19:00` y `19:00–20:00`
  conviven (bordes que se tocan); editar la ubicación de una presencial sin
  tocar su horario no dispara `409` contra sí misma. **Backend:** `705e54a`
  (`feat(calendar): reject overlapping presencial assignments in a group` —
  `calendar_service_intragroup_test.go`, incluye
  `TestIntraGrupo_PutDeSiMisma_OK` y `TestIntraGrupo_Contenida_409`).
  **Frontend:** `2f91815` (mismo commit que 45.D, agrega el manejo del `409`
  de colisión intra-grupo en el mock + `services/calendar.js` + hooks).
- **45.F — `presencial_collision` en `GET /users/{id}/member-calendar`. [RESUELTO]**
  Mismo campo y shape que `administered-calendar` ya devuelve, replicado
  para el corredor: cuando dos grupos de dueños distintos de un mismo
  corredor tienen presenciales que se superponen, cada asignación afectada
  suma `presencial_collision: {type, conflicts: [...]}`. Es aviso de
  lectura, no bloqueo de escritura. **Verificación:** un corredor miembro de
  dos grupos con presenciales superpuestas ve el campo en las dos
  asignaciones al consultar su calendario; el `GET` nunca responde `409` por
  esto. **Backend:** `0230b6d` (`feat(calendar): flag member collisions and
  order banners by time` — `TestMemberCalendar_ColisionCrossTeam`,
  `TestMemberCalendar_NoBloquea`). **Frontend:** ya se pinta para el
  corredor, y sin ningún componente nuevo — no hace falta un consumidor
  "dedicado" porque el árbol agregado es uno solo para los dos roles, y lo
  único que cambia es de qué endpoint sale el payload. El calendario propio
  (`components/calendar/my-calendar-screen.jsx`) consume `useMemberCalendar`,
  que normaliza con el mismo `toAggregatedAssignmentModel` que el
  administrado (`hooks/use-aggregated-calendar.js:22`, commit `f75c08c`), y
  monta `DayDetailModal aggregated` (`:206`), que muestra la línea
  "Colisiona con …" en el panel de detalle (`day-detail-modal.jsx:98-101`) y
  pasa `aggregated` a `DayGrid` (`:247`), donde la caja de la asignación toma
  el estilo de colisión (`day-grid.jsx:64/120/163`). **Dónde NO se ve, a
  propósito: en la celda del mes.** El corredor monta `AggregatedMonthView`
  con `showCollisions={false}` (`my-calendar-screen.jsx:194`), y ese flag
  apaga el tinte de la celda de raíz (`aggregated-month-view.jsx:39`); el
  entrenador lo pasa en `true` (`administered-calendar-screen.jsx:224`). La
  asimetría es anterior a esta rama y es la que pide la spec: §9.3 manda que
  **"la grilla"** pinte la colisión, y esa grilla es la del día (§10.2), no la
  del mes — para el corredor es un aviso de lectura sobre una asignación
  puntual, no un estado del día entero. Si alguna vez se quiere paridad con
  el entrenador, es un solo flag, pero es decisión de producto, no un hueco.
- **45.G — `bulk` aditivo; `force` del `stamp` = vaciar y reemplazar;
  `sequence_no` vacío no cuenta como conflicto ni limpia el día. [RESUELTO]** `bulk`
  agrega una asignación a cada fecha listada sin tocar lo que ya hay
  (reemplazar es `bulk-clear` + `bulk`, dos acciones explícitas). `force:
  true` del `stamp` vacía el día y escribe el del plan, nunca fusiona. Un
  `sequence_no` vacío en el plan produce cero filas para esa fecha, no
  cuenta como conflicto sin `force`, y no vacía esa fecha del grupo con
  `force`. **Verificación:** un `bulk` sobre una fecha con dos asignaciones
  ya existentes la deja con tres, no con una; un `stamp` con `force: true`
  sobre un día con contenido propio lo deja solo con las actividades del
  plan; un plan con el día 3 vacío, estampado con `force`, no toca lo que el
  grupo ya tenía ese día. **Backend:** `f228bc5` (`feat(calendar): make bulk
  additive and clarify stamp force` — `TestBulk_Agrega_NoPisa`,
  `TestStampForce_VaciaYReemplaza`, `TestStamp_SequenceNoVacio_NoLimpia`).
  **Frontend:** `70a7928` (`fix(calendar): order banners and correct bulk
  and stamp copy` — textos de `bulk-edit-days-modal.jsx`/`stamp-plan-
  modal.jsx` actualizados a "agrega" en vez de "reemplaza").

## Gap 46 — la vista previa pública de un equipo no garantiza grupos ni roster

> **Resuelto (2026-11-30).** El backend agregó `GET /teams/{id}/preview`
> (PR #135): equipo + grupos + roster público para usuarios autenticados,
> sin membresía y solo si el equipo es visible. El frontend lo consume con
> `getTeamPreview` / `useTeamPreview` y el modal de búsqueda (`usePublicPreview`);
> las invitaciones privadas siguen usando el camino legacy. Si
> `show_groups_to_runners=false`, el backend devuelve grupos y `group_ids`
> vacíos y la UI muestra su estado vacío habitual.

`TeamSearchPreviewModal` (búsqueda de equipos) intenta mostrar el detalle
completo antes de unirse: usa `GET /teams/{id}` para descripción, requisitos,
cuota y datos generales, y además `GET /groups?team_id&user_id` +
`GET /teams/{id}/users` para grupos y corredores. La UI degrada bien si esos
dos últimos no están disponibles (muestra "El equipo no expone sus grupos /
corredores antes de unirte"), pero no hay contrato confirmado de que un
usuario autenticado que todavía no es miembro pueda leerlos. Si el producto
quiere que la vista previa sea realmente completa, hace falta un endpoint
público de preview (o permitir esos dos GET para no-miembros devolviendo solo
datos públicos). Mientras tanto, la cuota y `can_receive_payments` sí salen
del DTO de búsqueda (Gaps 15/17), y el modal no bloquea la solicitud por la
falta de grupos/roster.

## Gap 47 — feed de sesión en vivo: estado de participantes por corredor sin endpoint batch

> **Resuelto (2026-11-30).** El backend agregó
> `GET /session-instances/{id}/participants-status` (PR #138), owner/entrenador-only,
> con roster activo + `runner_session` por atleta y feedback resumido. El frontend
> reemplazó los fan-outs de `useTrainerSessionSummary` y `useTrainerSessionRuntime`
> por una sola query con polling de 6 s (`useSessionParticipantsStatus`), deriva el
> progreso de las filas de feedback y mantiene el WebSocket como actualización
> inmediata. La revisión detallada por atleta sigue usando
> `GET /session-instances/{id}/feedback?athlete_user_id=...`.

La pantalla en vivo del entrenador (`hooks/use-trainer-session-runtime.js`) arma el estado de cada
participante con una query independiente por miembro: feedback por corredor y `GET
/session-instances/{id}/runner?athlete_user_id=...` con `refetchInterval: 6000`. Con un roster
grande eso son N requests cada 6 s desde un solo teléfono (50 corredores = 50 req/6 s; 300 = 50
req/s), además de un GET por miembro al abrir la pantalla. El WebSocket ya avisa cambios de estado
en vivo, pero el bootstrap y el refresco de respaldo siguen siendo N+1.

**Pedido concreto:** un endpoint batch, owner/entrenador-only, por sesión — por ejemplo `GET
/session-instances/{id}/participants-status` — que devuelva para cada atleta del roster el
`runner_session.status`, timestamps de inicio/fin, progreso de series y, si se quiere evitar el
segundo fan-out, un resumen mínimo del feedback. Con eso el frontend reemplaza las N queries por
una sola y puede bajar la frecuencia del polling de respaldo. Mientras no exista, el frontend
mantiene las queries por miembro (correctas, pero no escalan) y el WS como fuente de actualización
en vivo.

## Gap 48 — las competencias no tenían nombre

> **Backend listo, sin desplegar.** `competition.name` (`varchar(60)`, opcional para las
> competencias viejas) en el alta, el listado y el detalle: rama `feature/competition-name`,
> PR #149 del backend. El alta del front lo pide siempre. Contra un backend sin ese cambio
> el campo se ignora y las competencias se muestran con el título armado ("Trayectoria de
> 1,20 km", "Entrenamientos realizados"), igual que las anteriores a este cambio.

## Gap 49 — RESUELTO: deuda de un equipo que deja de cobrar

Encontrado el 2026-12-30 con datos reales: con la cuota en 0, un corredor que debía meses
anteriores no tenía forma de pagarlos y tampoco podía salir del equipo.

**Decisión:** la deuda anterior se mantiene y se puede pagar; mientras la cuota esté en 0 no se
genera deuda nueva. El backend devuelve la `next_installment` de lo que se debía y no cuenta los
meses gratis (PR #151). "Mi cuota" solo dice que no hay nada que pagar cuando de verdad no hay
deuda.

## Gap 50 — RESUELTO: una sesión terminada se subía en decenas de pedidos

> **Backend listo, sin desplegar:** PR #154. Contra un backend sin este cambio la app recibe 404 y
> sube serie por serie, como antes.

`POST /session-instances/{id}/runner/record`: estado, series con sus recorridos y cierre, en un solo
pedido idempotente. Body: `start_date`, `status` (`finished` | `interrupted`), `report_source`,
`session_date`, `athlete_user_id?`, `competition_id?` y `sets[]` (`exercise_instance_id`,
`set_number` desde 1, `completion_status`, tiempos, `distance_meters`, `points[]` con `order`,
`latitude`, `longitude`, `recorded_at`). Hasta 300 series y 40.000 puntos. Responde
`{ runner_session, sets_created, sets_skipped, points_created, points_skipped }`.

Es para lo que ya terminó en el teléfono. Mientras una sesión presencial está en curso, cada serie
sigue subiendo al terminarla (`POST /workout-feedback`), porque el entrenador la mira en vivo.

## Gap 51 — RESUELTO: competencias propias, un pedido por equipo

> **Backend listo, sin desplegar:** PR #154. **Tiene que desplegarse antes que el front:** sin él,
> "Mis competencias" y la tarjeta del Inicio dan error.

`GET /users/{id}/competitions?status=`: las competencias en las que participa, de todos sus equipos.
Cada fila es la del listado de equipo más `team_name`. Solo las propias (403 si no).
