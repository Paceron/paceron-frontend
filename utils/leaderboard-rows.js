// Barra y distancia al de arriba para cada fila del leaderboard. La barra es
// proporcional al primer puesto; en ritmo gana el menor, así que se invierte.
export function withLeaderboardGaps(rows = [], metric) {
  const lowerWins = metric === 'pace';
  const best = Number(rows[0]?.value) || 0;
  return rows.map((row, index) => {
    const value = Number(row.value);
    const above = rows[index - 1];
    const valid = row.value != null && Number.isFinite(value) && value > 0 && best > 0;
    const share = valid ? Math.min(100, (lowerWins ? best / value : value / best) * 100) : 0;
    // Solo contra el puesto inmediato: si hay un hueco entre filas, no se sabe.
    const adjacent = above?.value != null && row.value != null && row.rank - above.rank <= 1;
    return { ...row, share, gap: adjacent ? Math.abs(Number(above.value) - value) : null };
  });
}
