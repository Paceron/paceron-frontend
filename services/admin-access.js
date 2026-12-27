import api from './api.js';
import { getRoles } from './roles.js';

export { getRoles };

function toAdminTierModel(dto) {
  return {
    id: dto.id,
    name: dto.name,
    description: dto.description ?? '',
    roleId: dto.role_id,
    roleName: dto.role_name,
    paymentRequired: Boolean(dto.payment_required),
    tierAmount: dto.tier_amount ?? 0,
    hierarchy: dto.hierarchy ?? 0,
  };
}

function toAdminPermissionModel(dto) {
  return { id: dto.id, name: dto.name, description: dto.description ?? '' };
}

// GET /tiers -- TODOS, sin filtrar por role_id (a diferencia de
// services/tiers.js#listTiers, pensado para "los tiers de UN rol" en el
// selector de upgrade de Mi Perfil). Mapeo propio (toAdminTierModel) en vez
// de reusar toTierModel de normalizers.js: acá hace falta `hierarchy`
// (solo de lectura, ver updateTier) que ese normalizer no expone.
export async function listAllTiers() {
  const data = await api.get('/tiers');
  return (data ?? []).map(toAdminTierModel);
}

// GET /permissions -- catálogo completo (sección "Accesos y permisos por
// rol/plan": filas de la matriz).
export async function listAllPermissions() {
  const data = await api.get('/permissions');
  return (data ?? []).map(toAdminPermissionModel);
}

// GET /tiers/{id}/permissions -- IDs de los permisos ya asignados a ese
// tier (una celda de la matriz = pertenece o no a este set).
export async function getTierPermissionIds(tierId) {
  const data = await api.get(`/tiers/${tierId}/permissions`);
  return (data?.permissions ?? []).map((p) => p.permission_id);
}

export async function assignTierPermission(tierId, permissionId) {
  return await api.post(`/tiers/${tierId}/permissions`, { permission_id: permissionId });
}

export async function unassignTierPermission(tierId, permissionId) {
  return await api.delete(`/tiers/${tierId}/permissions/${permissionId}`);
}

// PUT /tiers/{id} -- actualización parcial. `hierarchy` NO es parte de
// UpdateTierRequest del lado backend (solo name/description/
// payment_required/tier_amount) -- se muestra de solo lectura en la
// pantalla de precios, nunca se manda acá.
export async function updateTier(tierId, { name, description, paymentRequired, tierAmount }) {
  const data = await api.put(`/tiers/${tierId}`, {
    name,
    description,
    payment_required: paymentRequired,
    tier_amount: tierAmount,
  });
  return toAdminTierModel(data);
}
