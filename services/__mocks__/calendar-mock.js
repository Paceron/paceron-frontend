// Mock stateful en memoria — mismo patrón que sessions-mock.js. Arranca
// vacío (tabla dispersa del backend real: sin fila = día vacío). Para
// simular la instanciación real (docs/BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md
// §3.1bis) importa mockGetSession de sessions-mock.js — al guardar
// kind='training' con session_id, "instancia" copiando nombre/descripción
// de esa sesión del catálogo mock. Si session_id viene omitido (Gap 7,
// resuelto) y ya hay una instancia, se conserva tal cual, sin reinstanciar
// — mismo criterio que ya aplicaba a kind='cancelled'. Los ejercicios de
// la instancia usan un nombre sintético (Ejercicio <id>) en vez de
// resolver contra exercises-mock.js — simplificación aceptable para un
// mock. session_id/exercise_id (origen de catálogo, Gap 7) sí se guardan
// reales, para poder probar sourceSessionId/sourceExerciseId localmente.
//
// Storage N-por-fecha (change multi-assignment-per-day, Tarea 11,
// 2026-11-21): un grupo puede tener varias asignaciones con la misma
// `date`, direccionadas por `id` propio -- ya no hay a lo sumo una fila
// por `(group_id, date)`. `mockCalendarAssignments` es un array plano de
// filas (mismo espíritu que una tabla SQL sin índice compuesto único);
// `assignmentsFor`/`nextPositionFor` resuelven las dos preguntas que antes
// resolvía `keyFor` solo. `rest` SALIÓ del enum (§7.3 de la spec): un día
// sin contenido ya no se escribe como fila, así que ningún valor `kind`
// puede ser `'rest'` acá -- el concepto sobrevive solo en el form del
// plan (slot sin actividades), fuera de este mock.
import { mockGetSession } from './sessions-mock.js';
import { mockGetTrainingPlan } from './training-plans-mock.js';
import { addDaysISO } from '../../utils/build-stamp-draft.js';
import { __getAllMockTeams, __getTeam5DefaultGroupId, __getTeam4DefaultGroupId } from './teams-mock.js';
import { mockListGroups, mockGetGroupUsers, mockGetGroup } from './groups-mock.js';

let mockCalendarAssignments = [];
let nextId = 1;
let nextInstanceId = 1000;

function assignmentsFor(groupId, date) {
  return mockCalendarAssignments.filter((a) => String(a.group_id) === String(groupId) && a.date === date);
}

// position = max(position) + 1 dentro de (group_id, date) -- §7.4 de la
// spec. Reemplaza el `position: existing?.position ?? 1` hardcodeado que
// dejó la Tarea 5 (inofensivo mientras el storage era uno-por-fecha,
// colisionaba siempre en 1 apenas hubiera una segunda asignación real).
function nextPositionFor(groupId, date) {
  const existing = assignmentsFor(groupId, date);
  if (existing.length === 0) return 1;
  return Math.max(...existing.map((a) => a.position)) + 1;
}

function findById(assignmentId) {
  const id = Number(assignmentId);
  return mockCalendarAssignments.find((a) => a.id === id) ?? null;
}

// Colisión presencial INTRA-grupo (Tarea 15, mismas 5 reglas que el
// backend real de la Tarea 14 — cmd/api/domains/calendar/presencial_conflict.go):
// 1) intervalo medio abierto [from, to) -- bordes que se tocan NO colisionan,
//    contención SÍ (misma regla que utils/assignment-overlap.js, pero acá se
//    compara contra el shape snake_case crudo del mock, no el modelo camelCase).
// 2) una fila `cancelled` nunca participa, de ningún lado.
// 3) una asignación async (sin is_presencial) nunca colisiona, aunque tenga
//    horario cargado (el horario desacoplado de la Tarea 13 es solo
//    informativo para una no-presencial).
// 4) la clave es `is_presencial`, NUNCA `kind` -- una `other` presencial
//    colisiona con una `training` presencial.
// 5) un update se excluye a sí mismo por `id` (parámetro `excludeId`).
//
// A propósito solo intra-grupo (mismo group_id, misma date) -- el Gap 9
// cross-grupo/cross-equipo sigue sin simularse (ver nota más abajo en
// mockBulkAssignDays), no hace falta modelar owner_id para este caso.
export function findPresencialConflicts(groupId, date, { timeFrom, timeTo, excludeId = null } = {}) {
  if (!timeFrom || !timeTo) return [];
  const others = assignmentsFor(groupId, date).filter((a) => {
    if (excludeId != null && a.id === Number(excludeId)) return false;
    if (a.kind === 'cancelled') return false;
    if (!a.is_presencial) return false;
    if (!a.time_from || !a.time_to) return false;
    return timeFrom < a.time_to && a.time_from < timeTo;
  });
  return others;
}

