import { toNotificationModel } from '../services/normalizers.js';
import { groupNotices, noticeLook, noticeTime, roleOfNotice } from '../utils/notification-feed.js';

test('agrupa por cercanía sin reordenar', () => {
  const now = new Date(2026, 11, 30, 10);
  const at = (day, hour) => ({ createdAt: new Date(2026, 11, day, hour).toISOString() });
  const groups = groupNotices([at(30, 9), at(30, 0), at(29, 23), at(26, 8), at(2, 8)], now);
  expect(groups.map((g) => [g.title, g.items.length])).toEqual([['Hoy', 2], ['Ayer', 1], ['Esta semana', 1], ['Antes', 1]]);
  expect(groupNotices([], now)).toEqual([]);
});

test('un tipo desconocido igual se ve, y el rol se traduce', () => {
  expect(noticeLook('algo_nuevo')).toEqual({ icon: 'bell-outline', tone: 'normal' });
  expect(noticeLook('join_request_received').tone).toBe('warn');
  expect([roleOfNotice({ role: 'corredor' }), roleOfNotice({ role: 'entrenador' }), roleOfNotice({ role: '' })]).toEqual(['runner', 'trainer', null]);
  expect(toNotificationModel({ id: 3, type: 'x', title: 'T', read: true, created_at: 'z' })).toEqual({ id: 3, type: 'x', role: '', title: 'T', body: '', route: '', read: true, createdAt: 'z' });
});

test('la hora alcanza si es de hoy; después va la fecha', () => {
  const now = new Date(2026, 11, 30, 18);
  expect(noticeTime(new Date(2026, 11, 30, 9, 5).toISOString(), now)).toBe('09:05');
  expect(noticeTime(new Date(2026, 11, 3, 9, 5).toISOString(), now)).toBe('03/12, 09:05');
});
