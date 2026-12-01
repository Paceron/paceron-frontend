// Equipo — dirección Pulso: actividad semanal por corredor, ranking con ritmo y carga por grupo.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('team', v);
  const ring = (v, size) => window.PACERON.ring(v, size);

  function header(ctx) {
    const t = window.TEAM.meta;
    const trainer = ctx.role === 'trainer';
    const initials = t.team.split(' ').map((w) => w[0]).slice(0, 2).join('');
    return `<header class="tm-head">
      <span class="tm-crest" aria-hidden="true">${initials}</span>
      <div>
        <span class="tm-eyebrow">Equipo · desde ${t.since}</span>
        <div class="tm-title"><h1>${t.team}</h1><span class="pill pill-accent">${t.status}</span></div>
        <p class="tm-meta">${t.location} · ${t.members} corredores · ${t.groups} grupos</p>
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
             <button class="btn btn-primary btn-sm" data-noop>${icon('plus', 'icon-sm')} Nuevo grupo</button>`
          : `<a class="btn btn-ghost btn-sm" href="${window.PACERON.href('calendar')}">${icon('calendar', 'icon-sm')} Ver calendario</a>`}
      </div>
    </div>`;
  }

  function metrics(ctx) {
    const t = ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner;
    const s = t.summary;
    const items = ctx.role === 'trainer'
      ? [['Adherencia', `${s.adherence}%`, 'promedio del mes'], ['Corredores', s.members, '2 grupos'], ['Racha del equipo', '4 sem', 'sin cortar']]
      : [['Adherencia', `${s.adherence}%`, 'del grupo'], ['Compañeros', s.members, 'en General'], ['Tu racha', `${s.streak} días`, 'sin cortar']];
    return `<div class="tm-metrics">${items.map(([k, v, sub]) => `
      <div class="tm-metric"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${sub}</div></div>`).join('')}</div>`;
  }

  function tools(ctx) {
    const trainer = ctx.role === 'trainer';
    const chips = trainer ? ['Todos', 'General', 'Avanzado'] : ['Todos'];
    return `<div class="tm-tools">
      <label class="tm-search">${icon('search', 'icon-sm')}<input type="search" placeholder="Buscar corredor o email" aria-label="Buscar corredor"></label>
      <div class="tm-chips" role="group" aria-label="Filtrar por grupo">
        ${chips.map((c, i) => `<button class="tm-chip" data-noop ${i === 0 ? 'aria-current="true"' : ''}>${c}</button>`).join('')}
      </div>
      <span class="count">${ctx.role === 'trainer' ? 17 : 6} corredores</span>
    </div>`;
  }

  function requests(ctx) {
    if (ctx.role !== 'trainer') return '';
    return window.TEAM.trainer.requests.map((r) => `<div class="tm-request">
      <span class="avatar">${r.initials}</span>
      <div class="grow"><b>${r.name}</b><small>${r.email} · ${r.group} · ${r.when}</small></div>
      <div class="page-actions"><button class="btn btn-ghost btn-sm" data-noop>Rechazar</button><button class="btn btn-primary btn-sm" data-noop>${icon('check', 'icon-sm')} Aceptar</button></div>
    </div>`).join('');
  }

  function roster(ctx) {
    const rows = (ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner).roster;
    return `${tools(ctx)}${requests(ctx)}
      <div class="card">
        <div class="section-head"><h2 class="card-title">Corredores</h2><span class="tiny muted">actividad de los últimos 7 días</span></div>
        ${rows.map((r) => `<div class="tm-lane"${r.you ? ' style="background:var(--primary-tint);margin:0 -8px;padding-left:8px;padding-right:8px;border-radius:10px"' : ''}>
          <span class="avatar">${r.initials}</span>
          <div class="who"><b>${r.name}${r.you ? ' · Vos' : ''}</b><small>${r.group} · ${r.last}</small></div>
          <div class="num">${r.adherence}%<small>${r.status}</small></div>
          <div class="tm-week">${r.week.map((v) => `<i class="${v ? 'on' : 'off'}"></i>`).join('')}</div>
          <button class="tm-more" data-noop aria-label="Acciones de ${r.name}">${icon('more', 'icon-sm')}</button>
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
        <div class="tm-week-cap"><span>Carga · 7 días</span><span>Lun → Dom</span></div>
        <div class="tm-week bars">${g.load.map((v) => `<i class="${v >= max - 1 ? 'on' : v ? '' : 'off'}" style="height:${8 + v * 6}px"></i>`).join('')}</div>
        <div class="next">${icon('clock', 'icon-sm')}<span><b>${g.next.split(' · ')[0]}</b> · ${g.next.split(' · ')[1].split(' ')[0]}</span></div>
        <div class="page-actions">
          <button class="btn btn-ghost btn-sm" data-noop>Ver grupo</button>
          <button class="btn btn-ghost btn-sm" data-noop>${icon('calendar', 'icon-sm')} Calendario</button>
          <button class="btn btn-ghost btn-sm" data-noop>${icon('edit', 'icon-sm')} Editar</button>
          ${g.default ? '' : `<button class="icon-btn" data-noop aria-label="Eliminar grupo ${g.name}">${icon('trash', 'icon-sm')}</button>`}
        </div>
      </div>`).join('')}</div>`;
  }

  function leaderboard(ctx) {
    const rows = (ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner).leaderboard;
    const you = rows.find((r) => r.you);
    return `<div class="tm-rank-head">
        <div><span class="tiny muted">Desafío 10K · 1 – 20 dic</span><h2 class="card-title">Ranking del equipo</h2></div>
        <div class="page-actions"><span class="period">${icon('flag', 'icon-sm')} 10 km · Sub 50 min</span><a class="btn btn-ghost btn-sm" href="${href('competitions')}">Ver competencia</a></div>
      </div>
      <div class="split">
        <div class="card">
          ${rows.map((r) => `<div class="tm-rank${r.you ? ' is-you' : ''}">
            <span class="pos">${r.pos}</span>
            <span class="avatar">${r.initials}</span>
            <div class="who"><b>${r.name}${r.you ? ' · Vos' : ''}</b><small>${r.group} · ${r.attempts} ${r.attempts === 1 ? 'intento' : 'intentos'} · ${r.trend}</small>
              <div class="tm-rbar"><span style="width:${r.pct}%"></span></div>
            </div>
            <span class="time">${r.time}</span>
            <span class="trend">${r.trend}</span>
          </div>`).join('')}
        </div>
        <div class="stack">
          <div class="card"><div class="section-head"><h2 class="card-title">Pulso del ranking</h2><span class="pill pill-accent">6 tiempos</span></div>
            <div class="list">
              <div class="row"><div class="row-main"><b>48:12</b><small>mejor tiempo del equipo</small></div><span class="pill pill-accent">Valentina</span></div>
              <div class="row"><div class="row-main"><b>3</b><small>corredores con 3 intentos</small></div></div>
              <div class="row"><div class="row-main"><b>1:27</b><small>entre el 3° y el 2°</small></div></div>
            </div>
          </div>
          ${you ? `<div class="card"><div class="section-head"><h2 class="card-title">Tu posición</h2></div>
            <div class="stat"><div class="label">Puesto ${you.pos} de 6</div><div class="value">${you.time}</div><div class="sub">${you.attempts} intentos · ${you.trend}</div></div></div>`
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
    const [active, next] = list;
    return `<div class="section-head"><h2 class="card-title">Competencias</h2>${trainer ? `<button class="btn btn-primary btn-sm" data-noop>${icon('plus', 'icon-sm')} Nueva competencia</button>` : ''}</div>
      <div class="grid-2">
        <div class="card">
          <div class="section-head"><h2 class="card-title">${active.name}</h2><span class="pill pill-accent">${active.state}</span></div>
          <div class="tm-bar" style="align-items:center;gap:18px">
            <div class="progress-ring">${ring(active.progress)}<div class="center"><b>${active.participants}</b><small>de ${active.total}</small></div></div>
            <div class="stack" style="flex:1">
              <div class="stat"><div class="label">Objetivo</div><div class="value" style="font-size:18px">${active.goal}</div></div>
              <div class="small muted">${active.dates} · ${active.metric} · ${active.attempts} intentos</div>
            </div>
          </div>
          <div class="page-actions">
            ${trainer ? `<button class="btn btn-ghost btn-sm" data-noop>Ver participantes</button><button class="btn btn-ghost btn-sm" data-noop>Editar</button>` : `<button class="btn ${active.joined ? 'btn-ghost' : 'btn-primary'} btn-sm" data-noop>${active.joined ? 'Ver intentos' : 'Unirme'}</button>`}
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
