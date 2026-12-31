// Mock stateful en memoria de runner_session + feedback por sesión — mismo
// patrón que el resto de services/__mocks__. Replica las reglas de dominio
// que importan para la pantalla de revisión:
// - create idempotente: misma (session_instance_id, athlete_user_id) → 200 con
//   el estado actual, nunca duplica ni baja de finished a wip.
// - finish solo desde wip; ya finished → idempotente.
// - get sin fila → 404.
// - GET feedback de una sesión lee la lista compartida de workout-feedback
//   (ver __getMockFeedbacks) para que lo creado por el sync/aparezca acá.
import { __getMockFeedbacks, __getMockPoints, mockCreateWorkoutFeedback, mockCreateWorkoutFeedbackPoints } from './workoutFeedback-mock.js';
import { __getSessionAssignmentMeta } from './calendar-mock.js';
import { mockGetGroupUsers } from './groups-mock.js';

let nextRunnerSessionId = 1;
const runnerSessions = [];

export function __resetRunnerSessionMock() {
  runnerSessions.length = 0;
  nextRunnerSessionId = 1;
}

// Seed de un intento de competencia de ruta ya completado y sincronizado
// (athlete_user_id 101, Lucía Fernández, participante de la competición
// seed 7 de competitions-mock.js, session_instance_id 9000) -- pedido
// real 2026-10-21: poder verificar en web el camino 'synced' del detalle
// de intento (hasta ahora solo probable con el camino local/recién
// terminado, mobile-only). Vive FUERA de __resetRunnerSessionMock (que
// los tests existentes esperan que limpie a vacío) -- se agrega una sola
// vez acá, al cargar el módulo; cualquier test que llame al reset la
// borra igual que el resto del estado, sin romper nada.
runnerSessions.push({
  id: 9000,
  session_instance_id: 9000,
  athlete_user_id: 101,
  status: 'finished',
  start_date: '2026-10-18T14:02:00Z',
  end_date: '2026-10-18T14:03:47Z',
  competition_id: 7,
});
// Segundo intento de la MISMA atleta contra la MISMA competencia -- pedido
// real 2026-10-21 (Gap 36, intentos múltiples configurables): necesita
// existir un atleta con MÁS de un intento contra la misma competencia para
// poder probar pickBestAttempt/AttemptsListModal contra datos reales, no
// solo tests unitarios aislados. session_instance_id 9010, no 9001 -- el
// rango 9001+ lo usa nextSyntheticInstanceId de competitions-mock.js para
// instancias creadas EN RUNTIME (nueva competencia, o segundo+ intento real
// vía mockCreateCompetitionAttempt); un id fijo en el bloque "reservado para
// seeds" (9000 = seed 7 intento 1, 9100 = seed 8) evita cualquier colisión
// futura. Peor que el intento 9000 a propósito (ver el feedback/puntos
// correspondientes en workoutFeedback-mock.js) -- así pickBestAttempt tiene
// un ganador real y verificable, no dos intentos empatados por accidente.
runnerSessions.push({
  id: 9001,
  session_instance_id: 9010,
  athlete_user_id: 101,
  status: 'finished',
  start_date: '2026-10-19T09:00:00Z',
  end_date: '2026-10-19T09:03:05Z',
  competition_id: 7,
});
nextRunnerSessionId = 9002;

// Seed para pruebas deterministas de la pantalla de revisión.
export function __seedRunnerSession(dto) {
  const row = { id: nextRunnerSessionId++, status: 'wip', end_date: null, ...dto };
  runnerSessions.push(row);
  return row;
}

// Acceso cruzado para Gap 33 Spec 4b -- el progreso de una competencia
// type='metric' (ver services/__mocks__/competitions-mock.js#mockGetCompetition)
// necesita saber cuántos runner_session 'finished' quedaron asociados a esa
// competencia, por atleta -- único agregado que el mock replica de verdad
// (métrica sessions_count); el resto de las métricas quedan en 0, ver nota
// en competitions-mock.js. Solo cuenta 'finished' -- un 'wip'/'interrupted'
// con competition_id asociado todavía no es un entrenamiento completado.
export function __countFinishedRunnerSessionsByCompetition(competitionId, athleteUserId) {
  return runnerSessions.filter(
    (r) => r.competition_id === Number(competitionId) && r.athlete_user_id === Number(athleteUserId) && r.status === 'finished',
  ).length;
}