// Arma el shape { group_id, group_name, team_id, team_name, date,
// presencial_time_from, presencial_time_to } por cada fila en conflicto --
// idéntico al DTO real (PresencialConflict de la Tarea 14), para que
// services/calendar.js#createAssignment/updateAssignment (Tarea 15) lo
// consuma igual sea mock o backend real.
async function buildConflictPayload(groupId, date, conflicts) {
  const group = await mockGetGroup(groupId);
  const team = __getAllMockTeams().find((t) => String(t.id) === String(group.team_id));
  return conflicts.map((c) => ({
    group_id: Number(groupId),
    group_name: group.name,
    team_id: team?.id ?? null,
    team_name: team?.name ?? '',
    date,
    presencial_time_from: c.time_from,
    presencial_time_to: c.time_to,
  }));
}

async function throwPresencialConflict(groupId, date, conflicts) {
  const error = new Error('La asignación se superpone con otra presencial del mismo grupo.');
  error.status = 409;
  error.data = { message: error.message, conflicts: await buildConflictPayload(groupId, date, conflicts) };
  throw error;
}

async function instantiateSession(sessionId) {
  const catalogSession = await mockGetSession(sessionId);
  return {
    id: nextInstanceId++,
    name: catalogSession.name,
    description: catalogSession.description ?? null,
    session_id: catalogSession.id,
    exercises: catalogSession.exercises.map((e) => ({
      id: e.exercise_id,
      name: `Ejercicio ${e.exercise_id}`,
      role: e.role,
      repeat_count: e.repeat_count ?? 1,
      rest_minutes: e.rest_minutes ?? 0,
      exercise_id: e.exercise_id,
    })),
  };
}

// Arma una fila nueva a partir de un payload de creación -- sin `existing`
// (eso es exclusivo de mockUpdateAssignment, que parte de una fila real y
// solo reemplaza lo que el PUT manda). `position` siempre `nextPositionFor`
// -- un create siempre agrega, nunca pisa un lugar existente.
async function buildNewAssignment(groupId, date, payload) {
  const now = new Date().toISOString();
  let sessionInstance = null;
  if (payload.kind === 'training' && payload.session_id != null) {
    sessionInstance = await instantiateSession(payload.session_id);
  }
  return {
    id: nextId++,
    group_id: Number(groupId),
    date,
    kind: payload.kind,
    other_name: payload.other_name ?? null,
    session_instance: sessionInstance,
    cancelled_reason: payload.cancelled_reason ?? null,
    is_presencial: payload.is_presencial ?? false,
    time_from: payload.time_from ?? null,
    time_to: payload.time_to ?? null,
    location: payload.location ?? null,
    position: nextPositionFor(groupId, date),
    source_plan_id: payload.source_plan_id ?? null,
    created_at: now,
    updated_at: now,
  };
}

// Aplica un PUT sobre una fila EXISTENTE -- a diferencia de un create, un
// `kind: 'training'` sin `session_id` conserva la instancia actual en vez
// de no tener ninguna (Gap 7); `cancelled` sin `session_id` también la
// conserva (nunca se reinstancia una cancelación).
async function applyUpdate(existing, payload) {
  const now = new Date().toISOString();
  let sessionInstance = existing.session_instance;
  if (payload.kind === 'training') {
    sessionInstance = payload.session_id != null
      ? await instantiateSession(payload.session_id)
      : (existing.session_instance ?? null);
  } else if (payload.kind !== 'cancelled') {
    sessionInstance = null;
  }

  Object.assign(existing, {
    kind: payload.kind,
    other_name: payload.other_name ?? null,
    session_instance: sessionInstance,
    cancelled_reason: payload.cancelled_reason ?? null,
    is_presencial: payload.is_presencial ?? false,
    time_from: payload.time_from ?? null,
    time_to: payload.time_to ?? null,
    location: payload.location ?? null,
    updated_at: now,
  });
  return existing;
}

