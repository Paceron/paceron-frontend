// Construcción PURA de los payloads de sync contra workout_feedback. Sin
// SQLite ni fetch a propósito — es lo único del pipeline de sync testeable
// con Jest.
export const COMPLETION_STATUS = {
  COMPLETED: 'completed',
  SKIPPED: 'skipped',
};

const toNumberOrNull = (value) => (value == null ? null : Number(value));

export function buildSetPayload({ set, run }) {
  const base = {
    team_id: toNumberOrNull(run.team_id),
    assigned_session_id: Number(run.session_instance_id),
    assigned_exercise_id: Number(set.exercise_instance_id),
    athlete_user_id: toNumberOrNull(run.athlete_user_id),
    report_source: run.report_source ?? 'corredor',
    session_date: run.session_date,
    // set.set_number es 0-indexado en el almacenamiento local (session-db.js,
    // "Serie N" en pantalla siempre le suma 1 al mostrarlo) -- el backend
    // espera 1-indexado, mismo criterio que ya usa buildManualSetPayload
    // (arma set_number a partir de un `i + 1`). Sin este +1, cualquier
    // sesión sincronizada por este camino (vivo o asíncrono) queda con
    // set_number=0,1,2... y la revisión, que busca 1,2,3..., nunca matchea
    // ninguna fila -- "Sin registro" para todo lo sincronizado (bug real,
    // 2026-09-30, confirmado con datos reales de workout_feedback).
    set_number: set.set_number + 1,
  };

  if (set.status === 'skipped') {
    return {
      ...base,
      completion_status: COMPLETION_STATUS.SKIPPED,
      started_at: null,
      ended_at: null,
      duration_ms: null,
      active_duration_ms: null,
      distance_meters: null,
    };
  }

  return {
    ...base,
    completion_status: COMPLETION_STATUS.COMPLETED,
    started_at: set.started_at ?? null,
    ended_at: set.ended_at ?? null,
    duration_ms: set.duration_ms ?? null,
    active_duration_ms: set.active_duration_ms ?? null,
    distance_meters: set.distance_meters ?? null,
  };
}

const toPoint = (point) => ({
  order: point.point_order,
  latitude: point.latitude,
  longitude: point.longitude,
  recorded_at: new Date(point.recorded_at_ms).toISOString(),
});

// El backend acepta hasta 5000 puntos por pedido y el GPS toma hasta dos por
// segundo: un fondo largo se pasa. Subirlos por partes es seguro, porque el
// backend ignora los que ya tiene.
export const MAX_POINTS_PER_REQUEST = 4000;

export function buildPointsPayloads({ run, set, points }) {
  const all = (points ?? []).map((point) => ({
    ...toPoint(point),
    session_instance_id: Number(run.session_instance_id),
    exercise_instance_id: Number(set.exercise_instance_id),
  }));
  const payloads = [];
  for (let i = 0; i < all.length; i += MAX_POINTS_PER_REQUEST) {
    payloads.push({ points: all.slice(i, i + MAX_POINTS_PER_REQUEST) });
  }
  return payloads;
}

// Topes del backend para la sesión entera (domains/runnersession/record.go).
const MAX_RECORD_SETS = 300;
const MAX_RECORD_POINTS = 40000;

const RECORD_STATUS = { completed: 'finished', cancelled: 'interrupted' };

// Una sesión ya terminada, con todas sus series y recorridos, para subir de una
// vez. `sets` trae cada serie con sus `points`. Devuelve null si no corresponde:
// la sesión sigue en curso, no hay series para subir o no entra en un pedido.
export function buildSessionRecordPayload({ run, sets }) {
  const status = RECORD_STATUS[run?.status];
  if (!status || !sets?.length || sets.length > MAX_RECORD_SETS) return null;
  if (sets.reduce((total, set) => total + (set.points?.length ?? 0), 0) > MAX_RECORD_POINTS) return null;
  const payload = {
    start_date: run.started_at ?? sets.find((set) => set.started_at)?.started_at ?? new Date().toISOString(),
    status,
    report_source: run.report_source ?? 'corredor',
    session_date: run.session_date,
    sets: sets.map((set) => {
      const { completion_status, started_at, ended_at, duration_ms, active_duration_ms, distance_meters, set_number } = buildSetPayload({ set, run });
      return {
        exercise_instance_id: Number(set.exercise_instance_id),
        set_number,
        completion_status,
        started_at,
        ended_at,
        duration_ms,
        active_duration_ms,
        distance_meters,
        points: (set.points ?? []).map(toPoint),
      };
    }),
  };
  if (run.athlete_user_id != null) payload.athlete_user_id = Number(run.athlete_user_id);
  if (run.competition_id != null) payload.competition_id = Number(run.competition_id);
  return payload;
}
