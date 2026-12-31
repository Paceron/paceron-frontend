import {
  getGpsPoints,
  getRun,
  getRunsPendingSync,
  getSetsForSync,
  initSessionDb,
  markRunnerSessionCreated,
  markRunnerSessionFinished,
  markSetSynced,
  pruneSyncedRuns,
} from './session-db.js';
import { createWorkoutFeedback, createWorkoutFeedbackPoints } from './workoutFeedback.js';
import { createRunnerSession, finishRunnerSession, getSessionFeedback, interruptRunnerSession, recordRunnerSession } from './runnerSession.js';
import { toSessionFeedbackListModel } from './normalizers.js';
import { buildPointsPayloads, buildSessionRecordPayload, buildSetPayload } from '../utils/session-sync-payload.js';
import { findFeedbackIdForSet } from '../utils/session-sync-feedback.js';

// Orquestador de sync: popular el backend con los sets de un run ya
// registrados. Una sesión terminada sube entera (syncWholeSession). Mientras está
// en curso, cada set es un POST /workout-feedback; si el set tiene
// distancia y puntos, después se suben los puntos con el POST
// /workout-feedback/:id/points del feedback recién creado.
//
// Idempotencia: el índice único unique_feedback_per_set del backend hace que
// reintentar un set ya creado devuelva 409 — se interpreta como "ya existía",
// se marca `synced` y se continúa. Ante error de red/5xx se corta el loop y el
// set fallido queda sin `synced` para que el caller ofrezca reintentarlo.
//
// Estado runner_session (spec session-registration-review): el upsert idempotente
// del create corre ANTES del primer POST feedback (un Play offline pierde el
// fire-and-forget del pre-start; acá se recupera), y el PATCH finished solo
// cuando el run quedó `completed` (cancelar NO completa la sesión). Cada paso
// se marca en la fila local para no reintentar lo ya logrado.
async function syncPointsIfNeeded({ feedbackId, run, set }) {
  if (feedbackId == null || set.status !== 'finished' || set.distance_meters == null) return;
  const points = await getGpsPoints(set.id);
  for (const payload of buildPointsPayloads({ run, set, points })) {
    await createWorkoutFeedbackPoints(feedbackId, payload);
  }
}

// Sesión terminada en el teléfono: todo lo que falte sube en un solo pedido, que
// el servidor guarda entero o no guarda. Durante una presencial no aplica, porque
// el run sigue en curso y cada serie sube al terminarla para que el entrenador la
// vea. Devuelve null cuando hay que ir por el camino serie por serie.
async function syncWholeSession(run) {
  if (run.status === 'in_progress') return null;
  const sets = await getSetsForSync(run.id);
  for (const set of sets) {
    set.points = set.status === 'finished' && set.distance_meters != null ? await getGpsPoints(set.id) : [];
  }
  const payload = buildSessionRecordPayload({ run, sets });
  if (!payload) return null;
  try {
    const response = await recordRunnerSession(run.session_instance_id, payload);
    await markRunnerSessionCreated(run.id);
    for (const set of sets) await markSetSynced(set.id);
    await markRunnerSessionFinished(run.id);
    const conflicts = response?.data?.sets_skipped ?? 0;
    return { synced: sets.length - conflicts, conflicts, errors: [] };
  } catch (error) {
    // El servidor rechazó algo de la sesión (o todavía no tiene este pedido): serie
    // por serie se salva todo lo que sí es válido. Sin conexión o con el servidor
    // caído no tiene sentido insistir ahora.
    if (error.status >= 400 && error.status < 500 && ![401, 429].includes(error.status)) return null;
    return { synced: 0, conflicts: 0, errors: [{ error, step: 'record_session' }] };
  }
}

