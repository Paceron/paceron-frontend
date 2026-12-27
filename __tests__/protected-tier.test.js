import { isProtectedTierRole, PROTECTED_TIER_ROLE_NAME } from '../utils/protected-tier.js';

describe('isProtectedTierRole', () => {
  test('is true for corredor', () => {
    expect(isProtectedTierRole('corredor')).toBe(true);
    expect(PROTECTED_TIER_ROLE_NAME).toBe('corredor');
  });

  test('is false for entrenador and admin', () => {
    expect(isProtectedTierRole('entrenador')).toBe(false);
    expect(isProtectedTierRole('admin')).toBe(false);
  });

  test('is false for null/undefined', () => {
    expect(isProtectedTierRole(null)).toBe(false);
    expect(isProtectedTierRole(undefined)).toBe(false);
  });
});