export function __listRunnerSessionsBySession(sessionInstanceId) {
  return runnerSessions.filter((r) => String(r.session_instance_id) === String(sessionInstanceId));
}

// Lista CRUDA (sin joins) de las filas de runner_session de UN atleta contra
// UNA competencia -- base de GET /competitions/{id}/attempts (Gap 36,
// intentos múltiples). A diferencia de __countFinishedRunnerSessionsByCompetition
// (que solo cuenta 'finished'), esto devuelve TODAS las filas sin filtrar por
// status -- el caller (competitions-mock.js) decide qué hacer con cada una.
export function __listRunnerSessionsByCompetitionAndAthlete(competitionId, athleteUserId) {
  return runnerSessions.filter(
    (r) => r.competition_id === Number(competitionId) && r.athlete_user_id === Number(athleteUserId),
  );
}

function findRow(sessionInstanceId, athleteUserId) {
  return runnerSessions.find(
    (r) => r.session_instance_id === Number(sessionInstanceId) && r.athlete_user_id === Number(athleteUserId),
  );
}

const toResponse = (row) => {
  const response = {
    id: row.id,
    session_instance_id: row.session_instance_id,
    athlete_user_id: row.athlete_user_id,
    status: row.status,
    start_date: row.start_date,
    end_date: row.end_date ?? null,
  };
  if (row.competition_id != null) response.competition_id = row.competition_id;
  return response;
};

export async function mockCreateRunnerSession(sessionInstanceId, body) {
  const athleteUserId = body.athlete_user_id ?? 0;
  const existing = findRow(sessionInstanceId, athleteUserId);
  if (existing) {
    return { message: 'el estado de sesión ya existía', data: toResponse(existing) };
  }
  const row = {
    id: nextRunnerSessionId++,
    session_instance_id: Number(sessionInstanceId),
    athlete_user_id: athleteUserId,
    status: 'wip',
    start_date: body.start_date,
    end_date: null,
    competition_id: body.competition_id ?? null,
  };
  runnerSessions.push(row);
  return { message: 'estado de sesión creado', data: toResponse(row) };
}

export async function mockFinishRunnerSession(sessionInstanceId, body) {
  const athleteUserId = body.athlete_user_id ?? 0;
  const row = findRow(sessionInstanceId, athleteUserId);
  if (!row) {
    const error = new Error('estado de sesión no encontrado');
    error.status = 404;
    error.data = { message: error.message };
    throw error;
  }
  if (row.status === 'wip' || row.status === 'interrupted') {
    row.status = 'finished';
    row.end_date = new Date().toISOString();
  }
  return { message: 'sesión marcada como completada', data: toResponse(row) };
}

// PATCH {status:'interrupted'} -- terminación temprana (Gap 19). Transiciones
// válidas: wip→interrupted, interrupted→interrupted (idempotente). Una sesión
// ya `finished` NUNCA puede volver a `interrupted` (400) -- mismo criterio que
// el backend real.
export async function mockInterruptRunnerSession(sessionInstanceId, body) {
  const athleteUserId = body.athlete_user_id ?? 0;
  const row = findRow(sessionInstanceId, athleteUserId);
  if (!row) {
    const error = new Error('estado de sesión no encontrado');
    error.status = 404;
    error.data = { message: error.message };
    throw error;
  }
  if (row.status === 'finished') {
    const error = new Error('no se puede interrumpir una sesión ya completada');
    error.status = 400;
    error.data = { message: error.message, code: 'invalid_transition' };
    throw error;
  }
  if (row.status === 'wip') {
    row.status = 'interrupted';
    row.end_date = new Date().toISOString();
  }
  return { message: 'sesión marcada como interrumpida', data: toResponse(row) };
}

export async function mockGetRunnerSession(sessionInstanceId, athleteUserId) {
  const row = findRow(sessionInstanceId, athleteUserId);
  if (!row) {
    const error = new Error('estado de sesión no encontrado');
    error.status = 404;
    error.data = { message: error.message };
    throw error;
  }
  return { data: toResponse(row) };
}

