// Catálogo — dirección Base: la biblioteca como tabla, con buscador y pestañas.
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
        <button class="btn btn-ghost btn-sm" data-noop>${icon('download', 'icon-sm')} Importar</button>
        <button class="btn btn-primary btn-sm" data-noop>${icon('plus', 'icon-sm')} Nuevo</button>
      </div>
    </div>`;
  }

  function summary() {
    return `<div class="grid-3">
      <div class="card"><div class="stat"><span class="label">Planes</span><span class="value">${C.summary.plans}</span><span class="sub">${C.plans.filter((p) => p.state === 'Activo').length} activos</span></div></div>
      <div class="card"><div class="stat"><span class="label">Sesiones</span><span class="value">${C.summary.sessions}</span><span class="sub">${C.sessions.filter((s) => s.uses > 0).length} en uso</span></div></div>
      <div class="card"><div class="stat"><span class="label">Ejercicios</span><span class="value">${C.summary.exercises}</span><span class="sub">${C.exercises.filter((e) => e.uses === 0).length} sin usar</span></div></div>
    </div>`;
  }

  function plansTable() {
    const rows = C.plans.map((p) => `<tr>
      <td><b>${p.name}</b><br><span class="small muted">${p.state} · ${p.updated}</span></td>
      <td>${p.level}</td>
      <td class="num">${p.weeks} sem · ${p.sessions} sesiones</td>
      <td class="num">${p.groups}</td>
      <td class="right"><span class="strong num">${p.uses}</span></td>
    </tr>`).join('');
    return `<div class="card flush"><table class="table cg-table">
      <thead><tr><th>Plan</th><th>Nivel</th><th>Duración</th><th>Grupos</th><th class="right">Usos</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
  }

  function sessionsTable() {
    const rows = C.sessions.map((s) => `<tr>
      <td><b>${s.name}</b><br><span class="small muted">Última: ${s.last}</span></td>
      <td>${s.level}</td>
      <td class="num">${s.duration} · ${s.exercises} ${s.exercises === 1 ? 'ejercicio' : 'ejercicios'}</td>
      <td><span class="pill ${s.type === 'Presencial' ? 'pill-accent' : ''}">${s.type}</span></td>
      <td class="right"><span class="strong num">${s.uses}</span></td>
    </tr>`).join('');
    return `<div class="card flush"><table class="table cg-table">
      <thead><tr><th>Sesión</th><th>Nivel</th><th>Detalle</th><th>Tipo</th><th class="right">Usos</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
  }

  function exercisesTable() {
    const rows = C.exercises.map((e) => `<tr>
      <td><b>${e.name}</b><br><span class="small muted">${e.kind} · ${e.unit}</span></td>
      <td>${e.detail}</td>
      <td>${e.level}</td>
      <td class="right"><span class="strong num">${e.uses}</span></td>
    </tr>`).join('');
    return `<div class="card flush"><table class="table cg-table">
      <thead><tr><th>Ejercicio</th><th>Detalle</th><th>Nivel</th><th class="right">Usos</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
  }

  S.base = Object.assign(S.base || {}, {
    catalog(ctx) {
      const role = ctx.role;
      const view = ctx.view || 'plans';
      if (role !== 'trainer') {
        return `<section class="page cg cg-base">
          <div class="page-head"><div><h1>Catálogo</h1><p class="sub">Biblioteca del entrenador</p></div></div>
          <div class="card"><div class="empty">${icon('book', 'icon-lg')}<div><b>El catálogo pertenece al entrenador</b><p class="small muted">Los corredores ven las sesiones asignadas desde el calendario.</p></div></div></div>
        </section>`;
      }
      const body = view === 'sessions' ? sessionsTable() : view === 'exercises' ? exercisesTable() : plansTable();
      return `<section class="page cg cg-base">
        <div class="page-head">
          <div><h1>Catálogo</h1><p class="sub">${C.summary.plans} planes · ${C.summary.sessions} sesiones · ${C.summary.exercises} ejercicios</p></div>
        </div>
        ${bar(view)}
        ${summary()}
        ${body}
      </section>`;
    },
  });
})();
