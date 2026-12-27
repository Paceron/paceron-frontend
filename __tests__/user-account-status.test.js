import { USER_STATUS_META, USER_STATUS_OPTIONS, userStatusMeta } from '../utils/user-account-status.js';

describe('userStatusMeta', () => {
  test('returns the known meta for each real status', () => {
    expect(userStatusMeta('active')).toEqual({ label: 'Activa', tone: 'success' });
    expect(userStatusMeta('blocked')).toEqual({ label: 'Bloqueada', tone: 'danger' });
    expect(userStatusMeta('suspended')).toEqual({ label: 'Suspendida', tone: 'danger' });
    expect(userStatusMeta('pause')).toEqual({ label: 'Pausada', tone: 'warning' });
    expect(userStatusMeta('inactive')).toEqual({ label: 'Inactiva', tone: 'neutral' });
  });

  test('falls back to the raw status with a neutral tone when unknown', () => {
    expect(userStatusMeta('something_new')).toEqual({ label: 'something_new', tone: 'neutral' });
  });
});

describe('USER_STATUS_OPTIONS', () => {
  test('has one option per known status, in the same order as USER_STATUS_META', () => {
    expect(USER_STATUS_OPTIONS.map((o) => o.id)).toEqual(Object.keys(USER_STATUS_META));
  });

  test('each option label matches its meta label', () => {
    USER_STATUS_OPTIONS.forEach((option) => {
      expect(option.name).toBe(USER_STATUS_META[option.id].label);
    });
  });
});
