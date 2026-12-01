import { normalizeNotificationRoute } from '../utils/notification-route.js';

describe('normalizeNotificationRoute', () => {
  test('mapea la ruta vieja de invitaciones a la pantalla real', () => {
    expect(normalizeNotificationRoute('/invitations')).toBe('/notifications');
    expect(normalizeNotificationRoute('/invitations?tab=received')).toBe('/notifications?tab=received');
  });

  test('acepta rutas internas conocidas', () => {
    expect(normalizeNotificationRoute('/notifications')).toBe('/notifications');
    expect(normalizeNotificationRoute('/teams')).toBe('/teams');
    expect(normalizeNotificationRoute('/teams/5')).toBe('/teams/5');
    expect(normalizeNotificationRoute('/teams/5?tab=corredores')).toBe('/teams/5?tab=corredores');
  });

  test('rechaza URLs externas y rutas desconocidas', () => {
    expect(normalizeNotificationRoute('https://evil.test/teams/5')).toBeNull();
    expect(normalizeNotificationRoute('//evil.test/teams/5')).toBeNull();
    expect(normalizeNotificationRoute('javascript:alert(1)')).toBeNull();
    expect(normalizeNotificationRoute('/settings')).toBeNull();
    expect(normalizeNotificationRoute('/teams/5/../../settings')).toBeNull();
  });

  test('tolera espacios y valores vacíos', () => {
    expect(normalizeNotificationRoute('  /teams/5  ')).toBe('/teams/5');
    expect(normalizeNotificationRoute('')).toBeNull();
    expect(normalizeNotificationRoute(null)).toBeNull();
    expect(normalizeNotificationRoute(undefined)).toBeNull();
  });
});
