// Piezas del catálogo que comparten las direcciones (chips, uso, tira de días,
// lista de días, anotaciones) y las altas. El plan y la sesión viven en una
// pantalla propia; el ejercicio se resuelve en un modal, como en la app real.
window.CATALOG_CREATE = (function () {
  const C = window.CATALOG.trainer;
  const icon = (n, c) => window.PACERON.icon(n, c);
  const plural = window.CATALOG.plural;
  const href = (v) => window.PACERON.href('catalog', v);
  const NOTES = new URLSearchParams(window.location.search).get('notes') === '1';

  const KINDS = {
    liviano: { icon: 'walk', cls: 'k-liviano' },
    elongacion: { icon: 'yoga', cls: 'k-elongacion' },
    ritmo_continuo: { icon: 'speedometer', cls: 'k-ritmo' },
    velocidad_tiempo: { icon: 'speedometer-slow', cls: 'k-vel-tiempo' },
    velocidad_distancia: { icon: 'speedometer-medium', cls: 'k-vel-distancia' },
  };
  const VIEWS = [['plans', 'Planes', 'Crear plan', 'new-plan'], ['sessions', 'Sesiones', 'Crear sesión', 'new-session'], ['exercises', 'Ejercicios', 'Crear ejercicio', 'new-exercise']];

  // ---------- piezas ----------
  const kindOf = (name) => C.exercises.find((e) => e.name === name);
  const kindChip = (name, label) => {
    const e = kindOf(name);
    return `<span class="cg-kind ${KINDS[e.kind].cls}">${icon(KINDS[e.kind].icon, 'icon-xs')}<span>${label || C.kindLabels[e.kind]}</span></span>`;
  };
  const exLabel = (entry) => (entry.repeat > 1 ? `${entry.repeat}× ${entry.name}` : entry.name);
  const usage = (n, one, many) => (n > 0
    ? `<button class="cg-link" data-noop>Usado en ${plural(n, one, many)}</button>`
    : '<span class="cg-unused">Sin usar</span>');
  const more = (name) => `<button class="cg-icon-btn" data-noop aria-label="Más opciones de ${name}">${icon('more', 'icon-sm')}</button>`;
  const seg = (view) => `<div class="tabs cg-seg" role="group" aria-label="Tipo de contenido">${VIEWS.map(([id, label]) => `<a href="${href(id)}" ${id === view ? 'aria-current="true"' : ''}>${label}</a>`).join('')}</div>`;
  const create = (view) => {
    const v = VIEWS.find(([id]) => id === view);
    return `<a class="btn btn-primary btn-sm" href="${href(v[3])}">${icon('plus', 'icon-sm')} ${v[2]}</a>`;
  };
  const search = () => `<label class="cg-search">${icon('search', 'icon-sm')}<input type="search" placeholder="Buscar ejercicio" aria-label="Buscar ejercicio"></label>`;

  const dayType = (d) => (!d.activities.length ? 'rest' : d.activities.some((a) => a.presencial) ? 'pres' : 'async');
  const TYPE_LABEL = { rest: 'descanso', pres: 'presencial', async: 'asíncrona' };
  // La forma del plan de un vistazo: un casillero por día.
  const strip = (plan) => `<ol class="cg-strip" aria-label="Días de ${plan.name}">${plan.days.map((d) => `<li class="is-${dayType(d)}"><span class="pc-sr">Día ${d.n}, ${TYPE_LABEL[dayType(d)]}</span><i aria-hidden="true">${d.n}</i></li>`).join('')}</ol>`;
  const legend = () => '<p class="cg-legend"><span class="is-pres"><i></i>Presencial</span><span class="is-async"><i></i>Asíncrona</span><span class="is-rest"><i></i>Descanso</span></p>';

  const activity = (a) => {
    const place = a.kind !== 'training' ? 'Otra actividad' : a.presencial ? `Presencial, ${a.from} a ${a.to} · ${a.place}` : 'Asíncrona';
    return `<div class="cg-act">${a.session ? `<a href="${href('sessions')}">${a.session}</a>` : `<b>${a.name}</b>`}<small>${place}</small></div>`;
  };
  const roles = (sessionName) => `<div class="cg-roles">${C.sessions.find((s) => s.name === sessionName).exercises.map((e) => `<div class="cg-role r-${e.role}"><span class="k">${C.roleLabels[e.role]}</span><span class="cg-role-body"><b>${exLabel(e)}</b><small>${kindOf(e.name).detail}</small></span></div>`).join('')}</div>`;
  const days = (plan, open) => `<div class="cg-days">${plan.days.map((d) => `<div class="cg-day is-${dayType(d)}"><span class="cg-day-n">Día ${d.n}</span><div class="cg-day-main">${d.activities.length ? d.activities.map(activity).join('') : '<b>Descanso</b>'}${open && d.n === 1 ? roles(d.activities[0].session) : ''}</div></div>`).join('')}</div>`;
  const daysHead = () => '<div class="cg-subhead"><b>Días del plan</b><div class="cal-seg cg-toggle" role="group" aria-label="Vista de días"><a aria-current="true">Lista</a><a>Calendario</a></div></div>';
  const planActions = () => `<div class="cg-actions">
      <a class="btn btn-tonal btn-sm" href="${window.PACERON.href('calendar', 'month')}">${icon('calendar', 'icon-sm')} Asignar a un grupo</a>
      <button class="btn btn-ghost btn-sm" data-noop>${icon('edit', 'icon-sm')} Editar</button>
      <button class="btn btn-quiet btn-sm" data-noop>${icon('copy', 'icon-sm')} Clonar</button>
      <button class="btn btn-quiet is-danger btn-sm" data-noop>${icon('trash', 'icon-sm')} Borrar</button>
    </div>`;
  const planFacts = (p) => [
    [p.stats.days, 'días'], [p.stats.sessions.length, 'sesiones'], [p.stats.presencial, 'presenciales'], [p.stats.async, 'asíncronas'], [p.stats.restDays, 'descansos'],
  ];

  // Selección múltiple: es un estado, se ve con las anotaciones.
  const SELECTED = NOTES ? ['Trote suave', 'Cuestas largas'] : [];
  const isSelected = (name) => SELECTED.includes(name);
  const checkbox = (name) => (NOTES ? `<span class="cg-checkbox${isSelected(name) ? ' is-on' : ''}">${isSelected(name) ? icon('check', 'icon-xs') : ''}</span>` : more(name));
  const selectButton = () => `<button class="btn btn-tonal btn-sm${NOTES ? ' is-on' : ''}" aria-pressed="${NOTES}" data-noop>Seleccionar</button>`;
  const bulkBar = () => (NOTES ? `<div class="cg-bulk">
      <div class="cg-bulk-info"><b>2 seleccionados</b><small>${SELECTED.join(', ')}</small></div>
      <div class="cg-bulk-actions">
        <button class="btn btn-quiet btn-sm" data-noop>${icon('copy', 'icon-sm')} Clonar</button>
        <button class="btn btn-tonal btn-sm" data-noop>${icon('book', 'icon-sm')} Adjuntar a sesión</button>
        <button class="btn btn-quiet is-danger btn-sm" data-noop>${icon('trash', 'icon-sm')} Eliminar</button>
        <button class="btn btn-quiet btn-sm" data-noop>Cancelar</button>
      </div>
    </div>` : '');

  const preview = (s) => `<div class="card cg-panel cg-preview">
      <div class="cg-panel-head"><h2>${s.name}</h2>${more(s.name)}</div>
      <p class="cg-desc">${s.description}</p>
      <div class="cg-rows">${s.exercises.map((e) => `<div class="cg-row"><div class="cg-row-main"><small>${C.roleLabels[e.role]}</small><b>${exLabel(e)}</b><small>${kindOf(e.name).detail}</small></div>${kindChip(e.name)}</div>`).join('')}</div>
      <div><div class="cg-subhead"><b>Planes que la usan</b></div><p class="cg-desc">${s.usedInPlans.join(', ')}</p></div>
      <div class="cg-actions"><button class="btn btn-ghost btn-sm" data-noop>${icon('edit', 'icon-sm')} Editar</button><button class="btn btn-quiet btn-sm" data-noop>${icon('copy', 'icon-sm')} Clonar</button></div>
    </div>`;

  const DOCS = {
    plans: ['Planes', [
      ['Cargando', 'Filas en esqueleto con la forma de la lista.'],
      ['Vacío', '«Todavía no creaste ningún plan de entrenamiento.», con Crear plan.'],
      ['Error del detalle', '«No pudimos cargar este plan.», con Reintentar. La lista sigue usable.'],
      ['En el teléfono', 'La lista y el detalle son dos pantallas; acá se ven seguidas.'],
      ['Asignar a un grupo', 'Abre el calendario, donde Estampar plan copia el plan desde una fecha y avisa si pisa contenido.'],
    ]],
    sessions: ['Sesiones', [
      ['Cargando', 'Filas en esqueleto con la forma de la lista.'],
      ['Vacío', '«Todavía no creaste ninguna sesión.», con Crear sesión.'],
      ['Error', '«No pudimos cargar tus sesiones.», con Reintentar.'],
      ['En el teléfono', 'La lista y el detalle son dos pantallas; acá se ven seguidas.'],
      ['Menú de la fila', 'Editar, Clonar y Eliminar. Clonar no toca el original.'],
      ['Eliminar en uso', 'El aviso nombra los planes que la usan y pide confirmar que va a salir de ellos.'],
    ]],
    exercises: ['Ejercicios', [
      ['Selección', 'Seleccionar cambia el menú de cada ejercicio por una casilla y muestra las acciones en bloque, como se ve acá.'],
      ['Sin coincidencias', '«Ningún ejercicio coincide con la búsqueda.», con Limpiar búsqueda.'],
      ['Vacío y error', '«Todavía no creaste ningún ejercicio.» y «No pudimos cargar tus ejercicios.», cada uno con su salida.'],
      ['Eliminar en bloque', 'Avisa en cuántas sesiones se usa cada uno y pide confirmar.'],
    ]],
    plan: ['Alta de plan', [
      ['Días', 'De 1 a 30. Quitar el último día con actividades pide confirmar.'],
      ['Salir con cambios', 'Pide confirmación. Alta y edición comparten el formulario.'],
    ]],
    session: ['Alta de sesión', [
      ['Agregar', 'Con el signo más, o arrastrando desde el catálogo en pantalla ancha.'],
      ['Ordenar', 'Se arrastra desde el asa; en el teléfono, manteniendo presionada la fila.'],
      ['Salir con cambios', 'Pide confirmación. Alta y edición comparten el formulario.'],
    ]],
  };
  const docs = (key) => window.PACERON.docs(...DOCS[key]);

  const fallback = (dir) => `<section class="page cg cg-${dir}">
      <div class="page-head"><div><h1>Catálogo</h1></div></div>
      <div class="card cg-fallback">
        <span class="cg-fallback-icon">${icon('book', 'icon-lg')}</span>
        <div>
          <h2>El catálogo lo arma tu entrenador</h2>
          <p>Como corredor, tus entrenamientos aparecen en el calendario y en tu historial.</p>
          <div class="cg-fallback-actions">
            <a class="btn btn-primary btn-sm" href="${window.PACERON.href('calendar', 'month')}">${icon('calendar', 'icon-sm')} Abrir calendario</a>
            <a class="btn btn-quiet btn-sm" href="${window.PACERON.href('history', 'list')}">${icon('activity', 'icon-sm')} Ver historial</a>
          </div>
        </div>
      </div>
    </section>`;

  // Ruteo común: cada dirección aporta sus tres vistas, el encabezado y sus datos de ejemplo.
  function screen(dir, { head, views, plan, session, exercise }) {
    return (ctx) => {
      if (ctx.role !== 'trainer') return fallback(dir);
      const view = ctx.view || 'plans';
      if (view === 'new-plan') return planPage(dir, plan);
      if (view === 'new-session') return sessionPage(dir, session);
      const list = view === 'new-exercise' ? 'exercises' : view;
      return `<section class="page cg cg-${dir}">${head(list)}${views[list]()}${docs(list)}${view === 'new-exercise' ? exerciseModal(exercise) : ''}</section>`;
    };
  }

  // ---------- altas ----------
  function page(o) {
    return `<section class="page cg cg-${o.dir} cg-create">
      <a class="cg-back" href="${href(o.back)}">${icon('chevron-left', 'icon-sm')} ${o.trail}</a>
      <div class="page-head cg-create-head">
        <div><h1>${o.title}</h1></div>
        <div class="page-actions"><a class="btn btn-quiet" href="${href(o.back)}">Cancelar</a><button class="btn btn-primary" data-noop>${icon('check', 'icon-sm')} ${o.submit}</button></div>
      </div>
      <div class="cg-create-grid${o.asideFirst ? ' is-aside-first' : ''}">
        <div class="stack">${o.main}</div>
        <aside class="stack cg-create-aside">${o.aside}</aside>
      </div>
      ${docs(o.docs)}
    </section>`;
  }

  const box = (label, body, opts = {}) => `<div class="cg-field${opts.cls ? ` ${opts.cls}` : ''}"><div class="cg-label">${label}</div><div class="cg-input${opts.muted ? ' is-muted' : ''}">${body}${opts.chevron ? icon('chevron-down', 'icon-sm cg-chev') : ''}</div></div>`;
  const stepper = (label, value) => `<div class="cg-field"><div class="cg-label">${label}</div><div class="cg-stepper"><button data-noop aria-label="Quitar">−</button><span>${value}</span><button data-noop aria-label="Agregar">+</button></div></div>`;

  // Días de ejemplo del plan en curso: el 1 cargado, el resto por completar.
  const SAMPLE = ['load', 'rest', 'load', 'empty'];
  const sampleOf = (n) => SAMPLE[Math.min(n, 4) - 1];
  const sampleText = (n, v) => ({ load: n === 1 ? v.session : 'Regenerativo', rest: 'Descanso', empty: 'Sin definir, queda como descanso' })[sampleOf(n)];

  function planPage(dir, v) {
    const all = Array.from({ length: v.days }, (_, i) => i + 1);
    return page({
      dir,
      back: 'plans',
      trail: 'Planes',
      docs: 'plan',
      title: 'Crear plan de entrenamiento',
      submit: 'Crear plan',
      main: `<div class="card cg-panel">
          ${box('Nombre del plan', v.name)}
          ${box('Descripción (opcional)', v.description)}
          ${stepper('Cantidad de días', v.days)}
        </div>
        <div class="card cg-panel">
          <nav class="cg-daynav" aria-label="Días del plan">${all.map((n) => `<button class="is-${sampleOf(n)}" data-noop ${n === 1 ? 'aria-current="true"' : ''} aria-label="Día ${n}">${n}</button>`).join('')}</nav>
          <div class="cg-panel-head"><h2>Día 1</h2><button class="btn btn-tonal btn-sm" data-noop>${icon('plus', 'icon-sm')} Agregar actividad</button></div>
          <div class="cg-activity-edit">
            <div class="cg-activity-head"><div class="cal-seg" role="group" aria-label="Tipo de actividad"><a aria-current="true">Entrenamiento</a><a>Otra</a></div><button class="cg-icon-btn" data-noop aria-label="Quitar actividad">${icon('trash', 'icon-sm')}</button></div>
            ${box('Sesión', v.session, { chevron: true })}
            <div class="cg-activity-head"><span class="cg-label">Modalidad</span><div class="cal-seg" role="group" aria-label="Modalidad"><a aria-current="true">Presencial</a><a>Asíncrona</a></div></div>
            <div class="cg-field-row">${box('Desde', v.from)}${box('Hasta', v.to)}</div>
            ${box('Ubicación', `${icon('pin', 'icon-sm')}${v.place}`)}
          </div>
        </div>`,
      aside: `<div class="card cg-panel">
          <div class="cg-panel-head"><h2>El plan hasta ahora</h2></div>
          <ol class="cg-outline">${all.map((n) => `<li class="is-${sampleOf(n)}${n === 1 ? ' is-now' : ''}"><b>Día ${n}</b><span>${sampleText(n, v)}</span></li>`).join('')}</ol>
        </div>`,
    });
  }

  function exerciseRow(e) {
    return `<li class="cg-ex">
      <span class="cg-grip" aria-hidden="true"></span>
      <div class="cg-ex-main">${box('Rol', C.roleLabels[e.role], { chevron: true })}${box('Ejercicio', e.name, { chevron: true, cls: 'is-wide' })}${stepper('Series', e.repeat)}${e.repeat > 1 ? box('Descanso', e.rest) : ''}</div>
      <button class="cg-icon-btn" data-noop aria-label="Quitar ${e.name}">${icon('trash', 'icon-sm')}</button>
    </li>`;
  }

  function sessionPage(dir, v) {
    return page({
      dir,
      back: 'sessions',
      trail: 'Sesiones',
      docs: 'session',
      title: 'Nueva sesión',
      submit: 'Crear sesión',
      main: `<div class="card cg-panel">
          ${box('Nombre', v.name)}
          ${box('Descripción (opcional)', v.description)}
        </div>
        <div class="card cg-panel">
          <div class="cg-panel-head"><h2>Ejercicios</h2><span class="cg-hint">${plural(v.exercises.length, 'ejercicio', 'ejercicios')}, ${plural(v.exercises.reduce((n, e) => n + e.repeat, 0), 'serie', 'series')}</span></div>
          <ol class="cg-exs">${v.exercises.map(exerciseRow).join('')}</ol>
          <button class="btn btn-tonal btn-sm" data-noop>${icon('plus', 'icon-sm')} Agregar ejercicio</button>
        </div>`,
      aside: `<div class="card cg-panel cg-source">
          <div class="cg-panel-head"><h2>Catálogo de ejercicios</h2><button class="btn btn-tonal btn-sm" data-noop>${icon('plus', 'icon-sm')} Crear</button></div>
          ${search()}
          <ul>${C.exercises.map((e) => `<li><span class="cg-kind is-icon ${KINDS[e.kind].cls}">${icon(KINDS[e.kind].icon, 'icon-xs')}</span><div class="cg-row-main"><b>${e.name}</b><small>${e.detail}</small></div><button class="cg-icon-btn" data-noop aria-label="Agregar ${e.name}">${icon('plus', 'icon-sm')}</button></li>`).join('')}</ul>
        </div>`,
    });
  }

  function exerciseModal(v) {
    return `<div class="cg-modal" role="dialog" aria-modal="true" aria-labelledby="cg-exercise-title">
      <a class="cg-modal-veil" href="${href('exercises')}" aria-label="Cerrar el alta de ejercicio"></a>
      <div class="cg-modal-card">
        <div class="cg-modal-head"><h2 id="cg-exercise-title">Nuevo ejercicio</h2><a class="cg-modal-close" href="${href('exercises')}" aria-label="Cerrar">${icon('close', 'icon-sm')}</a></div>
        <div class="cg-form">
          ${box('Nombre', v.name)}
          <div class="cg-field"><div class="cg-label">Tipo</div>
            <div class="cg-kinds">${Object.entries(KINDS).map(([kind, k]) => `<button class="cg-kind ${k.cls}${kind === v.kind ? ' is-on' : ''}" aria-pressed="${kind === v.kind}" data-noop>${icon(k.icon, 'icon-xs')}<span>${C.kindLabels[kind]}</span></button>`).join('')}</div>
          </div>
          ${v.fields.map((f) => box(`${f.label}${f.req === 'Opcional' ? ' (opcional)' : f.req === 'Se calcula' ? ' (se calcula sola)' : ''}`, f.value, { muted: f.muted, chevron: f.chevron })).join('')}
          <div class="cg-form-foot"><a class="btn btn-quiet" href="${href('exercises')}">Cancelar</a><button class="btn btn-primary" data-noop>Crear ejercicio</button></div>
        </div>
      </div>
    </div>`;
  }

  return { C, KINDS, plural, icon, href, kindOf, kindChip, exLabel, usage, more, seg, create, search, strip, legend, days, daysHead, planActions, planFacts, isSelected, checkbox, selectButton, bulkBar, preview, screen };
})();
