import { formatMetric } from './dashboard-format.js';

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const parts = (iso) => iso.split('-').map(Number);

export const dayMonth = (iso) => {
  const [, month, day] = parts(iso);
  return `${day} ${MONTHS[month - 1]}`;
};

// Qué se dibuja en el volumen semanal, según lo que se elija.
export const VOLUME_METRICS = {
  distance: { label: 'Distancia', value: (week) => week.distanceM / 1000, text: (value) => `${(Math.round(value * 10) / 10).toLocaleString('es-AR')} km` },
  time: { label: 'Tiempo', value: (week) => week.timeMs / 3_600_000, text: (value) => (value >= 1 ? `${(Math.round(value * 10) / 10).toLocaleString('es-AR')} h` : `${Math.round(value * 60)} min`) },
  sessions: { label: 'Sesiones', value: (week) => week.sessions, text: (value) => `${value} ${value === 1 ? 'sesión' : 'sesiones'}` },
};

export function weeklyVolume(weeks, metric) {
  const { value, text } = VOLUME_METRICS[metric];
  const values = weeks.map(value);
  const top = Math.max(0, ...values);
  return weeks.map((week, index) => ({ week: week.weekStart, value: values[index], text: text(values[index]), share: top > 0 ? values[index] / top : 0 }));
}

export const recordValue = (record) => formatMetric(record.value, record.metric === 'distance' ? 'm' : 'km/h');

// Una marca es noticia mientras es reciente.
export function isRecentRecord(record, now = new Date(), days = 30) {
  const [year, month, day] = parts(record.date);
  const age = (now - new Date(year, month - 1, day)) / 86_400_000;
  return age >= 0 && age <= days;
}

// Los últimos días en semanas de lunes a domingo, para el calendario de racha. Las
// casillas fuera de los datos van en null.
export function streakWeeks(days, status) {
  if (!days.length) return [];
  const [year, month, day] = parts(days[0].date);
  const lead = (new Date(year, month - 1, day).getDay() + 6) % 7;
  const cells = [...Array(lead).fill(null), ...days.map((item) => ({ date: item.date, status: item[status] }))];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, index) => cells.slice(index * 7, index * 7 + 7));
}
