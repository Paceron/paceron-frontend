import api from './api.js';

function toOnlineUserModel(dto) {
  return {
    userId: dto.user_id,
    name: dto.name,
    surname: dto.surname,
    email: dto.email,
    lastSeenAt: dto.last_seen_at,
  };
}

// GET /admin/operational-summary -- tiles del panel principal (sección 6,
// modulo-administrador-sistema). "Tickets abiertos"/"cobrado del mes" no
// están acá a propósito: el backend los dejó afuera porque Soporte y
// Finanzas globales todavía no existen (ver tasks.md del backend).
export async function getOperationalSummary() {
  const data = await api.get('/admin/operational-summary');
  return {
    usersOnline: data?.users_online ?? 0,
    signupsToday: data?.signups_today ?? 0,
    signupsThisWeek: data?.signups_this_week ?? 0,
    liveSessions: data?.live_sessions ?? 0,
    windowMinutes: data?.window_minutes ?? 5,
  };
}

// GET /admin/online-users -- lista paginada de usuarios con last_seen_at
// dentro de la ventana vigente.
export async function listOnlineUsers({ page = 1 } = {}) {
  const data = await api.get(`/admin/online-users?page=${page}`);
  return {
    users: (data?.users ?? []).map(toOnlineUserModel),
    total: data?.total ?? 0,
    page: data?.page ?? page,
    pageSize: data?.page_size ?? 20,
    windowMinutes: data?.window_minutes ?? 5,
  };
}
