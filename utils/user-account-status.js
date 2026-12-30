// Estados de cuenta de usuario (constants/user_status.go del backend):
// active | inactive | pause | blocked | suspended. tone: success | warning |
// danger | neutral -- el componente decide los colores (mismo criterio que
// utils/payment-status.js).
export const USER_STATUS_META = {
  active: { label: 'Activa', tone: 'success' },
  inactive: { label: 'Inactiva', tone: 'neutral' },
  pause: { label: 'Pausada', tone: 'warning' },
  blocked: { label: 'Bloqueada', tone: 'danger' },
  suspended: { label: 'Suspendida', tone: 'danger' },
};

export const USER_STATUS_OPTIONS = Object.entries(USER_STATUS_META).map(([id, meta]) => ({ id, name: meta.label }));

export function userStatusMeta(status) {
  return USER_STATUS_META[status] ?? { label: status, tone: 'neutral' };
}

const ROLE_NAMES = { corredor: 'Corredor', entrenador: 'Entrenador', admin: 'Administrador' };

export function roleNames(roles) {
  return roles.length ? roles.map((role) => ROLE_NAMES[role] ?? role).join(', ') : 'Sin rol';
}
