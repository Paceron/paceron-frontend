import { addDays, dayRange, startOfWeek, weekDays, weekRange } from '../utils/calendar-view-range.js';

describe('calendar-view-range', () => {
  test('startOfWeek devuelve el lunes de la semana', () => {
    expect(startOfWeek('2026-12-01')).toBe('2026-11-30');
    expect(startOfWeek('2026-11-30')).toBe('2026-11-30');
    expect(startOfWeek('2026-12-06')).toBe('2026-11-30');
  });

  test('addDays cruza meses y años', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  test('weekRange arma lunes a domingo', () => {
    expect(weekRange('2026-12-03')).toEqual({ from: '2026-11-30', to: '2026-12-06' });
  });

  test('weekDays devuelve los 7 días con sus asignaciones', () => {
    const days = weekDays('2026-11-30', {
      '2026-11-30': [{ id: '1' }],
      '2026-12-02': [{ id: '2' }, { id: '3' }],
    });
    expect(days).toHaveLength(7);
    expect(days[0]).toMatchObject({ date: '2026-11-30', assignments: [{ id: '1' }] });
    expect(days[2]).toMatchObject({ date: '2026-12-02', assignments: [{ id: '2' }, { id: '3' }] });
    expect(days[6]).toMatchObject({ date: '2026-12-06', assignments: [] });
  });

  test('dayRange devuelve una sola fecha', () => {
    expect(dayRange('2026-12-01')).toEqual({ from: '2026-12-01', to: '2026-12-01' });
  });
});
