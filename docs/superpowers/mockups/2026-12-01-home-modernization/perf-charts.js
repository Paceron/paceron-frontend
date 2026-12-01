// Gráficos compartidos de Rendimiento: radar de cinco ejes y línea de ritmo.
(function () {
  const P = window.PACERON || (window.PACERON = {});

  P.radarSVG = function (points, size = 220) {
    const W = 300;
    const cx = W / 2;
    const cy = size / 2;
    const r = Math.min(size / 2 - 32, 68);
    const n = points.length;
    const at = (i, ratio) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      return [cx + Math.cos(a) * r * ratio, cy + Math.sin(a) * r * ratio];
    };
    const ring = (ratio) =>
      points.map((_, i) => at(i, ratio).map((v) => v.toFixed(1)).join(',')).join(' ');
    const shape = points
      .map((p, i) => at(i, Math.max(0.06, p.v / 100)).map((v) => v.toFixed(1)).join(','))
      .join(' ');
    const axes = points
      .map((p, i) => {
        const [x, y] = at(i, 1);
        return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" />`;
      })
      .join('');
    const dots = points
      .map((p, i) => {
        const [x, y] = at(i, Math.max(0.06, p.v / 100));
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" />`;
      })
      .join('');
    const labels = points
      .map((p, i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        const x = cx + Math.cos(a) * (r + 16);
        const y = cy + Math.sin(a) * (r + 16);
        return `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle">${p.axis}</text>`;
      })
      .join('');
    return `<svg class="pf-radar" viewBox="0 0 ${W} ${size}" role="img" aria-label="Perfil de cinco ejes">
      <g class="pf-radar-grid">${[0.33, 0.66, 1].map((v) => `<polygon points="${ring(v)}" />`).join('')}${axes}</g>
      <polygon class="pf-radar-shape" points="${shape}" />
      ${dots}${labels}
    </svg>`;
  };

  P.sparkSVG = function (values, w = 320, h = 88) {
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const pts = values.map((v, i) => {
      const x = (i / (values.length - 1)) * (w - 8) + 4;
      const y = h - 8 - ((max - v) / span) * (h - 24);
      return [x, y];
    });
    const line = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const area = `4,${h} ${line} ${w - 4},${h}`;
    const dots = pts
      .map(([x, y], i) => (i === pts.length - 1 ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" />` : ''))
      .join('');
    return `<svg class="pf-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Evolución del ritmo">
      <polygon class="pf-spark-area" points="${area}" />
      <polyline class="pf-spark-line" points="${line}" vector-effect="non-scaling-stroke" />
      ${dots}
    </svg>`;
  };
})();
