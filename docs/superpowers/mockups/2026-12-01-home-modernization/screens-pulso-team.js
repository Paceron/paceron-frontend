// Equipo — dirección Pulso: identidad, roster y competencia con la lectura
// real de la app. Encabezado con acciones de ícono, cinco pestañas, roster con
// búsqueda y filtro de grupo, grupos con sus miembros y leaderboard por métrica.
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
    return `<header class="tm-head">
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
      <div class="who"><span class="badge">${icon('card', 'icon-sm')}</span>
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
          ? `<button class="btn btn-ghost btn-sm" data-noop>${icon('send', 'icon-sm')} Invitar</button>`
          : ''}
      </div>
    </div>`;
  }

  function tools(ctx, rows) {
    const trainer = ctx.role === 'trainer';
    return `<div class="tm-tools">
      <label class="tm-search">${icon('search', 'icon-sm')}<input type="search" placeholder="${trainer ? 'Buscar corredor por nombre o mail' : 'Buscar corredor por nombre'}" aria-label="Buscar corredor"></label>
      <span class="tm-chip is-select" role="button" tabindex="0">${icon('filter', 'icon-sm')} Grupo · Todos ${icon('chevron-down', 'icon-sm')}</span>
      <span class="count">${rows.length} corredores</span>
    </div>`;
  }

  function requests(ctx) {
    if (ctx.role !== 'trainer') return '';
    const rows = window.TEAM.trainer.requests;
    if (!rows.length) return '';
    return `<div class="tm-requests">
      <div class="tm-requests-head"><span>Solicitudes de ingreso</span><span>${rows.length} ${rows.length === 1 ? 'pendiente' : 'pendientes'}</span></div>
      ${rows.map((r) => `<div class="tm-request">
        <span class="avatar">${r.initials}</span>
        <div class="grow"><b>${r.name}</b><small>${r.email} · ${r.group} · ${r.when}</small></div>
        <div class="page-actions"><button class="btn btn-ghost btn-sm" data-noop>Rechazar</button><button class="btn btn-primary btn-sm" data-noop>${icon('check', 'icon-sm')} Aceptar</button></div>
      </div>`).join('')}
    </div>`;
  }

  const memberState = (r) => (r.status === 'Activo' ? 'pill-accent' : r.status === 'Lesionado' ? 'pill-rose' : 'pill-quiet');

  function roster(ctx) {
    const rows = (ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner).roster;
    const trainer = ctx.role === 'trainer';
    return `${tools(ctx, rows)}${requests(ctx)}
      <div class="card tm-lanes${trainer ? '' : ' no-actions'}">
        <div class="section-head"><h2 class="card-title">Corredores</h2><span class="tiny muted">Roster del equipo</span></div>
        <div class="tm-lane-head tm-pulso-head"><span>Corredor</span><span>Estado</span></div>
        ${rows.map((r) => `<div class="tm-lane"${r.you ? ' style="background:var(--primary-tint-subtle);margin:0 -10px;padding-left:10px;padding-right:10px;border-radius:10px"' : ''}>
          <span class="avatar">${r.initials}</span>
          <div class="who"><b>${r.name}${r.you ? ' · Vos' : ''}</b><small>Grupo ${r.group}</small></div>
          <span class="tm-state"><span class="pill ${memberState(r)}">${r.status}</span></span>
          ${trainer ? `<button class="tm-more" data-noop aria-label="Acciones de ${r.name}">${icon('more', 'icon-sm')}</button>` : ''}
        </div>`).join('')}
      </div>`;
  }

  function groups() {
    const gs = window.TEAM.trainer.groups;
    const roster = window.TEAM.trainer.roster;
    const members = (g) => roster.filter((r) => r.group === g.name);
    return `<div class="section-head">
        <div class="tm-section-title"><h2 class="card-title">Grupos</h2><span class="tm-section-sub">${gs.length} grupos · ${gs.reduce((n, g) => n + g.members, 0)} corredores</span></div>
        <button class="btn btn-primary btn-sm" data-noop>${icon('plus', 'icon-sm')} Agregar grupo</button>
      </div>
      <div class="tm-groups">${gs.map((g) => {
        const list = members(g);
        return `<div class="card tm-group">
        <div class="head">
          <div><h2>${g.name}${g.default ? ' <span class="pill pill-accent">Principal</span>' : ''}</h2><small>${g.members} corredores · ${g.level}</small></div>
          <div class="page-actions">
            <button class="icon-btn" data-noop aria-label="Ver calendario de ${g.name}">${icon('calendar', 'icon-sm')}</button>
            <button class="icon-btn" data-noop aria-label="Editar grupo ${g.name}">${icon('edit', 'icon-sm')}</button>
            ${g.default ? '' : `<button class="icon-btn tm-icon-danger" data-noop aria-label="Eliminar grupo ${g.name}">${icon('trash', 'icon-sm')}</button>`}
          </div>
        </div>
        <div class="tm-group-members">
          ${list.slice(0, 5).map((r) => `<span class="pill">${r.name.split(' ')[0]} ${r.name.split(' ')[1] ? r.name.split(' ')[1][0] + '.' : ''}</span>`).join('')}
          ${g.members > list.length ? `<span class="pill">+${g.members - list.length} más</span>` : ''}
        </div>
      </div>`;
      }).join('')}</div>`;
  }

  function leaderboard(ctx) {
    const rows = (ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner).leaderboard;
    const top = rows.slice(0, 5);
    const you = rows.find((r) => r.you);
    const record = rows[0];
    return `<div class="tm-rank-head">
        <div><span class="tiny muted">Ranking del equipo</span><h2 class="card-title">Leaderboard</h2></div>
        <span class="tm-range">${icon('calendar', 'icon-sm')} 01/12/2026 – 31/12/2026</span>
      </div>
      <div class="split">
        <div class="card">
          <div class="tm-fields">
            <div class="tm-field"><span class="k">Métrica</span><span class="box">Duración${icon('chevron-down', 'icon-sm')}</span></div>
            <div class="tm-field"><span class="k">Período</span><span class="box">Último mes${icon('chevron-down', 'icon-sm')}</span></div>
          </div>
          <div class="tm-rank-cols"><span>#</span><span></span><span>Corredor</span><span>Duración</span></div>
          ${top.map((r) => `<div class="tm-rank${r.you ? ' is-you' : ''}">
            <span class="pos">${r.pos}</span>
            <span class="avatar">${r.initials}</span>
            <div class="who"><b>${r.name}${r.you ? ' · Vos' : ''}</b><small>${r.group}</small></div>
            <span class="time">${r.time}</span>
          </div>`).join('')}
          ${you && you.pos > 5 ? `<div class="tm-rank is-you" style="margin-top:8px">
            <span class="pos">${you.pos}</span>
            <span class="avatar">${you.initials}</span>
            <div class="who"><b>${you.name} · Vos</b><small>${you.group}</small></div>
            <span class="time">${you.time}</span>
          </div>` : ''}
        </div>
        <aside class="stack">
          <div class="card">
            <div class="section-head"><h2 class="card-title">Récord del equipo</h2><span class="pill pill-accent">Histórico</span></div>
            <div class="stat"><div class="label">${record.name}</div><div class="value">${record.time}</div><div class="sub">${record.group} · mejor marca</div></div>
            <div class="divider"></div>
            <p class="small muted" style="margin-top:10px">El puesto 1 del histórico es el récord del equipo. Los empates comparten puesto.</p>
          </div>
          <div class="card">
            <div class="section-head"><h2 class="card-title">Métrica</h2></div>
            <div class="list">
              <div class="row"><div class="row-main"><b>Duración</b><small>Tiempo de entrenamiento acumulado</small></div></div>
              <div class="row"><div class="row-main"><b>Último mes</b><small>Del 01/12 al 31/12</small></div></div>
            </div>
          </div>
        </aside>
      </div>`;
  }

  function competitions(ctx) {
    const trainer = ctx.role === 'trainer';
    const list = (trainer ? window.TEAM.trainer : window.TEAM.runner).competitions;
    return `<div class="section-head">
        <div class="tm-section-title"><h2 class="card-title">Competencias</h2><span class="tm-section-sub">${list.length} competencias · 1 activa</span></div>
        ${trainer ? `<button class="btn btn-primary btn-sm" data-noop>${icon('plus', 'icon-sm')} Nueva competencia</button>` : ''}
      </div>
      <div class="cal-seg" role="group" aria-label="Estado" style="justify-self:start;margin-bottom:12px">
        <a aria-current="true">Activas</a><a>Pendientes</a><a>Finalizadas</a>
      </div>
      <div class="grid-2">${list.map((c) => `
        <div class="card tm-comp">
          <div class="head"><h2>${c.name}</h2><span class="pill ${c.state === 'Activa' ? 'pill-accent' : 'pill-amber'}">${c.state}</span></div>
          <p class="meta">${c.dates} · ${c.metric} · ${c.goal}</p>
          <div class="facts">
            <span>${icon('users', 'icon-sm')} <b>${c.participants} participantes</b></span>
            <span>${icon('flag', 'icon-sm')} <b>3 intentos</b> por corredor</span>
          </div>
          <div class="page-actions">
            <button class="btn btn-ghost btn-sm" data-noop>${icon('users', 'icon-sm')} Participantes</button>
            <button class="btn btn-ghost btn-sm" data-noop>${icon('trophy', 'icon-sm')} Ranking</button>
            ${trainer
              ? `<button class="btn btn-ghost btn-sm" data-noop>${icon('edit', 'icon-sm')} Editar</button><button class="btn btn-ghost btn-sm" data-noop>${icon('flag', 'icon-sm')} Cerrar</button>`
              : `<span class="tm-note-web">${icon('play', 'icon-sm')} Correr intento solo en la app nativa</span>`}
          </div>
        </div>`).join('')}</div>`;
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
