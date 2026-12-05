// Altas del catálogo. El plan y la sesión viven en una pantalla propia; el
// ejercicio se resuelve en un modal sobre la biblioteca, como en la app real.
window.CATALOG_CREATE = (function () {
  const C = window.CATALOG.trainer;
  const icon = (n, c) => window.PACERON.icon(n, c);
  const plural = window.CATALOG.plural;
  const href = (v) => window.PACERON.href('catalog', v);

  function page(o) {
    return `<section class="page cg cg-${o.dir} cg-create">
      <div class="cg-backline">
        <a class="cg-back" href="${href(o.backView)}">${icon('chevron-left', 'icon-sm')} Catálogo</a>
        <span aria-hidden="true">/</span><span>${o.trail}</span>
      </div>
      <div class="page-head cg-create-head">
        <div><span class="cg-kicker">${o.kicker}</span><h1>${o.title}</h1><p class="sub">${o.sub}</p></div>
      </div>
      <div class="cg-create-grid">
        <div class="card cg-create-card">${o.form}</div>
        <aside class="stack cg-create-aside">${o.aside}</aside>
      </div>
    </section>`;
  }

  function field(label, value, opts = {}) {
    return `<div class="cg-field">
      <div class="cg-label">${label}${opts.req ? `<span class="req">${opts.req}</span>` : ''}</div>
      <div class="cg-input${opts.muted ? ' is-muted' : ''}">${value}${opts.chevron ? icon('chevron-down', 'icon-sm') : ''}</div>
    </div>`;
  }

  function section(n, title, sub, body) {
    return `<section class="cg-form-section">
      <div class="cg-form-head"><span class="cg-step-no">${n}</span><div><b>${title}</b><small>${sub}</small></div></div>
      <div class="cg-form-body">${body}</div>
    </section>`;
  }

  function summary(title, rows) {
    return `<div class="card cg-panel cg-create-summary">
      <div class="cg-panel-head"><div><span class="cg-kicker">Resumen</span><h2>${title}</h2></div></div>
      <div class="cg-summary-list">${rows.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>
    </div>`;
  }

  function help(title, body) {
    return `<div class="card cg-panel cg-create-help">
      <div class="cg-panel-head"><div><span class="cg-kicker">Antes de guardar</span><h2>${title}</h2></div></div>
      ${body}
    </div>`;
  }

  function planForm(v) {
    return `<div class="cg-form">
      ${section(1, 'Identidad', 'El nombre y el objetivo son lo que se ve primero en la biblioteca.', `
        ${field('Nombre del plan', v.name, { req: 'Obligatorio' })}
        ${field('Descripción', v.description, { req: 'Opcional', muted: true })}
      `)}
      ${section(2, 'Duración', 'Los días se pueden ajustar después, sin rearmar las actividades.', `
        <div class="cg-field-row cg-create-days">
          <div class="cg-field"><div class="cg-label">Días del plan <span class="req">1 a 30</span></div>
            <div class="cg-stepper cg-stepper-lg"><i>−</i><span>${v.days}</span><i>+</i></div>
          </div>
          <div class="cg-field"><div class="cg-label">Estado inicial</div><div class="cg-input">Borrador · se puede editar</div></div>
        </div>
      `)}
      ${section(3, 'Día 1', 'Cada día puede tener una o más actividades. Un día vacío es descanso.', `
        <div class="cg-activity-edit">
          <div class="cg-activity-head"><b>Actividad 1</b><span class="cg-link">Quitar</span></div>
          <div class="cg-chips"><span class="cg-chip is-accent">${icon('activity', 'icon-xs')} Entrenamiento</span><span class="cg-chip">Otra actividad</span></div>
          ${field('Sesión', `${v.session} ${icon('chevron-down', 'icon-sm')}`)}
          <div class="cg-field-row">
            <div class="cg-field"><div class="cg-label">Desde</div><div class="cg-input">${v.from}</div></div>
            <div class="cg-field"><div class="cg-label">Hasta</div><div class="cg-input">${v.to}</div></div>
          </div>
          ${field('Ubicación', v.place, { muted: true })}
          <div class="cg-chips"><span class="cg-chip is-accent">Presencial</span><span class="cg-chip">Asíncrona</span></div>
        </div>
        <div class="cg-form-foot"><span class="btn btn-ghost btn-sm">${icon('plus', 'icon-sm')} Agregar actividad</span><span class="btn btn-ghost btn-sm">${icon('plus', 'icon-sm')} Agregar día</span></div>
      `)}
      <div class="cg-create-foot">
        <span class="cg-note">Salir con cambios pide confirmación. Un día sin actividades queda como descanso.</span>
        <div class="cg-form-foot"><a class="btn btn-ghost" href="${href('plans')}">Cancelar</a><button class="btn btn-primary" data-noop>${icon('plus', 'icon-sm')} Crear plan</button></div>
      </div>
    </div>`;
  }

  function planPage(dir, v) {
    return page({
      dir,
      backView: 'plans',
      trail: 'Planes',
      kicker: 'Catálogo · Alta',
      title: 'Crear plan de entrenamiento',
      sub: v.sub,
      form: planForm(v),
      aside: `${summary('Qué vas a crear', [
        ['Días', v.days],
        ['Actividades', '1'],
        ['Presenciales', '1'],
        ['Sesión', v.session],
      ])}${help('Cómo se arma un plan', '<p class="cg-desc">Cada día tiene una o más actividades. Si no cargás ninguna, ese día queda como descanso. Las sesiones se eligen de la biblioteca; el calendario del grupo toma el plan cuando lo estampás.</p><p class="cg-note">Alta y edición comparten el mismo formulario.</p>')}`,
    });
  }

  function exerciseEditor(e, n) {
    return `<div class="cg-ex-edit">
      <div class="cg-ex-edit-head"><b>Ejercicio ${n}</b><span class="cg-link">Quitar</span></div>
      <div class="cg-field-row">
        <div class="cg-field"><div class="cg-label">Rol</div><div class="cg-input">${C.roleLabels[e.role]} ${icon('chevron-down', 'icon-sm')}</div></div>
        <div class="cg-field"><div class="cg-label">Ejercicio</div><div class="cg-input">${e.name} ${icon('chevron-down', 'icon-sm')}</div></div>
      </div>
      <div class="cg-chips"><span class="cg-chip${e.repeat > 1 ? ' is-accent' : ''}">${plural(e.repeat, 'repetición', 'repeticiones')}</span><span class="cg-chip">Descanso ${e.rest}</span></div>
    </div>`;
  }

  function sessionForm(v) {
    return `<div class="cg-form">
      ${section(1, 'Identidad', 'Así se va a ver la sesión cuando se elige en un plan o en el calendario.', `
        ${field('Nombre', v.name, { req: 'Obligatorio' })}
        ${field('Descripción', v.description, { req: 'Opcional', muted: true })}
      `)}
      ${section(2, 'Ejercicios', 'Cada ejercicio lleva su rol y su lugar dentro de la sesión.', `
        ${v.exercises.map((e, i) => exerciseEditor(e, i + 1)).join('')}
        <div class="cg-form-foot"><span class="btn btn-ghost btn-sm">${icon('plus', 'icon-sm')} Agregar ejercicio</span><span class="cg-link">Crear ejercicio</span></div>
      `)}
      ${section(3, 'Orden', 'El orden se cambia manteniendo presionado y arrastrando.', `
        <p class="cg-note">La repetición suma series y descanso. El primer ejercicio suele ser la entrada en calor y el último, la vuelta a la calma.</p>
      `)}
      <div class="cg-create-foot">
        <span class="cg-note">Salir con cambios pide confirmación.</span>
        <div class="cg-form-foot"><a class="btn btn-ghost" href="${href('sessions')}">Cancelar</a><button class="btn btn-primary" data-noop>${icon('check', 'icon-sm')} Crear sesión</button></div>
      </div>
    </div>`;
  }

  function sessionPage(dir, v) {
    const series = v.exercises.reduce((n, e) => n + e.repeat, 0);
    return page({
      dir,
      backView: 'sessions',
      trail: 'Sesiones',
      kicker: 'Catálogo · Alta',
      title: 'Nueva sesión',
      sub: v.sub,
      form: sessionForm(v),
      aside: `${summary('Qué vas a crear', [
        ['Ejercicios', v.exercises.length],
        ['Series', series],
        ['Roles', C.roleOrder.length],
        ['Usos', '0 planes'],
      ])}${help('Cómo se usa', '<p class="cg-desc">Una sesión es una lista libre de ejercicios. Se reutiliza en varios planes y cada plan decide en qué día entra.</p><p class="cg-note">Después de crearla se puede clonar y editar sin tocar las copias.</p>')}`,
    });
  }

  function exerciseForm(v) {
    return `<div class="cg-form">
      ${field('Nombre', v.name, { req: 'Obligatorio' })}
      <div class="cg-field"><div class="cg-label">Tipo <span class="req">define los campos</span></div>
        <div class="cg-kinds">${Object.entries(v.kinds).map(([kind, k]) => `<span class="cg-kind ${k.cls}${kind === v.kind ? ' is-on' : ''}">${icon(k.icon, 'icon-xs')}<span>${C.kindLabels[kind]}</span></span>`).join('')}</div>
      </div>
      ${v.fields.map((f) => field(f.label, f.value, { req: f.req, muted: f.muted, chevron: f.chevron })).join('')}
      <p class="cg-note">El tipo decide qué campos se ven: distancia o tiempo según el caso, velocidad cuando aplica y grupo muscular solo en elongación.</p>
      <div class="cg-form-foot"><a class="btn btn-ghost" href="${href('exercises')}">Cancelar</a><button class="btn btn-primary" data-noop>${icon('plus', 'icon-sm')} Crear ejercicio</button></div>
    </div>`;
  }

  function exerciseModal(dir, v) {
    return `<div class="cg-modal" role="dialog" aria-modal="true" aria-labelledby="cg-exercise-title">
      <a class="cg-modal-veil" href="${href('exercises')}" aria-label="Cerrar el alta de ejercicio"></a>
      <div class="cg-modal-card">
        <div class="cg-modal-head">
          <div><span class="cg-kicker">Catálogo · Alta rápida</span><h2 id="cg-exercise-title">Nuevo ejercicio</h2><p class="cg-note">Se guarda en la biblioteca sin salir del catálogo.</p></div>
          <a class="cg-modal-close" href="${href('exercises')}" aria-label="Cerrar">${icon('close', 'icon-sm')}</a>
        </div>
        ${exerciseForm(v)}
      </div>
    </div>`;
  }

  return { planPage, sessionPage, exerciseModal };
})();
