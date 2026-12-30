import api from './api.js';
import { USE_MOCKS } from '../config/env.js';
import { mockGetNotifications, mockGetUnreadNotifications, mockMarkNotificationsRead, mockRegisterPushToken } from './__mocks__/notifications-mock.js';

// POST /api/v1/push-tokens — self-only (el user_id sale del JWT). Upsert
// por token: re-registrar el mismo token con otra sesión reasigna el
// dueño solo, no hace falta desvincular en logout (ver
// docs/BACKEND_NOTIFICATIONS_REQUIREMENTS.md).
export async function registerPushToken(token, platform) {
  if (USE_MOCKS) return await mockRegisterPushToken(token, platform);
  return await api.post('/push-tokens', { token, platform });
}

// GET /notifications?role=&page=: avisos del usuario, del más nuevo al más viejo.
export async function getNotifications({ page = 1, role = '' } = {}) {
  if (USE_MOCKS) return await mockGetNotifications({ page, role });
  return await api.get(`/notifications?page=${page}${role ? `&role=${role}` : ''}`);
}

export async function getUnreadNotifications() {
  if (USE_MOCKS) return await mockGetUnreadNotifications();
  return await api.get('/notifications/unread');
}

// Sin ids marca todos los del rol.
export async function markNotificationsRead({ ids = [], role = '' }) {
  if (USE_MOCKS) return await mockMarkNotificationsRead({ ids, role });
  return await api.post('/notifications/read', { ids, role });
}