// Seed síncrono (mismo motivo que __seedGroup/__seedDefaultGroup en
// groups-mock.js: self-seed de módulo sin await de nivel superior) --
// arma el `session_instance` a mano en vez de pasar por
// instantiateSession/mockGetSession (async) -- sin vínculo a un
// session_id real del catálogo a propósito, no hace falta para este
// fixture.
function __seedTrainingAssignment(groupId, date, { position = 1, name = 'Corrida', isPresencial = false, timeFrom = null, timeTo = null, location = null } = {}) {
  const now = new Date().toISOString();
  const instanceId = nextInstanceId++;
  const assignment = {
    id: nextId++,
    group_id: Number(groupId),
    date,
    kind: 'training',
    other_name: null,
    session_instance: {
      id: instanceId,
      name,
      description: null,
      session_id: null,
      exercises: [{ id: instanceId * 10, name, role: 'main', repeat_count: 1, rest_minutes: 0, exercise_id: null }],
    },
    cancelled_reason: null,
    is_presencial: isPresencial,
    time_from: timeFrom,
    time_to: timeTo,
    location,
    position,
    source_plan_id: null,
    created_at: now,
    updated_at: now,
  };
  mockCalendarAssignments.push(assignment);
  return assignment;
}

function __seedCancelledAssignment(groupId, date, { position = 1, reason = 'Lluvia' } = {}) {
  const now = new Date().toISOString();
  const assignment = {
    id: nextId++,
    group_id: Number(groupId),
    date,
    kind: 'cancelled',
    other_name: null,
    session_instance: null,
    cancelled_reason: reason,
    is_presencial: false,
    time_from: null,
    time_to: null,
    location: null,
    position,
    source_plan_id: null,
    created_at: now,
    updated_at: now,
  };
  mockCalendarAssignments.push(assignment);
  return assignment;
}

// Días de calendario reales para el grupo general de team 5 ("Atletas del
// Río") -- sin esto demo@paceron.com (corredor ahí) no tenía NINGÚN
// entrenamiento programado para poder loguear (Play/ingreso manual) y
// ejercitar el wiring de competition_id de Spec 4b (pedido real,
// 2026-10-16). Relativo a "hoy" (no fechas de calendario fijas) para que
// el fixture no quede obsoleto -- mismo motivo que las ventanas de
// competencias 4/5/6 en competitions-mock.js, pensadas para calzar con
// estos mismos días:
// - hoy: cae dentro de las ventanas de las competencias 4 Y 5 (desempate,
//   gana la 5 por terminar antes). Ahora con TRES asignaciones (Tarea 11,
//   caso nuevo de multi-assignment-per-day, §10.3 de la spec): una sin
//   horario (untimed, va en la tira de arriba de la grilla del día) y dos
//   presenciales QUE NO SE SUPERPONEN (una colisión presencial intra-grupo
//   es un estado que el backend rechaza -- Tarea 14 -- así que sembrar dos
//   que se pisan sería sembrar algo imposible, Ruling A del brief de esta
//   tarea).
// - hoy+7: fuera de las 3 ventanas (4 termina hoy+5, 6 arranca hoy+10) --
//   para probar que una fecha fuera de rango NO asocia competition_id.
//   Ahora con una asignación CANCELADA, para ver ese caso en el preview.
// - hoy+15: dentro de la ventana de la competencia 6 (futura, no cubre
//   "hoy").
function seedTeam5CalendarDays() {
  const groupId = __getTeam5DefaultGroupId();
  if (!groupId) return;
  const todayIso = new Date().toISOString().slice(0, 10);

  // Hoy: 3 asignaciones -- sin horario, y dos presenciales en bloques
  // horarios distintos (07:00-08:00 y 18:00-19:00) que no se tocan.
  __seedTrainingAssignment(groupId, todayIso, { position: 1, name: 'Elongación y movilidad' });
  __seedTrainingAssignment(groupId, todayIso, {
    position: 2, name: 'Fondo suave matutino', isPresencial: true, timeFrom: '07:00', timeTo: '08:00',
    location: { lat: -34.6037, lng: -58.3816, label: 'Plaza principal' },
  });
  __seedTrainingAssignment(groupId, todayIso, {
    position: 3, name: 'Series de velocidad', isPresencial: true, timeFrom: '18:00', timeTo: '19:00',
    location: { lat: -34.6083, lng: -58.3712, label: 'Pista del club' },
  });

  // Hoy+7: una asignación cancelada.
  __seedCancelledAssignment(groupId, addDaysISO(todayIso, 7), { position: 1, reason: 'Lluvia' });

  // Hoy+15: entrenamiento simple, sin horario -- caso de siempre, sigue
  // sirviendo para probar que una fecha futura fuera de las ventanas 4/5
  // SÍ asocia competition_id (la 6).
  __seedTrainingAssignment(groupId, addDaysISO(todayIso, 15), { position: 1 });
}
seedTeam5CalendarDays();

