import { formatLastSeen } from '../utils/last-seen.js';

describe('formatLastSeen', () => {
  test('returns Nunca for null/undefined', () => {
    expect(formatLastSeen(null)).toBe('Nunca');
    expect(formatLastSeen(undefined)).toBe('Nunca');
  });

  test('returns Ahora mismo for under a minute ago', () => {
    const now = new Date().toISOString();
    expect(formatLastSeen(now)).toBe('Ahora mismo');
  });

  test('returns singular for exactly 1 minute ago', () => {
    const oneMinuteAgo = new Date(Date.now() - 60 * 1000).toISOString();
    expect(formatLastSeen(oneMinuteAgo)).toBe('Hace 1 minuto');
  });

  test('returns plural for several minutes ago', () => {
    const threeMinutesAgo = new Date(Date.now() - 3 * 60 * 1000).toISOString();
    expect(formatLastSeen(threeMinutesAgo)).toBe('Hace 3 minutos');
  });
});
