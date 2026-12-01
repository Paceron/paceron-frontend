// Catálogo — dirección Pulso: qué tanto se usa lo que está armado.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('catalog', v);
  const C = window.CATALOG.trainer;

  const VIEWS = [
    { id: 'plans', label: 'Planes' },
    { id: 'sessions', label: 'Sesiones' },
    { id: 'exercises', label: 'Ejercicios' },
  ];

  function bar(view) {
    const seg = VIEWS.map((v) => `<a href="${href(v.id)}" ${v.id === view ? 'aria-current="true"' : ''}>${v.label}</a>`).join('');
    return `<div class="cg-bar">
      <label class="cg-search">${icon('search', 'icon-sm')}
        <input type="search" placeholder="Buscar en el catálogo" aria-label="Buscar en el catálogo">
      </label>
      <div class="page-actions">
        <div class="cal-seg" role="group" aria-label="Tipo de contenido">${seg}</div>
        <button class="btn btn-primary btn-sm" data-noop>${icon('plus', 'icon-sm')} Nuevo</button>
      </div>
    </div>`;
  }

  function items(view) {
    if (view === 'sessions') return C.sessions;
    if (view === 'exercises') return C.exercises;
    return C.plans;
  }

  function metrics(view) {
    const all = items(view);
    const inUse = all.filter((i) => i.uses > 0).length;
    const uses = all.reduce((a, i) => a + i.uses, 0);
    const label = view === 'plans' ? 'planes' : view === 'sessions' ? 'sesiones' : 'ejercicios';
    return `<div class="cg-metrics">
      <div class="cg-metric"><span class="k">${label}</span><span class="v">${all.length}</span><span class="s">en la biblioteca</span></div>
      <div class="cg-metric"><span class="k">En uso</span><span class="v">${inUse}</span><span class="s">al menos una vez</span></div>
      <div class="cg-metric"><span class="k">Usos</span><span class="v">${uses}</span><span class="s">asignaciones este mes</span></div>
    </div>`;
  }

  function planCards() {
    const max = Math.max(...C.plans.map((p) => p.uses), 1);
    return `<div class="cg-grid">${C.plans.map((p) => `<div class="cg-card">
      <div class="top">
        <div><h3>${p.name}</h3><p class="sub">${p.weeks} semanas · ${p.sessions} sesiones</p></div>
        <span class="pill ${p.state === 'Activo' ? 'pill-accent' : ''}">${p.state}</span>
      </div>
      <div class="cg-tags"><span class="cg-tag">${p.level}</span><span class="cg-tag">${p.groups} ${p.groups === 1 ? 'grupo' : 'grupos'}</span><span class="cg-tag">${p.updated}</span></div>
      <div class="nums">
        <div><span class="k">Grupos</span><b>${p.groups}</b></div>
        <div><span class="k">Usos</span><b>${p.uses}</b></div>
        <div><span class="k">Uso</span><b>${Math.round((p.uses / max) * 100)}%</b></div>
      </div>
    </div>`).join('')}</div>`;
  }

  function lanes(view) {
    const all = items(view);
    const max = Math.max(...all.map((i) => i.uses), 1);
    const body = all.map((i) => {
      const name = i.name;
      const meta = view === 'sessions'
        ? `${i.duration} · ${i.exercises} ${i.exercises === 1 ? 'ejercicio' : 'ejercicios'} · ${i.type}`
        : `${i.kind} · ${i.detail}`;
      const tag = view === 'sessions' ? i.level : `${i.level} · ${i.unit}`;
      return `<div class="cg-lane">
        <span class="cg-badge">${icon(view === 'sessions' ? 'calendar' : 'activity')}</span>
        <div class="cg-who"><b>${name}</b><small>${meta}</small><div class="cg-tags"><span class="cg-tag">${tag}</span></div></div>
        <div class="cg-uses"><b>${i.uses}</b><small>usos</small><div class="cg-use-bar"><span style="width:${Math.round((i.uses / max) * 100)}%"></span></div></div>
      </div>`;
    }).join('');
    return `<div class="card cg-lanes">${body}</div>`;
  }

  function aside(view) {
    const all = items(view);
    const inUse = all.filter((i) => i.uses > 0).length;
    const pct = Math.round((inUse / all.length) * 100);
    const unused = all.filter((i) => i.uses === 0);
    return `<div class="stack">
      <div class="card">
        <div class="card-title"><span>Adopción</span></div>
        <div class="progress-ring" style="width:150px;height:150px;margin:4px auto 10px">
          ${window.PACERON.ring(pct, 150, 11)}
          <div class="center"><b>${pct}%</b><small>en uso</small></div>
        </div>
        <p class="small muted" style="text-align:center">${inUse} de ${all.length} tienen al menos una asignación.</p>
      </div>
      <div class="card">
        <div class="card-title"><span>Sin usar</span><span class="pill">${unused.length}</span></div>
        ${unused.length
          ? `<div class="list">${unused.map((i) => `<div class="row"><div class="row-main"><b>${i.name}</b><small>${view === 'plans' ? i.state : view === 'sessions' ? i.type : i.kind}</small></div></div>`).join('')}</div>`
          : `<p class="small muted">Todo lo de este tipo tiene al menos una asignación.</p>`}
      </div>
    </div>`;
  }

  S.pulso = Object.assign(S.pulso || {}, {
    catalog(ctx) {
      const role = ctx.role;
      const view = ctx.view || 'plans';
      if (role !== 'trainer') {
        return `<section class="page cg cg-pulso">
          <div class="page-head"><div><h1>Catálogo</h1><p class="sub">Biblioteca del entrenador</p></div></div>
          <div class="card"><div class="empty">${icon('book', 'icon-lg')}<div><b>El catálogo pertenece al entrenador</b><p class="small muted">Los corredores ven las sesiones asignadas desde el calendario.</p></div></div></div>
        </section>`;
      }
      return `<section class="page cg cg-pulso">
        <div class="page-head">
          <div><h1>Catálogo</h1><p class="sub">Runners Mendoza · biblioteca de trabajo</p></div>
          <div class="page-actions"><button class="btn btn-ghost btn-sm" data-noop>${icon('download', 'icon-sm')} Importar</button></div>
        </div>
        ${bar(view)}
        ${metrics(view)}
        <div class="split">${view === 'plans' ? planCards() : lanes(view)}${aside(view)}</div>
      </section>`;
    },
  });
})();
