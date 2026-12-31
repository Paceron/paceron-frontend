// Piezas puras de la tarjeta de KPIs del Home del corredor.
//
// Todo lo que decide TEXTO o FORMATO vive acá para que el componente no repita
// reglas en el JSX y para poder testearlo sin render. Las métricas NO se
// recalculan: el backend ya entrega cada campo agregado y el front solo elige
// qué fila mostrarlo y cómo escribirlo.
import { EMPTY_METRIC, formatMetric } from './dashboard-format.js';
import { fromISODate } from './date-field-format.js';

// Tabla propia del mes, a propósito: `Intl.DateTimeFormat` en Hermes puede
// devolver "octubre de 2026" en minúscula y con preposición, y el título es un
// texto de producto que no debe depender de la implementación de Intl del
// dispositivo (design.md D3).
export const MONTHS_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

// Orden y contrato exacto de las cuatro pestañas.
export const RUNNER_KPI_TABS = [
  { tab: 'general', label: 'Números generales' },
  { tab: 'ritmo_continuo', label: 'Ritmo continuo' },
  { tab: 'velocidad_tiempo', label: 'Velocidad en tiempo' },
  { tab: 'velocidad_distancia', label: 'Velocidad en distancia' },
];

export const PERIOD_OPTIONS = [
  { period: 'month', label: 'Mes' },
  { period: 'week', label: 'Semana' },
  { period: 'day', label: 'Día' },
];

// Una card por métrica visible, en el orden del spec. `field` es la clave de
// `metrics` que se lee tal cual; el formato sale de FIELD_FORMAT (abajo), no de
// una condición escrita en cada card.
//
// `icon`, `formula` y `detail` viajan con la fila para que la card y su tooltip
// se armen desde los mismos datos: la fórmula explica de dónde sale el número,
// `detail` agrega contexto que no merece card propia (la fecha del mejor día) y
// nada de eso se repite en el JSX.
export const RUNNER_KPI_ROWS = {
  general: [
    {
      label: 'Distancia recorrida',
      field: 'total_distance_m',
      icon: 'map-marker-distance',
      formula: 'Suma de la distancia de las series válidas de esta pestaña.',
      definition: 'Cuánto sumaste en distancia en esta pestaña del período.',
    },
    {
      label: 'Mayor distancia en un día',
      field: 'best_day_distance_m',
      icon: 'calendar-star',
      formula: 'La mayor distancia sumada en un mismo día. Si hay empate, se toma el día más antiguo.',
      definition: 'El día en que acumulaste más distancia.',
      // La fecha no es una métrica propia: es el contexto de este número y va
      // como línea extra del tooltip, no como card.
      detail: { field: 'best_day_date', label: 'Fecha del mejor día' },
    },
    {
      label: 'Mejor velocidad',
      field: 'best_speed_kph',
      icon: 'speedometer',
      formula: 'La mayor velocidad promedio entre las series válidas de esta pestaña.',
      definition: 'Tu mejor velocidad promedio en una sola serie de esta pestaña.',
    },
    {
      // El label corto entra en la grilla de cards; el alcance (solo ritmo
      // continuo) vive en la fórmula del tooltip, que es donde el corredor lo
      // busca al preguntarse por qué el promedio difiere del general.
      label: 'Velocidad promedio',
      field: 'average_speed_kph',
      icon: 'chart-line',
      formula: 'Velocidad promedio ponderada por distancia, solo con series de ritmo continuo: Σ(distancia × velocidad) ÷ Σ(distancia).',
      definition: 'Tu velocidad promedio en las series de ritmo continuo del período.',
    },
  ],
  ritmo_continuo: [
    {
      label: 'Distancia recorrida',
      field: 'total_distance_m',
      icon: 'map-marker-distance',
      formula: 'Suma de la distancia de las series válidas de esta pestaña.',
      definition: 'Cuánto sumaste en distancia en esta pestaña del período.',
    },
    {
      label: 'Velocidad promedio',
      field: 'average_speed_kph',
      icon: 'chart-line',
      formula: 'Velocidad promedio ponderada por distancia: Σ(distancia × velocidad) ÷ Σ(distancia).',
      definition: 'Tu velocidad promedio en las series de esta pestaña, dándole más peso a las series más largas.',
    },
    {
      label: 'Mejor velocidad',
      field: 'best_speed_kph',
      icon: 'speedometer',
      formula: 'La mayor velocidad promedio entre las series válidas de esta pestaña.',
      definition: 'Tu mejor velocidad promedio en una sola serie de esta pestaña.',
    },
    {
      label: 'Mayor distancia en un ejercicio',
      field: 'best_distance_m',
      icon: 'map-marker-radius',
      formula: 'La mayor distancia lograda en un solo ejercicio.',
      definition: 'La distancia más larga que lograste en un solo ejercicio.',
    },
  ],
  velocidad_tiempo: [
    {
      label: 'Distancia recorrida',
      field: 'total_distance_m',
      icon: 'map-marker-distance',
      formula: 'Suma de la distancia de las series válidas de esta pestaña.',
      definition: 'Cuánto sumaste en distancia en esta pestaña del período.',
    },
    {
      label: 'Velocidad promedio',
      field: 'average_speed_kph',
      icon: 'chart-line',
      formula: 'Velocidad promedio ponderada por distancia: Σ(distancia × velocidad) ÷ Σ(distancia).',
      definition: 'Tu velocidad promedio en las series de esta pestaña, dándole más peso a las series más largas.',
    },
    {
      label: 'Mejor tiempo',
      field: 'best_time_ms',
      icon: 'timer-outline',
      formula: 'El menor tiempo logrado entre las series de esta pestaña.',
      definition: 'Tu menor tiempo entre las series de velocidad en tiempo del período.',
    },
  ],
  velocidad_distancia: [
    {
      label: 'Distancia recorrida',
      field: 'total_distance_m',
      icon: 'map-marker-distance',
      formula: 'Suma de la distancia de las series válidas de esta pestaña.',
      definition: 'Cuánto sumaste en distancia en esta pestaña del período.',
    },
    {
      label: 'Velocidad promedio',
      field: 'average_speed_kph',
      icon: 'chart-line',
      formula: 'Velocidad promedio ponderada por distancia: Σ(distancia × velocidad) ÷ Σ(distancia).',
      definition: 'Tu velocidad promedio en las series de esta pestaña, dándole más peso a las series más largas.',
    },
    {
      label: 'Mejor velocidad',
      field: 'best_speed_kph',
      icon: 'speedometer',
      formula: 'La mayor velocidad promedio entre las series válidas de esta pestaña.',
      definition: 'Tu mejor velocidad promedio en una sola serie de esta pestaña.',
    },
  ],
};

