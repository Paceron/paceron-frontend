// Equipo — dirección Pista: el equipo se lee como carriles con adherencia al frente.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('team', v);
  const ring = (v, size) => window.PACERON.ring(v, size);

  function bar(ctx, view) {
    const trainer = ctx.role === 'trainer';
    const items = [['roster', 'Corredores'], ['groups', 'Grupos', trainer], ['competitions', 'Competencias']];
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

  function roster(ctx) {
    const rows = (ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner).roster;
    const trainer = ctx.role === 'trainer';
    return `<div class="split">
      <div class="card">
        <div class="section-head"><h2 class="card-title">Corredores</h2><span class="tiny muted">${rows.length} de ${trainer ? 17 : 6}</span></div>
        <div class="tm-lane-head"><span>Corredor</span><span>Adherencia</span></div>
        ${rows.map((r) => `<div class="tm-lane">
          <span class="avatar">${r.initials}</span>
          <div class="who"><b>${r.name}${r.you ? ' · Vos' : ''}</b><small>${r.group} · ${r.last}${r.status !== 'Activo' ? ` · ${r.status}` : ''}</small></div>
          <div class="num">${r.adherence}%<small>adherencia</small></div>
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
            <div class="row"><div class="row-main"><b>1</b><small>solicitud de ingreso</small></div><span class="pill pill-amber">Nuevo</span></div>
          </div>
        </div>
        <div class="card">
          <div class="section-head"><h2 class="card-title">Grupos</h2></div>
          ${(ctx.role === 'trainer' ? window.TEAM.trainer.groups : [{ name: 'General', members: 6, level: 'Inicial' }]).map((g) => `
            <div class="row"><div class="row-main"><b>${g.name}</b><small>${g.members} corredores · ${g.level}</small></div>${icon('chevron', 'icon-sm')}</div>`).join('')}
        </div>
      </div>
    </div>`;
  }

  function groups() {
    return `<div class="tm-groups">${window.TEAM.trainer.groups.map((g) => `
      <div class="tm-group card">
        <div class="head">
          <div><h2>${g.name}</h2><small>${g.level} · ${g.members} corredores</small></div>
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
        </div>
      </div>`).join('')}</div>`;
  }

  function competitions(ctx) {
    const list = (ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner).competitions;
    const [active, next] = list;
    return `<div class="split">
      <div class="card">
        <div class="section-head"><h2 class="card-title">${active.name}</h2><span class="pill pill-accent">${active.state}</span></div>
        <div class="tm-comp">
          <div class="meta">${active.dates} · ${active.metric} · ${active.goal}</div>
          <div class="track"><span style="width:${active.progress}%"></span></div>
          <div class="foot"><span>${active.participants} de ${active.total} anotados</span><span class="strong">${active.progress}%</span></div>
        </div>
        <div class="divider"></div>
        <div class="list">
          ${(ctx.role === 'trainer' ? window.TEAM.trainer.roster : window.TEAM.runner.roster).slice(0, 4).map((r) => `
            <div class="row">
              <div class="tm-person"><span class="avatar">${r.initials}</span><div><b>${r.name}</b><small>${r.last}</small></div></div>
              <span class="row-end">${icon('flag', 'icon-sm')}</span>
            </div>`).join('')}
        </div>
      </div>
      <div class="stack">
        <div class="card">
          <div class="section-head"><h2 class="card-title">Próxima</h2></div>
          <div class="stat"><div class="label">${next.name}</div><div class="value">${next.dates}</div><div class="sub">${next.metric} · ${next.goal}</div></div>
          <button class="btn btn-ghost btn-sm" data-noop>Ver competencia</button>
        </div>
        <div class="card">
          <div class="section-head"><h2 class="card-title">Ranking del equipo</h2></div>
          <div class="list">
            <div class="row"><span class="num">1</span><div class="row-main"><b>Valentina Díaz</b><small>48:12</small></div></div>
            <div class="row"><span class="num">2</span><div class="row-main"><b>Martín Gómez</b><small>49:04</small></div></div>
            <div class="row"><span class="num">3</span><div class="row-main"><b>Lucía Fernández</b><small>50:31</small></div></div>
          </div>
        </div>
      </div>
    </div>`;
  }

  const views = { roster, groups, competitions };

  S.pista = Object.assign(S.pista || {}, {
    team(ctx) {
      const view = ctx.view || 'roster';
      const t = window.TEAM.meta;
      return `<section class="page tm tm-pista">
        <div class="page-head">
          <div><h1>Equipo</h1><p class="sub">${t.team} · desde ${t.since}</p></div>
        </div>
        ${bar(ctx, view)}
        ${facts(ctx)}
        ${(views[view] || roster)(ctx)}
      </section>`;
    },
  });
})();
