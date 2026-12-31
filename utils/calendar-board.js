import { displayName } from './display-name.js';
import { KIND_LABELS } from './calendar-kind-colors.js';
import { addDays } from './calendar-view-range.js';
import { pad2 } from './calendar-month-range.js';

// Semanas de lunes a domingo que cubren un mes, con los días de los meses
// vecinos marcados: la grilla queda completa pero se distinguen.
export function monthGrid(year, month) {
  const first = `${year}-${pad2(month)}-01`;
  const offset = (new Date(year, month - 1, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month, 0).getDate();
  const weeks = Math.ceil((offset + daysInMonth) / 7);
  const start = addDays(first, -offset);
  return Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_unused, d) => {
    const date = addDays(start, w * 7 + d);
    return { date, day: Number(date.slice(8, 10)), inMonth: date.slice(0, 7) === first.slice(0, 7) };
  }));
}

export function assignmentTitle(assignment) {
  if (assignment.kind === 'other') return displayName(assignment.otherName) || KIND_LABELS.other;
  if (assignment.kind === 'cancelled') return displayName(assignment.sessionInstance?.name) || 'Sesión cancelada';
  return displayName(assignment.sessionInstance?.name) || KIND_LABELS.training;
}

const hhmm = (time) => (time ? String(time).slice(0, 5) : null);

export function assignmentStart(assignment) {
  return hhmm(assignment.timeFrom);
}

export function assignmentTimeRange(assignment) {
  const from = hhmm(assignment.timeFrom);
  const to = hhmm(assignment.timeTo);
  if (!from) return 'Sin horario';
  // Así se carga una sesión sin hora fija.
  if (from <= '00:01' && to === '23:59') return 'Todo el día';
  return to ? `${from} a ${to}` : from;
}

// Con horario primero, en orden; lo que no tiene horario va al final.
export function sortAssignments(assignments = []) {
  return [...assignments].sort((a, b) => (hhmm(a.timeFrom) ?? '99:99').localeCompare(hhmm(b.timeFrom) ?? '99:99') || assignmentTitle(a).localeCompare(assignmentTitle(b), 'es'));
}

export function collisionText(assignment) {
  const conflicts = assignment.presencialCollision?.conflicts ?? [];
  if (!assignment.presencialCollision) return null;
  const names = conflicts.map((c) => `${c.group_name} (${c.team_name})`).join(', ');
  return names ? `Se superpone con ${names}` : 'Se superpone con otra sesión';
}

// Grupos presentes en lo visible, para darle a cada uno su color y la leyenda.
export function groupsInDays(days = []) {
  const map = new Map();
  for (const day of days) {
    if (day.groupId != null && !map.has(String(day.groupId))) map.set(String(day.groupId), { id: day.groupId, name: day.groupName, teamName: day.teamName });
  }
  return [...map.values()];
}

// Qué día mostrar en el panel cuando no se eligió ninguno de ese mes.
export function defaultDayFor({ picked, month, todayIso, daysByDate }) {
  if (picked?.slice(0, 7) === month) return picked;
  if (todayIso.slice(0, 7) === month) return todayIso;
  return Object.keys(daysByDate).filter((d) => d.slice(0, 7) === month).sort()[0] ?? `${month}-01`;
}
