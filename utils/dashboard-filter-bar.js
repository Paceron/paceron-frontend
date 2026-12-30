import { formatKind } from './dashboard-format.js';
import { availableMetricKinds } from './dashboard-filter-cascade.js';
import { defaultDashboardDateRange, fromISODate, toISODate } from './date-field-format.js';

const DAY_MS = 86_400_000;
const isoMinus = (iso, days) => new Date(Date.parse(`${iso}T00:00:00Z`) - days * DAY_MS).toISOString().slice(0, 10);

// Rangos de un toque. Solo se ofrecen los que tienen datos adentro: elegir uno
// vacío no le sirve a nadie. Las fechas salen como las usa el form (DD/MM/AAAA).
export function periodOptions(dateRange, today = new Date()) {
  const all = defaultDashboardDateRange(dateRange, undefined, today);
  if (!all.from) return [];
  const lastData = toISODate(all.to);
  const firstData = toISODate(all.from);
  const todayISO = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const recent = [['30', 'Últimos 30 días', 30], ['90', 'Últimos 3 meses', 90], ['180', 'Últimos 6 meses', 180]]
    .map(([id, name, days]) => ({ id, name, from: isoMinus(todayISO, days), to: todayISO }))
    .filter((option) => option.from <= lastData && option.from > firstData)
    .map((option) => ({ ...option, from: fromISODate(option.from), to: fromISODate(option.to) }));
  return [{ id: 'all', name: 'Todo el historial', ...all }, ...recent];
}

// Qué opción describe un rango: una de las de arriba, o "custom".
export function periodIdFor({ from, to }, options) {
  return options.find((option) => option.from === from && option.to === to)?.id ?? 'custom';
}

// Tipo y ejercicio son un solo filtro para quien lo usa: "todo", "los de este
// tipo" o "este". El backend los pide excluyentes, y así no hay combinación
// imposible que ofrecer.
export function exerciseFilterOptions(exercises = []) {
  return [
    ...availableMetricKinds(exercises).map((kind) => ({ id: `kind:${kind}`, name: `Todos: ${formatKind(kind)}`, meta: 'Tipo de ejercicio' })),
    ...exercises.map((exercise) => ({ id: `exercise:${exercise.id}`, name: exercise.name, meta: formatKind(exercise.kind) })),
  ];
}

export const exerciseFilterValue = ({ kind, exerciseId }) => (exerciseId ? `exercise:${exerciseId}` : kind ? `kind:${kind}` : '');

export function parseExerciseFilter(value) {
  const [type, ...rest] = String(value ?? '').split(':');
  const id = rest.join(':');
  return { exerciseId: type === 'exercise' ? id : '', kind: type === 'kind' ? id : '' };
}

// "5 a 10 km", "desde 5 km", "hasta 30 min".
export function rangeText(from, to, unit) {
  if (from && to) return `${from} a ${to} ${unit}`;
  if (from) return `desde ${from} ${unit}`;
  if (to) return `hasta ${to} ${unit}`;
  return '';
}

// Con muchos meses, un punto por sesión es ruido: la granularidad de entrada
// depende de cuánto abarca el rango.
export function defaultGranularity({ from, to }) {
  const a = Date.parse(`${toISODate(from)}T00:00:00Z`);
  const b = Date.parse(`${toISODate(to)}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 'session';
  const days = (b - a) / DAY_MS;
  if (days <= 35) return 'session';
  return days <= 240 ? 'week' : 'month';
}

const count = (n, one, many) => `${n.toLocaleString('es-AR')} ${n === 1 ? one : many}`;

// Lo que hay que saber de los datos, en palabras de quien entrena. `excluded`
// son las que no entraron en los números; el resto entra, con una aclaración.
export function describeQuality(quality, counted) {
  const n = (key) => Number(quality?.[key]) || 0;
  const invalid = n('invalid_series');
  const total = (Number(counted) || 0) + invalid;
  const notes = [
    invalid && { id: 'invalid', excluded: true, title: `${count(invalid, 'serie no entró', 'series no entraron')}`, detail: 'Les falta el tiempo o la distancia que pide el ejercicio.' },
    n('open_sessions') && { id: 'open', excluded: true, title: `${count(n('open_sessions'), 'sesión sigue abierta', 'sesiones siguen abiertas')}`, detail: 'Sus series se suman cuando se cierre.' },
    n('degraded_time') && { id: 'degraded', title: `${count(n('degraded_time'), 'serie usa', 'series usan')} el tiempo total`, detail: 'No quedó registrado el tiempo activo, así que las pausas cuentan y el ritmo puede verse más lento.' },
    n('unknown_status') && { id: 'unknown', title: `${count(n('unknown_status'), 'serie no dice', 'series no dicen')} si se completó`, detail: 'Cuentan para el ritmo y la distancia.' },
    n('legacy_sessions') && { id: 'legacy', title: `${count(n('legacy_sessions'), 'serie se cargó', 'series se cargaron')} antes del registro de sesión`, detail: 'Cuentan igual que las demás.' },
  ].filter(Boolean);
  const few = Boolean(quality?.insufficient_data);
  if (few) notes.unshift({ id: 'few', title: 'Hay pocas series para marcar una tendencia', detail: 'Con más sesiones vas a ver si el ritmo mejora o empeora.' });
  return { notes, total, counted: Number(counted) || 0, warn: few || (total > 0 && invalid / total > 0.1) };
}
