// Catálogo — dirección Base: la biblioteca como tabla, con búsqueda, pestañas
// y el alta en un margen. Refleja el flujo real: planes → detalle, sesiones con
// uso en planes, ejercicios con búsqueda y selección múltiple.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('catalog', v);
  const C = window.CATALOG.trainer;
  const KINDS = {
    liviano: { icon: 'walk', cls: 'k-liviano' },
    elongacion: { icon: 'yoga', cls: 'k-elongacion' },
    ritmo_continuo: { icon: 'speedometer', cls: 'k-ritmo' },
    velocidad_tiempo: { icon: 'speedometer-slow', cls: 'k-vel-tiempo' },
    velocidad_distancia: { icon: 'speedometer-medium', cls: 'k-vel-distancia' },
  };
  const VIEWS = [
    { id: 'plans', label: 'Planes' },
    { id: 'sessions', label: 'Sesiones' },
    { id: 'exercises', label: 'Ejercicios' },
  ];
  const CREATE = window.CATALOG_CREATE;
  const PLAN_PRESET = {
    name: 'Plan de 5K para empezar',
    description: 'Ocho días para llegar al primer 5K, alternando fondo, series cortas y descanso.',
    days: 8, session: 'Fondo suave', from: '07:00', to: '08:00', place: 'Parque General San Martín',
    sub: 'Un plan es una secuencia de días. Cada día puede tener una o más actividades; sin actividades, es descanso.',
  };
  const SESSION_PRESET = {
    name: 'Fondo suave de 45 minutos',
    description: '45 min continuos en Z2, con entrada en calor y vuelta a la calma.',
    exercises: [
      { role: 'warmup', name: 'Trote suave', repeat: 1, rest: '0:00' },
      { role: 'main', name: 'Rodaje suave 8K', repeat: 1, rest: '0:00' },
      { role: 'cooldown', name: 'Estiramientos post', repeat: 1, rest: '0:00' },
    ],
    sub: 'Una sesión es una lista de ejercicios reutilizable: se elige desde un plan o desde el calendario.',
  };
  const EXERCISE_PRESET = {
    name: 'Cuestas de 200m', kind: 'velocidad_distancia', kinds: KINDS,
    fields: [
      { label: 'Distancia objetivo', value: '200 m', req: 'Obligatoria' },
      { label: 'Tiempo', value: '0:45', req: 'Opcional' },
      { label: 'Velocidad promedio', value: '15 km/h', req: 'Se calcula', muted: true },
    ],
  };

  const kindOf = (name) => C.exercises.find((e) => e.name === name);
  const plural = window.CATALOG.plural;
  const usage = (n, one, many) => (n > 0
    ? `<span class="cg-link">Usado en ${n} ${n === 1 ? one : many}</span>`
    : `<span class="cg-link" aria-disabled="true">Usado en 0 ${many}</span>`);

  function kindChip(name, iconOnly = false) {
    const e = kindOf(name);
    const k = KINDS[e.kind];
    return `<span class="cg-kind ${k.cls}${iconOnly ? ' is-icon' : ''}">${icon(k.icon, 'icon-xs')}<span>${C.kindLabels[e.kind]}</span></span>`;
  }

  function nameChip(name, label) {
    const k = KINDS[kindOf(name).kind];
    return `<span class="cg-kind ${k.cls}">${icon(k.icon, 'icon-xs')}<span>${label}</span></span>`;
  }

  function exerciseLabel(entry) {
    return entry.repeat > 1 ? `${entry.repeat}× ${entry.name}` : entry.name;
  }

  function bar(view) {
    const seg = VIEWS.map((v) => `<a href="${href(v.id)}" ${v.id === view ? 'aria-current="true"' : ''}>${v.label}</a>`).join('');
    return `<div class="cg-bar">
      <div class="cal-seg" role="group" aria-label="Tipo de contenido">${seg}</div>
    </div>`;
  }

  const planDays = (plan, sessionName) => plan.days
    .filter((d) => d.activities.some((a) => a.session === sessionName))
    .map((d) => d.n);

  function plansTable() {
    const rows = C.plans.map((p) => `<tr${p.name === C.detail.name ? ' class="is-selected"' : ''}>
      <td><b>${p.name}</b><br><span class="small muted">Actualizado ${p.updated}</span></td>
      <td class="num">${p.stats.days}</td>
      <td class="num">${p.stats.sessions.length}</td>
      <td class="right"><span class="cg-icon-btn">${icon('chevron', 'icon-sm')}</span></td>
    </tr>`).join('');
    return `<div class="card flush">
      <div class="b-panel-head">
        <span class="b-panel-icon">${icon('book', 'icon-sm')}</span>
        <b>Tus planes</b>
        <span class="pill">${C.summary.plans}</span>
        <a class="btn btn-primary btn-sm b-panel-action" href="${href('new-plan')}">${icon('plus', 'icon-sm')} Crear plan</a>
      </div>
      <table class="table cg-table">
        <thead><tr><th>Plan</th><th>Días</th><th>Sesiones</th><th></th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
  }

  function dayRow(day) {
    if (!day.activities.length) {
      return `<div class="cg-day is-rest">
        <span class="cg-day-n">Día ${day.n}</span>
        <div class="cg-day-main"><b>Descanso</b><small>Sin actividades</small></div>
      </div>`;
    }
    const activities = day.activities.map((a) => `<div>
      <b>${a.kind === 'training' ? a.session : a.name}</b>
      <small>${a.kind === 'training'
        ? (a.presencial ? `Entrenamiento · Presencial ${a.from}–${a.to} · ${a.place}` : 'Entrenamiento · Asíncrona · sin horario')
        : 'Otra actividad'}</small>
    </div>`).join('');
    const expanded = day.n === 1 && day.activities[0].session
      ? `<div class="cg-roles">${C.sessions.find((s) => s.name === day.activities[0].session).exercises.map((entry) => `<div class="cg-role r-${entry.role}">
          <span class="k">${C.roleLabels[entry.role]}</span><span class="cg-role-body"><b>${exerciseLabel(entry)}</b><small>${kindOf(entry.name).detail}</small></span>
        </div>`).join('')}</div>`
      : '';
    return `<div class="cg-day">
      <span class="cg-day-n">Día ${day.n}</span>
      <div class="cg-day-main">${activities}${expanded}</div>
    </div>`;
  }

  function planDetail() {
    const p = C.detail;
    const sessionRows = p.stats.sessions.map((name) => {
      const days = planDays(p, name);
      const count = p.days.reduce((n, d) => n + d.activities.filter((a) => a.session === name).length, 0);
      const presencial = p.days.reduce((n, d) => n + d.activities.filter((a) => a.session === name && a.presencial).length, 0);
      return `<div class="cg-row">
        <div class="cg-row-main"><b>${name}</b><small>${days.length === 1 ? 'Día' : 'Días'} ${days.join(', ')} · ${plural(count, 'actividad', 'actividades')}${presencial ? ` · ${plural(presencial, 'presencial', 'presenciales')}` : ''}</small></div>
      </div>`;
    }).join('');
    return `<div class="card cg-panel">
      <div class="cg-panel-head">
        <div><span class="cg-kicker">Detalle del plan</span><h2>${p.name}<small>${p.stats.days} días</small></h2></div>
        <div class="cg-actions">
          <button class="btn btn-primary btn-sm" data-noop>${icon('edit', 'icon-sm')} Editar</button>
          <button class="btn btn-ghost btn-sm" data-noop>${icon('copy', 'icon-sm')} Clonar</button>
          <button class="btn is-danger btn-sm" data-noop>${icon('trash', 'icon-sm')} Borrar</button>
        </div>
      </div>
      <div class="cg-chips">
        <span class="cg-chip is-accent">${p.stats.days} días</span>
        <span class="cg-chip">${plural(p.stats.sessions.length, 'sesión', 'sesiones')}</span>
        ${p.stats.presencial ? `<span class="cg-chip">${plural(p.stats.presencial, 'presencial', 'presenciales')}</span>` : ''}
        ${p.stats.async ? `<span class="cg-chip">${plural(p.stats.async, 'asíncrona', 'asíncronas')}</span>` : ''}
        ${p.stats.other ? `<span class="cg-chip">${plural(p.stats.other, 'de otro tipo', 'de otro tipo')}</span>` : ''}
      </div>
      <p class="cg-desc">${p.description}</p>
      <div class="cg-meta"><span>Creado por <b>${C.owner}</b></span><span>Actualizado ${p.updated}</span></div>
      <div class="cg-detail-grid">
        <div>
          <div class="cg-subhead"><b>Resumen</b><span>según las actividades de cada día</span></div>
          <div class="cg-nums">
            <div class="cg-num"><span class="k">Actividades</span><b>${p.stats.activities}</b></div>
            <div class="cg-num"><span class="k">Descansos</span><b>${p.stats.restDays}</b></div>
            <div class="cg-num"><span class="k">Otras</span><b>${p.stats.other}</b></div>
          </div>
          <div class="cg-subhead" style="margin-top:16px"><b>Sesiones incluidas</b><span>${plural(p.stats.sessions.length, 'sesión', 'sesiones')}</span></div>
          <div class="cg-rows">${sessionRows}</div>
        </div>
        <div>
          <div class="cg-subhead"><b>Días del plan</b><span>un día puede tener varias actividades</span></div>
          <div class="cal-seg cg-toggle" role="group" aria-label="Vista de días" style="margin-bottom:8px">
            <a aria-current="true">Lista</a><a>Calendario</a>
          </div>
          <div class="cg-days">${p.days.map(dayRow).join('')}</div>
        </div>
      </div>
    </div>`;
  }

  function plansView() {
    return `<div class="stack">${plansTable()}${planDetail()}${statesCard('plans')}</div>`;
  }

  function exerciseCells(session) {
    return C.roleOrder.map((role) => {
      const items = session.exercises.filter((e) => e.role === role);
      return `<td class="hide-narrow">${items.length
        ? items.map((e) => nameChip(e.name, exerciseLabel(e))).join('')
        : '<span class="cg-ex-empty">—</span>'}</td>`;
    }).join('');
  }

  function sessionsTable() {
    const rows = C.sessions.map((s) => `<tr${s.name === C.sessions[0].name ? ' class="is-selected"' : ''}>
      <td><b>${s.name}</b><br><span class="small muted">${s.description}</span>
        <div class="cg-chips">${s.exercises.length} ${s.exercises.length === 1 ? 'ejercicio' : 'ejercicios'}${s.exercises.some((e) => e.repeat > 1) ? ' · con series' : ''} · ${usage(s.usedInPlans.length, 'plan', 'planes')}</div>
      </td>
      ${exerciseCells(s)}
      <td class="cg-menu-cell"><span class="cg-icon-btn">${icon('more', 'icon-sm')}</span></td>
    </tr>`).join('');
    return `<div class="card flush">
      <div class="b-panel-head">
        <span class="b-panel-icon">${icon('activity', 'icon-sm')}</span>
        <b>Tus sesiones</b>
        <span class="pill">${C.summary.sessions}</span>
        <a class="btn btn-primary btn-sm b-panel-action" href="${href('new-session')}">${icon('plus', 'icon-sm')} Crear sesión</a>
      </div>
      <table class="table cg-table">
        <thead><tr><th>Sesión</th>${C.roleOrder.map((role) => `<th class="hide-narrow">${C.roleLabels[role]}</th>`).join('')}<th></th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
  }

  function sessionsView() {
    return `<div class="stack">${sessionsTable()}${statesCard('sessions')}</div>`;
  }

  const SELECTED = ['Trote suave', 'Cuestas largas'];
  const checkbox = (on) => `<span class="cg-checkbox${on ? ' is-on' : ''}">${on ? icon('check', 'icon-xs') : ''}</span>`;

  function exerciseCard(e) {
    const selected = SELECTED.includes(e.name);
    return `<div class="cg-card${selected ? ' is-selected' : ''}">
      <div class="top">
        ${kindChip(e.name)}
        ${checkbox(selected)}
      </div>
      <div><h3>${e.name}</h3><p class="sub">${e.detail}</p></div>
      ${usage(e.usedInSessions.length, 'sesión', 'sesiones')}
    </div>`;
  }

  function bulkBar() {
    return `<div class="cg-bulk">
      <div class="cg-bulk-info">
        ${checkbox(true)}
        <div><b>2 seleccionados</b><small>Trote suave · Cuestas largas</small></div>
      </div>
      <div class="cg-bulk-actions">
        <button class="btn btn-ghost btn-sm" data-noop>${icon('copy', 'icon-sm')} Clonar</button>
        <button class="btn btn-ghost btn-sm" data-noop>${icon('book', 'icon-sm')} Adjuntar a sesión</button>
        <button class="btn is-danger btn-sm" data-noop>${icon('trash', 'icon-sm')} Eliminar</button>
        <span class="cg-link">Cancelar</span>
      </div>
    </div>`;
  }

  function exercisesView() {
    return `<div class="card flush b-cat-panel">
      <div class="b-panel-head">
        <span class="b-panel-icon">${icon('book', 'icon-sm')}</span>
        <b>Tus ejercicios</b>
        <span class="pill">${C.summary.exercises}</span>
        <div class="b-panel-tools">
          <label class="cg-search">${icon('search', 'icon-sm')}
            <input type="search" placeholder="Buscar ejercicio" aria-label="Buscar ejercicio">
          </label>
          <a class="btn btn-primary btn-sm" href="${href('new-exercise')}">${icon('plus', 'icon-sm')} Crear ejercicio</a>
        </div>
      </div>
      <div class="b-cat-body">${bulkBar()}<div class="cg-grid">${C.exercises.map((e) => exerciseCard(e)).join('')}</div></div>
    </div>
    ${statesCard('exercises')}`;
  }



  function statesCard(view) {
    const states = view === 'plans'
      ? [
        { title: 'Cargando', body: 'Esqueletos de fila mientras llegan los planes.', skel: true },
        { title: 'Vacío', body: 'Todavía no creaste ningún plan de entrenamiento.', link: 'Crear plan' },
        { title: 'Error del detalle', body: 'No pudimos cargar este plan.', link: 'Reintentar' },
        { title: 'No encontrado', body: 'No encontramos este plan.', link: 'Volver' },
      ]
      : view === 'sessions'
        ? [
          { title: 'Cargando', body: 'Esqueletos de sesión mientras carga.', skel: true },
          { title: 'Vacío', body: 'Todavía no creaste ninguna sesión.', link: 'Crear sesión' },
          { title: 'Error', body: 'No pudimos cargar tus sesiones.', link: 'Reintentar' },
          { title: 'Borrado', body: 'El aviso lista los planes que usan la sesión y pide confirmar antes de eliminarla.' },
        ]
        : [
          { title: 'Cargando', body: 'Tarjetas en esqueleto mientras carga.', skel: true },
          { title: 'Vacío', body: 'Todavía no creaste ningún ejercicio.', link: 'Crear ejercicio' },
          { title: 'Sin coincidencias', body: 'Ningún ejercicio coincide con la búsqueda.', link: 'Limpiar búsqueda' },
          { title: 'Error', body: 'No pudimos cargar tus ejercicios.', link: 'Reintentar' },
        ];
    return `<div class="card b-states-card">
      <div class="b-states-head"><span class="b-panel-icon">${icon('info', 'icon-sm')}</span><b>Estados</b><span class="b-panel-sub">lo que puede aparecer</span></div>
      <div class="b-states">${states.map((s) => `<div class="b-state">
        <b>${s.title}</b>
        <p>${s.body}</p>
        ${s.skel ? '<div class="cg-skel"><i></i><i></i><i></i></div>' : ''}
        ${s.link ? `<span class="cg-link">${s.link}</span>` : ''}
      </div>`).join('')}</div>
    </div>`;
  }

  S.base = Object.assign(S.base || {}, {
    catalog(ctx) {
      const role = ctx.role;
      const view = ctx.view || 'plans';
      if (role !== 'trainer') {
        return `<section class="page cg cg-base">
          <div class="page-head"><div><h1>Catálogo</h1><p class="sub">Biblioteca del entrenador</p></div></div>
          <div class="card cg-fallback">
            <span class="cg-fallback-icon">${icon('book', 'icon-lg')}</span>
            <div>
              <span class="cg-kicker">Solo entrenador</span>
              <h2>El catálogo lo arma tu entrenador</h2>
              <p>Acá viven los planes, las sesiones y los ejercicios del equipo. Como corredor, tus entrenamientos aparecen en el calendario y en tu historial.</p>
              <div class="cg-fallback-actions">
                <a class="btn btn-primary btn-sm" href="${window.PACERON.href('calendar', 'month')}">${icon('calendar', 'icon-sm')} Abrir calendario</a>
                <a class="btn btn-ghost btn-sm" href="${window.PACERON.href('history', 'list')}">${icon('activity', 'icon-sm')} Ver historial</a>
              </div>
            </div>
          </div>
        </section>`;
      }
      if (view === 'new-plan') return CREATE.planPage('base', PLAN_PRESET);
      if (view === 'new-session') return CREATE.sessionPage('base', SESSION_PRESET);
      const listView = view === 'new-exercise' ? 'exercises' : view;
      const body = listView === 'sessions' ? sessionsView() : listView === 'exercises' ? exercisesView() : plansView();
      const modal = view === 'new-exercise' ? CREATE.exerciseModal('base', EXERCISE_PRESET) : '';
      return `<section class="page cg cg-base">
        <div class="page-head">
          <div><h1>Catálogo</h1><p class="sub">Planes, sesiones y ejercicios del equipo</p></div>
        </div>
        ${bar(listView)}
        ${body}${modal}
      </section>`;
    },
  });
})();
