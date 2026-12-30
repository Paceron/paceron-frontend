// Competencias — dirección Paceron. Misma estructura que el Catálogo: la lista
// y, al lado, la competencia elegida con su ranking a la vista. Lo que en la
// app son tres modales (participantes, ranking e intentos) es una sola lista:
// el ranking ya trae a todos, y cada corredor abre sus intentos en el lugar.
(function () {
  const P = window.PACERON;
  const icon = (n, c = 'icon-sm') => P.icon(n, c);
  const q = new URLSearchParams(window.location.search);
  const base = () => P.href('team', 'competitions');
  const to = (c, open = true) => `${base()}&state=${stateOf(c)}&item=${c.id}${open ? '&open=1' : ''}`;

  // Las rechazadas van con las finalizadas, como en la app.
  const stateOf = (c) => (c.state === 'rejected' ? 'finished' : c.state);
  const STATES = [['active', 'Activas'], ['pending', 'Pendientes'], ['finished', 'Finalizadas']];

  // Trazado sobre un mapa esquemático; en la app es un mapa real.
  const path = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
  const thumb = (r) => `<svg class="cp-thumb" viewBox="60 20 560 200" aria-hidden="true"><path d="${path(r.shape)}"/></svg>`;
  // El encuadre sigue al trazado y el fondo lo excede: en ningún ancho se corta.
  const map = (r, { edit = false } = {}) => {
    const [a, z] = [r.shape[0], r.shape[r.shape.length - 1]];
    const xs = r.shape.map((p) => p[0]);
    const ys = r.shape.map((p) => p[1]);
    const box = [Math.min(...xs) - 22, Math.min(...ys) - 22, Math.max(...xs) - Math.min(...xs) + 44, Math.max(...ys) - Math.min(...ys) + 44];
    const mid = edit ? r.shape.slice(1, -1).map(([x, y]) => `<circle class="mid" cx="${x}" cy="${y}" r="6"/>`).join('') : '';
    return `<figure class="cp-map"><svg viewBox="${box.join(' ')}" role="img" aria-label="Trazado de ${r.km}, sale de ${r.start}">
        <path class="green" d="M96 40 L470 22 L548 120 L500 224 L130 212 Z"/>
        <path class="street" d="M-900 58 L1600 -20 M-900 214 L1600 238 M-900 143 L1600 99 M-900 320 L1600 330 M-900 -70 L1600 -120 M58 -400 L98 700 M300 -400 L350 700 M556 -400 L640 700 M700 -400 L770 700 M-90 -400 L-60 700 M-300 -400 L-280 700 M900 -400 L960 700"/>
        <path class="case" d="${path(r.shape)}"/><path class="line" d="${path(r.shape)}"/>
        ${mid}<circle class="start" cx="${a[0]}" cy="${a[1]}" r="9"/><circle class="end" cx="${z[0]}" cy="${z[1]}" r="9"/></svg>
      <figcaption><span><i class="is-start"></i>Salida</span><span><i class="is-end"></i>Llegada</span>${edit ? `<b class="num">${r.km}, ${r.points} puntos</b><span class="cp-map-acts"><button class="btn btn-quiet btn-sm" data-noop>Deshacer punto</button><button class="btn btn-quiet btn-sm" data-noop>Borrar trazado</button></span></figcaption></figure>` : `<a class="pc-link" href="#" data-noop>${icon('pin')}${r.start}</a></figcaption></figure>`}`;
  };

  // --------------------------------------------------------------- acciones
  function actions(c, trainer, you) {
    if (c.state === 'pending') {
      return trainer
        ? `<button class="btn btn-tonal" data-noop>${icon('check')}Aprobar</button><button class="btn btn-quiet" data-noop>Rechazar</button>`
        : '<button class="btn btn-quiet" data-noop>Cancelar propuesta</button>';
    }
    if (c.state !== 'active' || c.type !== 'route') return '';
    if (trainer) return `<button class="btn btn-quiet" data-noop>${icon('flag')}Cerrar competencia</button>`;
    const left = c.route.max == null ? null : c.route.max - you.tries.length;
    return `<a class="btn btn-primary cp-app" href="#" data-noop>${icon('play')}Correr, intento ${you.tries.length + 1}${left == null ? '' : ` de ${c.route.max}`}</a>
      <p class="cp-web">${icon('mobile')}Se corre desde la app. ${left === 1 ? 'Te queda 1 intento.' : `Te quedan ${left} intentos.`}</p>`;
  }

  // Al corredor, antes que nada: cómo viene. Al entrenador, cuánto falta.
  function standing(c, you) {
    if (c.winner) return `<div class="cp-stand"><p><span>Ganó</span> <b>${c.winner}</b></p><small>${c.ranking[0].value}</small></div>`;
    if (!you || !you.pos || c.state !== 'active') return '';
    const ahead = c.ranking[you.pos - 2];
    const gap = !ahead ? 'Vas primero' : c.type === 'metric' ? `a ${P.decimals(ahead.num - you.num)} km de ${ahead.name}` : `a ${ahead.pct - you.pct} puntos de ${ahead.name}`;
    return `<div class="cp-stand"><p><span>Vas</span> <b class="num">${you.pos}.º</b></p><small>${gap}</small></div>`;
  }

  function hero(c, trainer, you) {
    const facts = [
      [c.type === 'metric' ? 'Ventana' : 'Inicio', c.dates.replace('Desde el ', '')],
      ['Participantes', c.participants],
      ...(c.route ? [['Intentos por corredor', c.route.max ?? 'Sin límite'], ['Margen del trazado', `${c.route.radius} m`]] : []),
      ['Creada por', c.creator[0].toUpperCase() + c.creator.slice(1)],
    ];
    const act = actions(c, trainer, you);
    return `<header class="ct-hero cp-hero"><div class="cp-top"><div><h2>${c.name}</h2><p>${c.rule}</p></div>${standing(c, you)}</div>
      ${c.days ? `<div class="cp-window"><div class="bar" role="img" aria-label="Día ${c.day} de ${c.days}"><span style="width:${(c.day / c.days) * 100}%"></span></div><p><span>Día ${c.day} de ${c.days}</span><b>${c.left}</b></p></div>` : ''}
      ${act ? `<div class="ct-acts">${act}</div>` : ''}
      <dl class="cp-facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></header>`;
  }

  // ---------------------------------------------------------------- ranking
  function row(c, r) {
    const metric = c.type === 'metric';
    const body = `<b class="num pos">${r.pos ?? '–'}</b><span class="avatar">${r.initials}</span><b class="who">${r.name}${r.you ? ' (vos)' : ''}</b>
      <span class="bar" aria-hidden="true"><span style="width:${r.pct ?? 0}%"></span></span>
      ${r.pos ? `<span class="val"><b class="num">${r.value}</b>${metric ? '' : `<small class="num">${r.time}</small>`}</span>` : '<span class="val"><small>Sin intentos</small></span>'}`;
    const cls = `${r.you ? ' is-you' : ''}${r.pos === 1 ? ' is-first' : ''}`;
    if (metric || !r.tries.length) return `<li class="cp-row${cls}"><div>${body}</div></li>`;
    const best = r.tries[0];
    return `<li class="cp-row${cls}"><details${r.you ? ' open' : ''}><summary>${body}${icon('chevron-down')}</summary>
      <ul class="cp-tries">${r.tries.map((t) => `<li><a href="#" data-noop><span class="num">${t[0]}</span><span class="num">${t[1]}</span><span class="num">${t[2]}</span><b class="num">${t[3]} %</b>${t === best && r.tries.length > 1 ? '<em>Mejor</em>' : '<em></em>'}${icon('chevron')}</a></li>`).join('')}</ul></details></li>`;
  }

  function detail(c, trainer) {
    const you = c.ranking.find((r) => r.you);
    const waiting = c.state === 'pending' || c.state === 'rejected';
    const people = waiting
      ? `<h3>Participantes</h3><ul class="cp-people">${c.ranking.map((r) => `<li><span class="avatar">${r.initials}</span>${r.name}${r.you ? ' (vos)' : ''}</li>`).join('')}</ul>`
      : `<h3>${c.state === 'finished' ? 'Resultado' : 'Ranking'}</h3><ol class="cp-rank${c.type === 'route' ? ' is-route' : ''}">${c.ranking.map((r) => row(c, r)).join('')}</ol>`;
    return `<a class="ct-back" href="${base()}&state=${stateOf(c)}">${icon('chevron-left')}Competencias</a>
      ${hero(c, trainer, you)}
      <div class="card ct-body">${c.reason ? `<p class="cp-reason"><b>Motivo del rechazo</b>${c.reason}</p>` : ''}${c.route ? map(c.route) : ''}${people}</div>`;
  }

  // ------------------------------------------------------------------ lista
  function item(c, sel, trainer) {
    const you = c.ranking.find((r) => r.you);
    const side = c.state === 'active' && !trainer && you.pos ? `<b class="num">${you.pos}.º</b>` : '';
    const sub = { active: c.left, pending: c.by, finished: `Ganó ${c.winner}`, rejected: '<span class="cp-no">Rechazada</span>' }[c.state];
    return `<a class="cp-item${c === sel ? ' is-selected' : ''}" href="${to(c)}"${c === sel ? ' aria-current="true"' : ''}>
      <span class="cp-tile">${c.route ? thumb(c.route) : icon('chart', '')}</span><span class="row-main"><b>${c.name}</b><small>${sub}</small><small>${c.state === 'rejected' ? c.by : c.dates}</small></span>${side}</a>`;
  }

  // ------------------------------------------------------------------- alta
  // Mismos campos que el modal de la app, en una pantalla: el mapa y la lista
  // de participantes necesitan lugar. La del corredor queda por aprobar.
  const field = (label, value, { muted, chevron, hint } = {}) => `<div class="cg-field"><div class="cg-label">${label}</div><div class="cg-input${muted ? ' is-muted' : ''}">${value}${chevron ? icon('chevron-down', 'icon-sm cg-chev') : ''}</div>${hint ? `<small class="cp-hint">${hint}</small>` : ''}</div>`;
  window.PC.newCompetition = (ctx) => {
    const trainer = ctx.role === 'trainer';
    const route = q.get('type') !== 'metric';
    const people = window.TEAM[ctx.role].roster;
    const on = trainer ? ['Camila Ruiz', 'Martín Gómez', 'Florencia Ibáñez', 'Diego Herrera'] : ['Lucía Fernández', 'Martín Gómez', 'Valentina Díaz'];
    const sorted = [...people].sort((a, b) => on.includes(b.name) - on.includes(a.name) || a.name.localeCompare(b.name));
    const type = (id, ic, title, text) => `<a class="cp-type" role="radio" aria-checked="${(id === 'route') === route}" href="${P.href('team', 'new-competition')}&type=${id}"><span class="cp-tile">${ic}</span><span><b>${title}</b><small>${text}</small></span></a>`;
    const sample = window.TEAM.trainer.competitions.find((c) => c.route).route;
    const submit = trainer ? 'Crear competencia' : 'Enviar propuesta';
    return `<section class="page pc cg cg-paceron cg-create"><a class="cg-back" href="${base()}">${icon('chevron-left')} Competencias</a>
      <div class="page-head cg-create-head"><div><h1>Nueva competencia</h1>${trainer ? '' : '<p class="sub">Tu entrenador la tiene que aprobar antes de que empiece.</p>'}</div>
        <div class="page-actions"><a class="btn btn-quiet" href="${base()}">Cancelar</a><button class="btn btn-primary" data-noop>${icon('check')} ${submit}</button></div></div>
      <div class="cg-create-grid"><div class="stack">
          <div class="cp-types" role="radiogroup" aria-label="Tipo de competencia">${type('metric', icon('chart', ''), 'Por métrica', 'Gana quien suma más o va más rápido entre dos fechas.')}${type('route', thumb(sample), 'Por trayectoria', 'Todos corren el mismo trazado. Gana quien mejor lo sigue.')}</div>
          <div class="card cg-panel">${route
    ? `<div><h2>Trazado</h2><p class="cp-hint">Tocá el mapa para agregar puntos, en orden de salida a llegada.</p></div>${map(sample, { edit: true })}
              <div class="cp-fields">${field('Empieza el', '06/12/2026')}${field('Margen del trazado, en metros', '50', { hint: 'Entre 5 y 500' })}${field('Intentos por corredor (opcional)', 'Sin límite', { muted: true })}</div>
              <p class="cp-hint">No tiene fecha de fin: ${trainer ? 'la cerrás vos cuando quieras' : 'la cierra tu entrenador'}.</p>`
    : `<h2>Qué se mide y cuándo</h2><div class="cp-fields">${field('Métrica', 'Distancia', { chevron: true })}${field('Desde', '01/12/2026')}${field('Hasta', '20/12/2026')}</div>
              <p class="cp-hint">Las métricas son Distancia, Tiempo de entrenamiento, Mejor ritmo y Velocidad pico.</p>`}</div>
        </div>
        <aside class="stack cg-create-aside"><div class="card cg-panel"><div class="cg-panel-head"><h2>Participantes</h2><span class="cg-hint">${on.length} elegidos, mínimo 2</span></div>
          ${trainer ? field('Acotar a un grupo (opcional)', 'Todos los grupos', { chevron: true }) : ''}
          <div class="cp-pick">${sorted.map((r) => `<label><input type="checkbox"${on.includes(r.name) ? ' checked' : ''}><span class="avatar">${r.initials}</span>${r.name}${r.you ? ' (vos)' : ''}</label>`).join('')}</div></div></aside>
      </div></section>`;
  };

  window.PC.competitions = (ctx) => {
    const trainer = ctx.role === 'trainer';
    const all = window.TEAM[ctx.role].competitions;
    const state = STATES.some(([id]) => id === q.get('state')) ? q.get('state') : 'active';
    const list = all.filter((c) => stateOf(c) === state);
    const sel = list.find((c) => c.id === q.get('item')) || list[0];
    const wait = all.find((c) => c.state === 'pending');
    return `<div class="cp-bar"><nav class="cal-seg" aria-label="Estado">${STATES.map(([id, label]) => `<a href="${base()}&state=${id}"${id === state ? ' aria-current="true"' : ''}>${label} <span class="num">${all.filter((c) => stateOf(c) === id).length}</span></a>`).join('')}</nav>
        <div><button class="pc-select" data-noop aria-expanded="false">${icon('filter')}Filtros${icon('chevron-down')}</button><a class="btn btn-tonal" href="${P.href('team', 'new-competition')}">${icon('plus')}Nueva competencia</a></div></div>
      ${state === 'active' && wait && trainer ? `<section class="pc-request"><p><b>${wait.name}, por aprobar</b><span>${wait.by}, empieza el ${wait.dates.replace('Desde el ', '')}</span></p><div><a class="btn btn-quiet" href="${to(wait)}">Revisar</a></div></section>` : ''}
      <div class="ct is-comp${q.get('open') === '1' ? ' is-open' : ''}"><div class="ct-list"><div class="card ct-rows">${list.map((c) => item(c, sel, trainer)).join('')}</div></div>
        <section class="ct-detail" aria-label="Detalle">${detail(sel, trainer)}</section></div>`;
  };
})();
