import { hasAssignments } from '../utils/calendar-day-content.js';

describe('hasAssignments', () => {
  test('sin asignaciones no hay contenido', () => {
    expect(hasAssignments([])).toBe(false);
  });

  test('una asignación ya es contenido, sin importar el kind', () => {
    expect(hasAssignments([{ kind: 'training' }])).toBe(true);
    expect(hasAssignments([{ kind: 'rest' }])).toBe(true);
    expect(hasAssignments([{ kind: 'other' }])).toBe(true);
    expect(hasAssignments([{ kind: 'cancelled' }])).toBe(true);
  });

  test('varias asignaciones también son contenido', () => {
    expect(hasAssignments([{ kind: 'training' }, { kind: 'other' }])).toBe(true);
  });

  test('sin lista no hay contenido', () => {
    expect(hasAssignments(null)).toBe(false);
    expect(hasAssignments(undefined)).toBe(false);
  });
});
