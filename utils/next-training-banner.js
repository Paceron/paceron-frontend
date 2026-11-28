import { filterUpcomingTrainingsByStatus } from './upcoming-trainings.js';

function toISODate(date) {
  const pad2 = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

// Una asignación de hoy cuya ventana horaria (`timeTo`) ya terminó no es
// "el próximo entrenamiento" — ya pasó, aunque la fecha siga siendo hoy.
// Horario desacoplado de la presencialidad (§7.2 de la spec de
// multi-assignment-per-day): el campo es `timeTo`, sin el prefijo
// `presencial_`, y vale para cualquier `kind`/`isPresencial` — antes esta
// rama solo miraba `presencialTimeTo` + `isPresencial`, así que una
// asíncrona con ventana ya pasada (ej. "fuerza en casa 08:00–09:00")
// seguía contando como "próxima" toda la tarde. Sin ventana (asignación
// sin horario, "en algún momento del día"), no hay cierre que evaluar.
function isStillUpcoming(day, now) {
  const todayISO = toISODate(now);
  if (day.date > todayISO) return true;
  if (day.date < todayISO) return false;
  if (!day.timeTo) return true;
  const [hours, minutes] = day.timeTo.split(':').map(Number);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes, 0, 0);
  return now.getTime() <= end.getTime();
}

// Orden (date, timeFrom NULLS FIRST) — misma semántica que next-session/
// next-presencial-session del backend (Tarea 16, §8.5 de la spec): dentro
// de la misma fecha, una asignación sin horario ("en cualquier momento
// del día") se considera antes que una con horario fijo.
function compareByDateThenTime(a, b) {
  const byDate = a.date.localeCompare(b.date);
  if (byDate !== 0) return byDate;
  if (!a.timeFrom && !b.timeFrom) return 0;
  if (!a.timeFrom) return -1;
  if (!b.timeFrom) return 1;
  return a.timeFrom.localeCompare(b.timeFrom);
}

export function selectNextTrainingCandidates(days, { presencialOnly = false } = {}, now = new Date()) {
  return days
    .filter((day) => day.kind === 'training' && (!presencialOnly || day.isPresencial) && isStillUpcoming(day, now))
    .sort(compareByDateThenTime);
}

export function selectNextTraining(days, { presencialOnly = false } = {}, now = new Date()) {
  return selectNextTrainingCandidates(days, { presencialOnly }, now)[0] ?? null;
}

export function selectNextPendingTraining(days, statusBySessionId, options = {}, now = new Date()) {
  return selectNextPendingTrainings(days, statusBySessionId, options, now)[0] ?? null;
}

// Devuelve todas las sesiones pendientes de la fecha más próxima. La Home
// puede mostrarlas como un carrusel sin mezclar entrenamientos de otros días.
export function selectNextPendingTrainings(days, statusBySessionId = {}, options = {}, now = new Date()) {
  const candidates = selectNextTrainingCandidates(days, options, now);
  return selectNextTrainingGroup(candidates, statusBySessionId);
}

// candidates ya es la lista válida y ordenada calculada para el instante de
// este render; separar el filtro de estado evita recalcular "hoy" dos veces.
export function selectNextTrainingGroup(candidates, statusBySessionId = {}) {
  const pending = filterUpcomingTrainingsByStatus(candidates, statusBySessionId);
  if (pending.length === 0) return [];
  const firstDate = pending[0].date;
  return pending.filter((training) => training.date === firstDate);
}

export function selectCancelledBefore(days, beforeDate, now = new Date()) {
  const todayISO = toISODate(now);
  return days
    .filter((day) => day.kind === 'cancelled' && day.date >= todayISO && day.date < beforeDate)
    .sort((a, b) => a.date.localeCompare(b.date));
}
