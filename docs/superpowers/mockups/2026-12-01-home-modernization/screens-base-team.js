// Equipo — dirección Base: el lenguaje familiar de tabla y tarjetas.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('team', v);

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

  function summary(ctx) {
    const t = ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner;
    const s = t.summary;
    const items = ctx.role === 'trainer'
      ? [['Corredores', s.members, 'en 2 grupos'], ['Activos esta semana', s.active, 'con actividad'], ['Adherencia', `${s.adherence}%`, 'promedio del mes'], ['Lesiones', s.injuries, 'en seguimiento']]
      : [['Compañeros', s.members, 'en tu grupo'], ['Activos', s.active, 'esta semana'], ['Adherencia', `${s.adherence}%`, 'del grupo'], ['Tu racha', `${s.streak} días`, 'sin cortar']];
    return `<div class="grid-4">${items.map(([k, v, sub]) => `
      <div class="card"><div class="stat"><div class="label">${k}</div><div class="value">${v}</div><div class="sub">${sub}</div></div></div>`).join('')}</div>`;
  }

  const status = (s) => s === 'Activo' ? '<span class="pill pill-accent">Activo</span>'
    : s === 'Lesionado' ? '<span class="pill pill-amber">Lesionado</span>'
    : '<span class="pill">Inactivo</span>';

  function roster(ctx) {
    const rows = (ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner).roster;
    return `<div class="card flush"><table class="table tm-table">
      <thead><tr><th>Corredor</th><th>Grupo</th><th>Estado</th><th>Última sesión</th><th class="right">Adherencia</th></tr></thead>
      <tbody>${rows.map((r) => `<tr>
        <td><div class="tm-person"><span class="avatar">${r.initials}</span><div><b>${r.name}${r.you ? ' · Vos' : ''}</b></div></div></td>
        <td class="muted">${r.group}</td>
        <td>${status(r.status)}</td>
        <td class="muted">${r.last}</td>
        <td><div class="tm-adh" data-low="${r.adherence < 60}"><b>${r.adherence}%</b><div class="bar"><span style="width:${r.adherence}%"></span></div></div></td>
      </tr>`).join('')}</tbody>
    </table></div>`;
  }

  function groups() {
    return `<div class="tm-groups">${window.TEAM.trainer.groups.map((g) => `
      <div class="card tm-group">
        <div class="head">
          <div><h2>${g.name}</h2><small>${g.level} · plan ${g.plan}</small></div>
          <span class="pill pill-accent">${g.members} corredores</span>
        </div>
        <div class="nums">
          <div><div class="k">Adherencia</div><div class="v">${g.adherence}%</div></div>
          <div><div class="k">Sesiones / semana</div><div class="v">${g.load.filter((n) => n > 0).length}</div></div>
          <div><div class="k">Próxima</div><div class="v">${g.next.split(' · ')[1]}</div></div>
        </div>
        <div class="next">${icon('clock', 'icon-sm')}<span><b>${g.next.split(' · ')[0]}</b> · ${g.next.split(' · ')[1].split(' ')[0]}</span></div>
        <div class="page-actions">
          <button class="btn btn-ghost btn-sm" data-noop>Ver grupo</button>
          <button class="btn btn-ghost btn-sm" data-noop>${icon('edit', 'icon-sm')} Editar</button>
        </div>
      </div>`).join('')}</div>`;
  }

  function competitions(ctx) {
    const list = (ctx.role === 'trainer' ? window.TEAM.trainer : window.TEAM.runner).competitions;
    return `<div class="grid-2">${list.map((c) => `
      <div class="card tm-comp">
        <div class="head">
          <div><h2>${c.name}</h2><div class="meta">${c.dates} · ${c.metric}</div></div>
          <span class="pill ${c.state === 'Activa' ? 'pill-accent' : ''}">${c.state}</span>
        </div>
        <div class="track"><span style="width:${c.progress}%"></span></div>
        <div class="foot">
          <span>${c.participants} de ${c.total} ${ctx.role === 'trainer' ? 'corredores' : 'compañeros'}</span>
          <span class="strong">${c.progress}%</span>
        </div>
        <div class="foot">
          <span>${icon('flag', 'icon-sm')} ${c.goal}</span>
          <button class="btn btn-ghost btn-sm" data-noop>Ver detalle</button>
        </div>
      </div>`).join('')}</div>`;
  }

  const views = { roster, groups, competitions };

  S.base = Object.assign(S.base || {}, {
    team(ctx) {
      const view = ctx.view || 'roster';
      const t = window.TEAM.meta;
      return `<section class="page tm tm-base">
        <div class="page-head">
          <div>
            <h1>Equipo</h1>
            <p class="sub">${t.team} · ${t.groups} grupos · ${t.members} corredores</p>
          </div>
        </div>
        ${bar(ctx, view)}
        ${summary(ctx)}
        ${(views[view] || roster)(ctx)}
      </section>`;
    },
  });
})();
