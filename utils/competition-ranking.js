// Orden de una competencia (GET /competitions/{id} → progress). Por métrica gana
// el valor más alto, salvo el ritmo, donde gana el más bajo. Por trayectoria gana
// el mayor cumplimiento del trazado y desempata el menor tiempo: el mismo
// criterio con el que el backend define al ganador (Gap 36).
export function rankCompetition(competition, progress = []) {
  const isRoute = competition?.type === 'route';
  const lowerWins = competition?.metric === 'pace';
  // Sin dato no hay puesto. En métrica, un 0 tampoco: todavía no sumó nada.
  const hasResult = (row) => (isRoute ? row.complianceRatio != null : row.value != null && Number(row.value) > 0);
  const compare = (a, b) => {
    if (isRoute) return b.complianceRatio - a.complianceRatio || (a.durationMs ?? Infinity) - (b.durationMs ?? Infinity);
    return lowerWins ? a.value - b.value : b.value - a.value;
  };
  const ranked = progress.filter(hasResult).sort(compare);
  const best = ranked[0]?.value ?? 0;
  const share = (row) => {
    if (isRoute) return row.complianceRatio;
    if (!best) return 0;
    return (lowerWins ? best / row.value : row.value / best) * 100;
  };
  return [
    ...ranked.map((row, index) => ({ ...row, position: index + 1, share: Math.max(0, Math.min(100, share(row))) })),
    ...progress.filter((row) => !hasResult(row)).map((row) => ({ ...row, position: null, share: 0 })),
  ];
}

const DAY_MS = 86_400_000;
const dayNumber = (value) => {
  // La fecha viaja como medianoche UTC del día elegido: se compara por día de
  // calendario para que no corra uno en Argentina.
  const [y, m, d] = String(value).slice(0, 10).split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / DAY_MS);
};

// Avance de la ventana de una competencia por métrica. Las de trayectoria no
// tienen fecha de fin: las cierra el entrenador.
export function competitionWindow(competition, now = new Date()) {
  const today = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY_MS);
  const start = dayNumber(competition.startAt);
  if (start > today) return { state: 'upcoming', label: `Empieza en ${plural(start - today)}`, percent: 0 };
  if (!competition.endAt) return { state: 'open', label: 'Sin fecha de cierre', percent: null };
  const end = dayNumber(competition.endAt);
  const total = Math.max(1, end - start + 1);
  const day = Math.min(total, today - start + 1);
  const left = end - today;
  const label = left < 0 ? 'Terminó el plazo' : left === 0 ? 'Cierra hoy' : `Cierra en ${plural(left)}`;
  return { state: left < 0 ? 'over' : 'running', day, total, label, percent: Math.round((day / total) * 100) };
}

const plural = (days) => `${days} ${days === 1 ? 'día' : 'días'}`;
