import { buildTracks, isUnlocked, lastUnlocked, nearestTrack, tierFor, withUnit } from '../utils/achievement-tracks.js';
import { buildAchievementUnlockMessage } from '../utils/achievement-unlock-message.js';

const item = (id, family, threshold, unit, count, unlockedAt = null) => ({ id, family, threshold, unit, count, unlockedAt, name: id, iconName: id });
const LIST = [
  item('sessions_25', 'sessions', 25, 'sessions', 44, '2026-10-02T00:00:00Z'),
  item('first_session', 'consistency', 1, 'sessions', 44, '2026-07-01T00:00:00Z'),
  item('sessions_50', 'sessions', 50, 'sessions', 44),
  item('streak_3', 'consistency', 3, 'days', 11, '2026-08-01T00:00:00Z'),
  item('streak_14', 'consistency', 14, 'days', 11),
  item('distance_100k', 'volume', 100, 'km', 609.3, '2026-09-01T00:00:00Z'),
  item('distance_42k_single', 'volume', 42.2, 'km', 23.4),
  item('gps_first', 'gps', 1, 'sessions', 0),
];

test('junta las metas de una misma medida, en orden', () => {
  const tracks = buildTracks(LIST);
  expect(tracks.map((t) => t.id)).toEqual(['streak', 'sessions', 'volume', 'distance_42k_single', 'gps']);
  const sessions = tracks[1];
  expect(sessions.steps.map((s) => s.threshold)).toEqual([1, 25, 50]);
  expect(sessions).toMatchObject({ earned: 2, icon: 'sessions_25', missing: 'faltan 6 sesiones', percent: 76, value: 44 });
  expect(tracks[2]).toMatchObject({ next: null, percent: 100, missing: null });
});

test('la próxima es la que está más cerca, y sin datos no inventa cuánto falta', () => {
  expect(nearestTrack(buildTracks(LIST)).id).toBe('sessions');
  const [track] = buildTracks([item('gps_first', 'gps', 1, 'sessions', null)]);
  expect(track).toMatchObject({ value: null, percent: 0, missing: null });
  expect(nearestTrack([])).toBeNull();
  expect(buildTracks([item('gps_first', 'gps', 1, 'sessions', 0)])[0].missing).toBe('falta 1 sesión');
  expect(lastUnlocked(LIST).id).toBe('sessions_25');
});

test('nunca llega al 100 sin ganarla, y el metal mejora con la meta', () => {
  const [track] = buildTracks([item('a', 'gps', 1000, 'sessions', 999.6)]);
  expect(track.percent).toBe(99);
  const sessions = buildTracks(LIST)[1];
  expect(sessions.steps.map((step) => tierFor(sessions, step))).toEqual(['bronze', 'silver', 'gold']);
  expect(tierFor(track, track.steps[0])).toBe('gold');
});

test('unidades en singular y plural', () => {
  expect([withUnit(1, 'days'), withUnit(2, 'days'), withUnit(1, 'sessions'), withUnit(42.2, 'km')]).toEqual(['1 día', '2 días', '1 sesión', '42,2 km']);
});

test('avisa lo que se acaba de ganar, junto si son varias', () => {
  const before = [{ id: 'a', name: 'A', unlockedAt: null }, { id: 'b', name: 'B', unlockedAt: null }];
  expect(buildAchievementUnlockMessage(null, before)).toBeNull();
  expect(buildAchievementUnlockMessage(before, before)).toBeNull();
  const one = [{ ...before[0], unlockedAt: 'x' }, before[1]];
  expect(buildAchievementUnlockMessage(before, one)).toEqual({ text1: '¡Medalla nueva!', text2: 'A' });
  expect(buildAchievementUnlockMessage(before, before.map((x) => ({ ...x, unlockedAt: 'x' })))).toEqual({ text1: '¡2 medallas nuevas!', text2: 'A, B' });
});

test('una meta ya cumplida cuenta como ganada aunque falte el registro', () => {
  const list = [
    { id: 'a', family: 'volume', threshold: 10, count: 12, unlockedAt: null },
    { id: 'b', family: 'volume', threshold: 50, count: 12, unlockedAt: null },
    { id: 'c', family: 'sessions', threshold: 1, count: null, unlockedAt: '2026-10-01T00:00:00Z' },
  ];
  expect(list.map(isUnlocked)).toEqual([true, false, true]);
  expect(lastUnlocked(list).id).toBe('c');
  expect(lastUnlocked([list[0]]).id).toBe('a');
});
