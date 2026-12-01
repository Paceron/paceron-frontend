// Catálogo — dirección Pista: la biblioteca como carriles, con lo más usado al costado.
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

  function facts() {
    return `<div class="card cg-facts">
      <div class="cg-fact"><span class="k">Planes</span><span class="v">${C.summary.plans}</span></div>
      <div class="cg-fact"><span class="k">Sesiones</span><span class="v">${C.summary.sessions}</span></div>
      <div class="cg-fact"><span class="k">Ejercicios</span><span class="v">${C.summary.exercises}</span></div>
    </div>`;
  }

  function rows(view) {
    if (view === 'sessions') {
      return C.sessions.map((s) => ({
        badge: 'calendar', name: s.name,
        meta: `${s.duration} · ${s.exercises} ${s.exercises === 1 ? 'ejercicio' : 'ejercicios'} · ${s.type}`,
        tags: [s.level, `Última: ${s.last}`], uses: s.uses, unit: s.uses === 1 ? 'uso' : 'usos',
      }));
    }
    if (view === 'exercises') {
      return C.exercises.map((e) => ({
        badge: 'activity', name: e.name,
        meta: `${e.kind} · ${e.detail}`,
        tags: [e.level, e.unit], uses: e.uses, unit: e.uses === 1 ? 'uso' : 'usos',
      }));
    }
    return C.plans.map((p) => ({
      badge: 'book', name: p.name,
      meta: `${p.weeks} semanas · ${p.sessions} sesiones`,
      tags: [p.level, p.state, `${p.groups} ${p.groups === 1 ? 'grupo' : 'grupos'}`], uses: p.uses, unit: p.uses === 1 ? 'uso' : 'usos',
    }));
  }

  function lanes(view) {
    const max = Math.max(...rows(view).map((r) => r.uses), 1);
    const items = rows(view).map((r) => `<div class="cg-lane">
      <span class="cg-badge">${icon(r.badge)}</span>
      <div class="cg-who"><b>${r.name}</b><small>${r.meta}</small>
        <div class="cg-tags">${r.tags.map((t) => `<span class="cg-tag">${t}</span>`).join('')}</div>
      </div>
      <div class="cg-uses"><b>${r.uses}</b><small>${r.unit}</small>
        <div class="cg-use-bar"><span style="width:${Math.round((r.uses / max) * 100)}%"></span></div>
      </div>
      <button class="btn btn-ghost btn-sm" data-noop>Asignar</button>
    </div>`).join('');
    return `<div class="card cg-lanes">${items}</div>`;
  }

  function aside(view) {
    const all = rows(view);
    const top = all.slice().sort((a, b) => b.uses - a.uses).slice(0, 3);
    const unused = all.filter((r) => r.uses === 0);
    return `<div class="stack">
      <div class="card">
        <div class="card-title"><span>Más usados</span></div>
        <div class="list">${top.map((r) => `<div class="row"><div class="row-main"><b>${r.name}</b><small>${r.tags[0]}</small></div><div class="row-end strong num">${r.uses}</div></div>`).join('')}</div>
      </div>
      <div class="card">
        <div class="card-title"><span>Sin usar</span><span class="pill">${unused.length}</span></div>
        ${unused.length
          ? `<div class="list">${unused.map((r) => `<div class="row"><div class="row-main"><b>${r.name}</b><small>${r.tags[0]}</small></div></div>`).join('')}</div>`
          : `<p class="small muted">Todo el catálogo de este tipo tiene al menos una asignación.</p>`}
      </div>
      <div class="card">
        <div class="card-title"><span>Asignar a un grupo</span></div>
        <p class="small muted">Elegí un plan o sesión y llevalo al calendario del grupo que corresponda.</p>
        <button class="btn btn-primary btn-sm" data-noop>${icon('calendar', 'icon-sm')} Abrir calendario</button>
      </div>
    </div>`;
  }

  S.pista = Object.assign(S.pista || {}, {
    catalog(ctx) {
      const role = ctx.role;
      const view = ctx.view || 'plans';
      if (role !== 'trainer') {
        return `<section class="page cg cg-pista">
          <div class="page-head"><div><h1>Catálogo</h1><p class="sub">Biblioteca del entrenador</p></div></div>
          <div class="card"><div class="empty">${icon('book', 'icon-lg')}<div><b>El catálogo pertenece al entrenador</b><p class="small muted">Los corredores ven las sesiones asignadas desde el calendario.</p></div></div></div>
        </section>`;
      }
      return `<section class="page cg cg-pista">
        <div class="page-head">
          <div><h1>Catálogo</h1><p class="sub">Lo que ya está armado, listo para asignar</p></div>
          <div class="page-actions"><button class="btn btn-ghost btn-sm" data-noop>${icon('download', 'icon-sm')} Importar</button></div>
        </div>
        ${bar(view)}
        ${facts()}
        <div class="split">${lanes(view)}${aside(view)}</div>
      </section>`;
    },
  });
})();
