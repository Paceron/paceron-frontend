// Los logros del catálogo son metas sueltas ("5 sesiones", "25 sesiones"). Acá se
// juntan en recorridos: una misma medida con sus metas en orden, cuánto se lleva y
// cuál sigue.

const TITLES = {
  sessions: 'Entrenamientos terminados',
  streak: 'Días seguidos',
  volume: 'Distancia acumulada',
  gps: 'Recorridos con GPS',
  early_bird: 'Madrugador',
  team: 'Presente en el equipo',
};
const ORDER = ['streak', 'sessions', 'volume'];
const UNITS = { days: ['día', 'días'], sessions: ['sesión', 'sesiones'] };

const number = (value) => (Math.round(value * 10) / 10).toLocaleString('es-AR');

// "falta 1 sesión", "faltan 18,8 km".
const missingText = (value, unit) => `${value === 1 ? 'falta' : 'faltan'} ${withUnit(value, unit)}`;

export function withUnit(value, unit) {
  if (unit === 'km') return `${number(value)} km`;
  const names = UNITS[unit] ?? ['vez', 'veces'];
  return `${number(value)} ${value === 1 ? names[0] : names[1]}`;
}

function trackKey(achievement) {
  // "42K en una sesión" mide otra cosa que la distancia acumulada.
  if (achievement.id.endsWith('_single')) return achievement.id;
  if (achievement.unit === 'days' && achievement.family === 'consistency') return 'streak';
  if (achievement.unit === 'sessions' && ['consistency', 'sessions'].includes(achievement.family)) return 'sessions';
  return achievement.family;
}

// Ganada si está registrada o si ya se llegó a la meta: el registro se hace al
// terminar un entrenamiento, y puede faltar en los que son de antes. Esas no tienen
// fecha.
export const isUnlocked = (achievement) => Boolean(achievement?.unlockedAt) || (achievement?.threshold > 0 && achievement.count >= achievement.threshold);

export function buildTracks(achievements = []) {
  const groups = new Map();
  achievements.forEach((achievement) => {
    const key = trackKey(achievement);
    groups.set(key, [...(groups.get(key) ?? []), achievement]);
  });
  const tracks = [...groups.entries()].map(([id, list]) => {
    const steps = [...list].sort((a, b) => a.threshold - b.threshold);
    const counts = steps.map((step) => step.count).filter((count) => count !== null && count !== undefined);
    const value = counts.length ? Math.max(...counts) : null;
    const next = steps.find((step) => !isUnlocked(step)) ?? null;
    const earned = steps.filter(isUnlocked).length;
    const from = next ? steps[steps.indexOf(next) - 1]?.threshold ?? 0 : 0;
    const percent = !next ? 100 : value === null ? 0 : Math.max(0, Math.min(99, Math.round(((value - from) / (next.threshold - from)) * 100)));
    return {
      id,
      title: TITLES[id] ?? steps[0].name,
      icon: steps[0].id === 'first_session' ? steps[1]?.iconName ?? steps[0].iconName : steps[0].iconName,
      unit: steps[0].unit,
      value,
      steps,
      earned,
      next,
      percent,
      missing: next && value !== null ? missingText(Math.max(0, next.threshold - value), next.unit) : null,
    };
  });
  const rank = (track) => (ORDER.includes(track.id) ? ORDER.indexOf(track.id) : ORDER.length);
  return tracks.sort((a, b) => rank(a) - rank(b) || b.earned - a.earned || a.title.localeCompare(b.title, 'es'));
}

// La próxima medalla: la que está más cerca de caer. Si no se empezó ninguna, la
// primera.
export function nearestTrack(tracks) {
  const open = tracks.filter((track) => track.next);
  return open.reduce((best, track) => (!best || track.percent > best.percent ? track : best), null);
}

// Metal de cada meta según su lugar en el recorrido: la última siempre es la mejor.
const TIERS = ['bronze', 'silver', 'gold', 'emerald', 'sapphire', 'diamond'];
export function tierFor(track, step) {
  const index = track.steps.indexOf(step);
  const last = track.steps.length - 1;
  if (last <= 0) return 'gold';
  return index === last ? TIERS[Math.min(Math.max(last, 2), TIERS.length - 1)] : TIERS[Math.min(index, TIERS.length - 1)];
}

export const lastUnlocked = (achievements) => achievements.filter(isUnlocked).sort((a, b) => (b.unlockedAt ?? '').localeCompare(a.unlockedAt ?? ''))[0] ?? null;
