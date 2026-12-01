import { pad2 } from './calendar-month-range.js';

function parseISODate(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function toISODate(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function addDays(dateString, amount) {
  const date = parseISODate(dateString);
  date.setDate(date.getDate() + amount);
  return toISODate(date);
}

export function startOfWeek(dateString) {
  const date = parseISODate(dateString);
  const offset = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - offset);
  return toISODate(date);
}

export function weekRange(dateString) {
  const from = startOfWeek(dateString);
  return { from, to: addDays(from, 6) };
}

export function weekDays(weekStart, daysByDate = {}) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(weekStart, index);
    return { date, assignments: daysByDate[date] ?? [] };
  });
}

export function dayRange(dateString) {
  return { from: dateString, to: dateString };
}
