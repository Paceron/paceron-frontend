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
    const left = view === 'exercises'
      ? `<label class="cg-search">${icon('search', 'icon-sm')}
          <input type="search" placeholder="Buscar ejercicio" aria-label="Buscar ejercicio">
        </label>`
      : view === 'sessions'
        ? `<span class="cg-hint"><b>${C.usage.sessionsInUse}</b> de <b>${C.summary.sessions}</b> en algún plan · <b>${C.usage.sessionUses}</b> usos en planes</span>`
        : `<span class="cg-hint"><b>${C.plans.length}</b> planes · <b>${C.totals.days}</b> días · <b>${C.totals.activities}</b> actividades</span>`;
    return `<div class="cg-bar">
      ${left}
      <div class="page-actions"><div class="cal-seg" role="group" aria-label="Tipo de contenido">${seg}</div></div>
    </div>`;
  }

  function headActions(view) {
    if (view === 'sessions') return `<button class="btn btn-primary btn-sm" data-noop>${icon('plus', 'icon-sm')} Crear sesión</button>`;
    if (view === 'exercises') return `<button class="btn btn-ghost btn-sm is-on" aria-pressed="true" data-noop>Seleccionar</button><button class="btn btn-primary btn-sm" data-noop>${icon('plus', 'icon-sm')} Crear ejercicio</button>`;
    return `<button class="btn btn-primary btn-sm" data-noop>${icon('plus', 'icon-sm')} Crear plan</button>`;
  }

  function summary() {
    return `<div class="grid-3">
      <div class="card"><div class="stat"><span class="label">Planes</span><span class="value">${C.summary.plans}</span><span class="sub">${C.usage.plansWithSessions} con sesiones incluidas</span></div></div>
      <div class="card"><div class="stat"><span class="label">Sesiones</span><span class="value">${C.summary.sessions}</span><span class="sub">${C.usage.sessionsInUse} usadas en algún plan</span></div></div>
      <div class="card"><div class="stat"><span class="label">Ejercicios</span><span class="value">${C.summary.exercises}</span><span class="sub">${C.summary.exercises - C.exercises.filter((e) => e.usedInSessions.length > 0).length} sin usar</span></div></div>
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
      <td class="num hide-narrow">${p.stats.presencial}</td>
      <td class="right"><span class="cg-icon-btn">${icon('chevron', 'icon-sm')}</span></td>
    </tr>`).join('');
    return `<div class="card flush">
      <div class="cg-table-head"><div><b>Tus planes</b><span class="cg-hint"> · tocar un plan abre su detalle</span></div><span class="pill">${C.summary.plans}</span></div>
      <table class="table cg-table">
        <thead><tr><th>Plan</th><th>Días</th><th>Sesiones</th><th class="hide-narrow">Presenciales</th><th></th></tr></thead>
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
    return `${summary()}
      <div class="split">
        <div class="stack">${plansTable()}${planDetail()}</div>
        <aside class="stack">${createPlanCard()}${assignCard()}${statesCard('plans')}</aside>
      </div>`;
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
      <div class="cg-table-head"><div><b>Tus sesiones</b><span class="cg-hint"> · cada fila muestra en qué planes se usa</span></div><span class="pill">${C.summary.sessions}</span></div>
      <table class="table cg-table">
        <thead><tr><th>Sesión</th>${C.roleOrder.map((role) => `<th class="hide-narrow">${C.roleLabels[role]}</th>`).join('')}<th></th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
  }

  function sessionPreview() {
    const s = C.sessions[0];
    return `<div class="card cg-panel">
      <div class="cg-panel-head"><div><span class="cg-kicker">Vista previa</span><h2>${s.name}<small>${s.exercises.length} ejercicios</small></h2></div>
        <div class="cg-actions"><span class="cg-link">Usado en ${s.usedInPlans.length} planes</span><span class="cg-icon-btn">${icon('more', 'icon-sm')}</span></div>
      </div>
      <p class="cg-desc">${s.description}</p>
      <div class="cg-rows">${C.roleOrder.map((role) => {
        const entries = s.exercises.filter((e) => e.role === role);
        if (!entries.length) return '';
        return entries.map((e) => `<div class="cg-row"><span class="cg-chip">${C.roleLabels[role]}</span><div class="cg-row-main"><b>${exerciseLabel(e)}</b><small>${kindOf(e.name).detail}</small></div>${kindChip(e.name)}</div>`).join('');
      }).join('')}</div>
      <p class="cg-note">Una sesión es una <b>lista libre de ejercicios</b>: cada uno lleva su rol, y la repetición suma series y descanso. Se reordena manteniendo presionado.</p>
    </div>`;
  }

  function sessionsView() {
    return `<div class="split">
      <div class="stack">${sessionsTable()}${sessionPreview()}</div>
      <aside class="stack">${createSessionCard()}${rowMenuCard()}${deleteUsageCard('sesión', 'Fondo suave', C.sessions[0].usedInPlans, 'planes')}${statesCard('sessions')}</aside>
    </div>`;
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
    const unused = C.exercises.filter((e) => e.usedInSessions.length === 0);
    return `<div class="split">
      <div class="stack">
        ${bulkBar()}
        <div class="cg-grid">${C.exercises.map((e) => exerciseCard(e)).join('')}</div>
        <p class="cg-note">Búsqueda local por nombre. <b>${C.usage.exerciseUses}</b> usos en sesiones en total; ${unused.map((e) => e.name).join(' y ')} todavía no se usan. Eliminar en bloque avisa en cuántas sesiones se usa cada ejercicio y pide confirmar.</p>
      </div>
      <aside class="stack">${createExerciseCard()}${statesCard('exercises')}</aside>
    </div>`;
  }

  function createPlanCard() {
    return `<div class="card cg-panel">
      <div class="cg-panel-head"><div><span class="cg-kicker">Alta</span><h2>Nuevo plan</h2></div></div>
      <div class="cg-form">
        <div class="cg-field"><div class="cg-label">Nombre del plan <span class="req">obligatorio</span></div><div class="cg-input">Base 5K</div></div>
        <div class="cg-field"><div class="cg-label">Descripción <span class="req">opcional</span></div><div class="cg-input is-muted">Para quién es, qué objetivo tiene.</div></div>
        <div class="cg-field"><div class="cg-label">Cantidad de días</div><div class="cg-stepper"><i>−</i><span>8</span><i>+</i></div></div>
        <div class="cg-field">
          <div class="cg-label">Día 1 · Actividad 1 <span class="req">sesión</span></div>
          <div class="cg-chips"><span class="cg-chip is-accent">Entrenamiento</span><span class="cg-chip">Otra actividad</span></div>
          <div class="cg-input">Fondo suave ${icon('chevron-down', 'icon-sm')}</div>
          <div class="cg-field-row"><div class="cg-input">07:00</div><div class="cg-input">08:00</div><div class="cg-input is-muted">Ubicación</div></div>
          <div class="cg-chips"><span class="cg-chip is-accent">Presencial</span><span class="cg-chip">Asíncrona</span><span class="cg-link">+ Agregar actividad</span></div>
        </div>
        <div class="cg-form-foot"><button class="btn btn-primary btn-sm" data-noop>Crear plan</button><button class="btn btn-ghost btn-sm" data-noop>Cancelar</button></div>
      </div>
      <p class="cg-note">Alta y edición comparten formulario. Un día sin actividades es descanso; salir con cambios pide confirmación.</p>
    </div>`;
  }

  function createSessionCard() {
    return `<div class="card cg-panel">
      <div class="cg-panel-head"><div><span class="cg-kicker">Alta</span><h2>Nueva sesión</h2></div></div>
      <div class="cg-form">
        <div class="cg-field"><div class="cg-label">Nombre <span class="req">obligatorio</span></div><div class="cg-input">Series de velocidad</div></div>
        <div class="cg-field"><div class="cg-label">Descripción <span class="req">opcional</span></div><div class="cg-input is-muted">Cómo se hace, para qué sirve.</div></div>
        <div class="cg-field">
          <div class="cg-label">Ejercicio 1</div>
          <div class="cg-input">Entrada en calor ${icon('chevron-down', 'icon-sm')}</div>
          <div class="cg-input">Activación previa ${icon('chevron-down', 'icon-sm')}</div>
          <div class="cg-chips"><span class="cg-chip">Repeticiones 1</span><span class="cg-chip">Descanso 0:00</span><span class="cg-link">Quitar</span></div>
        </div>
        <div class="cg-field">
          <div class="cg-label">Ejercicio 2</div>
          <div class="cg-input">Principal ${icon('chevron-down', 'icon-sm')}</div>
          <div class="cg-input">Series 400m fuertes ${icon('chevron-down', 'icon-sm')}</div>
          <div class="cg-chips"><span class="cg-chip is-accent">8 repeticiones</span><span class="cg-chip">Descanso 1:45</span><span class="cg-link">Quitar</span></div>
        </div>
        <div class="cg-form-foot"><span class="cg-link">+ Agregar ejercicio</span><span class="cg-link">Crear ejercicio</span></div>
        <div class="cg-form-foot"><button class="btn btn-primary btn-sm" data-noop>Guardar sesión</button><button class="btn btn-ghost btn-sm" data-noop>Cancelar</button></div>
      </div>
      <p class="cg-note">En web se abre como modal; en la app, como pantalla propia. Mantener presionado para reordenar ejercicios.</p>
    </div>`;
  }

  function rowMenuCard() {
    return `<div class="card cg-panel">
      <div class="cg-panel-head"><div><span class="cg-kicker">Acciones por fila</span><h2>Menú</h2></div></div>
      <div class="cg-menu">
        <span>${icon('edit', 'icon-sm')} Editar</span>
        <span>${icon('copy', 'icon-sm')} Clonar</span>
        <span class="danger">${icon('trash', 'icon-sm')} Eliminar</span>
      </div>
      <p class="cg-note">Clonar duplica la sesión sin tocar el original. «Usado en N planes» abre la lista de planes que la referencian.</p>
    </div>`;
  }

  function deleteUsageCard(kind, name, usedIn, label) {
    return `<div class="card cg-panel">
      <div class="cg-panel-head"><div><span class="cg-kicker">Borrado</span><h2>Eliminar ${kind}</h2></div></div>
      <p class="cg-desc">Vas a eliminar «${name}» de forma permanente. Esta acción no se puede deshacer.</p>
      <div class="cg-warn">
        <b>Está en uso en ${usedIn.length} ${label}:</b>
        <ul>${usedIn.map((item) => `<li>• ${item}</li>`).join('')}</ul>
        <div class="cg-check"><i></i><span>Entiendo que esta ${kind} va a dejar de estar en ${usedIn.length === 1 ? 'ese plan' : 'esos planes'}.</span></div>
      </div>
      <div class="cg-form-foot"><span class="btn btn-ghost btn-sm">Cancelar</span><span class="btn cg-danger btn-sm">Eliminar</span></div>
    </div>`;
  }

  function createExerciseCard() {
    return `<div class="card cg-panel">
      <div class="cg-panel-head"><div><span class="cg-kicker">Alta</span><h2>Nuevo ejercicio</h2></div></div>
      <div class="cg-form">
        <div class="cg-field"><div class="cg-label">Nombre <span class="req">obligatorio</span></div><div class="cg-input">Cuestas de 200m</div></div>
        <div class="cg-field"><div class="cg-label">Tipo <span class="req">define los campos</span></div>
          <div class="cg-kinds">${Object.entries(KINDS).map(([kind, k]) => `<span class="cg-kind ${k.cls}${kind === 'velocidad_distancia' ? ' is-on' : ''}">${icon(k.icon, 'icon-xs')}<span>${C.kindLabels[kind]}</span></span>`).join('')}</div>
        </div>
        <div class="cg-field"><div class="cg-label">Distancia objetivo <span class="req">obligatoria</span></div><div class="cg-input">200 m</div></div>
        <div class="cg-field"><div class="cg-label">Tiempo <span class="req">opcional</span></div><div class="cg-input">0:45</div></div>
        <div class="cg-field"><div class="cg-label">Velocidad promedio <span class="req">se calcula</span></div><div class="cg-input is-muted">15 km/h</div></div>
        <div class="cg-form-foot"><button class="btn btn-primary btn-sm" data-noop>Crear ejercicio</button><button class="btn btn-ghost btn-sm" data-noop>Cancelar</button></div>
      </div>
      <p class="cg-note">El tipo decide qué campos se ven: distancia o tiempo según el caso, velocidad cuando aplica y grupo muscular solo en elongación.</p>
    </div>`;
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
        ]
        : [
          { title: 'Cargando', body: 'Tarjetas en esqueleto mientras carga.', skel: true },
          { title: 'Vacío', body: 'Todavía no creaste ningún ejercicio.', link: 'Crear ejercicio' },
          { title: 'Sin coincidencias', body: 'Ningún ejercicio coincide con la búsqueda.', link: 'Limpiar búsqueda' },
          { title: 'Error', body: 'No pudimos cargar tus ejercicios.', link: 'Reintentar' },
        ];
    return `<div class="card cg-panel">
      <div class="cg-panel-head"><div><span class="cg-kicker">Estados</span><h2>Lo que puede aparecer</h2></div></div>
      <div class="cg-states">${states.map((s) => `<div class="cg-state">
        <b>${s.title}</b>
        <p>${s.body}</p>
        ${s.skel ? '<div class="cg-skel"><i></i><i></i><i></i></div>' : ''}
        ${s.link ? `<span class="cg-link">${s.link}</span>` : ''}
      </div>`).join('')}</div>
    </div>`;
  }

  function assignCard() {
    return `<div class="card cg-panel">
      <div class="cg-panel-head"><div><span class="cg-kicker">Asignación</span><h2>El catálogo no se asigna acá</h2></div></div>
      <p class="cg-desc">La sesión se elige al armar un día del calendario del grupo; «Estampar plan» copia el plan completo sobre las fechas.</p>
      <a class="btn btn-ghost btn-sm" href="${window.PACERON.href('calendar', 'month')}">${icon('calendar', 'icon-sm')} Abrir calendario</a>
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
      const body = view === 'sessions' ? sessionsView() : view === 'exercises' ? exercisesView() : plansView();
      return `<section class="page cg cg-base">
        <div class="page-head">
          <div><h1>Catálogo</h1><p class="sub">Solo entrenador · ${C.owner} · ${C.summary.plans} planes, ${C.summary.sessions} sesiones y ${C.summary.exercises} ejercicios</p></div>
          <div class="page-actions">${headActions(view)}</div>
        </div>
        ${bar(view)}
        ${body}
      </section>`;
    },
  });
})();