// Equivalente al seed de arriba, pero en un equipo con owner_id 1 (Tarea
// 11, corrección tras code review 2026-11-24): el seed de team 5 solo era
// visible desde el calendario agregado del CORREDOR -- team 5 tiene
// owner_id 99, y demo (user_id 1) es ahí un simple role_in_team:
// 'corredor'. group-calendar-day-screen.jsx (la pantalla gateada a
// entrenador, dueña del editor -- la razón de ser de todo este cambio) no
// tenía NINGÚN día con más de una asignación para abrir. Team 4 ("Runners
// Mendoza") ya es owner_id 1 y ya tiene roster/grupos sembrados -- no hace
// falta un equipo nuevo, alcanza con su grupo general.
//
// Mismas fechas relativas que team 5 (hoy / hoy+7) -- son grupos distintos,
// así que no hay colisión posible entre los dos seeds; se eligió el mismo
// desfasaje para que el caso sea reconocible de un vistazo al compararlos.
// - hoy: 3 asignaciones, mismo patrón que team 5 -- una sin horario (va en
//   la tira de arriba de la grilla del día) y dos presenciales en bloques
//   horarios que NO se superponen (07:00-08:00 y 18:00-19:00): el backend
//   rechaza dos presenciales que se pisan dentro de un mismo grupo (Tarea
//   14), así que sembrar un par superpuesto sería sembrar un estado
//   imposible.
// - hoy+7: una asignación cancelada, con motivo.
function seedTeam4CalendarDays() {
  const groupId = __getTeam4DefaultGroupId();
  if (!groupId) return;
  const todayIso = new Date().toISOString().slice(0, 10);

  __seedTrainingAssignment(groupId, todayIso, { position: 1, name: 'Elongación y movilidad' });
  __seedTrainingAssignment(groupId, todayIso, {
    position: 2, name: 'Fondo suave matutino', isPresencial: true, timeFrom: '07:00', timeTo: '08:00',
    location: { lat: -32.8908, lng: -68.8272, label: 'Parque General San Martín' },
  });
  __seedTrainingAssignment(groupId, todayIso, {
    position: 3, name: 'Series de velocidad', isPresencial: true, timeFrom: '18:00', timeTo: '19:00',
    location: { lat: -32.8833, lng: -68.8167, label: 'Pista municipal' },
  });

  __seedCancelledAssignment(groupId, addDaysISO(todayIso, 7), { position: 1, reason: 'Lluvia' });
}
seedTeam4CalendarDays();

export async function mockGetGroupCalendar(groupId, from, to) {
  return mockCalendarAssignments.filter(
    (a) => String(a.group_id) === String(groupId) && a.date >= from && a.date <= to,
  );
}

// POST /groups/{id}/calendar -- siempre AGREGA (nunca pisa): position es
// `nextPositionFor`, nunca reusa el id/position de una fila existente en
// esa fecha.
export async function mockCreateAssignment(groupId, payload) {
  if (payload.is_presencial) {
    const conflicts = findPresencialConflicts(groupId, payload.date, { timeFrom: payload.time_from, timeTo: payload.time_to });
    if (conflicts.length > 0) await throwPresencialConflict(groupId, payload.date, conflicts);
  }
  const assignment = await buildNewAssignment(groupId, payload.date, payload);
  mockCalendarAssignments.push(assignment);
  return assignment;
}

// PUT /groups/{id}/calendar/assignments/{assignmentId} -- edita UNA fila
// por id. El backend real ignora `date` del body (mover de fecha no está
// soportado, §8.2) -- el mock ni siquiera lo mira.
export async function mockUpdateAssignment(groupId, assignmentId, payload) {
  const existing = findById(assignmentId);
  if (!existing || String(existing.group_id) !== String(groupId)) {
    const error = new Error('asignación no encontrada');
    error.status = 404;
    throw error;
  }
  if (payload.is_presencial) {
    const conflicts = findPresencialConflicts(groupId, existing.date, { timeFrom: payload.time_from, timeTo: payload.time_to, excludeId: existing.id });
    if (conflicts.length > 0) await throwPresencialConflict(groupId, existing.date, conflicts);
  }
  return await applyUpdate(existing, payload);
}

