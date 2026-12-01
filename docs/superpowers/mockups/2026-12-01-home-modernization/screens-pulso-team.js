// Equipo — dirección Pulso: actividad semanal por corredor y carga por grupo.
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

  function metrics(ctx) {
    const t = ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner;
    const s = t.summary;
    const items = ctx.role === 'trainer'
      ? [['Adherencia', `${s.adherence}%`, 'promedio del mes'], ['Corredores', s.members, '2 grupos'], ['Racha del equipo', '4 sem', 'sin cortar']]
      : [['Adherencia', `${s.adherence}%`, 'del grupo'], ['Compañeros', s.members, 'en General'], ['Tu racha', `${s.streak} días`, 'sin cortar']];
    return `<div class="tm-metrics">${items.map(([k, v, sub]) => `
      <div class="tm-metric"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${sub}</div></div>`).join('')}</div>`;
  }

  function roster(ctx) {
    const rows = (ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner).roster;
    return `<div class="card">
      <div class="section-head"><h2 class="card-title">Corredores</h2><span class="tiny muted">actividad de los últimos 7 días</span></div>
      ${rows.map((r) => `<div class="tm-lane">
        <span class="avatar">${r.initials}</span>
        <div class="who"><b>${r.name}${r.you ? ' · Vos' : ''}</b><small>${r.group} · ${r.last}</small></div>
        <div class="num">${r.adherence}%<small>${r.status}</small></div>
        <div class="tm-week">${r.week.map((v) => `<i class="${v ? 'on' : 'off'}"></i>`).join('')}</div>
      </div>`).join('')}
    </div>`;
  }

  function groups() {
    const gs = window.TEAM.trainer.groups;
    const max = Math.max(...gs.flatMap((g) => g.load));
    return `<div class="tm-groups">${gs.map((g) => `
      <div class="card tm-group">
        <div class="head">
          <div><h2>${g.name}</h2><small>${g.level} · ${g.members} corredores</small></div>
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
        </div>
      </div>`).join('')}</div>`;
  }

  function competitions(ctx) {
    const list = (ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner).competitions;
    const [active, next] = list;
    return `<div class="grid-2">
      <div class="card">
        <div class="section-head"><h2 class="card-title">${active.name}</h2><span class="pill pill-accent">${active.state}</span></div>
        <div class="tm-bar" style="align-items:center;gap:18px">
          <div class="progress-ring">${ring(active.progress)}
            <div class="center"><b>${active.participants}</b><small>de ${active.total}</small></div>
          </div>
          <div class="stack" style="flex:1">
            <div class="stat"><div class="label">Objetivo</div><div class="value" style="font-size:18px">${active.goal}</div></div>
            <div class="small muted">${active.dates} · ${active.metric}</div>
          </div>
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
      </div>
    </div>`;
  }

  const views = { roster, groups, competitions };

  S.pulso = Object.assign(S.pulso || {}, {
    team(ctx) {
      const view = ctx.view || 'roster';
      const t = window.TEAM.meta;
      return `<section class="page tm tm-pulso">
        <div class="page-head">
          <div><h1>Equipo</h1><p class="sub">${t.team} · ${t.members} corredores</p></div>
        </div>
        ${bar(ctx, view)}
        ${metrics(ctx)}
        ${(views[view] || roster)(ctx)}
      </section>`;
    },
  });
})();
