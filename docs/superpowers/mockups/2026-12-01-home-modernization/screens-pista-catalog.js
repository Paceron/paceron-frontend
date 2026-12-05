// Catálogo — dirección Pista: la biblioteca se lee como carriles. El día del
// plan manda con su hora y el uso queda al costado, listo para el calendario.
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

  const kindOf = (name) => C.exercises.find((e) => e.name === name);
  const plural = window.CATALOG.plural;
  const SELECTED = ['Trote suave', 'Cuestas largas'];
  const checkbox = (on) => `<span class="cg-checkbox${on ? ' is-on' : ''}">${on ? icon('check', 'icon-xs') : ''}</span>`;
  const usageText = (n, one, many) => (n > 0
    ? `<span class="cg-link">Usado en ${n} ${n === 1 ? one : many}</span>`
    : `<span class="cg-link" aria-disabled="true">Usado en 0 ${many}</span>`);

  function kindChip(name, iconOnly = false) {
    const e = kindOf(name);
    const k = KINDS[e.kind];
    return `<span class="cg-kind ${k.cls}${iconOnly ? ' is-icon' : ''}">${icon(k.icon, 'icon-xs')}<span>${C.kindLabels[e.kind]}</span></span>`;
  }

  const exerciseLabel = (entry) => (entry.repeat > 1 ? `${entry.repeat}× ${entry.name}` : entry.name);

  function bar(view) {
    const seg = VIEWS.map((v) => `<a href="${href(v.id)}" ${v.id === view ? 'aria-current="true"' : ''}>${v.label}</a>`).join('');
    return `<div class="cg-bar">
      ${view === 'exercises'
        ? `<label class="cg-search">${icon('search', 'icon-sm')}<input type="search" placeholder="Buscar ejercicio" aria-label="Buscar ejercicio"></label>`
        : `<span class="cg-hint">${view === 'plans' ? `${C.plans.length} planes armados · ${C.totals.activities} actividades en total` : `${C.usage.sessionsInUse} de ${C.summary.sessions} sesiones en algún plan`}</span>`}
      <div class="page-actions"><div class="cal-seg" role="group" aria-label="Tipo de contenido">${seg}</div></div>
    </div>`;
  }

  function headActions(view) {
    const primary = view === 'sessions'
      ? `<button class="btn btn-primary btn-sm" data-noop>${icon('plus', 'icon-sm')} Crear sesión</button>`
      : view === 'exercises'
        ? `<button class="btn btn-ghost btn-sm is-on" aria-pressed="true" data-noop>Seleccionar</button><button class="btn btn-primary btn-sm" data-noop>${icon('plus', 'icon-sm')} Crear ejercicio</button>`
        : `<button class="btn btn-primary btn-sm" data-noop>${icon('plus', 'icon-sm')} Crear plan</button>`;
    return primary;
  }

  function facts(view) {
    const items = view === 'plans'
      ? [['Planes', C.summary.plans, 'en la biblioteca'], ['Días', C.totals.days, 'planificados'], ['Actividades', C.totals.activities, 'entre todos'], ['Descansos', C.totals.restDays, 'días libres']]
      : view === 'sessions'
        ? [['Sesiones', C.summary.sessions, 'armadas'], ['En uso', C.usage.sessionsInUse, 'en algún plan'], ['Usos', C.usage.sessionUses, 'en planes'], ['Ejercicios', C.summary.exercises, 'reutilizables']]
        : [['Ejercicios', C.summary.exercises, 'en la biblioteca'], ['En uso', C.exercises.filter((e) => e.usedInSessions.length).length, 'en alguna sesión'], ['Usos', C.usage.exerciseUses, 'en sesiones'], ['Tipos', Object.keys(C.kindLabels).length, 'con campos propios']];
    return `<div class="card cg-facts">${items.map(([k, v, s]) => `<div class="cg-fact"><span class="k">${k}</span><span class="v">${v}</span><span class="s">${s}</span></div>`).join('')}</div>`;
  }

  const planDays = (plan, name) => plan.days
    .filter((d) => d.activities.some((a) => a.session === name))
    .map((d) => d.n);

  function planLanes() {
    return `<div class="card cg-lanes">${C.plans.map((p) => `<div class="cg-lane cg-lane-plan${p.name === C.detail.name ? ' is-selected' : ''}">
      <div class="cg-lane-lead"><b>${p.stats.days}</b><small>días</small></div>
      <div class="cg-who">
        <b>${p.name}</b>
        <small>${plural(p.stats.sessions.length, 'sesión', 'sesiones')} · ${plural(p.stats.presencial, 'presencial', 'presenciales')} · actualizado ${p.updated}</small>
        <div class="cg-tags"><span class="cg-tag">${plural(p.stats.activities, 'actividad', 'actividades')}</span>${p.stats.restDays ? `<span class="cg-tag">${plural(p.stats.restDays, 'descanso', 'descansos')}</span>` : ''}${p.stats.other ? `<span class="cg-tag">${plural(p.stats.other, 'de otro tipo', 'de otro tipo')}</span>` : ''}</div>
      </div>
      <div class="cg-actions"><span class="btn btn-ghost btn-sm">Abrir</span><span class="cg-icon-btn">${icon('more', 'icon-sm')}</span></div>
    </div>`).join('')}</div>`;
  }

  function planDetail() {
    const p = C.detail;
    return `<div class="card cg-panel">
      <div class="cg-panel-head">
        <div><span class="cg-kicker">Detalle del plan · ${p.stats.days} días</span><h2>${p.name}</h2></div>
        <div class="cg-actions">
          <button class="btn btn-primary btn-sm" data-noop>${icon('edit', 'icon-sm')} Editar</button>
          <button class="btn btn-ghost btn-sm" data-noop>${icon('copy', 'icon-sm')} Clonar</button>
          <button class="btn is-danger btn-sm" data-noop>${icon('trash', 'icon-sm')} Borrar</button>
        </div>
      </div>
      <div class="cg-chips">
        <span class="cg-chip is-accent">${plural(p.stats.sessions.length, 'sesión', 'sesiones')}</span>
        <span class="cg-chip">${plural(p.stats.activities, 'actividad', 'actividades')}</span>
        <span class="cg-chip">${plural(p.stats.presencial, 'presencial', 'presenciales')}</span>
        <span class="cg-chip">${plural(p.stats.async, 'asíncrona', 'asíncronas')}</span>
      </div>
      <p class="cg-desc">${p.description}</p>
      <div class="cg-meta"><span>Creado por <b>${C.owner}</b></span><span>Actualizado ${p.updated}</span><span>Un día puede tener varias actividades</span></div>
      <div class="cg-subhead"><b>Días</b><div class="cal-seg cg-toggle" role="group" aria-label="Vista de días"><a aria-current="true">Lista</a><a>Calendario</a></div></div>
      <div class="cg-days">${p.days.map((day) => {
        if (!day.activities.length) return `<div class="cg-day is-rest"><div class="cg-day-lead"><span class="cg-day-n">Día ${day.n}</span><span class="cg-day-time">—</span></div><div class="cg-day-main"><b>Descanso</b><small>Sin actividades</small></div></div>`;
        return `<div class="cg-day">
          <div class="cg-day-lead"><span class="cg-day-n">Día ${day.n}</span><span class="cg-day-time">${day.activities[0].presencial ? day.activities[0].from : 'sin hora'}</span></div>
          <div class="cg-day-main">${day.activities.map((a) => `<div>
            <b>${a.kind === 'training' ? a.session : a.name}</b>
            <small>${a.kind === 'training' ? (a.presencial ? `Presencial · ${a.from}–${a.to} · ${a.place}` : 'Asíncrona · sin horario') : 'Otra actividad'}</small>
          </div>`).join('')}${day.n === 1 && day.activities[0].session ? `<div class="cg-roles">${C.sessions.find((s) => s.name === day.activities[0].session).exercises.map((entry) => `<div class="cg-role r-${entry.role}"><span class="k">${C.roleLabels[entry.role]}</span><span class="cg-role-body"><b>${exerciseLabel(entry)}</b><small>${kindOf(entry.name).detail}</small></span></div>`).join('')}</div>` : ''}
          </div>
        </div>`;
      }).join('')}</div>
    </div>`;
  }

  function sessionLanes() {
    const preview = C.sessions[1];
    return `<div class="card cg-lanes">${C.sessions.map((s) => `<div class="cg-lane${s.name === preview.name ? ' is-selected' : ''}">
      <span class="cg-badge">${icon('book')}</span>
      <div class="cg-who">
        <b>${s.name}</b>
        <small>${s.description}</small>
        <div class="cg-tags">${s.exercises.map((e) => `<span class="cg-tag"><b>${exerciseLabel(e)}</b> · ${C.roleLabels[e.role]}</span>`).join('')}<span class="cg-tag cg-only-narrow">${plural(s.usedInPlans.length, 'plan', 'planes')}</span></div>
      </div>
      <div class="cg-uses">
        <b>${s.usedInPlans.length}</b><small>${s.usedInPlans.length === 1 ? 'plan' : 'planes'}</small>
        <div class="cg-use-bar"><span style="width:${Math.round((s.usedInPlans.length / 4) * 100)}%"></span></div>
      </div>
      <span class="cg-icon-btn">${icon('more', 'icon-sm')}</span>
    </div>`).join('')}</div>`;
  }

  function sessionPreview() {
    const s = C.sessions[1];
    return `<div class="card cg-panel">
      <div class="cg-panel-head"><div><span class="cg-kicker">Vista previa</span><h2>${s.name}<small>${s.usedInPlans.length} planes</small></h2></div>
        <div class="cg-actions">${usageText(s.usedInPlans.length, 'plan', 'planes')}<span class="cg-icon-btn">${icon('more', 'icon-sm')}</span></div>
      </div>
      <p class="cg-desc">${s.description}</p>
      <div class="cg-rows">${C.roleOrder.map((role) => s.exercises.filter((e) => e.role === role).map((e) => `<div class="cg-row">
        <span class="cg-chip">${C.roleLabels[role]}</span>
        <div class="cg-row-main"><b>${exerciseLabel(e)}</b><small>${kindOf(e.name).detail}</small></div>
        ${kindChip(e.name)}
      </div>`).join('')).join('')}</div>
      <p class="cg-note">La repetición suma series y descanso; el reordenamiento es por mantener presionado. En web el alta es un modal, en la app una pantalla propia.</p>
    </div>`;
  }

  function exerciseLanes() {
    return `<div class="card cg-lanes">${C.exercises.map((e) => {
      const selected = SELECTED.includes(e.name);
      return `<div class="cg-lane${selected ? ' is-selected' : ''}">
      <span class="cg-badge">${icon(KINDS[e.kind].icon)}</span>
      <div class="cg-who"><b>${e.name}</b><small>${e.detail}</small><div class="cg-tags">${kindChip(e.name)}<span class="cg-tag cg-only-narrow">${plural(e.usedInSessions.length, 'sesión', 'sesiones')}</span></div></div>
      <div class="cg-uses"><b>${e.usedInSessions.length}</b><small>${e.usedInSessions.length === 1 ? 'sesión' : 'sesiones'}</small><div class="cg-use-bar"><span style="width:${Math.round((e.usedInSessions.length / 9) * 100)}%"></span></div></div>
      ${checkbox(selected)}
    </div>`;
    }).join('')}</div>`;
  }

  function plansView() {
    return `${facts('plans')}
      <div class="split">
        <div class="stack">${planLanes()}${planDetail()}</div>
        <aside class="stack">${createPlanCard()}${stampCard()}${statesCard('plans')}</aside>
      </div>`;
  }

  function sessionsView() {
    return `${facts('sessions')}
      <div class="split">
        <div class="stack">${sessionLanes()}${sessionPreview()}
          <p class="cg-note">Cada fila muestra su uso directo en planes; el número abre la lista de planes que la referencian. Borrar una sesión en uso pide confirmación aparte.</p>
        </div>
        <aside class="stack">${createSessionCard()}${menuCard()}${deleteUsageCard()}${statesCard('sessions')}</aside>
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
    return `${facts('exercises')}
      <div class="split">
        <div class="stack">
          ${bulkBar()}
          ${exerciseLanes()}
          <p class="cg-note">La búsqueda filtra por nombre en el momento. ${C.exercises.filter((e) => !e.usedInSessions.length).map((e) => e.name).join(' y ')} todavía no se usan en ninguna sesión. Eliminar en bloque avisa en cuántas sesiones se usa cada ejercicio y pide confirmar.</p>
        </div>
        <aside class="stack">${createExerciseCard()}${statesCard('exercises')}</aside>
      </div>`;
  }

  function createPlanCard() {
    return `<div class="card cg-panel">
      <div class="cg-panel-head"><div><span class="cg-kicker">Alta</span><h2>Nuevo plan</h2></div></div>
      <div class="cg-form">
        <div class="cg-field"><div class="cg-label">Nombre <span class="req">obligatorio</span></div><div class="cg-input">Base 5K</div></div>
        <div class="cg-field"><div class="cg-label">Descripción <span class="req">opcional</span></div><div class="cg-input is-muted">Para quién es, qué objetivo tiene.</div></div>
        <div class="cg-field"><div class="cg-label">Días</div><div class="cg-stepper"><i>−</i><span>8</span><i>+</i></div></div>
        <div class="cg-field">
          <div class="cg-label">Día 1 · actividad <span class="req">sesión</span></div>
          <div class="cg-chips"><span class="cg-chip is-accent">Entrenamiento</span><span class="cg-chip">Otra actividad</span></div>
          <div class="cg-input">Fondo suave ${icon('chevron-down', 'icon-sm')}</div>
          <div class="cg-field-row"><div class="cg-input">07:00</div><div class="cg-input">08:00</div></div>
          <div class="cg-input is-muted">Parque General San Martín</div>
          <div class="cg-chips"><span class="cg-chip is-accent">Presencial</span><span class="cg-link">+ Actividad</span></div>
        </div>
        <div class="cg-form-foot"><button class="btn btn-primary btn-sm" data-noop>Crear plan</button><button class="btn btn-ghost btn-sm" data-noop>Cancelar</button></div>
      </div>
      <p class="cg-note">Día sin actividades = descanso. Salir con cambios pide confirmación.</p>
    </div>`;
  }

  function stampCard() {
    return `<div class="card cg-panel">
      <div class="cg-panel-head"><div><span class="cg-kicker">Asignación</span><h2>Del plan al calendario</h2></div></div>
      <p class="cg-desc">En el calendario del grupo se elige la sesión de cada día. «Estampar plan» copia el plan completo desde una fecha y avisa si pisa contenido.</p>
      <a class="btn btn-ghost btn-sm" href="${window.PACERON.href('calendar', 'month')}">${icon('calendar', 'icon-sm')} Abrir calendario</a>
    </div>`;
  }

  function createSessionCard() {
    return `<div class="card cg-panel">
      <div class="cg-panel-head"><div><span class="cg-kicker">Alta</span><h2>Nueva sesión</h2></div></div>
      <div class="cg-form">
        <div class="cg-field"><div class="cg-label">Nombre <span class="req">obligatorio</span></div><div class="cg-input">Cuestas cortas</div></div>
        <div class="cg-field"><div class="cg-label">Descripción <span class="req">opcional</span></div><div class="cg-input is-muted">Cómo se hace, para qué sirve.</div></div>
        <div class="cg-field"><div class="cg-label">Ejercicio 1 · rol</div><div class="cg-input">Entrada en calor ${icon('chevron-down', 'icon-sm')}</div><div class="cg-input">Trote suave ${icon('chevron-down', 'icon-sm')}</div></div>
        <div class="cg-field"><div class="cg-label">Ejercicio 2 · rol</div><div class="cg-input">Principal ${icon('chevron-down', 'icon-sm')}</div><div class="cg-input">Cuestas de 200m ${icon('chevron-down', 'icon-sm')}</div><div class="cg-chips"><span class="cg-chip is-accent">6 repeticiones</span><span class="cg-chip">Descanso 2:00</span><span class="cg-link">Quitar</span></div></div>
        <div class="cg-form-foot"><span class="cg-link">+ Agregar ejercicio</span><span class="cg-link">Crear ejercicio</span></div>
        <div class="cg-form-foot"><button class="btn btn-primary btn-sm" data-noop>Guardar sesión</button><button class="btn btn-ghost btn-sm" data-noop>Cancelar</button></div>
      </div>
      <p class="cg-note">Mantener presionado para reordenar. En web se abre como modal; en la app, como pantalla propia.</p>
    </div>`;
  }

  function menuCard() {
    return `<div class="card cg-panel">
      <div class="cg-panel-head"><div><span class="cg-kicker">Por fila</span><h2>Menú</h2></div></div>
      <div class="cg-menu"><span>${icon('edit', 'icon-sm')} Editar</span><span>${icon('copy', 'icon-sm')} Clonar</span><span class="danger">${icon('trash', 'icon-sm')} Eliminar</span></div>
      <p class="cg-note">«Usado en N planes» abre la lista con los nombres; clonar no toca el original.</p>
    </div>`;
  }

  function deleteUsageCard() {
    const s = C.sessions[1];
    return `<div class="card cg-panel">
      <div class="cg-panel-head"><div><span class="cg-kicker">Borrado</span><h2>Eliminar ${s.name}</h2></div></div>
      <p class="cg-desc">Se elimina de forma permanente. Esta acción no se puede deshacer.</p>
      <div class="cg-warn">
        <b>Está en uso en ${s.usedInPlans.length} planes:</b>
        <ul>${s.usedInPlans.map((name) => `<li>• ${name}</li>`).join('')}</ul>
        <div class="cg-check"><i></i><span>Entiendo que esta sesión va a dejar de estar en esos planes.</span></div>
      </div>
      <div class="cg-form-foot"><span class="btn btn-ghost btn-sm">Cancelar</span><span class="btn cg-danger btn-sm">Eliminar</span></div>
    </div>`;
  }

  function createExerciseCard() {
    return `<div class="card cg-panel">
      <div class="cg-panel-head"><div><span class="cg-kicker">Alta</span><h2>Nuevo ejercicio</h2></div></div>
      <div class="cg-form">
        <div class="cg-field"><div class="cg-label">Nombre <span class="req">obligatorio</span></div><div class="cg-input">Cuestas largas</div></div>
        <div class="cg-field"><div class="cg-label">Tipo <span class="req">define los campos</span></div>
          <div class="cg-kinds">${Object.entries(KINDS).map(([kind, k]) => `<span class="cg-kind ${k.cls}${kind === 'velocidad_distancia' ? ' is-on' : ''}">${icon(k.icon, 'icon-xs')}<span>${C.kindLabels[kind]}</span></span>`).join('')}</div>
        </div>
        <div class="cg-field-row"><div class="cg-input">600 m</div><div class="cg-input is-muted">Tiempo</div></div>
        <div class="cg-field"><div class="cg-label">Velocidad <span class="req">se calcula</span></div><div class="cg-input is-muted">15 km/h</div></div>
        <div class="cg-form-foot"><button class="btn btn-primary btn-sm" data-noop>Crear ejercicio</button><button class="btn btn-ghost btn-sm" data-noop>Cancelar</button></div>
      </div>
      <p class="cg-note">Liviano pide distancia o tiempo; elongación pide grupo muscular; los dos de velocidad piden el dato que les da el nombre.</p>
    </div>`;
  }

  function statesCard(view) {
    const states = view === 'plans'
      ? [
        { title: 'Cargando', body: 'Esqueletos de fila.', skel: true },
        { title: 'Vacío', body: 'Todavía no creaste ningún plan de entrenamiento.', link: 'Crear plan' },
        { title: 'Error del detalle', body: 'No pudimos cargar este plan.', link: 'Reintentar' },
        { title: 'No encontrado', body: 'No encontramos este plan.', link: 'Volver' },
      ]
      : view === 'sessions'
        ? [
          { title: 'Cargando', body: 'Esqueletos de sesión.', skel: true },
          { title: 'Vacío', body: 'Todavía no creaste ninguna sesión.', link: 'Crear sesión' },
          { title: 'Error', body: 'No pudimos cargar tus sesiones.', link: 'Reintentar' },
        ]
        : [
          { title: 'Cargando', body: 'Carriles en esqueleto.', skel: true },
          { title: 'Vacío', body: 'Todavía no creaste ningún ejercicio.', link: 'Crear ejercicio' },
          { title: 'Sin coincidencias', body: 'Ningún ejercicio coincide con la búsqueda.', link: 'Limpiar búsqueda' },
          { title: 'Error', body: 'No pudimos cargar tus ejercicios.', link: 'Reintentar' },
        ];
    return `<div class="card cg-panel">
      <div class="cg-panel-head"><div><span class="cg-kicker">Estados</span><h2>Qué puede aparecer</h2></div></div>
      <div class="cg-states">${states.map((s) => `<div class="cg-state"><b>${s.title}</b><p>${s.body}</p>${s.skel ? '<div class="cg-skel"><i></i><i></i><i></i></div>' : ''}${s.link ? `<span class="cg-link">${s.link}</span>` : ''}</div>`).join('')}</div>
    </div>`;
  }

  S.pista = Object.assign(S.pista || {}, {
    catalog(ctx) {
      const role = ctx.role;
      const view = ctx.view || 'plans';
      if (role !== 'trainer') {
        return `<section class="page cg cg-pista">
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
      const body = view === 'sessions' ? sessionsView() : view === 'exercises' ? exercisesView() : plansView();
      return `<section class="page cg cg-pista">
        <div class="page-head">
          <div><span class="cg-kicker">Runners Mendoza · solo entrenador</span><h1>Catálogo</h1><p class="sub">Lo que ya está armado, con su uso y su lugar en el calendario.</p></div>
          <div class="page-actions">${headActions(view)}</div>
        </div>
        ${bar(view)}
        ${body}
      </section>`;
    },
  });
})();
