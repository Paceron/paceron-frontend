import { pad2 } from './calendar-month-range.js';

// Ventana fija — mejora futura (no MVP): sin límite real, paginando hacia
// adelante si no alcanzan 5 resultados. Ver
// docs/superpowers/specs/2026-09-25-upcoming-trainings-grid-design.md.
const UPCOMING_WINDOW_DAYS = 90;

function toISODate(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function upcomingTrainingsRange(now = new Date()) {
  const to = new Date(now.getFullYear(), now.getMonth(), now.getDate() + UPCOMING_WINDOW_DAYS);
  return { from: toISODate(now), to: toISODate(to) };
}

// Orden (date, timeFrom NULLS FIRST) — misma semántica que
// next-training-banner.js#selectNextTrainingCandidates y que
// next-session/next-presencial-session del backend (Tarea 16, §8.5 de la
// spec de multi-assignment-per-day): dentro de la misma fecha, una
// asignación sin horario va antes que una con horario fijo.
function compareByDateThenTime(a, b) {
  const byDate = a.date.localeCompare(b.date);
  if (byDate !== 0) return byDate;
  if (!a.timeFrom && !b.timeFrom) return 0;
  if (!a.timeFrom) return -1;
  if (!b.timeFrom) return 1;
  return a.timeFrom.localeCompare(b.timeFrom);
}

export function selectUpcomingTrainings(days, now = new Date()) {
  const todayISO = toISODate(now);
  return days
    .filter((day) => day.kind === 'training' && day.date >= todayISO)
    .sort(compareByDateThenTime);
}

// Una sesión se empieza el mismo día: las futuras no tienen estado que pedir.
export function mayHaveStarted(training, todayIso) {
  return Boolean(training?.date) && training.date <= todayIso;
}

const CLOSED_RUNNER_STATUSES = new Set(['finished', 'interrupted']);

// Un `runner_session` cerrado (terminado o interrumpido) ya no es "el próximo
// entrenamiento". Exportado para que el banner pueda dejar de pedir estados
// cuando todas las sesiones de un día ya están cerradas.
export function isClosedRunnerStatus(status) {
  return CLOSED_RUNNER_STATUSES.has(status);
}

export function filterUpcomingTrainingsByStatus(trainings, statusBySessionId = {}) {
  return trainings.filter((training) => {
    const sessionInstanceId = training.sessionInstance?.id;
    if (sessionInstanceId == null) return true;
    return !isClosedRunnerStatus(statusBySessionId[String(sessionInstanceId)]);
  });
}
