// QR decorativo y determinístico — no escanea, solo representa el código de la sesión.
(function () {
  const N = 29;
  const FINDERS = [[0, 0], [0, N - 7], [N - 7, 0]];

  const inFinder = (x, y) => FINDERS.some(([fx, fy]) => x >= fx - 1 && x <= fx + 7 && y >= fy - 1 && y <= fy + 7);
  const bit = (x, y) => {
    const v = Math.sin((x + 1) * 12.9898 + (y + 1) * 78.233) * 43758.5453;
    return v - Math.floor(v) > 0.52;
  };

  function finder(x, y) {
    return `<rect x="${x}" y="${y}" width="7" height="7" fill="none" stroke="#020617" stroke-width="1"/>
      <rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="none" stroke="#020617" stroke-width="1"/>
      <rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="#020617"/>`;
  }

  function qr() {
    let cells = '';
    for (let y = 0; y < N; y += 1) {
      for (let x = 0; x < N; x += 1) {
        if (inFinder(x, y)) continue;
        if (bit(x, y)) cells += `<rect x="${x}" y="${y}" width="1" height="1" fill="#020617"/>`;
      }
    }
    return `<svg viewBox="0 0 ${N} ${N}" role="img" aria-label="Código QR de la sesión" shape-rendering="crispEdges">
      ${cells}${FINDERS.map(([x, y]) => finder(x, y)).join('')}
    </svg>`;
  }

  window.PACERON = window.PACERON || {};
  window.PACERON.qr = qr;
})();
