import { DAY_NAMES, DAY_NAMES_SHORT, MONTH_NAMES_SHORT } from '../config/calendar-names.js';

// Convierte YYYY-MM-DD (formato interno que usa toda la lógica de
// calendario) a DD/MM/YYYY para mostrar en UI.
export function formatDisplayDate(isoDate) {
  if (!isoDate) return '';
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

function parseISODate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day);
}

// Nombre del día de la semana.
export function formatWeekdayLabel(isoDate, { short = false } = {}) {
  if (!isoDate) return '';
  const names = short ? DAY_NAMES_SHORT : DAY_NAMES;
  return names[parseISODate(isoDate).getDay()];
}

// "14 Oct".
export function formatShortDate(isoDate) {
  if (!isoDate) return '';
  const date = parseISODate(isoDate);
  return `${date.getDate()} ${MONTH_NAMES_SHORT[date.getMonth()]}`;
}
