// Equipo — dirección Pulso: actividad semanal por corredor, ranking con ritmo y carga por grupo.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('team', v);
  const ring = (v, size) => window.PACERON.ring(v, size);
  const DAYS = 'LMXJVSD';
  const secs = (t) => {
    const [m, s] = t.split(':').map(Number);
    return m * 60 + s;
  };
  const clock = (n) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;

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
      <div class="who"><span class="badge">${icon('card', 'icon-sm')}</span>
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

  function metrics(ctx) {
    const t = ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner;
    const s = t.summary;
    const items = ctx.role === 'trainer'
      ? [['Adherencia', `${s.adherence}%`, 'promedio del mes'], ['Corredores', s.members, '2 grupos'], ['Racha', '4 sem', 'del equipo']]
      : [['Adherencia', `${s.adherence}%`, 'del grupo'], ['Compañeros', s.members, 'en General'], ['Tu racha', `${s.streak} días`, 'sin cortar']];
    return `<div class="tm-metrics">${items.map(([k, v, sub]) => `
      <div class="tm-metric"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${sub}</div></div>`).join('')}</div>`;
  }

  function tools(ctx, rows) {
    const trainer = ctx.role === 'trainer';
    const chips = trainer ? ['Todos', 'General', 'Avanzado'] : ['Todos'];
    const total = trainer ? window.TEAM.trainer.summary.members : rows.length;
    const count = trainer ? `${rows.length} de ${total} corredores` : `${rows.length} corredores`;
    return `<div class="tm-tools">
      <label class="tm-search">${icon('search', 'icon-sm')}<input type="search" placeholder="Buscar corredor o email" aria-label="Buscar corredor"></label>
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
        <div class="page-actions"><button class="btn btn-ghost btn-sm" data-noop>Rechazar</button><button class="btn btn-primary btn-sm" data-noop>${icon('check', 'icon-sm')} Aceptar</button></div>
      </div>`).join('')}
    </div>`;
  }

  function roster(ctx) {
    const rows = (ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner).roster;
    const trainer = ctx.role === 'trainer';
    return `${tools(ctx, rows)}${requests(ctx)}
      <div class="card tm-lanes${trainer ? '' : ' no-actions'}">
        <div class="section-head"><h2 class="card-title">Corredores</h2><span class="tiny muted">Adherencia · últimos 7 días</span></div>
        <div class="tm-lane-head tm-pulso-head"><span>Corredor</span><span>Adherencia</span></div>
        ${rows.map((r) => `<div class="tm-lane"${r.you ? ' style="background:var(--primary-tint);margin:0 -8px;padding-left:8px;padding-right:8px;border-radius:10px"' : ''}>
          <span class="avatar">${r.initials}</span>
          <div class="who"><b>${r.name}${r.you ? ' · Vos' : ''}</b><small>${r.group} · ${r.last}${r.status !== 'Activo' ? ` · ${r.status}` : ''}</small></div>
          <div class="num" data-low="${r.adherence < 60}">${r.adherence}%</div>
          <div class="tm-week" role="img" aria-label="Actividad de la semana">${r.week.map((v, i) => `<i class="${v ? 'on' : 'off'}" title="${DAYS[i]} ${v ? 'con actividad' : 'sin actividad'}"></i>`).join('')}</div>
          ${trainer ? `<button class="tm-more" data-noop aria-label="Acciones de ${r.name}">${icon('more', 'icon-sm')}</button>` : ''}
        </div>`).join('')}
      </div>`;
  }

  function groups() {
    const gs = window.TEAM.trainer.groups;
    const max = Math.max(...gs.flatMap((g) => g.load));
    return `<div class="tm-groups">${gs.map((g) => `
      <div class="card tm-group">
        <div class="head">
          <div><h2>${g.name}${g.default ? ' <span class="pill pill-accent">Principal</span>' : ''}</h2><small>${g.level} · ${g.members} corredores</small></div>
          <span class="pill">${g.plan}</span>
        </div>
        <div class="nums">
          <div><div class="k">Adherencia</div><div class="v">${g.adherence}%</div></div>
          <div><div class="k">Sesiones</div><div class="v">${g.load.filter((n) => n > 0).length} / sem</div></div>
          <div><div class="k">Próxima</div><div class="v">${g.next.split(' · ')[1]}</div></div>
        </div>
        <div class="tm-week-cap"><span>Carga · 7 días</span></div>
        <div class="tm-week bars">${g.load.map((v, i) => `<span class="tm-day"><i class="${v ? 'on' : 'off'}" style="height:${(10 + (v / max) * 24).toFixed(1)}px"></i><em>${DAYS[i]}</em></span>`).join('')}</div>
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
    const you = rows.find((r) => r.you);
    const timed = rows.filter((r) => r.time !== '—');
    const podiumGap = timed.length > 2 ? secs(timed[2].time) - secs(timed[1].time) : null;
    const ownGap = you && timed[1] && you.pos > 1 ? secs(you.time) - secs(timed[1].time) : null;
    const withThree = rows.filter((r) => r.attempts === 3).length;
    return `<div class="tm-rank-head">
        <div><span class="tiny muted">Desafío 10K · 1 – 20 dic</span><h2 class="card-title">Ranking del equipo</h2></div>
        <div class="page-actions"><span class="period">${icon('flag', 'icon-sm')} 10 km · Sub 50 min</span><a class="btn btn-ghost btn-sm" href="${href('competitions')}">Ver competencia</a></div>
      </div>
      <div class="split">
        <div class="card">
          <div class="tm-lane-head tm-rank-cols"><span>Corredor</span><span>Mejor tiempo</span></div>
          ${rows.map((r) => `<div class="tm-rank${r.you ? ' is-you' : ''}">
            <span class="pos">${r.pos}</span>
            <span class="avatar">${r.initials}</span>
            <div class="who"><b>${r.name}${r.you ? ' · Vos' : ''}</b><small>${r.group} · ${r.attempts} ${r.attempts === 1 ? 'intento' : 'intentos'}<span class="tm-narrow-only"> · ${r.trend}</span></small></div>
            <span class="time">${r.time}</span>
            <span class="trend">${r.trend}</span>
          </div>`).join('')}
        </div>
        <div class="stack">
          <div class="card"><div class="section-head"><h2 class="card-title">Pulso del ranking</h2><span class="pill pill-accent">${timed.length} tiempos</span></div>
            <div class="list">
              <div class="row"><div class="row-main"><b>${timed[0].time}</b><small>mejor tiempo del equipo</small></div><span class="pill pill-accent">${timed[0].name.split(' ')[0]}</span></div>
              <div class="row"><div class="row-main"><b>${withThree}</b><small>corredores con 3 intentos</small></div></div>
              ${podiumGap !== null ? `<div class="row"><div class="row-main"><b>${clock(podiumGap)}</b><small>entre el 3° y el 2°</small></div></div>` : ''}
            </div>
          </div>
          ${you ? `<div class="card"><div class="section-head"><h2 class="card-title">Tu posición</h2></div>
            <div class="stat"><div class="label">Puesto ${you.pos} de ${rows.length}</div><div class="value">${you.time}</div><div class="sub">${you.attempts} intentos · ${you.trend}</div></div>
            <div class="divider"></div><div class="small muted">${ownGap ? `Faltan ${clock(ownGap)} para el 2° puesto.` : 'Liderás el ranking del equipo.'}</div></div>`
          : `<div class="card"><div class="section-head"><h2 class="card-title">Intentos</h2></div><div class="list">
              <div class="row"><div class="row-main"><b>Máximo 3</b><small>por corredor en esta competencia</small></div></div>
              <div class="row"><div class="row-main"><b>Mejor marca</b><small>cuenta para el ranking</small></div></div>
            </div></div>`}
        </div>
      </div>`;
  }

  function competitions(ctx) {
    const trainer = ctx.role === 'trainer';
    const list = (trainer ? window.TEAM.trainer : window.TEAM.runner).competitions;
    const active = list.filter((c) => c.state === 'Activa').length;
    const [current, next] = list;
    return `<div class="section-head">
        <div class="tm-section-title"><h2 class="card-title">Competencias</h2><span class="tm-section-sub">${list.length} competencias · ${active} ${active === 1 ? 'activa' : 'activas'}</span></div>
        ${trainer ? `<button class="btn btn-primary btn-sm" data-noop>${icon('plus', 'icon-sm')} Nueva competencia</button>` : ''}
      </div>
      <div class="grid-2">
        <div class="card">
          <div class="section-head"><h2 class="card-title">${current.name}</h2><span class="pill pill-accent">${current.state}</span></div>
          <div class="tm-comp-hero">
            <div class="tm-ring-block">
              <span class="tm-ring-cap">Anotados</span>
              <div class="progress-ring">${ring(current.progress)}<div class="center"><b>${current.participants}</b><small>de ${current.total}</small></div></div>
            </div>
            <div class="tm-comp-copy">
              <div class="stat"><div class="label">Objetivo</div><div class="value">${current.goal}</div></div>
              <div class="small muted">${current.dates} · ${current.metric} · ${current.attempts} intentos</div>
            </div>
          </div>
          <div class="page-actions">
            ${trainer ? `<button class="btn btn-ghost btn-sm" data-noop>Ver participantes</button><button class="btn btn-ghost btn-sm" data-noop>Editar</button>` : `<button class="btn ${current.joined ? 'btn-ghost' : 'btn-primary'} btn-sm" data-noop>${current.joined ? 'Ver intentos' : 'Unirme'}</button>`}
            <a class="btn btn-ghost btn-sm" href="${href('leaderboard')}">${icon('chart', 'icon-sm')} Leaderboard</a>
          </div>
        </div>
        <div class="card">
          <div class="section-head"><h2 class="card-title">${next.name}</h2><span class="pill">${next.state}</span></div>
          <div class="stat"><div class="label">Empieza</div><div class="value">${next.dates}</div><div class="sub">${next.metric} · ${next.goal}</div></div>
          <div class="divider"></div>
          <div class="list">
            <div class="row"><div class="row-main"><b>Anotados</b><small>${next.participants} de ${next.total}</small></div><span class="row-end strong">${next.progress}%</span></div>
            <div class="row"><div class="row-main"><b>Intentos</b><small>1 por corredor</small></div></div>
          </div>
          <div class="page-actions">${trainer ? `<button class="btn btn-ghost btn-sm" data-noop>Ver competencia</button>` : `<button class="btn btn-primary btn-sm" data-noop>Unirme</button>`}</div>
        </div>
      </div>`;
  }

  const views = { roster, groups, leaderboard, competitions };

  S.pulso = Object.assign(S.pulso || {}, {
    team(ctx) {
      const view = ctx.view || 'roster';
      return `<section class="page tm tm-pulso">
        ${header(ctx)}
        ${subscription(ctx)}
        ${bar(ctx, view)}
        ${metrics(ctx)}
        ${(views[view] || roster)(ctx)}
      </section>`;
    },
  });
})();
