// Lo planificado de una sesión, en palabras. Los objetivos son por serie.

const ROLE_TITLE = { warmup: 'Entrada en calor', main: 'Parte principal', cooldown: 'Vuelta a la calma' };
const INTENSITY = { light: 'Suave', moderate: 'Moderada', vigorous: 'Fuerte' };
const number = (value) => String(value).replace('.', ',');
export const planDistance = (meters) => (meters < 1000 ? `${Math.round(meters)} m` : `${number(Math.round(meters / 10) / 100)} km`);
const positive = (value) => (Number(value) > 0 ? Number(value) : null);

export const intensityLabel = (intensity) => INTENSITY[intensity] ?? null;

// "400 m en 2 min, a 12 km/h". null si el ejercicio no tiene objetivo.
export function targetText(exercise) {
  const distance = positive(exercise?.distanceM);
  const minutes = positive(exercise?.minutes);
  const speed = positive(exercise?.speedKph);
  const base = distance && minutes ? `${planDistance(distance)} en ${number(minutes)} min` : distance ? planDistance(distance) : minutes ? `${number(minutes)} min` : '';
  if (!speed) return base || null;
  return base ? `${base}, a ${number(speed)} km/h` : `A ${number(speed)} km/h`;
}

// Los ejercicios en orden, partidos cada vez que cambia la etapa.
export function planSections(exercises) {
  const sections = [];
  (exercises ?? []).forEach((exercise) => {
    const last = sections[sections.length - 1];
    if (last?.role === exercise.role) last.exercises.push(exercise);
    else sections.push({ role: exercise.role, title: ROLE_TITLE[exercise.role] ?? 'Ejercicios', exercises: [exercise] });
  });
  return sections;
}

// Totales de la sesión. Los minutos salen solo si los tienen todos, y la distancia
// si la tiene toda la parte principal: una suma incompleta engaña.
export function planTotals(exercises) {
  const list = exercises ?? [];
  const times = (exercise) => exercise.repeatCount ?? 1;
  const sum = (items, value) => items.reduce((total, item) => total + value(item), 0);
  const main = list.filter((exercise) => exercise.role === 'main');
  return {
    exercises: list.length,
    series: sum(list, times),
    minutes: list.length && list.every((exercise) => positive(exercise.minutes)) ? sum(list, (e) => times(e) * (Number(e.minutes) + (Number(e.restMinutes) || 0))) : null,
    distanceM: main.length && main.every((exercise) => positive(exercise.distanceM)) ? sum(list, (e) => times(e) * (positive(e.distanceM) ?? 0)) : null,
  };
}

// El objetivo de la serie que se está corriendo.
export function plannedTarget(session, set) {
  return targetText((session?.sessionInstance?.exercises ?? []).find((exercise) => String(exercise.id) === String(set?.exercise_instance_id)));
}
