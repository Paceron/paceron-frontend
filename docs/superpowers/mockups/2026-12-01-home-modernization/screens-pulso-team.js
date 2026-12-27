// Equipo — dirección Pulso: el roster ordenado por cumplimiento, el ranking como
// podio.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('team', v);
  const T = window.TEAM;
  const mine = (ctx) => (ctx.role === 'trainer' ? T.trainer : T.runner);
  const meta = (ctx) => (ctx.role === 'trainer' ? T.meta : T.runnerMeta);

  function header(ctx) {
    const t = meta(ctx);
    const trainer = ctx.role === 'trainer';
    return `<header class="tm-head">
      <span class="tm-crest" aria-hidden="true">${t.initials}</span>
      <div>
        <h1>${t.team}</h1>
        <p class="tm-meta">${t.location} · ${t.members} corredores · ${window.CAL.plural(t.groups, 'grupo', 'grupos')}</p>
      </div>
      <div class="tm-head-actions">
        <button class="btn btn-quiet btn-sm" data-noop>${icon('info', 'icon-sm')} Sobre el equipo</button>
        ${trainer
          ? `<button class="btn btn-ghost btn-sm" data-noop>${icon('edit', 'icon-sm')} Editar</button>
             <button class="btn btn-primary btn-sm" data-noop>${icon('send', 'icon-sm')} Invitar</button>`
          : `<button class="btn btn-quiet is-danger btn-sm" data-noop>${icon('logout', 'icon-sm')} Salir del grupo</button>`}
      </div>
    </header>`;
  }

  function subscription(ctx) {
    if (ctx.role !== 'runner') return '';
    const s = T.runner.subscription;
    return `<div class="tm-banner">
      <div class="who"><span class="badge">${icon('card', 'icon-sm')}</span>
        <div><b>Membresía al día</b><small>Próxima cuota: ${s.fee}, vence el ${s.next}</small></div></div>
      <button class="btn btn-tonal btn-sm" data-noop>Pagar cuota</button>
    </div>`;
  }

  function bar(ctx, view) {
    const items = [['roster', 'Corredores'], ctx.role === 'trainer' && ['groups', 'Grupos'], ['leaderboard', 'Leaderboard'], ['competitions', 'Competencias'], ['performance', 'Rendimiento']].filter(Boolean);
    return `<div class="tm-bar"><div class="tabs" role="group" aria-label="Vista">${items.map(([v, label]) => `<a href="${v === 'performance' ? window.PACERON.href('performance', 'metrics') : href(v)}" ${v === view ? 'aria-current="true"' : ''}>${label}</a>`).join('')}</div></div>`;
  }

  function requests() {
    return `<div class="tm-requests">${T.trainer.requests.map((r) => `<div class="tm-request">
        <span class="avatar">${r.initials}</span>
        <div class="grow"><b>${r.name} quiere entrar al equipo</b><small>${r.email} · ${r.when}</small></div>
        <div class="page-actions"><button class="btn btn-quiet btn-sm" data-noop>Rechazar</button><button class="btn btn-tonal btn-sm" data-noop>${icon('check', 'icon-sm')} Aceptar</button></div>
      </div>`).join('')}</div>`;
  }

  const search = () => `<label class="tm-search">${icon('search', 'icon-sm')}<input type="search" placeholder="Buscar por nombre o email" aria-label="Buscar corredor"></label>`;
  const menu = (r) => `<button class="tm-more" data-noop aria-label="Acciones de ${r.name}">${icon('more', 'icon-sm')}</button>`;

  // Compañeros: lo que un corredor puede ver.
  const mates = () => `<div class="card"><div class="section-head"><h2 class="card-title">Tus compañeros</h2></div>
      <div class="tm-mates">${T.runner.roster.map((r) => `<div><span class="avatar${r.you ? ' accent' : ''}">${r.initials}</span><p><b>${r.name}${r.you ? ' (vos)' : ''}</b><small>${r.since} en el equipo · General</small></p></div>`).join('')}</div></div>`;

  const compActions = (c, trainer) => {
    if (c.state === 'pending') return trainer ? `<button class="btn btn-quiet btn-sm" data-noop>Rechazar</button><button class="btn btn-tonal btn-sm" data-noop>${icon('check', 'icon-sm')} Aprobar</button>` : '<button class="btn btn-quiet btn-sm" data-noop>Cancelar propuesta</button>';
    return `<button class="btn btn-quiet btn-sm" data-noop>Participantes</button><button class="btn btn-quiet btn-sm" data-noop>Ranking</button>${c.route ? '<button class="btn btn-quiet btn-sm" data-noop>Intentos</button>' : ''}${c.route && !trainer ? `<button class="btn btn-primary btn-sm ss-app" data-noop>${icon('play', 'icon-sm')} Correr</button>` : ''}`;
  };
  const compTabs = (list) => `<div class="cal-seg tm-comp-tabs" role="group" aria-label="Estado"><a href="#" data-noop aria-current="true">Activas: ${list.filter((c) => c.state === 'active').length}</a><a href="#" data-noop>Pendientes: ${list.filter((c) => c.state === 'pending').length}</a><a href="#" data-noop>Finalizadas</a></div>`;
  const newComp = () => `<button class="btn btn-tonal btn-sm" data-noop>${icon('plus', 'icon-sm')} Nueva competencia</button>`;
  const pickers = () => `<div class="tm-fields"><div class="tm-field"><span class="k">Métrica</span><span class="box">Distancia${icon('chevron-down', 'icon-sm')}</span></div><div class="tm-field"><span class="k">Período</span><span class="box">Este mes${icon('chevron-down', 'icon-sm')}</span></div></div>`;

  function roster(ctx) {
    if (ctx.role !== 'trainer') return mates();
    const rows = [...T.trainer.roster].sort((a, b) => (b.rate ?? -1) - (a.rate ?? -1));
    return `${requests()}<div class="tm-tools">${search()}<button class="tm-chip" data-noop>Todos los grupos ${icon('chevron-down', 'icon-sm')}</button><button class="tm-chip" data-noop>${icon('sort', 'icon-sm')} Cumplimiento</button><button class="tm-chip" data-noop>Cuota vencida: ${T.owed}</button><span class="count">Últimos 30 días</span></div>
      <div class="card tm-pulse-list">${rows.map((r) => `<div><span class="avatar">${r.initials}</span>
        <p class="who"><b>${r.name}</b><small>${window.CAL.grp(r.group)}${r.sessions == null ? '' : ` · ${r.sessions} sesiones · ${r.km} km`}</small></p>
        <span class="meter"><span class="bar" aria-hidden="true"><span style="width:${r.rate ?? 0}%"></span></span><b class="num">${r.rate == null ? 'Sin datos' : `${r.rate} %`}</b></span>
        <span class="state">${r.sub === 'activo' ? '' : T.pill(r.sub)}</span>${menu(r)}</div>`).join('')}</div>`;
  }

  function groups() {
    return `<div class="tm-bar"><h2 class="tm-h2">2 grupos</h2><button class="btn btn-tonal btn-sm" data-noop>${icon('plus', 'icon-sm')} Agregar grupo</button></div>
      <div class="tm-groups">${T.trainer.groups.map((g) => {
        const list = T.trainer.roster.filter((r) => r.group === g.name);
        const rated = list.filter((r) => r.rate != null);
        const avg = Math.round(rated.reduce((n, r) => n + r.rate, 0) / rated.length);
        return `<div class="card tm-group"><div class="head"><div><h2>${g.name}${g.default ? ' <span class="pill pill-accent">Principal</span>' : ''}</h2><small>${g.members} corredores</small></div>
          <div class="page-actions"><button class="icon-btn" data-noop aria-label="Calendario de ${g.name}">${icon('calendar', 'icon-sm')}</button><button class="icon-btn" data-noop aria-label="Editar ${g.name}">${icon('edit', 'icon-sm')}</button>${g.default ? '' : `<button class="icon-btn tm-icon-danger" data-noop aria-label="Eliminar ${g.name}">${icon('trash', 'icon-sm')}</button>`}</div></div>
          <div class="tm-gavg"><b class="num">${avg} %</b><span>cumplimiento promedio de quienes tienen datos</span></div>
          <div class="next">${icon('clock', 'icon-sm')}<span>${g.next}</span></div>
          <div class="tm-faces">${list.map((r) => `<span class="avatar" title="${r.name}">${r.initials}</span>`).join('')}</div></div>`;
      }).join('')}</div>`;
  }

  function leaderboard(ctx) {
    const rows = mine(ctx).leaderboard;
    const order = [rows[1], rows[0], rows[2]];
    return `<div class="card">${pickers()}
        <div class="tm-podium">${order.map((r) => `<div data-pos="${r.pos}"${r.you ? ' class="is-you"' : ''}><span class="avatar lg">${r.initials}</span><b>${r.name}${r.you ? ' (vos)' : ''}</b><span class="step"><b class="num">${r.pos}</b><small class="num">${r.value}</small></span></div>`).join('')}</div>
        <div class="tm-board">${rows.slice(3).map((r) => `<div class="${r.you ? 'is-you' : ''}"><b class="num">${r.pos}</b><span class="avatar">${r.initials}</span><span class="who">${r.name}</span><span class="bar" aria-hidden="true"><span style="width:${r.pct}%"></span></span><b class="num">${r.value}</b></div>`).join('')}</div></div>`;
  }

  function competitions(ctx) {
    const trainer = ctx.role === 'trainer';
    const list = mine(ctx).competitions;
    const progress = { 'Desafío de diciembre': 5, 'Vuelta al parque': 10 };
    return `<div class="tm-bar">${compTabs(list)}${newComp()}</div>
      ${list.filter((c) => c.state === 'pending').map((c) => `<div class="tm-request"><div class="grow"><b>${c.name}</b><small>${c.by} · ${c.kind}, ${c.detail} · ${c.dates}</small></div><div class="page-actions">${compActions(c, trainer)}</div></div>`).join('')}
      <div class="grid-2">${list.filter((c) => c.state === 'active').map((c) => `<div class="card tm-comp"><div class="head"><h2>${c.name}</h2><small>${c.left}</small></div><div class="bar" role="img" aria-label="Avance del plazo"><span style="width:${progress[c.name]}%"></span></div>
        <div class="tm-lead"><small>Va primero</small><b>${c.leader}</b></div><div class="meta">${c.kind} · ${c.detail} · ${c.participants} participantes</div><div class="page-actions">${compActions(c, trainer)}</div></div>`).join('')}</div>`;
  }

  const views = { roster, groups, leaderboard, competitions };

  S.pulso = Object.assign(S.pulso || {}, {
    team(ctx) {
      const view = ctx.view || 'roster';
      return `<section class="page tm tm-pulso">
        ${header(ctx)}
        ${subscription(ctx)}
        ${bar(ctx, view)}
        ${(views[view] || roster)(ctx)}
      </section>`;
    },
  });
})();
