// Historial — un solo origen para las tres direcciones.
// Refleja el flujo real de components/calendar/trainings-history-tab.jsx y
// components/comparison/:
// - El historial es una pestaña de Entrenamientos, para los dos roles. Las filas
//   se agrupan por sesión + corredor (utils/trainings-history-grouping.js): una
//   fila no es una serie. La fecha, el nombre y el conteo de series vienen de ahí.
// - Filtros reales: equipo (obligatorio para el entrenador), grupo, desde/hasta,
//   ejercicio y corredor (solo entrenador). El orden es un toggle de fecha.
// - Cada fila abre el registro de la sesión; el menú tiene comparar con lo
//   planificado (solo corredor), seleccionar y eliminar. La comparación es
//   runner-only y su promedio excluye las sesiones de hoy sin terminar.
// - Un objetivo o una desviación null es "Sin objetivo", nunca 0.
window.HIST = (function () {
  const data = {
    entry: {
      trainer: 'Pestaña Historial de Entrenamientos. El entrenador también llega desde «Ver historial» del resumen del calendario.',
      runner: 'Pestaña Historial de Entrenamientos. El corredor llega desde su calendario.',
    },
    period: '02 nov – 01 dic 2026',
    filters: {
      trainer: {
        team: 'Runners Mendoza',
        group: 'Todos los grupos',
        from: '02/11/2026',
        to: '01/12/2026',
        exercise: 'Todos',
        athlete: 'Todos',
        order: 'Más recientes primero',
        active: 3,
      },
      runner: {
        team: 'Todos los equipos',
        from: '02/11/2026',
        to: '01/12/2026',
        exercise: 'Todos',
        order: 'Más recientes primero',
        active: 2,
      },
    },
    options: {
      teams: ['Todos los equipos', 'Runners Mendoza', 'Trail Norte'],
      groups: ['Todos los grupos', 'General', 'Avanzado'],
      exercises: ['Todos', 'Trote suave', 'Series 400m fuertes', 'Movilidad dinámica'],
      athletes: ['Todos', 'Lucía Fernández', 'Martín Gómez', 'Sofía Rodríguez', 'Camila Ruiz'],
      kinds: ['Todos los tipos', 'Liviano', 'Elongación', 'Ritmo continuo', 'Velocidad en tiempo', 'Velocidad en distancia'],
    },

    // Fila real del entrenador: sesión + corredor. No hay cumplimiento acá —
    // eso vive en Rendimiento y en la comparación del corredor.
    trainer: {
      summary: { sessions: 18, athletes: 9, seriesDone: 41, seriesTotal: 58, presencial: 6, async: 12 },
      total: 18,
      shown: 8,
      rows: [
        { date: '01 dic', iso: '2026-12-01', session: 'Fondo suave', athlete: 'Lucía Fernández', initials: 'LF', group: 'General', mode: 'Presencial', done: 3, total: 4, skipped: 1, duration: '52:10', distance: '8,4 km' },
        { date: '01 dic', iso: '2026-12-01', session: 'Fondo suave', athlete: 'Joaquín Peralta', initials: 'JP', group: 'General', mode: 'Presencial', done: 4, total: 4, skipped: 0, duration: '58:40', distance: '9,1 km' },
        { date: '01 dic', iso: '2026-12-01', session: 'Fondo suave', athlete: 'Sofía Rodríguez', initials: 'SR', group: 'General', mode: 'Presencial', done: 0, total: 4, skipped: 0, duration: null, distance: null },
        { date: '29 nov', iso: '2026-11-29', session: 'Rodaje largo', athlete: 'Valentina Díaz', initials: 'VD', group: 'General', mode: 'Asíncrona', done: 4, total: 4, skipped: 0, duration: '1:08:45', distance: '12,2 km' },
        { date: '29 nov', iso: '2026-11-29', session: 'Rodaje largo', athlete: 'Tomás Martínez', initials: 'TM', group: 'General', mode: 'Asíncrona', done: 2, total: 4, skipped: 0, duration: '54:20', distance: '9,8 km' },
        { date: '27 nov', iso: '2026-11-27', session: 'Series 400m', athlete: 'Camila Ruiz', initials: 'CR', group: 'Avanzado', mode: 'Presencial', done: 4, total: 4, skipped: 0, duration: '41:05', distance: '6,2 km' },
        { date: '27 nov', iso: '2026-11-27', session: 'Series 400m', athlete: 'Nicolás López', initials: 'NL', group: 'Avanzado', mode: 'Presencial', done: 0, total: 4, skipped: 0, duration: null, distance: null },
        { date: '26 nov', iso: '2026-11-26', session: 'Tempo run', athlete: 'Lucía Fernández', initials: 'LF', group: 'General', mode: 'Asíncrona', done: 4, total: 9, skipped: 1, duration: '31:40', distance: '5,1 km' },
      ],
    },

    // Fila real del corredor: la misma agrupación, con equipo y grupo. No hay
    // columna de "estado": el estado se lee en las series (0 de N = sin registro).
    runner: {
      summary: { sessions: 12, seriesDone: 18, seriesTotal: 29, distance: '47,8 km', time: '5:20 h' },
      total: 12,
      shown: 8,
      rows: [
        { date: '01 dic', iso: '2026-12-01', session: 'Fondo suave', team: 'Atletas del Río', group: 'General', mode: 'Presencial', done: 2, total: 3, skipped: 0, duration: '32:10', distance: '5,1 km' },
        { date: '29 nov', iso: '2026-11-29', session: 'Rodaje largo', team: 'Atletas del Río', group: 'General', mode: 'Asíncrona', done: 4, total: 4, skipped: 0, duration: '1:08:22', distance: '12,0 km' },
        { date: '27 nov', iso: '2026-11-27', session: 'Series 400m', team: 'Atletas del Río', group: 'General', mode: 'Presencial', done: 3, total: 4, skipped: 1, duration: '41:05', distance: '6,2 km' },
        { date: '26 nov', iso: '2026-11-26', session: 'Tempo run', team: 'Atletas del Río', group: 'General', mode: 'Asíncrona', done: 4, total: 9, skipped: 1, duration: '31:40', distance: '5,1 km' },
        { date: '24 nov', iso: '2026-11-24', session: 'Fondo suave', team: 'Atletas del Río', group: 'General', mode: 'Asíncrona', done: 1, total: 1, skipped: 0, duration: '48:30', distance: '7,8 km' },
        { date: '22 nov', iso: '2026-11-22', session: 'Cuestas cortas', team: 'Atletas del Río', group: 'General', mode: 'Presencial', done: 3, total: 4, skipped: 1, duration: '34:12', distance: '5,6 km' },
        { date: '20 nov', iso: '2026-11-20', session: 'Movilidad y estiramientos', team: 'Atletas del Río', group: 'General', mode: 'Asíncrona', done: 1, total: 1, skipped: 0, duration: '28:00', distance: null },
        { date: '18 nov', iso: '2026-11-18', session: null, team: 'Atletas del Río', group: 'General', mode: 'Asíncrona', done: 0, total: 3, skipped: 0, duration: null, distance: '6,0 km' },
      ],
    },

    // Comparación planificado vs realizado (Gap 35). Mismos campos que el DTO:
    // status, totals, compliance_pct y counts_for_average. La sesión de hoy sin
    // terminar se lista pero no entra al promedio.
    comparison: {
      intro: 'Lo que hiciste contra lo que tenías planificado. Cada serie suma según el tiempo (o la distancia) que hiciste, hasta un 100 %; las salteadas o sin registro cuentan 0.',
      range: '02/11/2026 – 01/12/2026',
      filters: { from: '02/11/2026', to: '01/12/2026', kind: 'Todos los tipos', team: 'Todos los equipos', active: true },
      summary: {
        avg: '81,3 %',
        avgBasis: 'Sobre 4 de 5 sesiones',
        planned: 5,
        withActivity: 4,
        averaged: 4,
      },
      sessions: [
        {
          date: '20 nov', short: '20/11', name: 'Movilidad y estiramientos', status: 'Completada',
          meta: 'Atletas del Río · General · Elongación', pending: false, sets: '1 de 1 series · 0 salteadas',
          duration: '28:00 vs 28:00', distance: null, pct: 100, tone: 'good',
        },
        {
          date: '22 nov', short: '22/11', name: 'Cuestas cortas', status: 'Completada',
          meta: 'Atletas del Río · General · Velocidad en distancia', pending: false, sets: '3 de 4 series · 1 salteada',
          duration: '32:00 vs 34:12', distance: '4.800 m vs 5.600 m', pct: 75, tone: 'partial',
        },
        {
          date: '24 nov', short: '24/11', name: 'Fondo suave', status: 'Completada',
          meta: 'Atletas del Río · General · Ritmo continuo', pending: false, sets: '1 de 1 series · 0 salteadas',
          duration: '45:00 vs 48:30', distance: '8.000 m vs 7.800 m', pct: 100, tone: 'good',
        },
        {
          date: '26 nov', short: '26/11', name: 'Tempo run', status: 'Completada',
          meta: 'Atletas del Río · General · Ritmo continuo, Velocidad en distancia', pending: false, sets: '5 de 9 series · 1 salteada · 3 sin registro',
          duration: '28:00 vs 22:03', distance: '1.600 m vs 1.000 m', pct: 50, tone: 'partial', detail: true,
        },
        {
          date: '01 dic', short: '01/12', name: 'Fondo suave', status: 'En curso',
          meta: 'Atletas del Río · General · Ritmo continuo', pending: true, sets: '0 de 3 series · 0 salteadas',
          duration: '—', distance: '—', pct: 0, tone: 'pending',
        },
      ],
      states: {
        loading: 'Esqueleto de 3 tiles, el gráfico y 3 filas',
        empty: 'No hay entrenamientos planificados o realizados para comparar',
        error: 'No pudimos armar la comparación',
        retry: 'Reintentar',
        rangeMissing: 'Elegí las dos fechas para comparar.',
        rangeOrder: 'La fecha «desde» no puede ser posterior a la fecha «hasta».',
        rangeMax: 'El rango no puede superar 366 días.',
        rangeFuture: 'La fecha «hasta» no puede ser posterior a hoy.',
        pending: 'Se lista igual, con la barra en gris: todavía no cuenta en el promedio.',
      },
    },

    // Detalle de una sesión (session-comparison-screen.jsx). La sesión elegida
    // es el Tempo run del 26 nov, el caso de la HU: series salteadas y sin
    // registro cuentan 0, y una serie extra suma volumen pero no porcentaje.
    detail: {
      date: '26/11/2026',
      schedule: '18:30 – 18:52',
      status: 'Completada',
      name: 'Tempo run',
      meta: 'Atletas del Río · General · Ritmo continuo, Velocidad en distancia',
      duration: '28:00 vs 22:03',
      distance: '1.600 m vs 1.000 m',
      sets: '5 completadas · 1 salteada · 3 sin registro de 9',
      setsValue: '5 de 9',
      setsDetail: '5 completadas · 1 salteada · 3 sin registro',
      extra: '1 serie extra: suma 400 m y 1:34, no suma al porcentaje',
      pct: 50,
      exercises: [
        {
          role: 'Entrada en calor', name: 'Movilidad dinámica', plan: '1 × serie', extras: 'Sin objetivo · Liviano',
          pct: 100, single: true,
          sets: [
            { n: 1, status: 'completed', planned: 'Sin objetivo', actual: '8:04', dev: null, pct: 100 },
          ],
        },
        {
          role: 'Ejercicio Principal', name: 'Series 400m fuertes', plan: '4 × 400 m', extras: 'Velocidad en distancia · ritmo 4:00 /km · intensidad fuerte',
          pct: 37.5, single: false,
          sets: [
            { n: 1, status: 'completed', planned: '400 m', actual: '400 m · 3:58 /km · RPE 7', dev: '+0 m', pct: 100 },
            { n: 2, status: 'completed', planned: '400 m', actual: '200 m · 4:00 /km · RPE 8', dev: '−200 m', pct: 50 },
            { n: 3, status: 'skipped', planned: '400 m', actual: 'Salteada', dev: null, pct: 0 },
            { n: 4, status: 'unregistered', planned: '400 m', actual: 'Sin registro', dev: null, pct: 0 },
            { n: 5, extra: true, status: 'completed', planned: 'fuera del plan', actual: '400 m · 3:55 /km · RPE 8', dev: null, pct: null },
          ],
        },
        {
          role: 'Ejercicio Principal', name: 'Trote regenerativo', plan: '4 × 5 min', extras: 'Ritmo continuo · intensidad suave',
          pct: 50, single: false,
          sets: [
            { n: 1, status: 'completed', planned: '5 min', actual: '5:00 · Z2', dev: '±0:00', pct: 100 },
            { n: 2, status: 'completed', planned: '5 min', actual: '5:02 · Z2', dev: '+0:02', pct: 100 },
            { n: 3, status: 'unregistered', planned: '5 min', actual: 'Sin registro', dev: null, pct: 0 },
            { n: 4, status: 'unregistered', planned: '5 min', actual: 'Sin registro', dev: null, pct: 0 },
          ],
        },
      ],
      states: {
        loading: 'Esqueleto del resumen y 2 ejercicios',
        missing: 'No encontramos esta sesión',
        missingHint: 'Puede que se haya reasignado o borrado.',
        error: 'No pudimos armar la comparación',
        retry: 'Reintentar',
        noTarget: 'Sin objetivo',
      },
    },

    states: {
      loading: 'Esqueleto de 3 filas',
      emptyTrainerNoTeam: 'Elegí un equipo para ver su historial.',
      empty: 'Todavía no hay registros para estos filtros.',
      error: 'No pudimos cargar el historial.',
      retry: 'Reintentar',
      range: 'La fecha «desde» no puede ser posterior a la fecha «hasta».',
      bulk: 'Eliminar 2 sesiones · «Esta acción no se puede deshacer» · Cancelar / Eliminar',
      toastPartial: 'Algunas sesiones no se pudieron eliminar · N de M registros fallaron',
      menu: [
        { label: 'Comparar con lo planificado', hint: 'solo corredor', icon: 'chart' },
        { label: 'Seleccionar', hint: 'entra en selección múltiple', icon: 'check' },
        { label: 'Eliminar', hint: 'pide confirmación', icon: 'trash' },
      ],
      menuNote: 'Tocar la fila (fuera de selección) abre el registro de la sesión.',
    },
  };

  // Estado de las series de una fila: verde completo, ámbar parcial, gris sin registro.
  data.seriesTone = (row) => {
    if (row.done === row.total) return 'all';
    if (row.done === 0) return 'none';
    return 'partial';
  };

  // Gráfico de cumplimiento por sesión: escala fija 0–100 %, una pista hueca
  // para la sesión de hoy que todavía no cuenta y etiqueta de fecha espaciada.
  // Misma geometría que utils/compliance-chart.js (barra mínima de 2).
  data.chartSVG = function () {
    const list = data.comparison.sessions;
    const W = 620;
    const H = 200;
    const top = 24;
    const bottom = 26;
    const gap = 22;
    const slot = (W - gap * (list.length - 1)) / list.length;
    const bw = Math.min(56, slot * 0.56);
    const plotH = H - top - bottom;
    const bars = list.map((s, i) => {
      const x = i * (slot + gap) + (slot - bw) / 2;
      const cx = (x + bw / 2).toFixed(1);
      const date = `<text class="hs-chart-date" text-anchor="middle" x="${cx}" y="${H - 8}">${s.short}</text>`;
      if (s.tone === 'pending') {
        return `<g class="hs-chart-col" data-tone="pending">
          <rect class="hs-chart-track" height="${plotH}" rx="4" width="${bw.toFixed(1)}" x="${x.toFixed(1)}" y="${top}"></rect>
          <text class="hs-chart-pending" text-anchor="middle" x="${cx}" y="${top + plotH - 9}">s/d</text>
          ${date}
        </g>`;
      }
      const h = Math.max((Math.min(100, s.pct) / 100) * plotH, 2);
      const y = top + plotH - h;
      return `<g class="hs-chart-col" data-tone="${s.tone}">
        <rect class="hs-chart-bar" height="${h.toFixed(1)}" rx="4" width="${bw.toFixed(1)}" x="${x.toFixed(1)}" y="${y.toFixed(1)}"></rect>
        <text class="hs-chart-value" text-anchor="middle" x="${cx}" y="${Math.max(y - 7, 12).toFixed(1)}">${String(s.pct).replace('.', ',')} %</text>
        ${date}
      </g>`;
    }).join('');
    return `<svg class="hs-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cumplimiento por sesión, de 20 de noviembre a 1 de diciembre">
      <line class="hs-chart-ref" x1="0" x2="${W}" y1="${top}" y2="${top}"></line>
      ${bars}
    </svg>`;
  };

  // --- piezas que comparten las cuatro direcciones ---
  const ic = (n) => window.PACERON.icon(n, 'icon-sm');
  const statusIcon = { completed: 'check-circle', skipped: 'skip', unregistered: 'circle' };
  data.toneOf = (pct) => (pct >= 90 ? 'good' : pct >= 50 ? 'partial' : 'low');
  data.badge = (pct, tone, size) => {
    const t = tone || data.toneOf(pct);
    return `<span class="hs-badge${size ? ' is-lg' : ''}" data-tone="${t}">${t === 'pending' ? 'Hoy' : `${String(pct).replace('.', ',')} %`}</span>`;
  };
  // «28:00 vs 34:12» obliga a recordar cuál es cuál: primero lo hecho, después el plan.
  const vs = (text) => { const [plan, real] = String(text).split(' vs '); return real ? { plan, real } : null; };
  data.versus = (text) => { const v = vs(text); return v ? `${v.real} <span>de ${v.plan}</span>` : ''; };
  data.facts = (cls) => {
    const D = data.detail;
    const one = (k, text) => { const v = vs(text); return `<div class="${cls}"><div class="k">${k}</div><div class="v">${v.real}</div><div class="s">de ${v.plan} planificados</div></div>`; };
    return `${one('Duración', D.duration)}${one('Distancia', D.distance)}<div class="${cls}"><div class="k">Series</div><div class="v">${D.setsValue}</div><div class="s">1 salteada, 3 sin registro</div></div>`;
  };
  data.how = () => `<details class="hs-how"><summary>${ic('info')} Cómo se calcula</summary><p>${data.comparison.intro}</p></details>`;
  data.tools = () => `<div class="hs-chart-tools"><button class="btn btn-quiet btn-sm" data-noop>${ic('download')} <span>CSV</span></button><button class="btn btn-quiet btn-sm" data-noop>${ic('file')} <span>PDF</span></button></div>`;

  function setRow(set, single) {
    const show = set.pct != null && !single && !set.extra && set.status !== 'unregistered';
    const off = set.status !== 'completed';
    return `<div class="hs-set${set.extra ? ' is-extra' : ''}">
      <div class="hs-set-num" data-status="${set.status}">${ic(statusIcon[set.status])} <span>Serie ${set.n}${set.extra ? ' (extra)' : ''}</span></div>
      <div class="hs-set-planned"><span class="hs-lbl">Plan </span>${set.planned}</div>
      <div class="hs-set-actual${off ? ' is-off' : ''}"><b>${set.actual}</b>${set.dev && !/^[+]0/.test(set.dev) ? `<small>${set.dev} contra el plan</small>` : ''}</div>
      <div class="hs-set-badge">${show ? data.badge(set.pct) : ''}</div>
    </div>`;
  }
  data.exercise = (ex, meter) => `<section class="card hs-exercise">
    <div class="hs-ex-head">
      <div class="hs-ex-title"><h2 class="hs-ex-name">${ex.name}</h2>
        <p class="hs-ex-plan">${ex.role} · <b>${ex.plan}</b>${ex.extras ? ` · ${ex.extras}` : ''}</p></div>
      ${data.badge(ex.pct, null, true)}
    </div>
    ${meter ? `<div class="hs-meter" data-tone="${data.toneOf(ex.pct)}"><span style="width:${ex.pct}%"></span></div>` : ''}
    <div class="hs-set hs-set-head" aria-hidden="true"><span></span><span>Plan</span><span>Hecho</span><span></span></div>
    ${ex.sets.map((set) => setRow(set, ex.single)).join('')}
  </section>`;

  return data;
})();