function findBySession(sessionInstanceId, athleteUserId) {
  return __getMockFeedbacks().filter(
    (f) =>
      f.assigned_session_id === Number(sessionInstanceId) && f.athlete_user_id === Number(athleteUserId),
  );
}

function toFeedbackResponse(f) {
  return {
    ...f,
    points_count: __getMockPoints(f.id).length,
  };
}

export async function mockGetSessionFeedback(sessionInstanceId, athleteUserId) {
  const rows = findBySession(sessionInstanceId, athleteUserId);
  return { data: rows.map(toFeedbackResponse) };
}

export async function mockGetSessionParticipantsStatus(sessionInstanceId) {
  const meta = await __getSessionAssignmentMeta(sessionInstanceId);
  if (!meta) {
    const error = new Error('instancia de sesión no encontrada');
    error.status = 404;
    throw error;
  }
  const groupUsers = await mockGetGroupUsers(meta.groupId);
  const rosterIds = [...new Set((groupUsers ?? []).map((u) => Number(u.user_id)))].sort((a, b) => a - b);
  const runnerByAthlete = new Map(
    __listRunnerSessionsBySession(sessionInstanceId).map((row) => [String(row.athlete_user_id), row]),
  );
  const feedback = __getMockFeedbacks()
    .filter((f) => String(f.assigned_session_id) === String(sessionInstanceId) && rosterIds.includes(Number(f.athlete_user_id)))
    .sort((a, b) => (
      Number(a.athlete_user_id) - Number(b.athlete_user_id)
      || Number(a.assigned_exercise_id) - Number(b.assigned_exercise_id)
      || Number(a.set_number) - Number(b.set_number)
      || Number(a.id) - Number(b.id)
    ))
    .map(toFeedbackResponse);

  return {
    data: {
      session_instance_id: Number(sessionInstanceId),
      team_id: meta.teamId != null ? Number(meta.teamId) : null,
      group_id: meta.groupId != null ? Number(meta.groupId) : null,
      participants: rosterIds.map((athleteUserId) => ({
        athlete_user_id: athleteUserId,
        runner_session: runnerByAthlete.get(String(athleteUserId)) ?? null,
      })),
      feedback,
    },
  };
}

export async function mockUpdateWorkoutFeedback(feedbackId, payload) {
  const feedback = __getMockFeedbacks().find((f) => f.id === Number(feedbackId));
  if (!feedback) {
    const error = new Error('Feedback not found');
    error.status = 404;
    error.data = { message: error.message };
    throw error;
  }
  Object.assign(feedback, payload, { updated_at: new Date().toISOString() });
  return { message: 'feedback actualizado', data: feedback };
}

// POST .../runner/record: crea el estado, guarda series y puntos y cierra, sin
// duplicar lo que ya estaba.
export async function mockRecordRunnerSession(sessionInstanceId, body) {
  const athleteUserId = body.athlete_user_id ?? 0;
  await mockCreateRunnerSession(sessionInstanceId, body);
  const totals = { sets_created: 0, sets_skipped: 0, points_created: 0, points_skipped: 0 };
  for (const { points, exercise_instance_id: exerciseId, ...set } of body.sets) {
    const key = { assigned_session_id: Number(sessionInstanceId), assigned_exercise_id: exerciseId, athlete_user_id: athleteUserId, set_number: set.set_number };
    let feedback = __getMockFeedbacks().find((f) => Object.entries(key).every(([field, value]) => f[field] === value));
    if (feedback) totals.sets_skipped += 1;
    else {
      feedback = (await mockCreateWorkoutFeedback({ ...set, ...key, report_source: body.report_source, session_date: body.session_date })).data;
      totals.sets_created += 1;
    }
    if (!points?.length) continue;
    const { data } = await mockCreateWorkoutFeedbackPoints(feedback.id, { points });
    totals.points_created += data.created;
    totals.points_skipped += data.skipped;
  }
  const close = body.status === 'finished' ? mockFinishRunnerSession : mockInterruptRunnerSession;
  const { data } = await close(sessionInstanceId, body);
  return { message: 'sesión registrada', data: { runner_session: data, ...totals } };
}