export async function syncRun(runId) {
  const run = await getRun(runId);
  if (!run) return { synced: 0, conflicts: 0, errors: [] };
  const whole = await syncWholeSession(run);
  if (whole) return whole;
  const result = { synced: 0, conflicts: 0, errors: [] };

  if (!run.runner_session_created) {
    try {
      // `competitionId` -- bug real reportado 2026-10-25: faltaba acá, así
      // que ningún intento de competencia de ruta quedaba tageado con su
      // competition_id en el runner_session real. Sin el tag, GET
      // /competitions/{id}/attempts (Gap 36, usado por competitions-tab.jsx
      // para el cupo restante y por AttemptsListModal) nunca encontraba el
      // intento recién corrido -- se podía volver a jugar la misma
      // trayectoria indefinidamente. `run.competition_id` viene de
      // session-db.js (columna sumada en la misma fecha), seteada por
      // route-attempt-live-screen.jsx al crear el run local.
      await createRunnerSession(run.session_instance_id, {
        startDate: run.started_at ?? undefined,
        athleteUserId: run.athlete_user_id ?? undefined,
        competitionId: run.competition_id ?? undefined,
      });
      await markRunnerSessionCreated(runId);
    } catch (error) {
      result.errors.push({ error, step: 'create_runner_session' });
      return result;
    }
  }

  const sets = await getSetsForSync(runId);

  for (const set of sets) {
    try {
      const response = await createWorkoutFeedback(buildSetPayload({ set, run }));
      const feedbackId = response?.data?.id;
      await syncPointsIfNeeded({ feedbackId, run, set });
      await markSetSynced(set.id);
      result.synced += 1;
    } catch (error) {
      if (error.status === 409) {
        try {
          const res = await getSessionFeedback(run.session_instance_id, run.athlete_user_id ?? undefined);
          const groups = toSessionFeedbackListModel(res?.data ?? []);
          const feedbackId = findFeedbackIdForSet(groups, set.exercise_instance_id, set.set_number + 1);
          if (!feedbackId) {
            result.errors.push({ set, error, step: 'resolve_feedback_409' });
            return result;
          }
          await syncPointsIfNeeded({ feedbackId, run, set });
          await markSetSynced(set.id);
          result.conflicts += 1;
          continue;
        } catch (resolveError) {
          result.errors.push({ set, error: resolveError, step: 'resolve_feedback_409' });
          return result;
        }
      }
      result.errors.push({ set, error });
      return result;
    }
  }

  // Gap 19: cancelar (status local 'cancelled') es una terminación TEMPRANA,
  // no "deshacer" -- se refleja remoto como 'interrupted', nunca dejando el
  // runner_session en 'wip' para siempre (eso hacía que el run quedara
  // rejugable desde cero, y que el entrenador no pudiera distinguir "no
  // arrancó" de "arrancó y lo cortó a mitad de camino").
  if (run.status === 'completed' && !run.runner_session_finished) {
    try {
      await finishRunnerSession(run.session_instance_id, {
        athleteUserId: run.athlete_user_id ?? undefined,
      });
      await markRunnerSessionFinished(runId);
    } catch (error) {
      if (error.status !== 409) {
        result.errors.push({ error, step: 'finish_runner_session' });
      }
    }
  } else if (run.status === 'cancelled' && !run.runner_session_finished) {
    try {
      await interruptRunnerSession(run.session_instance_id, {
        athleteUserId: run.athlete_user_id ?? undefined,
      });
      await markRunnerSessionFinished(runId);
    } catch (error) {
      if (error.status !== 409) {
        result.errors.push({ error, step: 'interrupt_runner_session' });
      }
    }
  }

  return result;
}

// Barrido de resiliencia: hasta ahora syncRun solo se disparaba por eventos
// puntuales (cada transición de serie en vivo, el modal de fin de sesión) --
// si el dispositivo estuvo sin señal toda la sesión y el usuario salió de
// ese modal sin reintentar, nada volvía a intentar subir lo que quedó local
// para siempre. Esto cubre ese hueco sin tocar syncRun (ya es idempotente y
// resumible por set, se banca que lo llamen de más): recorre TODOS los runs
// locales que todavía le deben algo al backend (de cualquier sesión, no solo
// la que el usuario tiene abierta ahora) y reintenta cada uno.
//
// Llamado desde providers/app-providers.jsx en cada foreground de la app --
// evento-driven (recupera señal = vuelve a foreground, de 99% de los casos
// reales), no un polling con intervalo fijo.
export async function syncPendingRuns(userId = null) {
  if (userId == null) return;
  try {
    await initSessionDb();
    const pending = await getRunsPendingSync(userId);
    for (const run of pending) {
      await syncRun(run.id);
    }
    await pruneSyncedRuns();
  } catch {
    // Sin red, o SQLite todavía no disponible -- se reintenta en el próximo
    // foreground, nada que mostrarle al usuario por un barrido silencioso.
  }
}