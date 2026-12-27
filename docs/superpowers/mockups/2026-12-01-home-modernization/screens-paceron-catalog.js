// Catálogo — dirección Paceron: el plan se reconoce por su forma en la lista y
// se abre al lado; las sesiones muestran sus partes en orden y los ejercicios
// se agrupan por tipo, los más usados primero.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const K = window.CATALOG_CREATE;
  const { C, plural } = K;

  const head = (view) => `<div class="page-head"><div><h1>Catálogo</h1></div><div class="page-actions">${view === 'exercises' ? K.selectButton() : ''}${K.create(view)}</div></div>
    <div class="cg-bar">${K.seg(view)}${view === 'exercises' ? K.search() : view === 'plans' ? K.legend() : ''}</div>`;

  function plans() {
    const p = C.detail;
    return `<div class="cg-md">
      <div class="card cg-planlist">${C.plans.map((x) => `<div class="cg-planrow${x === p ? ' is-selected' : ''}">
        <header><a class="cg-name" href="${K.href('plans')}"${x === p ? ' aria-current="true"' : ''}>${x.name}</a><small>${plural(x.stats.sessions.length, 'sesión', 'sesiones')}</small></header>
        ${K.strip(x)}
      </div>`).join('')}</div>
      <div class="card cg-panel">
        <div class="cg-panel-head"><div><h2>${p.name}</h2><p class="cg-desc">${p.description}</p></div>${K.planActions()}</div>
        <div>${K.daysHead()}${K.days(p, true)}</div>
      </div>
    </div>`;
  }

  const sessions = () => `<div class="card cg-lanes">${C.sessions.map((s) => `<div class="cg-lane cg-lane-session">
      <div class="cg-who"><a class="cg-name" href="${K.href('sessions')}">${s.name}</a><small>${s.description}</small></div>
      <ol class="cg-track">${s.exercises.map((e) => `<li class="r-${e.role}"><span class="pc-sr">${C.roleLabels[e.role]}: </span>${K.exLabel(e)}</li>`).join('')}</ol>
      <div class="cg-uses"><b>${s.usedInPlans.length}</b><small>${s.usedInPlans.length === 1 ? 'plan' : 'planes'}</small></div>${K.more(s.name)}
    </div>`).join('')}</div>`;

  const exercises = () => `${K.bulkBar()}<div class="cg-kindgrid">${Object.keys(K.KINDS).map((kind) => {
    const list = C.exercises.filter((e) => e.kind === kind).sort((a, b) => b.usedInSessions.length - a.usedInSessions.length);
    return `<section class="card"><header>${K.kindChip(list[0].name)}<small>${plural(list.length, 'ejercicio', 'ejercicios')}</small></header>
      ${list.map((e) => `<div class="cg-row${K.isSelected(e.name) ? ' is-selected' : ''}"><div class="cg-row-main"><b>${e.name}</b><small>${e.detail}</small></div>${K.usage(e.usedInSessions.length, 'sesión', 'sesiones')}${K.checkbox(e.name)}</div>`).join('')}</section>`;
  }).join('')}</div>`;

  S.paceron = Object.assign(S.paceron || {}, { catalog: K.screen('paceron', Object.assign({ head, views: { plans, sessions, exercises } }, K.presets)) });
})();
