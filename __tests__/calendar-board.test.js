import { assignmentTimeRange, assignmentTitle, collisionText, defaultDayFor, groupsInDays, monthGrid, sortAssignments } from '../utils/calendar-board.js';

test('el mes se completa de lunes a domingo', () => {
  const weeks = monthGrid(2026, 12);
  expect(weeks).toHaveLength(5);
  expect(weeks[0][0]).toEqual({ date: '2026-11-30', day: 30, inMonth: false });
  expect(weeks[0][1]).toEqual({ date: '2026-12-01', day: 1, inMonth: true });
  expect(weeks[4][6].date).toBe('2027-01-03');
  expect(monthGrid(2027, 2)).toHaveLength(4);
  expect(monthGrid(2026, 8)).toHaveLength(6);
});

test('ordena por hora y deja sin horario al final', () => {
  const sorted = sortAssignments([{ id: 1, kind: 'other', otherName: 'B' }, { id: 2, timeFrom: '18:00:00' }, { id: 3, timeFrom: '07:00' }, { id: 4, kind: 'other', otherName: 'A' }]);
  expect(sorted.map((a) => a.id)).toEqual([3, 2, 4, 1]);
});

test('textos de una asignación', () => {
  expect(assignmentTimeRange({ timeFrom: '00:01:00', timeTo: '23:59:00' })).toBe('Todo el día');
  expect(assignmentTimeRange({ timeFrom: '07:00:00', timeTo: '08:00:00' })).toBe('07:00 a 08:00');
  expect(assignmentTimeRange({ timeFrom: '07:00' })).toBe('07:00');
  expect(assignmentTimeRange({})).toBe('Sin horario');
  expect(assignmentTitle({ kind: 'cancelled', sessionInstance: { name: 'Fondo' } })).toBe('Fondo');
  expect(collisionText({})).toBeNull();
  expect(collisionText({ presencialCollision: { conflicts: [{ group_name: 'A', team_name: 'B' }] } })).toBe('Se superpone con A (B)');
});

test('grupos sin repetir y día por defecto del panel', () => {
  expect(groupsInDays([{ groupId: 2, groupName: 'X' }, { groupId: '2', groupName: 'X' }, { groupId: 3, groupName: 'Y' }]).map((g) => g.name)).toEqual(['X', 'Y']);
  const base = { todayIso: '2026-12-10', daysByDate: { '2027-01-20': [1], '2027-01-05': [1] } };
  expect(defaultDayFor({ ...base, month: '2026-12', picked: '2026-12-03' })).toBe('2026-12-03');
  expect(defaultDayFor({ ...base, month: '2026-12', picked: '2026-11-03' })).toBe('2026-12-10');
  expect(defaultDayFor({ ...base, month: '2027-01', picked: null })).toBe('2027-01-05');
  expect(defaultDayFor({ ...base, month: '2027-03', picked: null })).toBe('2027-03-01');
});
