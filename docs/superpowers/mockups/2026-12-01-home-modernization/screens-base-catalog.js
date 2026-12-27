// Catálogo — dirección Base: la lista a la izquierda y lo
// elegido a la derecha; sesiones en tabla por rol y ejercicios en grilla.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const K = window.CATALOG_CREATE;
  const { C, icon, plural } = K;
  const PLAN_PRESET = {
    name: 'Plan de 5K para empezar',
    description: 'Ocho días para llegar al primer 5K, alternando fondo, series cortas y descanso.',
    days: 8, session: 'Fondo suave', from: '07:00', to: '08:00', place: 'Parque General San Martín',
  };
  const SESSION_PRESET = {
    name: 'Fondo suave de 45 minutos',
    description: '45 min continuos en Z2, con entrada en calor y vuelta a la calma.',
    exercises: [
      { role: 'warmup', name: 'Trote suave', repeat: 1, rest: '0:00' },
      { role: 'main', name: 'Rodaje suave 8K', repeat: 1, rest: '0:00' },
      { role: 'cooldown', name: 'Estiramientos post', repeat: 1, rest: '0:00' },
    ],
  };
  const EXERCISE_PRESET = {
    name: 'Cuestas de 200m', kind: 'velocidad_distancia',
    fields: [
      { label: 'Distancia objetivo', value: '200 m', req: 'Obligatoria' },
      { label: 'Tiempo', value: '0:45', req: 'Opcional' },
      { label: 'Velocidad promedio', value: '15 km/h', req: 'Se calcula', muted: true },
    ],
  };

  K.presets = { plan: PLAN_PRESET, session: SESSION_PRESET, exercise: EXERCISE_PRESET };
  const head = (view) => `<div class="page-head"><div><h1>Catálogo</h1><p class="sub">Tus planes, sesiones y ejercicios</p></div><div class="page-actions">${view === 'exercises' ? K.selectButton() : ''}${K.create(view)}</div></div>
    <div class="cg-bar">${K.seg(view)}</div>`;

  function plans() {
    const p = C.detail;
    return `<div class="cg-md">
      <div class="card flush"><table class="table cg-table">
        <thead><tr><th>Plan</th><th class="num">Días</th><th class="num">Sesiones</th></tr></thead>
        <tbody>${C.plans.map((x) => `<tr${x === p ? ' class="is-selected"' : ''}><td><a class="cg-name" href="${K.href('plans')}"${x === p ? ' aria-current="true"' : ''}>${x.name}</a><small>Actualizado ${x.updated}</small></td><td class="num">${x.stats.days}</td><td class="num">${x.stats.sessions.length}</td></tr>`).join('')}</tbody>
      </table></div>
      <div class="card cg-panel">
        <div class="cg-panel-head"><h2>${p.name}</h2>${K.planActions()}</div>
        <p class="cg-desc">${p.description}</p>
        <dl class="cg-factline">${K.planFacts(p).map(([n, l]) => `<div><dd>${n}</dd><dt>${l}</dt></div>`).join('')}</dl>
        <div>${K.daysHead()}${K.days(p, true)}</div>
      </div>
    </div>`;
  }

  function sessions() {
    const cell = (s, role) => s.exercises.filter((e) => e.role === role).map((e) => K.kindChip(e.name, K.exLabel(e))).join('') || '<span class="cg-ex-empty">—</span>';
    return `<div class="card flush"><table class="table cg-table cg-sessions">
        <thead><tr><th>Sesión</th>${C.roleOrder.map((r) => `<th class="hide-narrow">${C.roleLabels[r]}</th>`).join('')}<th></th></tr></thead>
        <tbody>${C.sessions.map((s) => `<tr><td><b>${s.name}</b><small>${s.description}</small><span class="cg-inline-ex">${s.exercises.map((e) => K.exLabel(e)).join(', ')}</span>${K.usage(s.usedInPlans.length, 'plan', 'planes')}</td>${C.roleOrder.map((r) => `<td class="hide-narrow">${cell(s, r)}</td>`).join('')}<td class="cg-menu-cell">${K.more(s.name)}</td></tr>`).join('')}</tbody>
      </table></div>`;
  }

  const exercises = () => `${K.search()}${K.bulkBar()}
    <div class="cg-grid">${C.exercises.map((e) => `<div class="cg-card${K.isSelected(e.name) ? ' is-selected' : ''}">
      <div class="top">${K.kindChip(e.name)}${K.checkbox(e.name)}</div>
      <div><h3>${e.name}</h3><p class="sub">${e.detail}</p></div>
      ${K.usage(e.usedInSessions.length, 'sesión', 'sesiones')}
    </div>`).join('')}</div>`;

  S.base = Object.assign(S.base || {}, { catalog: K.screen('base', { head, views: { plans, sessions, exercises }, plan: PLAN_PRESET, session: SESSION_PRESET, exercise: EXERCISE_PRESET }) });
})();
