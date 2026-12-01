// Equipo — dirección Pista: identidad al frente, carriles y ranking como tabla de tiempos.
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

  function facts(ctx) {
    const t = ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner;
    const s = t.summary;
    const items = ctx.role === 'trainer'
      ? [['Corredores', s.members, 'en 2 grupos'], ['Activos hoy', s.active, 'con sesión'], ['Adherencia', `${s.adherence}%`, 'del mes']]
      : [['Compañeros', s.members, 'en General'], ['Activos hoy', s.active, 'con sesión'], ['Adherencia', `${s.adherence}%`, 'del grupo']];
    return `<div class="tm-facts">${items.map(([k, v, sub]) => `
      <div class="tm-fact"><div class="k">${k}</div><div class="v">${v} <small>${sub}</small></div></div>`).join('')}</div>`;
  }

  function tools(ctx) {
    const trainer = ctx.role === 'trainer';
    const chips = trainer ? ['Todos', 'General', 'Avanzado'] : ['Todos'];
    return `<div class="tm-tools">
      <label class="tm-search">${icon('search', 'icon-sm')}<input type="search" placeholder="Buscar corredor o email" aria-label="Buscar corredor"></label>
      <div class="tm-chips" role="group" aria-label="Filtrar por grupo">
        ${chips.map((c, i) => `<button class="tm-chip" data-noop ${i === 0 ? 'aria-current="true"' : ''}>${c}</button>`).join('')}
      </div>
      <span class="count">17 corredores</span>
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
    const trainer = ctx.role === 'trainer';
    return `${tools(ctx)}${requests(ctx)}
      <div class="split">
        <div class="card">
          <div class="section-head"><h2 class="card-title">Corredores</h2><span class="tiny muted">${rows.length} de ${trainer ? 17 : 6}</span></div>
          <div class="tm-lane-head"><span>Corredor</span><span>Adherencia</span></div>
          ${rows.map((r) => `<div class="tm-lane"${r.you ? ' style="background:var(--primary-tint);margin:0 -8px;padding-left:8px;padding-right:8px;border-radius:10px"' : ''}>
            <span class="avatar">${r.initials}</span>
            <div class="who"><b>${r.name}${r.you ? ' · Vos' : ''}</b><small>${r.group} · ${r.last}${r.status !== 'Activo' ? ` · ${r.status}` : ''}</small></div>
            <div class="num">${r.adherence}%<small>adherencia</small></div>
            <button class="tm-more" data-noop aria-label="Acciones de ${r.name}">${icon('more', 'icon-sm')}</button>
          </div>`).join('')}
        </div>
        <div class="stack">
          <div class="card">
            <div class="section-head"><h2 class="card-title">Pulso del equipo</h2></div>
            <div class="progress-ring">${ring(ctx.role === 'trainer' ? 86 : 88)}
              <div class="center"><b>${ctx.role === 'trainer' ? '86%' : '88%'}</b><small>adherencia</small></div>
            </div>
            <div class="divider"></div>
            <div class="list">
              <div class="row"><div class="row-main"><b>${ctx.role === 'trainer' ? '4 de 6' : '5 de 6'}</b><small>con actividad esta semana</small></div></div>
              ${trainer ? '<div class="row"><div class="row-main"><b>1</b><small>solicitud de ingreso</small></div><span class="pill pill-amber">Nuevo</span></div>' : ''}
            </div>
          </div>
          <div class="card">
            <div class="section-head"><h2 class="card-title">Grupos</h2></div>
            ${(ctx.role === 'trainer' ? window.TEAM.trainer.groups : [{ name: 'General', members: 6, level: 'Inicial' }]).map((g) => `
              <div class="row"><div class="row-main"><b>${g.name}${g.default ? ' · Principal' : ''}</b><small>${g.members} corredores · ${g.level}</small></div>${icon('chevron', 'icon-sm')}</div>`).join('')}
          </div>
        </div>
      </div>`;
  }

  function groups() {
    return `<div class="tm-groups">${window.TEAM.trainer.groups.map((g) => `
      <div class="tm-group card">
        <div class="head">
          <div><h2>${g.name}${g.default ? ' <span class="pill pill-accent">Principal</span>' : ''}</h2><small>${g.level} · ${g.members} corredores</small></div>
          <span class="pill pill-accent">${g.adherence}% adherencia</span>
        </div>
        <div class="nums">
          <div><div class="k">Plan</div><div class="v">${g.plan}</div></div>
          <div><div class="k">Sesiones</div><div class="v">${g.load.filter((n) => n > 0).length} / semana</div></div>
          <div><div class="k">Próxima</div><div class="v">${g.next.split(' · ')[1]}</div></div>
        </div>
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
            <div class="who"><b>${r.name}${r.you ? ' · Vos' : ''}</b><small>${r.group} · ${r.attempts} ${r.attempts === 1 ? 'intento' : 'intentos'} · ${r.trend}</small></div>
            <span class="time">${r.time}</span>
          </div>`).join('')}
        </div>
        <div class="stack">
          ${you ? '' : `<div class="card"><div class="section-head"><h2 class="card-title">Desafío 10K</h2><span class="pill pill-accent">Activa</span></div>
            <div class="stat"><div class="label">Anotados</div><div class="value">12 de 17</div><div class="sub">71% · 34 intentos</div></div>
            <div class="track" style="height:6px;border-radius:999px;background:var(--surface-2);overflow:hidden;margin:12px 0"><span style="display:block;width:71%;height:100%;background:var(--primary)"></span></div>
            <a class="btn btn-ghost btn-sm" href="${href('competitions')}">Ver competencia</a></div>`}
          ${you ? `<div class="card"><div class="section-head"><h2 class="card-title">Tu posición</h2><span class="pill pill-accent">${you.pos}°</span></div>
            <div class="stat"><div class="label">Mejor tiempo</div><div class="value">${you.time}</div><div class="sub">${you.attempts} intentos · ${you.trend}</div></div>
            <div class="divider"></div><div class="small muted">Faltan 1:27 para el 2° puesto.</div></div>`
          : `<div class="card"><div class="section-head"><h2 class="card-title">Cómo se mide</h2></div><div class="list">
              <div class="row"><div class="row-main"><b>Mejor tiempo</b><small>La mejor marca de los intentos válidos.</small></div></div>
              <div class="row"><div class="row-main"><b>Intentos</b><small>Máximo 3 por corredor en la competencia.</small></div></div>
            </div></div>`}
        </div>
      </div>`;
  }

  function competitions(ctx) {
    const trainer = ctx.role === 'trainer';
    const list = (trainer ? window.TEAM.trainer : window.TEAM.runner).competitions;
    const [active, next] = list;
    return `<div class="section-head"><h2 class="card-title">Competencias</h2>${trainer ? `<button class="btn btn-primary btn-sm" data-noop>${icon('plus', 'icon-sm')} Nueva competencia</button>` : ''}</div>
      <div class="split">
        <div class="card">
          <div class="section-head"><h2 class="card-title">${active.name}</h2><span class="pill pill-accent">${active.state}</span></div>
          <div class="tm-comp">
            <div class="meta">${active.dates} · ${active.metric} · ${active.goal}</div>
            <div class="track"><span style="width:${active.progress}%"></span></div>
            <div class="foot"><span>${active.participants} de ${active.total} anotados</span><span class="strong">${active.progress}%</span></div>
            <div class="foot"><span>${active.attempts} intentos registrados</span><span>${active.metric}</span></div>
          </div>
          <div class="page-actions">
            ${trainer ? `<button class="btn btn-ghost btn-sm" data-noop>Ver participantes</button><button class="btn btn-ghost btn-sm" data-noop>Editar</button>` : `<button class="btn btn-ghost btn-sm" data-noop>${active.joined ? 'Ver intentos' : 'Unirme'}</button>`}
            <a class="btn btn-ghost btn-sm" href="${href('leaderboard')}">${icon('chart', 'icon-sm')} Leaderboard</a>
          </div>
          <div class="divider"></div>
          <div class="list">${(ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner).leaderboard.slice(0, 3).map((r) => `<div class="row"><span class="num">${r.pos}</span><div class="row-main"><b>${r.name}</b><small>${r.time} · ${r.attempts} ${r.attempts === 1 ? 'intento' : 'intentos'}</small></div></div>`).join('')}</div>
        </div>
        <div class="stack">
          <div class="card"><div class="section-head"><h2 class="card-title">Próxima</h2></div>
            <div class="stat"><div class="label">${next.name}</div><div class="value">${next.dates}</div><div class="sub">${next.metric} · ${next.goal}</div></div>
            <div class="page-actions">${trainer ? `<button class="btn btn-ghost btn-sm" data-noop>Ver competencia</button>` : `<button class="btn btn-primary btn-sm" data-noop>Unirme</button>`}</div>
          </div>
          <div class="card"><div class="section-head"><h2 class="card-title">Ranking del equipo</h2></div>
            <div class="list">${(ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner).leaderboard.slice(0, 3).map((r) => `<div class="row"><span class="num">${r.pos}</span><div class="row-main"><b>${r.name}</b><small>${r.time} · ${r.group}</small></div></div>`).join('')}</div>
          </div>
        </div>
      </div>`;
  }

  const views = { roster, groups, leaderboard, competitions };

  S.pista = Object.assign(S.pista || {}, {
    team(ctx) {
      const view = ctx.view || 'roster';
      return `<section class="page tm tm-pista">
        ${header(ctx)}
        ${subscription(ctx)}
        ${bar(ctx, view)}
        ${facts(ctx)}
        ${(views[view] || roster)(ctx)}
      </section>`;
    },
  });
})();