// DELETE /groups/{id}/calendar/assignments/{assignmentId} -- borra UNA
// fila por id, deja las demás de esa fecha intactas.
export async function mockDeleteAssignment(groupId, assignmentId) {
  const existing = findById(assignmentId);
  if (!existing || String(existing.group_id) !== String(groupId)) return null;
  mockCalendarAssignments = mockCalendarAssignments.filter((a) => a.id !== existing.id);
  return null;
}

// DELETE /groups/{id}/calendar/{date} -- vacía TODAS las asignaciones de
// esa fecha, haya una o varias.
export async function mockClearCalendarDay(groupId, date) {
  mockCalendarAssignments = mockCalendarAssignments.filter(
    (a) => !(String(a.group_id) === String(groupId) && a.date === date),
  );
  return null;
}

// GET /session-instances/:id standalone (Gap 14) -- bug real 2026-10-29,
// mismo patrón ya encontrado y arreglado 2026-10-21 en
// getWorkoutFeedbackPoints (ver services/runnerSession.js): services/
// sessionInstances.js#getSessionInstance no tenía rama de mocks, pegaba
// siempre contra el backend real y 401eaba con el token mock, lo que
// disparaba el interceptor de 401/refresh de services/api.js y terminaba
// deslogueando -- encontrado al verificar session-review-screen.jsx (F5 /
// entrada directa por URL, único caso real donde el slot no trae
// sessionInstance embebido y la pantalla necesita este fetch). No hay una
// tabla separada de "instancias" en este mock -- cada session_instance
// vive embebida dentro de una asignación de calendario, así que se busca
// por id entre todas las asignaciones conocidas.
export async function mockGetSessionInstance(sessionInstanceId) {
  const id = Number(sessionInstanceId);
  const assignment = mockCalendarAssignments.find((a) => a.session_instance?.id === id);
  if (!assignment) {
    const error = new Error('instancia de sesión no encontrada');
    error.status = 404;
    throw error;
  }
  return assignment.session_instance;
}

export async function __getSessionAssignmentMeta(sessionInstanceId) {
  const id = Number(sessionInstanceId);
  const assignment = mockCalendarAssignments.find((a) => a.session_instance?.id === id);
  if (!assignment) return null;
  const group = await mockGetGroup(assignment.group_id);
  return {
    sessionInstanceId: String(id),
    groupId: String(assignment.group_id),
    teamId: group?.team_id != null ? String(group.team_id) : null,
  };
}

// POST /groups/{id}/calendar/stamp -- estampa un plan a partir de una
// fecha de inicio. El rango de fechas sale de `day_count` (autoritativo,
// §8.6 -- NUNCA de `days.length`: un plan de N días con el último slot
// vacío sigue siendo N fechas). Cada `sequence_no` es ahora un slot de N
// actividades (Tarea 12) -- un slot vacío u omitido (`activities: []` o
// sin fila, equivalentes) NO crea ninguna asignación; un slot con varias
// actividades crea UNA asignación por actividad en esa fecha, cada una
// con su propio `position`. El conflicto por `force` mira si la fecha YA
// TIENE alguna asignación, sin importar cuántas.
export async function mockStampPlan(groupId, { plan_id, start_date, force, exclude_dates }) {
  const plan = await mockGetTrainingPlan(plan_id);
  const dayCount = plan.day_count ?? plan.days.length;
  const slotsBySequence = new Map(plan.days.map((d) => [d.sequence_no, d]));
  const dates = Array.from({ length: dayCount }, (_, i) => addDaysISO(start_date, i));
  const excluded = new Set(exclude_dates ?? []);

  const activitiesFor = (sequenceNo) => slotsBySequence.get(sequenceNo)?.activities ?? [];

  const conflicts = dates.filter((date, i) => !excluded.has(date) && activitiesFor(i + 1).length > 0 && assignmentsFor(groupId, date).length > 0);
  if (conflicts.length > 0 && !force) {
    return { conflict: true, dates: conflicts };
  }

  const created = [];
  for (let i = 0; i < dayCount; i++) {
    const date = dates[i];
    if (excluded.has(date)) continue;
    const activities = activitiesFor(i + 1);
    if (activities.length === 0) continue; // slot vacío/omitido -- día de descanso, no crea fila (§7.3)
    if (force) await mockClearCalendarDay(groupId, date);
    for (const activity of activities) {
      const presencial = Boolean(activity.default_presencial);
      const payload = {
        kind: activity.kind,
        other_name: activity.other_name,
        session_id: activity.kind === 'training' ? activity.session_id : undefined,
        is_presencial: presencial,
        time_from: presencial ? activity.default_time_from : null,
        time_to: presencial ? activity.default_time_to : null,
        location: presencial ? activity.default_location : null,
        source_plan_id: Number(plan_id),
      };
      const savedAssignment = await mockCreateAssignment(groupId, { ...payload, date });
      created.push(savedAssignment);
    }
  }
  return { conflict: false, days: created, sameTeamWarnings: [] };
}

