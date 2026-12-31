import { targetText } from './session-plan.js';

// Qué viene después de una serie, para las ventanas de la sesión en vivo.
// `sets` son las series guardadas en el teléfono, en orden; `session` es lo
// planificado, de donde salen el objetivo y el descanso.

const exerciseOf = (session, set) => (session?.sessionInstance?.exercises ?? []).find((exercise) => String(exercise.id) === String(set?.exercise_instance_id)) ?? null;
const sameExercise = (a, b) => String(a.exercise_instance_id) === String(b.exercise_instance_id);

function describe(sets, session, set, from) {
  return {
    id: set.id,
    name: set.exercise_name,
    number: set.set_number + 1,
    total: sets.filter((other) => sameExercise(other, set)).length,
    target: targetText(exerciseOf(session, set)),
    sameExercise: sameExercise(set, from),
  };
}

const nextPending = (sets, session, from, keep = () => true) => {
  const next = sets.find((set) => set.status === 'pending' && set.id !== from.id && keep(set));
  return next ? describe(sets, session, next, from) : null;
};

export function setDone({ sets, session, set }) {
  const next = nextPending(sets, session, set);
  const rest = Number(exerciseOf(session, set)?.restMinutes);
  return { next, restMs: next && rest > 0 ? Math.round(rest * 60000) : null };
}

// Qué se puede saltear desde una serie: siempre ella, y el ejercicio entero solo
// si además queda otra.
export function skipChoices({ sets, session, set }) {
  const left = sets.filter((other) => sameExercise(other, set) && (other.id === set.id || other.status === 'pending')).length;
  return {
    left,
    afterSet: nextPending(sets, session, set),
    afterExercise: left > 1 ? nextPending(sets, session, set, (other) => !sameExercise(other, set)) : null,
    canSkipExercise: left > 1,
  };
}

export const nextLabel = (next) => (!next ? 'Es lo último de la sesión.' : next.sameExercise ? `Seguís con la serie ${next.number} de ${next.total}.` : `Seguís con ${next.name}.`);

export function sessionTotals(sets) {
  const done = sets.filter((set) => set.status === 'finished');
  const ran = done.filter((set) => Number(set.distance_meters) > 0);
  const time = (list) => list.reduce((sum, set) => sum + (Number(set.duration_ms) || 0), 0);
  return {
    finished: done.length,
    skipped: sets.filter((set) => set.status === 'skipped').length,
    total: sets.length,
    ms: time(done),
    // Para el ritmo: la movilidad y la elongación no recorren nada.
    runMs: time(ran),
    meters: ran.length ? ran.reduce((sum, set) => sum + Number(set.distance_meters), 0) : null,
  };
}
