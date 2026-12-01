import { buildAuthReturnTo, normalizeAuthReturnTo } from '../utils/auth-return-to.js';

describe('normalizeAuthReturnTo', () => {
  test('acepta destinos internos', () => {
    expect(normalizeAuthReturnTo('/teams/5')).toBe('/teams/5');
    expect(normalizeAuthReturnTo('/training-plans/1?tab=sesiones')).toBe('/training-plans/1?tab=sesiones');
  });

  test('rechaza destinos externos o manipulados', () => {
    expect(normalizeAuthReturnTo('https://evil.test')).toBe('/');
    expect(normalizeAuthReturnTo('//evil.test')).toBe('/');
    expect(normalizeAuthReturnTo('javascript:alert(1)')).toBe('/');
    expect(normalizeAuthReturnTo('/teams/../settings')).toBe('/');
    expect(normalizeAuthReturnTo('')).toBe('/');
    expect(normalizeAuthReturnTo(null)).toBe('/');
  });
});

describe('buildAuthReturnTo', () => {
  test('conserva query params que no son segmentos dinámicos de la ruta', () => {
    expect(buildAuthReturnTo('/teams/5', { teamId: '5', tab: 'corredores' })).toBe('/teams/5?tab=corredores');
  });

  test('serializa arrays y descarta valores vacíos', () => {
    expect(buildAuthReturnTo('/calendar', { date: '2026-11-28', filter: ['a', 'b'], empty: '' })).toBe('/calendar?date=2026-11-28&filter=a&filter=b');
  });

  test('sin params devuelve la ruta limpia', () => {
    expect(buildAuthReturnTo('/teams/5', {})).toBe('/teams/5');
  });
});
