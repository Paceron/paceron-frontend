// Mismo contrato que el backend: cada logro es una meta (`threshold` en `unit`), y el
// progreso (`count`) viaja también en los que todavía no se ganaron.
const item = (id, family, name, threshold, unit, icon_name, description) => ({ id, family, name, description, icon_key: id, icon_name, threshold, unit });

const CATALOG = [
  item('first_session', 'consistency', 'Primer paso', 1, 'sessions', 'run', 'Terminaste tu primera sesión'),
  ...[3, 7, 14, 30, 60].map((n) => item(`streak_${n}`, 'consistency', `Racha de ${n}`, n, 'days', 'fire', `${n} días seguidos con entrenamiento completo`)),
  ...[10, 50, 100].map((n) => item(`distance_${n}k`, 'volume', n === 10 ? 'Primeros 10K' : `${n}K acumulados`, n, 'km', 'map-marker-distance', `Sumaste ${n} km de distancia en tu historial`)),
  item('distance_42k_single', 'volume', '42K en una sesión', 42.2, 'km', 'run-fast', 'Una sola sesión acumuló al menos 42.2 km'),
  ...[5, 25, 50, 100, 200].map((n) => item(`sessions_${n}`, 'sessions', `${n} sesiones`, n, 'sessions', 'calendar-check', `Terminaste ${n} sesiones en total`)),
  ...[1, 10, 50].map((n) => item(n === 1 ? 'gps_first' : `gps_${n}`, 'gps', n === 1 ? 'Primer GPS' : `${n} GPS`, n, 'sessions', 'map-marker-path', 'Registraste recorridos con GPS')),
  item('early_5', 'early_bird', 'Madrugador', 5, 'sessions', 'weather-sunset-up', '5 sesiones antes de las 7'),
  item('team_first', 'team', 'Primer día en equipo', 1, 'days', 'account-group', 'Tu primera asistencia presencial'),
  item('team_10', 'team', '10 días en equipo', 10, 'days', 'account-multiple-check', '10 días con asistencia presencial'),
];
const VALUES = { early_bird: 2, gps: 12, sessions: 44, single: 21.4, streak: 11, team: 6, volume: 87.3 };

function valueOf({ family, id, unit }) {
  if (id.endsWith('_single')) return VALUES.single;
  if (unit === 'days' && family === 'consistency') return VALUES.streak;
  if (family === 'consistency') return VALUES.sessions;
  return VALUES[family];
}

// Mutable para poder apagar el punto de novedad desde mockAckAchievements.
let progress = CATALOG.map((entry, index) => {
  const unlocked = valueOf(entry) >= entry.threshold;
  const at = unlocked ? `2026-${String(8 + (index % 4)).padStart(2, '0')}-${String(3 + index).padStart(2, '0')}T12:00:00Z` : null;
  return { achievement_id: entry.id, count: valueOf(entry), current_level: null, has_unseen: entry.id === 'gps_10', last_unlocked_at: at, unlocked_at: at };
});

export function mockAckAchievements() {
  progress = progress.map((entry) => ({ ...entry, has_unseen: false }));
}

export const mockGetAchievementsCatalog = async () => CATALOG;
export const mockGetUserAchievements = async () => progress;
export const mockGetStamps = async () => [
  { id: 2, type: 'competition', source_id: '42', source_name: 'Desafío de octubre', granted_at: '2026-10-20T12:00:00Z', count: 1 },
  { id: 3, type: 'competition', source_id: '51', source_name: 'Vuelta al parque', granted_at: '2026-11-15T12:00:00Z', count: 1 },
];
