// Simula POST /api/v1/push-tokens para EXPO_PUBLIC_USE_MOCKS=true. Upsert
// por token real es responsabilidad del backend — acá solo se valida que
// vengan los dos campos requeridos, igual que hace el backend real
// (pushtoken.RegisterPushTokenRequest, ambos campos "required").
export async function mockRegisterPushToken(token, platform) {
  if (!token || !platform) {
    const error = new Error('token y platform son requeridos.');
    error.status = 400;
    throw error;
  }
  return { message: 'Token registrado correctamente.' };
}

const ago = (hours) => new Date(Date.now() - hours * 3_600_000).toISOString();
let notices = [
  { id: 1, type: 'session_cancelled', role: 'corredor', title: 'Se canceló un entrenamiento', body: 'Fondo del sábado, en Fondistas. Alerta por tormenta.', route: '/calendar', read: false, created_at: ago(1) },
  { id: 2, type: 'join_request_received', role: 'entrenador', title: 'Quieren entrar a tu equipo', body: 'Camila Ruiz pidió sumarse a Corredores del Parque.', route: '/teams/4?tab=corredores', read: false, created_at: ago(3) },
  { id: 3, type: 'payment_received', role: 'entrenador', title: 'Recibiste un pago', body: 'Lucía Fernández pagó la cuota 3 de Corredores del Parque.', route: '/profile/payments', read: false, created_at: ago(26) },
  { id: 4, type: 'achievement_unlocked', role: 'corredor', title: '¡Logro desbloqueado!', body: 'Racha de 7', route: '/achievements', read: true, created_at: ago(30) },
  { id: 5, type: 'calendar_changed', role: 'corredor', title: 'Cambios en tu calendario', body: 'Hay novedades en los entrenamientos de Fondistas.', route: '/calendar', read: true, created_at: ago(80) },
  { id: 6, type: 'password_changed', role: '', title: 'Contraseña actualizada', body: 'Tu contraseña se actualizó correctamente', route: '', read: true, created_at: ago(400) },
];
const forRole = (role) => (notice) => !role || !notice.role || notice.role === role;

export const mockGetNotifications = async ({ role }) => ({ items: notices.filter(forRole(role)), has_more: false });

export async function mockGetUnreadNotifications() {
  const unread = notices.filter((notice) => !notice.read);
  return { runner: unread.filter(forRole('corredor')).length, trainer: unread.filter(forRole('entrenador')).length, total: unread.length };
}

export async function mockMarkNotificationsRead({ ids, role }) {
  notices = notices.map((notice) => ((ids.length ? ids.includes(notice.id) : forRole(role)(notice)) ? { ...notice, read: true } : notice));
  return { updated: ids.length };
}
