import { normalizeCalendarDateParam } from '../utils/calendar-date-param.js';

describe('normalizeCalendarDateParam', () => {
  test('acepta una fecha válida y toma el primer valor si es array', () => {
    expect(normalizeCalendarDateParam('2026-11-28')).toBe('2026-11-28');
    expect(normalizeCalendarDateParam(['2026-11-28', '2026-11-29'])).toBe('2026-11-28');
  });

  test('rechaza formatos inválidos, fechas inexistentes y valores vacíos', () => {
    expect(normalizeCalendarDateParam('28-11-2026')).toBeNull();
    expect(normalizeCalendarDateParam('2026-02-30')).toBeNull();
    expect(normalizeCalendarDateParam('abc')).toBeNull();
    expect(normalizeCalendarDateParam('')).toBeNull();
    expect(normalizeCalendarDateParam(null)).toBeNull();
  });
});
