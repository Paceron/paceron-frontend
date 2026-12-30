// Equipo — dirección Pista: el roster ordenado por lo que hay que resolver.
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
          : `<button class="btn btn-quiet btn-sm" data-noop>${icon('logout', 'icon-sm')} Salir del grupo</button>`}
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
    const rows = T.trainer.roster;
    const lane = (r) => `<div class="tm-lane"><span class="avatar">${r.initials}</span>
        <div class="who"><b>${r.name}</b><small>${window.CAL.grp(r.group)} · ${r.since} en el equipo</small></div>
        <span class="tm-cell num"><b>${r.sessions ?? '–'}</b><small>sesiones</small></span><span class="tm-cell num"><b>${r.km ?? '–'}</b><small>km</small></span><span class="tm-cell num"><b>${r.rate == null ? '–' : `${r.rate} %`}</b><small>cumplido</small></span>${menu(r)}</div>`;
    const block = (id, title, list) => `<section class="tm-section" data-tone="${T.status[id].tone}"><h2>${title}<span class="num">${list.length}</span></h2>${list.map(lane).join('')}</section>`;
    const by = (id) => rows.filter((r) => r.sub === id);
    return `${requests()}<div class="split"><div class="stack">
        <div class="tm-tools">${search()}<span class="count">Actividad de los últimos 30 días</span></div>
        ${block('vencido', 'Cuota vencida', by('vencido'))}${block('prueba', 'En prueba', by('prueba'))}${block('activo', 'Al día', by('activo'))}</div>
      <aside class="stack"><div class="card"><h2 class="card-title">Grupos</h2><div class="list">${T.trainer.groups.map((g) => `<a class="row" href="${href('groups')}"><div class="row-main"><b>${g.name}</b><small>${g.members} corredores · ${g.next}</small></div>${icon('chevron', 'icon-sm')}</a>`).join('')}</div></div>
        <div class="card"><h2 class="card-title">Cuotas</h2><dl class="p-ledger"><div><dt>Cuota mensual</dt><dd class="num">$ 15.000</dd></div><div><dt>Vencidas</dt><dd class="num">${T.owed}</dd></div></dl><a class="btn btn-quiet btn-sm" style="margin-top:12px" href="${window.PACERON.href('finances')}">Ver cobros</a></div></aside></div>`;
  }

  function groups() {
    return `<div class="tm-bar"><h2 class="tm-h2">2 grupos</h2><button class="btn btn-tonal btn-sm" data-noop>${icon('plus', 'icon-sm')} Agregar grupo</button></div>${T.trainer.groups.map((g) => {
      const list = T.trainer.roster.filter((r) => r.group === g.name);
      return `<section class="tm-gband card"${window.CAL.groupAttr(g.name)}><div><span class="tm-gcount num">${g.members}</span><small>corredores</small></div>
        <div><h2>${g.name}${g.default ? ' <span class="pill pill-accent">Principal</span>' : ''}</h2><p>${icon('clock', 'icon-sm')}${g.next}</p><p class="tm-names">${list.map((r) => r.name).join(', ')}</p></div>
        <div class="page-actions"><button class="btn btn-quiet btn-sm" data-noop>${icon('calendar', 'icon-sm')} Calendario</button><button class="btn btn-ghost btn-sm" data-noop>${icon('edit', 'icon-sm')} Editar</button>${g.default ? '' : `<button class="icon-btn tm-icon-danger" data-noop aria-label="Eliminar ${g.name}">${icon('trash', 'icon-sm')}</button>`}</div></section>`;
    }).join('')}`;
  }

  // Tabla de tiempos: posición, marca y distancia al primero.
  function leaderboard(ctx) {
    const rows = mine(ctx).leaderboard;
    const km = (r) => parseFloat(r.value.replace(',', '.'));
    const side = `<aside class="card"><h2 class="card-title">Competencias activas</h2><div class="list">${mine(ctx).competitions.filter((c) => c.state === 'active').map((c) => `<a class="row" href="${href('competitions')}"><div class="row-main"><b>${c.name}</b><small>${c.leader}</small><small>${c.left}</small></div>${icon('chevron', 'icon-sm')}</a>`).join('')}</div></aside>`;
    return `<div class="split"><div class="card">${pickers()}<div class="tm-times">${rows.map((r) => `<div class="${r.you ? 'is-you' : ''}"><b class="num">${r.pos}</b><span class="avatar">${r.initials}</span><span class="who"><b>${r.name}${r.you ? ' (vos)' : ''}</b><small>${T.groupOf(r.name)}</small></span><b class="num">${r.value}</b><span class="num gap">${r.pos === 1 ? 'primero' : `a ${(km(rows[0]) - km(r)).toFixed(1).replace('.', ',')} km`}</span></div>`).join('')}</div></div>${side}</div>`;
  }

  function competitions(ctx) {
    const trainer = ctx.role === 'trainer';
    const list = mine(ctx).competitions;
    return `<div class="tm-bar">${compTabs(list)}${newComp()}</div>${T.pendingRows(list, trainer)}<div class="card tm-clist">${list.filter((c) => c.state === 'active').map((c) => `<article>
        <div class="when"><b>${c.dates}</b><small>${c.left}</small></div>
        <div class="what"><h2>${c.name}</h2><p>${c.kind} · ${c.detail}</p><p class="lead">Va primero <b>${c.leader}</b></p></div>
        <div class="page-actions">${compActions(c, trainer)}</div></article>`).join('')}</div>`;
  }

  const views = { roster, groups, leaderboard, competitions };

  S.pista = Object.assign(S.pista || {}, {
    team(ctx) {
      const view = ctx.view || 'roster';
      return `<section class="page tm tm-pista">
        ${header(ctx)}
        ${bar(ctx, view)}
        ${subscription(ctx)}
        ${(views[view] || roster)(ctx)}
      </section>`;
    },
  });
})();
