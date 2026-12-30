// Catálogo — dirección Pista: cada plan es un carril con un
// casillero por día; las sesiones y los ejercicios corren en filas anchas.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const K = window.CATALOG_CREATE;
  const { C, icon, plural } = K;
  const PLAN_PRESET = {
    name: 'Bloque de velocidad',
    description: 'Seis días con dos estímulos de pista y recuperación entre ellos.',
    days: 6, session: 'Series de velocidad', from: '18:00', to: '19:00', place: 'Pista Mendoza',
  };
  const SESSION_PRESET = {
    name: 'Series de velocidad',
    description: '8 × 400 m con 1:45 de recuperación entre series.',
    exercises: [
      { role: 'warmup', name: 'Activación previa', repeat: 1, rest: '0:00' },
      { role: 'main', name: 'Series 400m fuertes', repeat: 8, rest: '1:45' },
      { role: 'cooldown', name: 'Estiramientos post', repeat: 1, rest: '0:00' },
    ],
  };
  const EXERCISE_PRESET = {
    name: 'Cuestas largas', kind: 'velocidad_distancia',
    fields: [
      { label: 'Distancia objetivo', value: '600 m', req: 'Obligatoria' },
      { label: 'Tiempo', value: '2:10', req: 'Opcional' },
      { label: 'Velocidad promedio', value: '15 km/h', req: 'Se calcula', muted: true },
    ],
  };

  const head = (view) => `<div class="page-head"><div><h1>Catálogo</h1></div><div class="page-actions">${view === 'exercises' ? K.selectButton() : ''}${K.create(view)}</div></div>
    <div class="cg-bar">${K.seg(view)}${view === 'exercises' ? K.search() : view === 'plans' ? K.legend() : ''}</div>`;

  function plans() {
    const p = C.detail;
    return `<div class="card cg-lanes">${C.plans.map((x) => `<div class="cg-lane cg-lane-plan${x === p ? ' is-selected' : ''}">
        <div class="cg-who"><a class="cg-name" href="${K.href('plans')}"${x === p ? ' aria-current="true"' : ''}>${x.name}</a><small>${plural(x.stats.days, 'día', 'días')}, ${plural(x.stats.sessions.length, 'sesión', 'sesiones')}</small></div>
        ${K.strip(x)}${K.more(x.name)}
      </div>`).join('')}</div>
      <div class="card cg-panel">
        <div class="cg-panel-head"><div><h2>${p.name}</h2><p class="cg-desc">${p.description}</p></div>${K.planActions()}</div>
        ${K.daysHead()}${K.days(p)}
      </div>`;
  }

  function sessions() {
    const now = C.sessions[1];
    return `<div class="cg-split"><div class="card cg-lanes">${C.sessions.map((s) => `<div class="cg-lane cg-lane-session${s === now ? ' is-selected' : ''}">
        <div class="cg-who"><a class="cg-name" href="${K.href('sessions')}"${s === now ? ' aria-current="true"' : ''}>${s.name}</a><small>${s.description}</small></div>
        <ol class="cg-track">${s.exercises.map((e) => `<li class="r-${e.role}"><span class="pc-sr">${C.roleLabels[e.role]}: </span>${K.exLabel(e)}</li>`).join('')}</ol>
        <div class="cg-uses"><b>${s.usedInPlans.length}</b><small>${s.usedInPlans.length === 1 ? 'plan' : 'planes'}</small></div>${K.more(s.name)}
      </div>`).join('')}</div>${K.preview(now)}</div>`;
  }

  // Un carril por tipo: se busca primero qué se quiere trabajar.
  const exercises = () => `${K.bulkBar()}<div class="stack">${Object.keys(K.KINDS).map((kind) => {
    const list = C.exercises.filter((e) => e.kind === kind);
    return `<section class="card cg-kindlane"><header>${K.kindChip(list[0].name)}<small>${plural(list.length, 'ejercicio', 'ejercicios')}</small></header>
      <div>${list.map((e) => `<div class="cg-row${K.isSelected(e.name) ? ' is-selected' : ''}"><div class="cg-row-main"><b>${e.name}</b><small>${e.detail}</small></div>${K.usage(e.usedInSessions.length, 'sesión', 'sesiones')}${K.checkbox(e.name)}</div>`).join('')}</div></section>`;
  }).join('')}</div>`;

  S.pista = Object.assign(S.pista || {}, { catalog: K.screen('pista', { head, views: { plans, sessions, exercises }, plan: PLAN_PRESET, session: SESSION_PRESET, exercise: EXERCISE_PRESET }) });
})();
