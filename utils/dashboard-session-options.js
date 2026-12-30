import { METRIC_KINDS } from './dashboard-filter-cascade.js';

// Los mismos tres tipos con métrica que ofrece el filtro del dashboard. Se
// importa de la cascada en vez de duplicar la lista: si mañana cambia el
// subconjunto, la comparación de sesiones se actualiza sola.
const COMPARABLE_KINDS = new Set(METRIC_KINDS);

function dateLabel(isoDate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate ?? ''));
  return match ? `${match[3]}/${match[2]}/${match[1]}` : String(isoDate ?? '');
}

// GET /dashboard/exercises/{id}/series es paginado y devuelve una fila por set.
// Los selectores necesitan una sola opción por ejecución: la fecha es etiqueta,
// no identidad, porque puede repetirse en un mismo día.
export function buildDashboardSessionOptions(items = []) {
  const bySession = new Map();
  (Array.isArray(items) ? items : []).forEach((item) => {
    const id = item?.session_instance_id;
    if (id === null || id === undefined || id === '') return;
    const key = String(id);
    const existing = bySession.get(key);
    if (existing) {
      existing.seriesCount += 1;
      return;
    }
    const date = String(item.session_date ?? '');
    bySession.set(key, {
      id,
      date,
      name: dateLabel(date) || 'Fecha desconocida',
      seriesCount: 1,
    });
  });

  const options = [...bySession.values()].sort((a, b) => {
    const dateOrder = b.date.localeCompare(a.date);
    if (dateOrder !== 0) return dateOrder;
    return String(a.id).localeCompare(String(b.id), undefined, { numeric: true });
  });
  // El número de sesión no le dice nada a nadie: solo se distinguen las que caen
  // el mismo día, por orden.
  const perDay = new Map();
  options.forEach((option) => perDay.set(option.name, [...(perDay.get(option.name) ?? []), option]));
  perDay.forEach((sameDay) => sameDay.length > 1 && sameDay.forEach((option, index) => { option.name += `, sesión ${index + 1}`; }));
  return options;
}

export function dashboardSessionExercises(exercises = []) {
  return (Array.isArray(exercises) ? exercises : []).filter((exercise) => COMPARABLE_KINDS.has(exercise?.kind));
}

// Cambiar cualquiera de los campos que define la ejecución invalida la sesión
// seleccionada; cambiar la sesión no debe borrar los otros tres filtros.
export function updateDashboardSessionSide(current = {}, key, value) {
  return {
    ...current,
    [key]: value == null ? '' : String(value),
    ...(key === 'sessionInstanceId' ? {} : { sessionInstanceId: '' }),
  };
}

export function reconcileDashboardSessionId(options = [], sessionInstanceId) {
  if (sessionInstanceId === null || sessionInstanceId === undefined || sessionInstanceId === '') return '';
  return (options ?? []).some((option) => String(option.id) === String(sessionInstanceId))
    ? String(sessionInstanceId)
    : '';
}

// Prepara las coordenadas de entrada del scatter sin calcular velocidades: Y es
// `speed_kph` del backend y X el número de serie que ya trae cada punto.
export function buildDashboardComparisonChartPoints(a, b) {
  return [
    ...(a?.series ?? []).map((point, index) => ({ side: 'a', index, point, x: point.set_number, y: point.speed_kph })),
    ...(b?.series ?? []).map((point, index) => ({ side: 'b', index, point, x: point.set_number, y: point.speed_kph })),
  ];
}

// Con qué sesiones arranca la comparación si nadie eligió: la última contra la
// anterior del mismo corredor, o la última de cada uno.
export function defaultSessionPair({ same, optionsA = [], optionsB = [] }) {
  const id = (option) => (option ? String(option.id) : '');
  return same ? { a: id(optionsA[1]), b: id(optionsA[0]) } : { a: id(optionsA[0]), b: id(optionsB[0]) };
}

// "12/11: 1,2 km/h más rápido que el 04/11". Menos de una décima es lo mismo.
export function comparisonHeadline({ a = {}, b = {}, delta = {} } = {}) {
  const name = (side) => [side.athlete_name, side.athlete_surname].filter(Boolean).join(' ') || 'El corredor';
  const day = (side) => dateLabel(side.session_date);
  const same = String(a.athlete_user_id ?? name(a)) === String(b.athlete_user_id ?? name(b));
  const subject = same ? `El ${day(b)}` : name(b);
  const against = same ? `el ${day(a)}` : name(a);
  const diff = delta?.speed_delta_kph;
  const detail = same ? [name(b), b.exercise_name].filter(Boolean).join(', ') : `${b.exercise_name ?? ''}, ${day(b)} contra ${day(a)}`;
  if (typeof diff !== 'number') return { title: `${subject} contra ${against}`, detail };
  if (Math.abs(diff) < 0.1) return { title: `${subject} fue al mismo ritmo que ${against}`, detail };
  const amount = Math.abs(diff).toFixed(1).replace('.', ',');
  return { title: `${subject} fue ${amount} km/h más ${diff > 0 ? 'rápido' : 'lento'} que ${against}`, detail };
}

// Cuánto cambia B respecto de A, en porcentaje. null si falta alguno.
export function differenceBetween(a, b) {
  if (!Number.isFinite(a) || !Number.isFinite(b) || a === 0) return a === 0 && b === 0 ? 0 : null;
  return ((b - a) / a) * 100;
}

// Escala común de las barras de diferencia: la mayor llena su lado, pero nunca
// menos de 10 %, para que un 1 % no parezca enorme.
export const leanScale = (differences) => Math.max(10, ...differences.filter((x) => x !== null).map(Math.abs));
