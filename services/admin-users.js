import api from './api.js';

function toAdminUserModel(dto) {
  return {
    userId: dto.user_id,
    name: dto.name,
    surname: dto.surname,
    email: dto.email,
    status: dto.status,
    roles: dto.roles ?? [],
    createdAt: dto.created_at,
  };
}

// GET /admin/users -- listado administrativo (sección 5,
// modulo-administrador-sistema): paginado, filtros por estado/rol/texto
// libre. Sin mocks a propósito (mismo criterio que services/totp.js): es
// admin-only y depende de datos reales de varios usuarios, no de un fixture
// único como el resto del mock layer.
export async function listAdminUsers({ page = 1, status = '', role = '', query = '' } = {}) {
  const params = new URLSearchParams();
  params.set('page', String(page));
  if (status) params.set('status', status);
  if (role) params.set('role', role);
  if (query) params.set('q', query);

  const data = await api.get(`/admin/users?${params.toString()}`);
  return {
    users: (data?.users ?? []).map(toAdminUserModel),
    total: data?.total ?? 0,
    page: data?.page ?? page,
    pageSize: data?.page_size ?? 20,
  };
}

// PATCH /admin/users/{id}/status -- admin-only, paralelo al self-only
// changeStatus de services/user.js (que sigue intacto). Devuelve el mismo
// shape de usuario que ese endpoint; acá solo se usa status/userId.
export async function changeUserStatusAsAdmin(userId, status) {
  const data = await api.patch(`/admin/users/${userId}/status`, { status });
  return { userId: data?.user_id ?? userId, status: data?.status ?? status };
}

// POST /admin/roles/grant / DELETE /admin/roles/{target_user_id} -- ya
// existían del lado backend desde la Fase 0, sin consumidor hasta esta
// pantalla (otorgar/revocar el rol admin es una acción más sobre un
// usuario, ver spec "Gestión global de usuarios").
export async function grantAdminRole(targetUserId) {
  return await api.post('/admin/roles/grant', { target_user_id: targetUserId });
}

export async function revokeAdminRole(targetUserId) {
  return await api.delete(`/admin/roles/${targetUserId}`);
}
