import { METRIC_OPTIONS } from './gamification-metric-options.js';
import { totalRouteMeters } from './route-geometry.js';
import { formatMeters } from './distance.js';

// No se reusa formatDisplayDate (utils/format-date-display.js): ese módulo
// importa react-native-calendars a nivel de archivo (lo necesitan sus otras
// funciones, formatWeekdayLabel/formatShortDate) -- fuera del allowlist de
// transform de Jest, rompía este test con "Unexpected token 'export'" (mismo
// tipo de problema que expo-router -> @react-navigation/native, ver
// authenticated-home-screen.test.js). Esta función es pura y no necesita esa
// dependencia -- mismo formato DD-MM-YYYY, sin el acoplamiento.
function formatISODateAsDDMMYYYY(isoDateOnly) {
  if (!isoDateOnly) return '';
  const [year, month, day] = isoDateOnly.split('-');
  return `${day}-${month}-${year}`;
}

export function formatCompetitionDate(value) {
  if (value == null || value === '') return '';
  return formatISODateAsDDMMYYYY(String(value).slice(0, 10)).replace(/-/g, '/');
}

// El nombre lo elige quien crea la competencia (backend: `competition.name`,
// 2026-12-30). Las anteriores al campo no lo tienen: ahí el título se arma con
// la métrica o el largo del trazado.
//
// type='route' no tiene metric ni endAt: queda abierta hasta que el entrenador
// la cierra. La distancia sale de totalRouteMeters, el mismo cálculo que
// RouteDrawPicker al dibujar; `coordinates` es GeoJSON [lng,lat].
export function buildCompetitionName(competition) {
  const name = competition.name?.trim();
  if (name) return name;
  if (competition.type === 'route') {
    const coordinates = competition.route?.coordinates ?? [];
    const meters = totalRouteMeters(coordinates.map(([lng, lat]) => ({ lat, lng })));
    return `Trayectoria de ${formatMeters(meters)}`;
  }
  return METRIC_OPTIONS.find((m) => m.id === competition.metric)?.name ?? competition.metric;
}

export const COMPETITION_TYPE_ICON = {
  route: 'flag-checkered',
  metric: 'trophy-variant',
};

export function buildCompetitionDatesLabel(competition) {
  const start = formatCompetitionDate(competition.startAt);
  const end = formatCompetitionDate(competition.endAt);
  if (start && end) return `Del ${start} al ${end}`;
  if (start) return `Desde ${start}`;
  return null;
}

export function buildCompetitionTitle(competition) {
  const name = buildCompetitionName(competition);
  if (competition.type === 'route') return name;
  const dates = buildCompetitionDatesLabel(competition);
  return dates ? `${name} (${dates[0].toLowerCase()}${dates.slice(1)})` : name;
}

const METRIC_RULE = {
  distance: 'Gana quien suma más distancia.',
  duration: 'Gana quien suma más tiempo de entrenamiento.',
  pace: 'Gana quien logra el mejor ritmo.',
  peak_speed: 'Gana quien alcanza la velocidad más alta.',
  sessions_count: 'Gana quien hace más entrenamientos.',
  attendance_count: 'Gana quien suma más asistencias.',
};

// Cómo se gana, en una frase.
export function describeCompetitionRule(competition) {
  if (competition.type === 'route') return 'Gana quien mejor sigue el trazado; si empatan, el más rápido.';
  return METRIC_RULE[competition.metric] ?? '';
}
