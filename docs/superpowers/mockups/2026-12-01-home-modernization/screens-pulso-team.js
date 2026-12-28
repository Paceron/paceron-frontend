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
  const U = window.PULSO;

  // Una cuota al día no se marca: el pie dice cuántas son.
  const person = (r) => `<div><span class="avatar">${r.initials}</span>
      <p class="who"><span class="name"><b>${r.name}</b>${r.sub === 'activo' ? '' : T.pill(r.sub)}</span><small>${window.CAL.grp(r.group)} · ${r.sessions == null ? 'sin actividad' : `${r.sessions} sesiones<span class="km"> · ${r.km} km</span>`}</small></p>
      ${r.rate == null ? '' : `<span class="meter"><b class="num">${r.rate} %</b><span class="bar" aria-hidden="true"><span${T.low(r.rate)} style="width:${r.rate}%"></span></span></span>`}${menu(r)}</div>`;

  // El plantel se lee en dos tandas: a quién mirar y quién viene bien. La barra
  // de arriba reparte a todos y sirve de filtro.
  function roster(ctx) {
    if (ctx.role !== 'trainer') return mates();
    const all = T.trainer.roster;
    const low = all.filter((r) => r.rate != null && r.rate < 80).sort((a, b) => a.rate - b.rate);
    const none = all.filter((r) => r.rate == null);
    const ok = all.filter((r) => r.rate >= 80).sort((a, b) => b.rate - a.rate);
    const seg = (cls, n, label) => `<button class="${cls}" style="flex-grow:${n}" data-noop aria-pressed="false"><i></i><b class="num">${n}</b><span>${label}</span></button>`;
    const col = (title, sub, list) => `<section class="card tm-half"><header><h2>${title}</h2><span>${sub}</span></header>${list.map(person).join('')}</section>`;
    return `${requests()}
      <div class="tm-split" role="group" aria-label="Filtrar por cumplimiento">${seg('is-low', low.length, 'bajo 80 %')}${seg('is-ok', ok.length, '80 % o más')}${seg('is-none', none.length, 'sin datos')}</div>
      <div class="tm-tools">${search()}${U.select('Todos los grupos')}<button class="tm-chip" data-noop>${icon('alert', 'icon-sm')} Cuota vencida: ${T.owed}</button><span class="count">Últimos 30 días</span></div>
      <div class="tm-halves">${col('Para mirar', 'cumplimiento más bajo primero', [...low, ...none])}${col('Vienen bien', 'cumplimiento más alto primero', ok)}</div>
      <p class="tm-foot">${all.filter((r) => r.sub === 'activo').length} corredores con la cuota al día. La cuota mensual es de $ 15.000.</p>`;
  }

  function groups() {
    return `<div class="tm-groups">${T.trainer.groups.map((g) => {
        const list = T.trainer.roster.filter((r) => r.group === g.name);
        const rated = list.filter((r) => r.rate != null);
        const low = rated.filter((r) => r.rate < 80).sort((a, b) => a.rate - b.rate);
        const avg = Math.round(rated.reduce((n, r) => n + r.rate, 0) / rated.length);
        const [when, what] = g.next.split(', ');
        return `<section class="card tm-group"${window.CAL.groupAttr(g.name)}><header class="head"><div><h2>${g.name}</h2><small>${g.members} corredores${g.default ? ', grupo principal' : ''}</small></div>
          <div class="page-actions"><button class="icon-btn" data-noop aria-label="Editar ${g.name}">${icon('edit', 'icon-sm')}</button>${g.default ? '' : `<button class="icon-btn tm-icon-danger" data-noop aria-label="Eliminar ${g.name}">${icon('trash', 'icon-sm')}</button>`}</div></header>
          <div class="tm-gavg"><b class="num">${avg} %</b><span>cumplimiento promedio, últimos 30 días</span>
            <div class="tm-dots" role="img" aria-label="${rated.length - low.length} de ${rated.length} corredores llegan al 80 %">${rated.sort((a, b) => a.rate - b.rate).map((r) => `<i${T.low(r.rate)} style="height:${r.rate}%"></i>`).join('')}</div></div>
          <div><h3>Bajo 80 %: <span class="num">${low.length}</span></h3><ul class="tm-lows">${low.slice(0, 3).map((r) => `<li><span class="avatar">${r.initials}</span>${r.name}<b class="num">${r.rate} %</b></li>`).join('')}</ul>
            <a class="u-link" href="${href('roster')}">Ver los ${g.members} corredores${icon('chevron', 'icon-sm')}</a></div>
          <footer><p><small>Próxima sesión</small><b>${what}, ${when.toLowerCase()}</b></p><button class="btn btn-tonal btn-sm" data-noop>${icon('calendar', 'icon-sm')} Calendario</button></footer></section>`;
      }).join('')}</div>
      <div><button class="btn btn-ghost" data-noop>${icon('plus', 'icon-sm')} Agregar grupo</button></div>`;
  }

  // El ranking como carrera: cada corredor en su carril, a la distancia que
  // lleva. A la derecha, lo que le falta para alcanzar al de adelante.
  function leaderboard(ctx) {
    const rows = mine(ctx).leaderboard;
    const km = (r) => parseFloat(r.value.replace(',', '.'));
    const gap = (i) => (i ? `a ${(km(rows[i - 1]) - km(rows[i])).toFixed(1).replace('.', ',')} km del ${i}.º` : 'va primero');
    return `<section class="card tm-race"><header><h2>Quién corrió más</h2><div class="u-selects">${U.select('Distancia')}${U.select('Este mes')}</div></header>
      <ol>${rows.map((r, i) => `<li class="${r.you ? 'is-you' : ''}${i ? '' : ' is-first'}"><b class="pos num">${r.pos}</b>
        <p class="who"><b>${r.name}${r.you ? ' (vos)' : ''}</b><small>${T.groupOf(r.name)}</small></p>
        <div class="lane"><span style="width:${r.pct}%"><span class="avatar">${r.initials}</span></span></div>
        <p class="val"><b class="num">${r.value}</b><small class="num">${gap(i)}</small></p></li>`).join('')}</ol></section>`;
  }

  function competitions(ctx) {
    const trainer = ctx.role === 'trainer';
    const list = mine(ctx).competitions;
    const progress = { 'Desafío de diciembre': 5, 'Vuelta al parque': 10 };
    return `<div class="tm-bar">${compTabs(list)}${newComp()}</div>
      ${T.pendingRows(list, trainer)}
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