const FIELD_FORMAT = {
  total_distance_m: 'distance',
  best_day_distance_m: 'distance',
  best_distance_m: 'distance',
  best_day_date: 'date',
  best_speed_kph: 'speed',
  average_speed_kph: 'speed',
  best_time_ms: 'time',
};

// El formateador de km necesita exactamente un decimal (12,4 km). formatMetric
// no tiene una unidad `km` en su tabla: su fallback usa dos decimales. Se
// reutiliza el locale es-AR acá para no mezclar comas y puntos en la tabla.
const KM_FORMATTER = new Intl.NumberFormat('es-AR', {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
});

// La velocidad también va con un decimal fijo ("20,0 km/h"), como la distancia.
// formatMetric('km/h') usa mínimo 0 y mostraría "20 km/h".
const SPEED_FORMATTER = new Intl.NumberFormat('es-AR', {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
});

function toNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function parseISODate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? ''));
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

function daysLabel(days) {
  return days === 1 ? '1 día considerado' : `${days} días considerados`;
}

// Título del período. `from`, `to` y `daysConsidered` son los de la RESPUESTA:
// el front no recalcula el calendario ni la cantidad de días (spec, título).
export function buildPeriodTitle({ period, from, to, daysConsidered } = {}) {
  const parsedDays = Number(daysConsidered);
  const days = Number.isFinite(parsedDays) ? parsedDays : 0;
  // `null` es que no hay nada que contar, distinto de cero días.
  const label = daysConsidered === null ? '' : daysLabel(days);
  const withDays = (text) => (label ? `${text} · ${label}` : text);

  if (period === 'month') {
    const date = parseISODate(from) ?? parseISODate(to);
    if (!date) return label;
    return withDays(`${MONTHS_ES[date.month - 1]} ${date.year}`);
  }

  if (period === 'week') {
    const start = fromISODate(from);
    const end = fromISODate(to);
    if (!start) return label;
    return withDays(`${start}${end ? ` al ${end}` : ''}`);
  }

  if (period === 'day') {
    const date = fromISODate(from) || fromISODate(to);
    if (!date) return label;
    return withDays(date);
  }

  return label;
}

// Distancia del contrato en metros. Menos de 1000 se queda en metros enteros;
// desde 1000 se presenta en km con un decimal. Un `null` es "—", nunca 0.
export function formatDistanceM(value) {
  const n = toNumber(value);
  if (n === null) return EMPTY_METRIC;
  if (n < 1000) return formatMetric(n, 'm');
  return `${KM_FORMATTER.format(n / 1000)} km`;
}

// El único lugar que decide el formato de una celda. `best_speed_kph` es una
// velocidad en km/h; no existe ningún porcentaje en esta tarjeta.
export function formatRunnerKpiValue(field, value) {
  if (value === null || value === undefined || value === '') return EMPTY_METRIC;

  switch (FIELD_FORMAT[field]) {
    case 'distance':
      return formatDistanceM(value);
    case 'date': {
      const text = fromISODate(value);
      return text || EMPTY_METRIC;
    }
    case 'speed': {
      const speed = toNumber(value);
      if (speed === null) return EMPTY_METRIC;
      return `${SPEED_FORMATTER.format(speed).replace('-', '−')} km/h`;
    }
    case 'time':
      return formatMetric(value, 'ms');
    default:
      return formatMetric(value, '');
  }
}

// Prefijo `runner-kpis` compartido con la invalidación del pull-to-refresh del
// Home: cambiar período, fecha o pestaña produce una key distinta, pero todas
// cuelgan del mismo prefijo.
export function runnerKpisQueryKey({ period, referenceDate, tab } = {}) {
  return ['runner-kpis', period, referenceDate, tab];
}
