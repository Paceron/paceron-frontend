import { summarizeMonthAssignments } from '../utils/calendar-month-summary.js';

describe('summarizeMonthAssignments', () => {
  test('cuenta cada kind por separado', () => {
    const assignments = [
      { date: '2026-11-02', kind: 'training' },
      { date: '2026-11-03', kind: 'training' },
      { date: '2026-11-04', kind: 'rest' },
      { date: '2026-11-05', kind: 'other' },
      { date: '2026-11-06', kind: 'cancelled' },
    ];
    expect(summarizeMonthAssignments(assignments)).toEqual({ training: 2, rest: 1, other: 1, cancelled: 1 });
  });

  test('un día con 2 entrenamientos suma 2 a training, no 1', () => {
    const assignments = [
      { date: '2026-11-02', kind: 'training' },
      { date: '2026-11-02', kind: 'training' },
    ];
    expect(summarizeMonthAssignments(assignments)).toEqual({ training: 2, rest: 0, other: 0, cancelled: 0 });
  });

  test('sin asignaciones: todos los conteos en 0, no undefined', () => {
    expect(summarizeMonthAssignments([])).toEqual({ training: 0, rest: 0, other: 0, cancelled: 0 });
  });

  test('assignments ausente (undefined/null) se trata como vacío', () => {
    expect(summarizeMonthAssignments(undefined)).toEqual({ training: 0, rest: 0, other: 0, cancelled: 0 });
    expect(summarizeMonthAssignments(null)).toEqual({ training: 0, rest: 0, other: 0, cancelled: 0 });
  });

  test('ignora un kind desconocido sin romper', () => {
    expect(summarizeMonthAssignments([{ date: '2026-11-02', kind: 'unknown' }])).toEqual({ training: 0, rest: 0, other: 0, cancelled: 0 });
  });
});
