// Catálogo — dirección Paceron. Las tres pestañas comparten la estructura:
// una lista para encontrar y, al lado, lo elegido con sus acciones en el bloque
// verde. El plan se ve como semanas, la sesión como partes en orden y el
// ejercicio con sus valores. En el teléfono son dos pantallas.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const K = window.CATALOG_CREATE;
  const { C, plural, icon } = K;
  const q = new URLSearchParams(window.location.search);
  const byUse = (key) => (a, b) => b[key].length - a[key].length;

  // La selección viaja en la dirección: tocar una fila cambia el detalle.
  const to = (view, item, extra = '') => `${K.href(view)}&item=${encodeURIComponent(item)}&open=1${extra}`;
  const pick = (list, fallback) => list.find((x) => x.name === q.get('item')) || fallback;
  const chosen = (x, sel) => `${x === sel ? ' is-selected' : ''}`;
  const current = (x, sel) => (x === sel ? ' aria-current="true"' : '');

  const TABS = [['plans', 'Planes', C.plans], ['sessions', 'Sesiones', C.sessions], ['exercises', 'Ejercicios', C.exercises]];
  const head = (view) => `<div class="page-head"><div><h1>Catálogo</h1></div><div class="page-actions">${view === 'exercises' ? K.selectButton() : ''}${K.create(view)}</div></div>
    <nav class="tabs cg-seg" aria-label="Tipo de contenido">${TABS.map(([id, label, list]) => `<a href="${K.href(id)}"${id === view ? ' aria-current="page"' : ''}>${label}<span class="ct-n num">${list.length}</span></a>`).join('')}</nav>`;

  const layout = (cls, list, detail) => `<div class="ct ${cls}${q.get('open') === '1' ? ' is-open' : ''}"><div class="ct-list">${list}</div><section class="ct-detail" aria-label="Detalle">${detail}</section></div>`;
  const back = (view, label) => `<a class="ct-back" href="${K.href(view)}">${icon('chevron-left', 'icon-sm')}${label}</a>`;
  const act = (ic, label, name, danger) => `<button class="btn btn-quiet ct-ic${danger ? ' is-danger' : ''}" data-noop aria-label="${label} ${name}" title="${label}">${icon(ic, 'icon-sm')}</button>`;
  const actions = (name, main = '') => `<div class="ct-acts">${main}<button class="btn btn-quiet" data-noop>${icon('edit', 'icon-sm')}Editar</button>${act('copy', 'Clonar', name)}${act('trash', 'Borrar', name, true)}</div>`;
  const kindCls = (name) => K.KINDS[K.kindOf(name).kind].cls;
  const kindIcon = (name) => icon(K.KINDS[K.kindOf(name).kind].icon, 'icon-sm');

  // --------------------------------------------------------------- planes
  const type = (d) => (!d.activities.length ? 'rest' : d.activities.some((a) => a.presencial) ? 'pres' : 'async');
  const partsOf = (name) => C.sessions.find((s) => s.name === name).exercises;

  const parts = (list) => `<ol class="ct-parts">${list.map((e) => `<li class="${kindCls(e.name)}">
      <span class="cg-kind ${kindCls(e.name)}">${kindIcon(e.name)}</span>
      <p><small>${C.roleLabels[e.role]}</small><a href="${to('exercises', e.name)}">${K.exLabel(e)}</a><small>${K.kindOf(e.name).detail}</small></p>
    </li>`).join('')}</ol>`;

  function plans() {
    const p = pick(C.plans, C.detail);
    const withWork = p.days.find((d) => d.activities.length);
    const day = p.days.find((d) => d.n === Number(q.get('day'))) || withWork;
    const weeks = Array.from({ length: Math.ceil(p.days.length / 7) }, (_, w) => p.days.slice(w * 7, w * 7 + 7));
    // Guiones de corte para que una palabra larga no se parta en cualquier letra.
    const soft = (t) => t.replace('Regenerativo', 'Regenera&shy;tivo').replace('estiramientos', 'estira&shy;mientos');
    const cell = (d) => `<li><a class="ct-day is-${type(d)}" href="${to('plans', p.name, `&day=${d.n}`)}"${d === day ? ' aria-current="true"' : ''}>
        <span class="ct-day-n">Día ${d.n}</span>
        ${d.activities.length ? d.activities.map((a) => `<b>${soft(a.session || a.name)}</b><small>${a.presencial ? `<span class="pc-sr">Presencial, </span>${a.from}` : a.kind === 'training' ? 'Asíncrona' : 'Otra actividad'}</small>`).join('') : '<em>Descanso</em>'}
      </a></li>`;
    const st = p.stats;
    const facts = [[st.days, 'día', 'días'], [st.sessions.length, 'sesión distinta', 'sesiones distintas'], [st.presencial, 'presencial', 'presenciales'], [st.async, 'asíncrona', 'asíncronas'], [st.restDays, 'descanso', 'descansos']].filter(([n]) => n);
    const open = day.activities.map((a) => `<div class="ct-open-act">
        <header><p><b>${a.session || a.name}</b><small>${a.kind !== 'training' ? 'Otra actividad' : a.presencial ? `Presencial, ${a.from} a ${a.to}, ${a.place}` : 'Asíncrona, sin horario'}</small></p>${a.session ? `<a class="pc-link" href="${to('sessions', a.session)}">Ver sesión${icon('chevron', 'icon-sm')}</a>` : ''}</header>
        ${a.session ? parts(partsOf(a.session)) : ''}</div>`).join('');
    return layout('is-plans',
      `<div class="card ct-rows">${C.plans.map((x) => `<a class="ct-plan${chosen(x, p)}" href="${to('plans', x.name)}"${current(x, p)}>
          <span><b>${x.name}</b><small>${plural(x.stats.days, 'día', 'días')}, ${plural(x.stats.presencial, 'presencial', 'presenciales')}</small></span>${K.strip(x)}</a>`).join('')}</div>`,
      `${back('plans', 'Planes')}
      <header class="ct-hero"><div><h2>${p.name}</h2><p>${p.description}</p></div>
        ${actions(p.name, `<a class="btn btn-tonal" href="${window.PACERON.href('calendar', 'month')}">${icon('calendar', 'icon-sm')}Asignar a un grupo</a>`)}
        <ul class="ct-facts">${facts.map(([n, one, many]) => `<li><b class="num">${n}</b>${n === 1 ? one : many}</li>`).join('')}</ul></header>
      <div class="card ct-body">
        ${weeks.map((w, i) => `${weeks.length > 1 ? `<h3>Semana ${i + 1}</h3>` : ''}<ol class="ct-week">${w.map(cell).join('')}</ol>`).join('')}
        ${K.legend()}
        <div class="ct-open"><h3>Día ${day.n}</h3>${open || '<p class="ct-rest">Descanso. Este día no tiene actividades.</p>'}</div>
      </div>`);
  }

  // ------------------------------------------------------------- sesiones
  // Cada tramo lleva el color de su tipo de ejercicio: dos sesiones distintas
  // no se ven iguales. Lo principal se lee; lo demás queda en su ícono.
  const lane = (s) => `<span class="ct-lane">${s.exercises.map((e) => {
    const main = e.role === 'main' || s.exercises.length === 1;
    return `<span class="cg-kind ${kindCls(e.name)}${main ? ' is-main' : ''}">${kindIcon(e.name)}<span${main ? '' : ' class="pc-sr"'}>${K.exLabel(e)}</span></span>`;
  }).join('')}</span>`;

  function sessions() {
    const sorted = [...C.sessions].sort(byUse('usedInPlans'));
    const s = pick(C.sessions, sorted[1]);
    const row = (x) => `<a class="ct-row${chosen(x, s)}" href="${to('sessions', x.name)}"${current(x, s)}>
        <span class="ct-name"><b>${x.name}</b><small>${x.usedInPlans.length ? `En ${plural(x.usedInPlans.length, 'plan', 'planes')}` : 'Sin usar'}</small></span>${lane(x)}${icon('chevron', 'icon-sm')}</a>`;
    const series = s.exercises.reduce((n, e) => n + (e.repeat || 1), 0);
    return layout('is-wide-list', `<div class="card ct-rows">${sorted.map(row).join('')}</div>`,
      `${back('sessions', 'Sesiones')}
      <header class="ct-hero"><div><h2>${s.name}</h2><p>${s.description}</p></div>${actions(s.name)}</header>
      <div class="card ct-body">
        <h3>${plural(s.exercises.length, 'ejercicio', 'ejercicios')}, ${plural(series, 'serie', 'series')}</h3>
        ${parts(s.exercises).replace('ct-parts', 'ct-parts is-line')}
        <h3>${s.usedInPlans.length ? `Se usa en ${plural(s.usedInPlans.length, 'plan', 'planes')}` : 'Todavía no está en ningún plan'}</h3>
        ${s.usedInPlans.length ? `<p class="ct-uses">${s.usedInPlans.map((n) => `<a href="${to('plans', n)}">${n}</a>`).join('')}</p>` : ''}
      </div>`);
  }

  // ----------------------------------------------------------- ejercicios
  const LABEL = [[/ k?m$/, 'Distancia'], [/ min$/, 'Duración'], [/ km\/h$/, 'Velocidad'], [/./, 'Músculo']];
  const values = (e) => e.detail.split(' · ').map((v) => ({ v, label: LABEL.find(([re]) => re.test(v))[1] }));

  function exercises() {
    const e = pick(C.exercises, K.kindOf('Series 400m fuertes'));
    const top = Math.max(...C.exercises.map((x) => x.usedInSessions.length));
    const row = (x) => {
      const n = x.usedInSessions.length;
      return `<div class="ct-row is-ex${chosen(x, e)}${K.isSelected(x.name) ? ' is-picked' : ''}"><a class="ct-name" href="${to('exercises', x.name)}"${current(x, e)}><b>${x.name}</b></a>
        <span class="ct-vals">${values(x).map(({ v }) => `<span>${v}</span>`).join('')}</span>
        <span class="ct-use"><span class="bar" aria-hidden="true"><span style="width:${(n / top) * 100}%"></span></span><small>${n ? plural(n, 'sesión', 'sesiones') : 'Sin usar'}</small></span>${K.checkbox(x.name)}</div>`;
    };
    const groups = Object.keys(K.KINDS).map((kind) => {
      const list = C.exercises.filter((x) => x.kind === kind).sort(byUse('usedInSessions'));
      return `<section class="ct-kind"><h3><span class="cg-kind ${K.KINDS[kind].cls}">${icon(K.KINDS[kind].icon, 'icon-sm')}</span>${C.kindLabels[kind]}<small class="num">${list.length}</small></h3>${list.map(row).join('')}</section>`;
    }).join('');
    return `${K.bulkBar()}${layout('is-wide-list', `<div class="ct-tools">${K.search()}<button class="pc-select" data-noop>Todos los tipos${icon('chevron-down', 'icon-sm')}</button></div><div class="card ct-rows">${groups}</div>`,
      `${back('exercises', 'Ejercicios')}
      <header class="ct-hero"><div><h2>${e.name}</h2><p class="ct-type">${icon(K.KINDS[e.kind].icon, 'icon-sm')}${C.kindLabels[e.kind]}</p></div>${actions(e.name)}</header>
      <div class="card ct-body">
        <dl class="ct-values">${values(e).map(({ v, label }) => `<div><dt>${label}</dt><dd class="num">${v}</dd></div>`).join('')}</dl>
        <h3>${e.usedInSessions.length ? `Se usa en ${plural(e.usedInSessions.length, 'sesión', 'sesiones')}` : 'Todavía no está en ninguna sesión'}</h3>
        ${e.usedInSessions.length ? `<div class="ct-links">${e.usedInSessions.map((n) => `<a href="${to('sessions', n)}">${n}${icon('chevron', 'icon-sm')}</a>`).join('')}</div>` : `<p class="ct-rest">Se puede agregar desde el alta de una sesión.</p>`}
      </div>`)}`;
  }

  S.paceron = Object.assign(S.paceron || {}, { catalog: K.screen('paceron', Object.assign({ head, views: { plans, sessions, exercises } }, K.presets)) });
})();
