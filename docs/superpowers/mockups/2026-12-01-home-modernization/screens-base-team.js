// Equipo — dirección Base: la lectura familiar, con tabla y tarjetas limpias.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('team', v);

  const meta = (ctx) => (ctx.role === 'trainer' ? window.TEAM.meta : window.TEAM.runnerMeta);
  const eyebrow = (ctx, t) => (ctx.role === 'trainer' ? `Equipo · desde ${t.since}` : `Equipo · grupo ${t.group}`);

  function status(s) {
    if (s === 'Activo') return '<span class="pill pill-accent">Activo</span>';
    if (s === 'Lesionado') return '<span class="pill pill-amber">Lesionado</span>';
    return '<span class="pill">Inactivo</span>';
  }

  function header(ctx) {
    const t = meta(ctx);
    const trainer = ctx.role === 'trainer';
    const initials = t.team.split(' ').filter((w) => w[0] === w[0].toUpperCase()).map((w) => w[0]).slice(0, 2).join('');
    return `<header class="card tm-head">
      <span class="tm-crest" aria-hidden="true">${initials}</span>
      <div>
        <span class="tm-eyebrow">${eyebrow(ctx, t)}</span>
        <div class="tm-title"><h1>${t.team}</h1><span class="pill pill-accent">${t.status}</span></div>
        <p class="tm-meta">${t.location} · ${t.members} corredores · ${t.groups} ${t.groups === 1 ? 'grupo' : 'grupos'}</p>
      </div>
      <div class="tm-head-actions">
        <button class="btn btn-ghost btn-sm" data-noop>${icon('book', 'icon-sm')} Sobre el equipo</button>
        ${trainer
          ? `<button class="btn btn-ghost btn-sm" data-noop>${icon('edit', 'icon-sm')} Editar</button>
             <button class="icon-btn" data-noop aria-label="Más acciones del equipo">${icon('more', 'icon-sm')}</button>`
          : `<button class="btn btn-ghost btn-sm" data-noop>${icon('logout', 'icon-sm')} Salir del equipo</button>`}
      </div>
    </header>`;
  }

  function subscription(ctx) {
    if (ctx.role !== 'runner') return '';
    const s = window.TEAM.runner.subscription;
    return `<div class="tm-banner">
      <div class="who">
        <span class="badge">${icon('card', 'icon-sm')}</span>
        <div><b>Membresía ${s.state.toLowerCase()}</b><small>Próxima cuota · ${s.next} · ${s.fee}</small></div>
      </div>
      <button class="btn btn-ghost btn-sm" data-noop>Ver membresía</button>
    </div>`;
  }

  function bar(ctx, view) {
    const trainer = ctx.role === 'trainer';
    const items = [['roster', 'Corredores'], ['groups', 'Grupos', trainer], ['leaderboard', 'Leaderboard'], ['competitions', 'Competencias']];
    const seg = items
      .filter(([, , only]) => only === undefined || only)
      .map(([v, label]) => `<a href="${href(v)}" ${v === view ? 'aria-current="true"' : ''}>${label}</a>`)
      .join('');
    return `<div class="tm-bar">
      <div class="cal-seg" role="group" aria-label="Vista">${seg}</div>
      <div class="page-actions">
        ${trainer
          ? `<button class="btn btn-ghost btn-sm" data-noop>${icon('send', 'icon-sm')} Invitar</button>
             <button class="btn btn-ghost btn-sm" data-noop>${icon('plus', 'icon-sm')} Nuevo grupo</button>`
          : `<a class="btn btn-ghost btn-sm" href="${window.PACERON.href('calendar')}">${icon('calendar', 'icon-sm')} Ver calendario</a>`}
      </div>
    </div>`;
  }

  function summary(ctx) {
    const t = ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner;
    const s = t.summary;
    const items = ctx.role === 'trainer'
      ? [['Corredores', s.members, 'en 2 grupos'], ['Activos', s.active, 'con actividad'], ['Adherencia', `${s.adherence}%`, 'del mes'], ['Lesiones', s.injuries, 'en seguimiento']]
      : [['Compañeros', s.members, 'en General'], ['Activos', s.active, 'esta semana'], ['Adherencia', `${s.adherence}%`, 'del grupo'], ['Tu racha', `${s.streak} días`, 'sin cortar']];
    return `<div class="grid-4">${items.map(([k, v, sub]) => `
      <div class="card stat"><div class="label">${k}</div><div class="value">${v}</div><div class="sub">${sub}</div></div>`).join('')}</div>`;
  }

  function tools(ctx, rows) {
    const trainer = ctx.role === 'trainer';
    const chips = trainer ? ['Todos', 'General', 'Avanzado'] : ['Todos'];
    const total = trainer ? window.TEAM.trainer.summary.members : rows.length;
    const count = trainer ? `${rows.length} de ${total} corredores` : `${rows.length} corredores`;
    return `<div class="tm-tools">
      <label class="tm-search">${icon('search', 'icon-sm')}
        <input type="search" placeholder="Buscar corredor o email" aria-label="Buscar corredor">
      </label>
      <div class="tm-chips" role="group" aria-label="Filtrar por grupo">
        ${chips.map((c, i) => `<button class="tm-chip" data-noop ${i === 0 ? 'aria-current="true"' : ''}>${c}</button>`).join('')}
      </div>
      <span class="count">${count}</span>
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
        <div class="page-actions">
          <button class="btn btn-ghost btn-sm" data-noop>Rechazar</button>
          <button class="btn btn-primary btn-sm" data-noop>${icon('check', 'icon-sm')} Aceptar</button>
        </div>
      </div>`).join('')}
    </div>`;
  }

  function roster(ctx) {
    const rows = (ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner).roster;
    const trainer = ctx.role === 'trainer';
    return `${tools(ctx, rows)}
      ${requests(ctx)}
      <div class="card flush">
        <table class="table tm-table tm-roster">
          <thead><tr><th>Corredor</th>${trainer ? '<th class="tm-col-group">Grupo</th>' : ''}<th class="tm-col-state">Estado</th><th class="tm-col-last">Última sesión</th><th class="right tm-col-adh">Adherencia</th>${trainer ? '<th class="tm-col-menu"></th>' : ''}</tr></thead>
          <tbody>${rows.map((r) => `<tr${r.you ? ' class="is-you"' : ''}>
            <td><div class="tm-person"><span class="avatar">${r.initials}</span><div><b>${r.name}${r.you ? ' · Vos' : ''}</b><small class="tm-roster-sub">${r.last} · ${r.group}${r.status !== 'Activo' ? ` · ${r.status}` : ''}</small></div></div></td>
            ${trainer ? `<td class="tm-col-group">${r.group}</td>` : ''}
            <td class="tm-col-state">${status(r.status)}</td>
            <td class="muted tm-col-last">${r.last}</td>
            <td class="right tm-col-adh"><div class="tm-adh" data-low="${r.adherence < 60}"><b>${r.adherence}%</b><span class="bar"><span style="width:${r.adherence}%"></span></span></div></td>
            ${trainer ? `<td class="right tm-col-menu"><button class="tm-more" data-noop aria-label="Acciones de ${r.name}">${icon('more', 'icon-sm')}</button></td>` : ''}
          </tr>`).join('')}</tbody>
        </table>
      </div>`;
  }

  function groups() {
    return `<div class="tm-groups">${window.TEAM.trainer.groups.map((g) => `
      <div class="tm-group card">
        <div class="head">
          <div><h2>${g.name}${g.default ? ' <span class="pill pill-accent">Principal</span>' : ''}</h2><small>${g.level} · ${g.members} corredores</small></div>
          <span class="pill">${g.adherence}% adherencia</span>
        </div>
        <div class="nums">
          <div><div class="k">Plan</div><div class="v">${g.plan}</div></div>
          <div><div class="k">Sesiones</div><div class="v">${g.load.filter((n) => n > 0).length} / semana</div></div>
          <div><div class="k">Próxima</div><div class="v">${g.next.split(' · ')[1]}</div></div>
        </div>
        <div class="next">${icon('clock', 'icon-sm')}<span><b>${g.next.split(' · ')[0]}</b></span></div>
        <div class="page-actions">
          <button class="btn btn-ghost btn-sm" data-noop>Ver grupo</button>
          <button class="btn btn-ghost btn-sm" data-noop>${icon('calendar', 'icon-sm')} Calendario</button>
          <button class="btn btn-ghost btn-sm" data-noop>${icon('edit', 'icon-sm')} Editar</button>
          ${g.default ? '' : `<button class="icon-btn tm-icon-danger" data-noop aria-label="Eliminar grupo ${g.name}">${icon('trash', 'icon-sm')}</button>`}
        </div>
      </div>`).join('')}</div>`;
  }

  function leaderboard(ctx) {
    const rows = (ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner).leaderboard;
    return `<div class="card">
      <div class="tm-rank-head">
        <div><span class="tiny muted">Desafío 10K · 1 – 20 dic</span><h2 class="card-title">Ranking del equipo</h2></div>
        <div class="page-actions">
          <span class="period">${icon('flag', 'icon-sm')} 10 km · Sub 50 min</span>
          <a class="btn btn-ghost btn-sm" href="${href('competitions')}">Ver competencia</a>
        </div>
      </div>
      <table class="table tm-table tm-rank-table">
        <thead><tr><th>#</th><th>Corredor</th><th>Mejor tiempo</th><th>Intentos</th><th>Tendencia</th></tr></thead>
        <tbody>${rows.map((r) => `<tr${r.you ? ' class="is-you"' : ''}>
          <td class="strong">${r.pos}</td>
          <td><div class="tm-person"><span class="avatar">${r.initials}</span><div><b>${r.name}${r.you ? ' · Vos' : ''}</b><small>${r.group}<span class="tm-narrow-only"> · ${r.trend}</span></small></div></div></td>
          <td class="strong">${r.time}</td>
          <td class="muted">${r.attempts} ${r.attempts === 1 ? 'intento' : 'intentos'}</td>
          <td class="muted">${r.trend}</td>
        </tr>`).join('')}</tbody>
      </table>
    </div>`;
  }

  function competitions(ctx) {
    const trainer = ctx.role === 'trainer';
    const list = (trainer ? window.TEAM.trainer : window.TEAM.runner).competitions;
    const active = list.filter((c) => c.state === 'Activa').length;
    return `<div class="section-head">
        <div class="tm-section-title"><h2 class="card-title">Competencias</h2><span class="tm-section-sub">${list.length} competencias · ${active} ${active === 1 ? 'activa' : 'activas'}</span></div>
        ${trainer ? `<button class="btn btn-primary btn-sm" data-noop>${icon('plus', 'icon-sm')} Nueva competencia</button>` : ''}
      </div>
      <div class="grid-2">${list.map((c) => `
        <div class="card tm-comp">
          <div class="head"><h2>${c.name}</h2><span class="pill ${c.state === 'Activa' ? 'pill-accent' : ''}">${c.state}</span></div>
          <div class="meta">${c.dates} · ${c.metric} · ${c.goal}</div>
          <div class="track"><span style="width:${c.progress}%"></span></div>
          <div class="foot"><span>${c.participants} de ${c.total} anotados</span><span class="strong">${c.progress}%</span></div>
          <div class="foot"><span>${c.attempts} intentos registrados</span></div>
          <div class="page-actions">
            ${trainer
              ? `<button class="btn btn-ghost btn-sm" data-noop>Ver participantes</button><button class="btn btn-ghost btn-sm" data-noop>Editar</button>`
              : `<button class="btn ${c.joined ? 'btn-ghost' : 'btn-primary'} btn-sm" data-noop>${c.joined ? 'Ver intentos' : 'Unirme'}</button>`}
            <a class="btn btn-ghost btn-sm" href="${href('leaderboard')}">${icon('chart', 'icon-sm')} Leaderboard</a>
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
        ${summary(ctx)}
        ${(views[view] || roster)(ctx)}
      </section>`;
    },
  });
})();
