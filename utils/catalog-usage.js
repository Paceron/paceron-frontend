// Planes que usan una sesión en alguna actividad de alguno de sus días. Un día
// tiene una lista de actividades desde 2026-11-25; mirar `day.sessionId` daba
// siempre cero y dejaba borrar una sesión en uso sin avisar.
export function plansUsingSession(sessionId, plans = []) {
  return plans.filter((plan) => (plan.days ?? []).some((day) => (day.activities ?? []).some((activity) => activity.sessionId != null && String(activity.sessionId) === String(sessionId))));
}

const byName = (a, b) => a.name.localeCompare(b.name, 'es');

// Ejercicios agrupados por tipo, en el orden de `kinds`; un tipo sin ejercicios
// no aparece.
export function groupExercisesByKind(exercises = [], kinds = []) {
  return kinds
    .map((kind) => ({ kind, items: exercises.filter((e) => e.kind === kind).sort(byName) }))
    .filter((group) => group.items.length > 0);
}

// Días del plan en renglones de siete.
export function chunkWeeks(days = []) {
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  return weeks;
}

// Cómo se pinta un día: lo presencial manda sobre lo asíncrono.
export function planDayTone(day) {
  const activities = day?.activities ?? [];
  if (activities.length === 0) return 'rest';
  return activities.some((a) => a.isPresencial) ? 'presencial' : 'async';
}

// Sesiones (deduplicadas) que referencian este ejercicio en cualquiera
// de sus ejercicios (lista libre, cualquier rol) — uso directo, no
// transitivo (no cuenta planes). Ver
// docs/superpowers/specs/2026-09-03-exercises-sessions-catalog-design.md.
export function sessionsUsingExercise(exerciseId, sessions) {
  return sessions.filter((s) => s.exercises.some((e) => e.exerciseId === exerciseId));
}

// Para cada id de la selección, sus sesiones de uso (reusa
// sessionsUsingExercise de arriba) — usado por BulkDeleteExercisesModal
// para saber a cuáles avisar antes de borrar en bloque. Solo devuelve
// los que SÍ tienen uso (los sin uso no necesitan aviso).
export function exercisesWithUsage(exerciseIds, exercises, sessions) {
  return exerciseIds
    .map((id) => ({
      exercise: exercises.find((e) => e.id === id),
      usedIn: sessionsUsingExercise(id, sessions),
    }))
    .filter((entry) => entry.usedIn.length > 0);
}
