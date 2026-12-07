// Equipo — dirección Base: el detalle real del equipo.
// Encabezado con identidad y acciones icono, aviso de membresía del corredor,
// pestañas Corredores / Grupos / Leaderboard / Competencias / Rendimiento, y
// solicitudes de ingreso arriba del roster (como en la app). Sin tarjetas de
// resumen ni columnas de adherencia: esos números no viven en esta pantalla.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('team', v);

  const meta = (ctx) => (ctx.role === 'trainer' ? window.TEAM.meta : window.TEAM.runnerMeta);
  const eyebrow = (ctx, t) => (ctx.role === 'trainer' ? `Equipo · desde ${t.since}` : `Equipo · grupo ${t.group}`);

  function header(ctx) {
    const t = meta(ctx);
    const trainer = ctx.role === 'trainer';
    const initials = t.team.split(' ').filter((w) => w[0] === w[0].toUpperCase()).map((w) => w[0]).slice(0, 2).join('');
    return `<header class="card tm-head">
      <span class="tm-crest" aria-hidden="true">${initials}</span>
      <div>
        <span class="tm-eyebrow">${eyebrow(ctx, t)}</span>
        <div class="tm-title"><h1>${t.team}</h1><span class="pill pill-accent">${t.status}</span></div>
        <p class="tm-meta">${icon('pin', 'icon-sm')}${t.location} · ${t.members} corredores · ${t.groups} ${t.groups === 1 ? 'grupo' : 'grupos'}</p>
      </div>
      <div class="tm-head-actions">
        <button class="btn btn-ghost btn-sm" data-noop>${icon('info', 'icon-sm')} Sobre el equipo</button>
        ${trainer
          ? `<button class="btn btn-ghost btn-sm" data-noop>${icon('edit', 'icon-sm')} Editar</button>
             <button class="icon-btn tm-icon-danger" data-noop aria-label="Eliminar equipo">${icon('trash', 'icon-sm')}</button>`
          : `<button class="btn btn-ghost btn-sm is-danger" data-noop>${icon('logout', 'icon-sm')} Salir del grupo</button>`}
      </div>
    </header>`;
  }

  function subscription(ctx) {
    if (ctx.role !== 'runner') return '';
    const s = window.TEAM.runner.subscription;
    return `<div class="tm-banner">
      <div class="who">
        <span class="badge">${icon('card', 'icon-sm')}</span>
        <div><b>Membresía ${s.state.toLowerCase()}</b><small>Próxima cuota · vence ${s.next} · ${s.fee}</small></div>
      </div>
      <button class="btn btn-ghost btn-sm" data-noop>Ver membresía</button>
    </div>`;
  }

  function bar(ctx, view) {
    const trainer = ctx.role === 'trainer';
    const items = [
      ['roster', 'Corredores'],
      ['groups', 'Grupos', trainer],
      ['leaderboard', 'Leaderboard'],
      ['competitions', 'Competencias'],
      ['performance', 'Rendimiento'],
    ];
    const seg = items
      .filter(([, , only]) => only === undefined || only === true)
      .map(([v, label]) => `<a href="${v === 'performance' ? window.PACERON.href('performance', 'metrics') : href(v)}" ${v === view ? 'aria-current="true"' : ''}>${label}</a>`)
      .join('');
    return `<div class="tm-bar">
      <div class="cal-seg" role="group" aria-label="Vista">${seg}</div>
      <div class="page-actions">
        ${trainer
          ? `<button class="btn btn-ghost btn-sm" data-noop>${icon('send', 'icon-sm')} Invitar</button>
             <button class="icon-btn" data-noop aria-label="Ver solicitudes pendientes">${icon('bell', 'icon-sm')}<span class="dot"></span></button>`
          : ''}
      </div>
    </div>`;
  }

  function tools(ctx, rows) {
    const trainer = ctx.role === 'trainer';
    return `<div class="b-tools">
      <label class="tm-search">${icon('search', 'icon-sm')}
        <input type="search" placeholder="${trainer ? 'Buscar corredor por nombre o mail' : 'Buscar corredor por nombre'}" aria-label="Buscar corredor">
      </label>
      <div class="tm-chip is-select" role="button" tabindex="0"><span>Grupo</span><b>Todos</b>${icon('chevron-down', 'icon-sm')}</div>
    </div>`;
  }

  function requests(ctx) {
    if (ctx.role !== 'trainer') return '';
    const rows = window.TEAM.trainer.requests;
    if (!rows.length) return '';
    return `<div class="card b-panel">
      <div class="b-panel-head">
        <span class="b-panel-icon">${icon('bell', 'icon-sm')}</span>
        <b>Solicitudes de ingreso</b>
        <span class="pill pill-accent">${rows.length} pendiente</span>
      </div>
      <div class="b-panel-body">
        ${rows.map((r) => `<div class="b-item">
          <span class="avatar">${r.initials}</span>
          <div class="b-item-main"><b>${r.name}</b><small>${r.email} · ${r.group} · ${r.when}</small></div>
          <div class="b-item-actions">
            <button class="btn btn-ghost btn-sm" data-noop>Rechazar</button>
            <button class="btn btn-primary btn-sm" data-noop>${icon('check', 'icon-sm')} Aceptar</button>
          </div>
        </div>`).join('')}
      </div>
    </div>`;
  }

  function roster(ctx) {
    const rows = (ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner).roster;
    const trainer = ctx.role === 'trainer';
    return `${requests(ctx)}
      <div class="card b-panel">
        <div class="b-panel-head">
          <span class="b-panel-icon">${icon('users', 'icon-sm')}</span>
          <b>Corredores</b>
          <span class="pill">${rows.length}</span>
        </div>
        <div class="b-panel-body">
          ${tools(ctx, rows)}
          <div class="b-people">
            ${rows.map((r) => `<div class="b-person${r.you ? ' is-you' : ''}">
              <span class="avatar">${r.initials}</span>
              <div class="b-person-main">
                <b>${r.name}${r.you ? ' · Vos' : ''}</b>
                <small>${r.group}</small>
              </div>
              ${r.status === 'Activo' ? '<span class="pill pill-accent">Activo</span>' : ''}
              <button class="icon-btn" data-noop aria-label="Acciones de ${r.name}">${icon('more', 'icon-sm')}</button>
            </div>`).join('')}
          </div>
        </div>
      </div>`;
  }

  function groups() {
    return `<div class="card b-panel">
      <div class="b-panel-head">
        <span class="b-panel-icon">${icon('users', 'icon-sm')}</span>
        <b>Grupos</b>
        <button class="btn btn-ghost btn-sm b-panel-action" data-noop>${icon('plus', 'icon-sm')} Agregar grupo</button>
      </div>
      <div class="b-panel-body">
        ${window.TEAM.trainer.groups.map((g, i) => `<div class="b-group">
          <div class="b-group-head">
            <span class="b-group-icon">${icon('users', 'icon-sm')}</span>
            <div class="b-group-main">
              <b>${g.name}${g.default ? ' <span class="pill pill-accent">Principal</span>' : ''}</b>
              <small>${g.members} corredores · ${g.level}</small>
            </div>
            <div class="b-group-actions">
              <button class="icon-btn" data-noop aria-label="Ver calendario de ${g.name}">${icon('calendar', 'icon-sm')}</button>
              <button class="icon-btn" data-noop aria-label="Editar grupo ${g.name}">${icon('edit', 'icon-sm')}</button>
              ${g.default ? '' : `<button class="icon-btn tm-icon-danger" data-noop aria-label="Eliminar grupo ${g.name}">${icon('trash', 'icon-sm')}</button>`}
            </div>
          </div>
          ${i === 0 ? `<div class="b-group-members">
            ${window.TEAM.trainer.roster.filter((r) => r.group === g.name).slice(0, 3).map((r) => `<span class="b-member"><span class="avatar sm">${r.initials}</span>${r.name.split(' ')[0]}</span>`).join('')}
            <span class="b-more">+${g.members - 3} más</span>
          </div>` : ''}
        </div>`).join('')}
      </div>
    </div>`;
  }

  function leaderboard(ctx) {
    const rows = (ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner).leaderboard;
    return `<div class="card b-panel">
      <div class="b-panel-head">
        <span class="b-panel-icon">${icon('trophy', 'icon-sm')}</span>
        <b>Leaderboard</b>
      </div>
      <div class="b-panel-body">
        <div class="b-filters">
          <label class="b-field"><span class="k">Métrica</span><span class="box">Mejor tiempo ${icon('chevron-down', 'icon-sm')}</span></label>
          <label class="b-field"><span class="k">Período</span><span class="box">Mes ${icon('chevron-down', 'icon-sm')}</span></label>
        </div>
        <p class="b-range">${icon('calendar', 'icon-sm')} 01/12/2026 – 31/12/2026</p>
        <div class="b-rank">
          ${rows.map((r) => `<div class="b-rank-row${r.you ? ' is-you' : ''}">
            <span class="b-rank-pos">${r.pos}</span>
            <span class="avatar">${r.initials}</span>
            <div class="b-rank-main"><b>${r.name}${r.you ? ' · Vos' : ''}</b><small>${r.group}</small></div>
            <b class="num">${r.time}</b>
          </div>`).join('')}
        </div>
      </div>
    </div>`;
  }

  function competitions(ctx) {
    const trainer = ctx.role === 'trainer';
    const list = (trainer ? window.TEAM.trainer : window.TEAM.runner).competitions;
    return `<div class="b-panel-head is-bare">
        <div class="b-panel-title"><span class="b-panel-icon">${icon('flag', 'icon-sm')}</span><b>Competencias</b><span class="b-panel-sub">${list.length} competencias</span></div>
        ${trainer ? `<button class="btn btn-primary btn-sm b-panel-action" data-noop>${icon('plus', 'icon-sm')} Nueva competencia</button>` : ''}
      </div>
      <div class="grid-2">${list.map((c) => `
        <div class="card tm-comp">
          <div class="head"><h2>${c.name}</h2><span class="pill ${c.state === 'Activa' ? 'pill-accent' : ''}">${c.state}</span></div>
          <div class="meta">${c.dates} · ${c.metric} · ${c.goal}</div>
          <div class="foot"><span>${icon('users', 'icon-sm')}${c.participants} de ${c.total} anotados</span><span>${icon('flag', 'icon-sm')}${c.attempts} intentos</span></div>
          <div class="page-actions">
            <button class="btn btn-ghost btn-sm" data-noop>${icon('users', 'icon-sm')} Participantes</button>
            <button class="btn btn-ghost btn-sm" data-noop>${icon('trophy', 'icon-sm')} Ranking</button>
            ${trainer
              ? `<button class="btn btn-ghost btn-sm" data-noop>${icon('edit', 'icon-sm')} Editar</button>`
              : `<button class="btn ${c.joined ? 'btn-ghost' : 'btn-primary'} btn-sm" data-noop>${c.joined ? 'Ver intentos' : 'Unirme'}</button>`}
          </div>
        </div>`).join('')}</div>`;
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
