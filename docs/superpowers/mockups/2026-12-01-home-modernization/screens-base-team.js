// Equipo — dirección Base: el detalle real del equipo, con el roster como tabla.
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
    return `<header class="card tm-head">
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

  const panel = (ic, title, body, action = '') => `<div class="card b-panel"><div class="b-panel-head"><span class="b-panel-icon">${icon(ic, 'icon-sm')}</span><b>${title}</b>${action ? `<span class="b-panel-action">${action}</span>` : ''}</div><div class="b-panel-body">${body}</div></div>`;

  function roster(ctx) {
    if (ctx.role !== 'trainer') return mates();
    const rows = T.trainer.roster;
    return `${requests()}${panel('users', `Corredores (${rows.length})`, `
      <div class="tm-tools">${search()}<button class="tm-chip" data-noop>Todos los grupos ${icon('chevron-down', 'icon-sm')}</button><button class="tm-chip" data-noop>Cuota vencida: ${T.owed}</button><span class="count">Actividad de los últimos 30 días</span></div>
      <table class="table tm-table"><thead><tr><th>Corredor</th><th>Grupo</th><th>Cuota</th><th class="right">Sesiones</th><th class="right">Cumplimiento</th><th>En el equipo</th><th><span class="tm-sr">Acciones</span></th></tr></thead>
      <tbody>${rows.map((r) => `<tr><td><span class="tm-person"><span class="avatar">${r.initials}</span><span><b>${r.name}</b><small>${r.email}</small></span></span></td><td>${window.CAL.grp(r.group)}</td><td>${T.pill(r.sub)}</td><td class="right num">${r.sessions ?? '–'}</td><td class="right num">${r.rate == null ? '–' : `${r.rate} %`}</td><td>${r.since}</td><td>${menu(r)}</td></tr>`).join('')}</tbody></table>
      <div class="tm-stack">${rows.map((r) => `<div><span class="avatar">${r.initials}</span><p><b>${r.name}</b><small>${r.group} · ${r.sessions == null ? 'sin actividad' : `${r.sessions} ses. · ${r.rate} %`}</small></p>${T.pill(r.sub)}${menu(r)}</div>`).join('')}</div>`)}`;
  }

  function groups() {
    return panel('users', 'Grupos', T.trainer.groups.map((g) => {
      const list = T.trainer.roster.filter((r) => r.group === g.name);
      return `<div class="b-group"><div class="b-group-head"><span class="b-group-icon">${icon('users', 'icon-sm')}</span>
          <div class="b-group-main"><b>${g.name}${g.default ? ' <span class="pill pill-accent">Principal</span>' : ''}</b><small>${g.members} corredores · Próxima: ${g.next}</small></div>
          <div class="b-group-actions"><button class="icon-btn" data-noop aria-label="Calendario de ${g.name}">${icon('calendar', 'icon-sm')}</button><button class="icon-btn" data-noop aria-label="Editar ${g.name}">${icon('edit', 'icon-sm')}</button>${g.default ? '' : `<button class="icon-btn tm-icon-danger" data-noop aria-label="Eliminar ${g.name}">${icon('trash', 'icon-sm')}</button>`}</div></div>
        <div class="b-group-members">${list.map((r) => `<span class="b-member"><span class="avatar">${r.initials}</span>${r.name}</span>`).join('')}</div></div>`;
    }).join(''), `<button class="btn btn-tonal btn-sm" data-noop>${icon('plus', 'icon-sm')} Agregar grupo</button>`);
  }

  function leaderboard(ctx) {
    return panel('trophy', 'Leaderboard', `${pickers()}<div class="tm-board">${mine(ctx).leaderboard.map((r) => `<div class="${r.you ? 'is-you' : ''}"><b class="num">${r.pos}</b><span class="avatar">${r.initials}</span><span class="who">${r.name}${r.you ? ' (vos)' : ''}</span><span class="bar" aria-hidden="true"><span style="width:${r.pct}%"></span></span><b class="num">${r.value}</b></div>`).join('')}</div>`);
  }

  function competitions(ctx) {
    const trainer = ctx.role === 'trainer';
    const list = mine(ctx).competitions;
    const card = (c) => `<div class="card tm-comp"><div class="head"><h2>${c.name}</h2><span class="pill ${c.state === 'active' ? 'pill-accent' : 'pill-amber'}">${c.state === 'active' ? 'Activa' : 'Pendiente'}</span></div>
      <div class="meta">${c.kind} · ${c.detail} · ${c.dates}</div><p>${c.leader ? `Va primero ${c.leader}` : c.by}</p><div class="foot"><span>${c.left}</span>${c.participants ? `<span>${c.participants} participantes</span>` : ''}</div><div class="page-actions">${compActions(c, trainer)}</div></div>`;
    const pending = list.filter((c) => c.state === 'pending');
    return `<div class="tm-bar">${compTabs(list)}${newComp()}</div><div class="grid-2">${list.filter((c) => c.state === 'active').map(card).join('')}</div>
      ${pending.length ? `<h2 class="tm-h2">${trainer ? 'Esperan tu aprobación' : 'Esperan aprobación'}</h2><div class="grid-2">${pending.map(card).join('')}</div>` : ''}`;
  }

  const views = { roster, groups, leaderboard, competitions };

  S.base = Object.assign(S.base || {}, {
    team(ctx) {
      const view = ctx.view || 'roster';
      return `<section class="page tm tm-base">
        ${header(ctx)}
        ${subscription(ctx)}
        ${bar(ctx, view)}
        ${(views[view] || roster)(ctx)}
      </section>`;
    },
  });
})();
