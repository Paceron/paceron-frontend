// Espejo de `protectedRoleName` en el backend
// (cmd/api/services/user_role_service.go) -- el rol "corredor" es el rol
// base de todo usuario y sus tiers no admiten asignación de permisos ni
// edición de precio (tier_permission_service.go#tierBelongsToProtectedRole,
// tier_service.go). El frontend refleja la misma regla para deshabilitar la
// celda/el form en vez de dejar que el usuario intente y reciba un 400.
export const PROTECTED_TIER_ROLE_NAME = 'corredor';

export function isProtectedTierRole(roleName) {
  return roleName === PROTECTED_TIER_ROLE_NAME;
}
