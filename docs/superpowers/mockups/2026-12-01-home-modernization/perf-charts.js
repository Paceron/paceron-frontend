// Gráficos compartidos de Rendimiento. Las tres direcciones usan las mismas
// piezas (el dashboard real tiene cuatro gráficos fijos, no una librería), y
// cambia solo el tratamiento visual que las envuelve.
//
// Geometría pura: acá no hay datos mock, solo funciones que reciben números y
// devuelven markup. Un valor null corta la serie en vez de caer a cero.
(function () {
  const P = window.PACERON || (window.PACERON = {});

  P.BANDS = [
    { id: 'met', label: 'Cumplió' },
    { id: 'near', label: 'Cerca del objetivo' },
    { id: 'missed', label: 'No cumplió' },
    { id: 'unknown', label: 'Sin dato' },
  ];

  const finite = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : null);
  const round = (value) => Math.round(value * 10) / 10;
  const decimals = (value, digits = 1) => value.toFixed(digits).replace('.', ',');

  // ------------------------------------------------------------------ radar
  // Cinco ejes normalizados a 0-100. Un eje sin dato (`v: null`) NO entra al
  // polígono: la arista lo salta en vez de cerrar por el centro.
  P.radarSVG = function (points, size = 240) {
    const width = 300;
    const cx = width / 2;
    const cy = size / 2;
    const radius = Math.min(size / 2 - 34, 74);
    const count = points.length;
    const at = (index, ratio) => {
      const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
      return [cx + Math.cos(angle) * radius * ratio, cy + Math.sin(angle) * radius * ratio];
    };
    const ring = (ratio) =>
      points.map((_, index) => at(index, ratio).map((value) => value.toFixed(1)).join(',')).join(' ');
    const present = points
      .map((point, index) => ({ point, index }))
      .filter(({ point }) => finite(point.v) !== null);
    const shape = present
      .map(({ point, index }) => at(index, Math.max(0.04, point.v / 100)).map((value) => value.toFixed(1)).join(','))
      .join(' ');
    const axes = points
      .map((_, index) => {
        const [x, y] = at(index, 1);
        return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" />`;
      })
      .join('');
    const dots = present
      .map(({ point, index }) => {
        const [x, y] = at(index, Math.max(0.04, point.v / 100));
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" />`;
      })
      .join('');
    const labels = points
      .map((point, index) => {
        const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
        const x = cx + Math.cos(angle) * (radius + 18);
        const y = cy + Math.sin(angle) * (radius + 18);
        const text = finite(point.v) === null ? `${point.axis} · s/d` : point.axis;
        const anchor = x < cx - 6 ? 'end' : x > cx + 6 ? 'start' : 'middle';
        return `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${anchor}">${text}</text>`;
      })
      .join('');
    return `<svg class="pf-radar" viewBox="0 0 ${width} ${size}" role="img" aria-label="Perfil de cinco ejes">
      <g class="pf-radar-grid">${[0.33, 0.66, 1].map((ratio) => `<polygon points="${ring(ratio)}" />`).join('')}${axes}</g>
      ${present.length >= 3 ? `<polygon class="pf-radar-shape" points="${shape}" />` : ''}
      ${dots}${labels}
    </svg>`;
  };

  // Los mismos cinco ejes en barritas: el valor crudo y los 0-100. El 0-100 no
  // es comparable entre ejes (cada uno tiene su escala), por eso van las dos
  // cifras y no una.
  P.axisBars = function (points, note) {
    return `<div class="pf-axes">${points.map((point) => {
      const value = finite(point.v);
      return `<div class="pf-axis">
        <div class="pf-axis-head">
          <span class="pf-axis-label">${point.axis}</span>
          <b class="num">${point.raw}</b>
        </div>
        <div class="pf-axis-track"><span style="width:${value === null ? 0 : Math.min(100, Math.max(0, value))}%"></span></div>
        <div class="pf-axis-score">${value === null ? 'sin dato para este eje' : `${Math.round(value)} de 100`}${note && value !== null ? ` · ${note}` : ''}</div>
      </div>`;
    }).join('')}</div>`;
  };

  // ------------------------------------------------------------------- línea
  // Serie simple con referencia opcional punteada (velocidad esperada). Las
  // etiquetas del eje X van en HTML afuera del SVG: dentro se estirarían al
  // escalar el viewBox.
  P.lineSVG = function ({ primary, secondary = null, height = 210, aria = 'Evolución del ritmo' }) {
    const width = 640;
    const padTop = 16;
    const padBottom = 12;
    const padX = 10;
    const values = primary.concat(secondary || []).map(finite).filter((value) => value !== null);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const spread = max - min || 1;
    const low = min - spread * 0.15;
    const high = max + spread * 0.15;
    const xAt = (index, total) => padX + (total <= 1 ? (width - padX * 2) / 2 : (index / (total - 1)) * (width - padX * 2));
    const yAt = (value) => padTop + ((high - value) / (high - low)) * (height - padTop - padBottom);
    const pathFor = (valuesList) => {
      let open = false;
      return valuesList.map((value, index) => {
        const safe = finite(value);
        if (safe === null) {
          open = false;
          return '';
        }
        const command = open ? 'L' : 'M';
        open = true;
        return `${command}${round(xAt(index, valuesList.length))} ${round(yAt(safe))}`;
      }).join(' ');
    };
    const grid = [0.5, 0.85, 1].map((ratio) => {
      const y = round(yAt(low + (high - low) * ratio));
      return `<line x1="0" x2="${width}" y1="${y}" y2="${y}" />`;
    }).join('');
    const dots = primary.map((value, index) => {
      const safe = finite(value);
      if (safe === null) return '';
      const last = index === primary.length - 1;
      return `<circle cx="${round(xAt(index, primary.length))}" cy="${round(yAt(safe))}" r="${last ? 4.5 : 2.6}" />`;
    }).join('');
    return `<svg class="pf-line" viewBox="0 0 ${width} ${height}" role="img" aria-label="${aria}">
      <g class="pf-line-grid">${grid}</g>
      ${secondary ? `<polyline class="pf-line-ref" points="${secondary
        .map((value, index) => (finite(value) === null ? '' : `${round(xAt(index, secondary.length))},${round(yAt(value))}`))
        .filter(Boolean).join(' ')}" vector-effect="non-scaling-stroke" />` : ''}
      <path class="pf-line-path" d="${pathFor(primary)}" vector-effect="non-scaling-stroke" />
      ${dots}
    </svg>`;
  };

  // ------------------------------------------------------- área de bandas
  // Cumplimiento por período: las cuatro bandas apiladas sobre el total de cada
  // bucket, con el techo en 100 %. `unknown` va contra el techo porque es lo
  // que no se pudo evaluar.
  P.complianceAreaSVG = function (buckets, { height = 200 } = {}) {
    const width = 640;
    const padTop = 14;
    const padBottom = 12;
    const padX = 8;
    const order = ['met', 'near', 'missed', 'unknown'];
    const xAt = (index) => padX + (buckets.length <= 1 ? (width - padX * 2) / 2 : (index / (buckets.length - 1)) * (width - padX * 2));
    const yAt = (percent) => padTop + ((100 - percent) / 100) * (height - padTop - padBottom);
    const shares = buckets.map((bucket) => {
      const counts = bucket.counts || {};
      const total = order.reduce((sum, band) => sum + (Number(counts[band]) || 0), 0) || 1;
      let acc = 0;
      const stack = {};
      order.forEach((band) => {
        const share = ((Number(counts[band]) || 0) / total) * 100;
        stack[band] = [acc, acc + share];
        acc += share;
      });
      return stack;
    });
    const areaFor = (band) => {
      const top = buckets.map((_, index) => `${round(xAt(index))} ${round(yAt(shares[index][band][1]))}`);
      const bottom = buckets.map((_, index) => `${round(xAt(index))} ${round(yAt(shares[index][band][0]))}`).reverse();
      return `M${top.join(' L')} L${bottom.join(' L')} Z`;
    };
    const grid = [0, 50, 100].map((percent) => `<line x1="0" x2="${width}" y1="${round(yAt(percent))}" y2="${round(yAt(percent))}" />`).join('');
    const metLine = buckets.map((bucket, index) => `${round(xAt(index))},${round(yAt(shares[index].met[1]))}`).join(' ');
    return `<svg class="pf-area" viewBox="0 0 ${width} ${height}" role="img" aria-label="Cumplimiento por período">
      <g class="pf-area-grid">${grid}</g>
      ${order.slice().reverse().map((band) => `<path class="pf-area-band" data-band="${band}" d="${areaFor(band)}" />`).join('')}
      <polyline class="pf-area-met" points="${metLine}" vector-effect="non-scaling-stroke" />
    </svg>`;
  };

  // ------------------------------------------------------------------ anillo
  P.donutSVG = function (counts, size = 132, stroke = 14) {
    const order = ['met', 'near', 'missed', 'unknown'];
    const total = order.reduce((sum, band) => sum + (Number(counts[band]) || 0), 0);
    const radius = (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    const arcs = order.map((band) => {
      const share = total ? (Number(counts[band]) || 0) / total : 0;
      const length = Math.max(0, share * circumference - 1.5);
      const circle = `<circle class="pf-donut-slice" data-band="${band}" cx="${size / 2}" cy="${size / 2}" r="${radius}"
        stroke-width="${stroke}" stroke-dasharray="${length} ${circumference - length}"
        stroke-dashoffset="${-offset}" />`;
      offset += share * circumference;
      return total ? circle : '';
    }).join('');
    return `<svg class="pf-donut" viewBox="0 0 ${size} ${size}" role="img" aria-label="Reparto de cumplimiento">
      <circle class="pf-donut-track" cx="${size / 2}" cy="${size / 2}" r="${radius}" stroke-width="${stroke}" />
      ${arcs}
    </svg>`;
  };

  // ------------------------------------------------------------- caja y bigotes
  function quartiles(values) {
    const sorted = values.slice().sort((a, b) => a - b);
    const at = (ratio) => {
      const position = (sorted.length - 1) * ratio;
      const base = Math.floor(position);
      const rest = position - base;
      return sorted[base] + (sorted[base + 1] !== undefined ? (sorted[base + 1] - sorted[base]) * rest : 0);
    };
    return { min: sorted[0], q1: at(0.25), median: at(0.5), q3: at(0.75), max: sorted[sorted.length - 1] };
  }

  P.boxStats = function (values) {
    const list = values.map(finite).filter((value) => value !== null);
    return list.length ? quartiles(list) : null;
  };

  P.boxSVG = function (values) {
    const stats = P.boxStats(values);
    if (!stats) return '';
    const width = 640;
    const height = 120;
    const cy = height / 2;
    const boxHeight = 44;
    const padX = 16;
    const low = stats.min - 0.2;
    const high = stats.max + 0.2;
    const xAt = (value) => padX + ((value - low) / (high - low)) * (width - padX * 2);
    return `<svg class="pf-box" viewBox="0 0 ${width} ${height}" role="img" aria-label="Distribución del ritmo por serie">
      <line class="pf-box-whisker" x1="${round(xAt(stats.min))}" x2="${round(xAt(stats.max))}" y1="${cy}" y2="${cy}" />
      <line class="pf-box-cap" x1="${round(xAt(stats.min))}" x2="${round(xAt(stats.min))}" y1="${cy - 14}" y2="${cy + 14}" />
      <line class="pf-box-cap" x1="${round(xAt(stats.max))}" x2="${round(xAt(stats.max))}" y1="${cy - 14}" y2="${cy + 14}" />
      <rect class="pf-box-body" x="${round(xAt(stats.q1))}" y="${cy - boxHeight / 2}" width="${round(xAt(stats.q3) - xAt(stats.q1))}" height="${boxHeight}" rx="6" />
      <line class="pf-box-median" x1="${round(xAt(stats.median))}" x2="${round(xAt(stats.median))}" y1="${cy - boxHeight / 2}" y2="${cy + boxHeight / 2}" />
    </svg>`;
  };

  // ------------------------------------------------- comparación A/B por serie
  P.compareSVG = function (a, b, { height = 190 } = {}) {
    const width = 640;
    const padTop = 14;
    const padBottom = 12;
    const padX = 14;
    const all = a.concat(b).map(finite).filter((value) => value !== null);
    if (!all.length) return '';
    const min = Math.min(...all) - 0.4;
    const max = Math.max(...all) + 0.4;
    const count = Math.max(a.length, b.length);
    const xAt = (index) => padX + (count <= 1 ? (width - padX * 2) / 2 : (index / (count - 1)) * (width - padX * 2));
    const yAt = (value) => padTop + ((max - value) / (max - min)) * (height - padTop - padBottom);
    const line = (sets) => sets
      .map((value, index) => (finite(value) === null ? '' : `${index === 0 ? 'M' : 'L'}${round(xAt(index))} ${round(yAt(value))}`))
      .filter(Boolean)
      .join(' ');
    const dots = (sets, cls) => sets.map((value, index) => (finite(value) === null ? ''
      : `<circle class="${cls}" cx="${round(xAt(index))}" cy="${round(yAt(value))}" r="3.4" />`)).join('');
    const grid = [0, 0.5, 1].map((ratio) => {
      const y = round(padTop + ratio * (height - padTop - padBottom));
      return `<line x1="0" x2="${width}" y1="${y}" y2="${y}" />`;
    }).join('');
    return `<svg class="pf-compare" viewBox="0 0 ${width} ${height}" role="img" aria-label="Velocidad por serie de A y B">
      <g class="pf-compare-grid">${grid}</g>
      <path class="pf-compare-a" d="${line(a)}" vector-effect="non-scaling-stroke" />
      <path class="pf-compare-b" d="${line(b)}" vector-effect="non-scaling-stroke" />
      ${dots(a, 'pf-compare-dot-a')}${dots(b, 'pf-compare-dot-b')}
    </svg>`;
  };

  // ------------------------------------------------------------- bullet
  // Cumplimiento: la escala termina en 100 %, así que no hay marcador de
  // objetivo (caería siempre sobre el borde). Las dos cifras son el logrado y
  // el tope de la escala.
  P.bullet = function (value, max = 100) {
    const safe = finite(value);
    const width = safe === null ? 0 : Math.min(100, Math.max(0, (safe / max) * 100));
    return `<div class="pf-bullet">
      <div class="pf-bullet-track" role="img" aria-label="Cumplimiento del objetivo: ${safe === null ? 'sin dato' : `${decimals(safe)} %`}">
        <span class="pf-bullet-fill" style="width:${width}%"></span>
        <i class="pf-bullet-notch" style="left:80%"></i>
        <i class="pf-bullet-notch" style="left:95%"></i>
      </div>
      <div class="pf-bullet-caps">
        <b>${safe === null ? '—' : `${decimals(safe)} %`}</b>
        <span>${max} %</span>
      </div>
    </div>`;
  };

  P.decimals = decimals;
})();