// Mock no simula colisión presencial cross-grupo (Gap 9) — requeriría
// modelar equipos/owner_id acá, sin valor real para un mock local.
// sameTeamWarnings queda siempre vacío, mismo shape que el service real.
// Bulk SIEMPRE agrega (§8.3) -- nunca vacía lo que ya había en esa fecha
// antes de agregar.
export async function mockBulkAssignDays(groupId, { dates, ...payload }) {
  const results = [];
  for (const date of dates) {
    results.push(await mockCreateAssignment(groupId, { ...payload, date }));
  }
  return { days: results, sameTeamWarnings: [] };
}

export async function mockBulkClearDays(groupId, dates) {
  for (const date of dates) {
    await mockClearCalendarDay(groupId, date);
  }
  return null;
}

export async function mockShiftCalendar(groupId, { from_date, days }) {
  // Corrimiento hacia adelante de TODO lo que sigue desde from_date — no
  // puede chocar contra ningún día existente (todo lo que hay >= from_date
  // se mueve junto, en el mismo orden relativo), mismo motivo por el que
  // el backend documenta el 409 como defensivo ("no debería pasar corriendo
  // hacia adelante, pero se valida igual"). El mock no simula ese caso
  // imposible — siempre resuelve el corrimiento. Mueve TODAS las filas de
  // cada fecha afectada (N por fecha), no solo una.
  const affected = mockCalendarAssignments
    .filter((a) => String(a.group_id) === String(groupId) && a.date >= from_date)
    .sort((a, b) => (a.date < b.date ? 1 : -1)); // desc — mover de atrás hacia adelante evita pisarse a sí mismo

  const shifted = [];
  for (const assignment of affected) {
    assignment.date = addDaysISO(assignment.date, days);
    assignment.updated_at = new Date().toISOString();
    shifted.push(assignment);
  }
  return { conflict: false, days: shifted, sameTeamWarnings: [] };
}

async function groupsAdministeredBy(userId) {
  const teams = __getAllMockTeams().filter((t) => String(t.owner_id) === String(userId));
  const result = [];
  for (const team of teams) {
    const groups = await mockListGroups(team.id);
    for (const group of groups) result.push({ group, team });
  }
  return result;
}

async function groupsWhereMember(userId) {
  const teams = __getAllMockTeams();
  const result = [];
  for (const team of teams) {
    const groups = await mockListGroups(team.id);
    for (const group of groups) {
      const members = await mockGetGroupUsers(group.id);
      if (members.some((m) => String(m.user_id) === String(userId))) result.push({ group, team });
    }
  }
  return result;
}

// administered-calendar (Gap 11) — no simula presencial_collision (mismo
// criterio que same_team_warnings en los mocks de escritura: requeriría
// modelar el algoritmo de colisión acá, sin valor real para un mock local).
export async function mockGetAdministeredCalendar(userId, from, to) {
  const administered = await groupsAdministeredBy(userId);
  const results = [];
  for (const { group, team } of administered) {
    const days = await mockGetGroupCalendar(group.id, from, to);
    for (const day of days) results.push({ ...day, group_name: group.name, team_id: team.id, team_name: team.name });
  }
  return results;
}

export async function mockGetMemberCalendar(userId, from, to) {
  const memberships = await groupsWhereMember(userId);
  const results = [];
  for (const { group, team } of memberships) {
    const days = await mockGetGroupCalendar(group.id, from, to);
    for (const day of days) results.push({ ...day, group_name: group.name, team_id: team.id, team_name: team.name });
  }
  return results;
}

export function __resetMockCalendar() {
  mockCalendarAssignments = [];
  nextId = 1;
  nextInstanceId = 1000;
  seedTeam5CalendarDays();
  seedTeam4CalendarDays();
}
