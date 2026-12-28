// Catálogo — dirección Pulso: qué tanto se usa lo que está
// armado. Lo más usado primero y lo que nadie usa, aparte.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const K = window.CATALOG_CREATE;
  const { C, icon, plural } = K;
  const PLAN_PRESET = {
    name: 'Progresión 10K',
    description: 'Diez días de volumen con dos descansos y una salida larga.',
    days: 10, session: 'Tempo run', from: '19:00', to: '20:00', place: 'Parque Central',
  };
  const SESSION_PRESET = {
    name: 'Tempo run',
    description: '20 min sostenidos a umbral, con activación previa.',
    exercises: [
      { role: 'warmup', name: 'Activación previa', repeat: 1, rest: '0:00' },
      { role: 'main', name: 'Tempo 20 min', repeat: 2, rest: '2:00' },
      { role: 'cooldown', name: 'Estiramientos post', repeat: 1, rest: '0:00' },
    ],
  };
  const EXERCISE_PRESET = {
    name: 'Movilidad de tobillo', kind: 'elongacion',
    fields: [
      { label: 'Tiempo', value: '5 min', req: 'Opcional' },
      { label: 'Grupo muscular', value: 'Gemelos (pantorrillas)', req: 'Obligatorio', chevron: true },
    ],
  };

  const head = (view) => `<div class="page-head"><div><h1>Catálogo</h1></div><div class="page-actions">${view === 'exercises' ? K.selectButton() : ''}${K.create(view)}</div></div>
    <div class="cg-bar">${K.seg(view)}${view === 'exercises' ? K.search() : ''}</div>`;

  function plans() {
    const p = C.detail;
    return `<div class="cg-grid cg-plans">${C.plans.map((x) => `<div class="cg-card${x === p ? ' is-selected' : ''}">
        <div class="top"><a class="cg-name" href="${K.href('plans')}"${x === p ? ' aria-current="true"' : ''}>${x.name}</a>${K.more(x.name)}</div>
        <p class="cg-big"><b>${x.stats.days}</b> días, ${plural(x.stats.sessions.length, 'sesión', 'sesiones')}</p>
        ${K.strip(x)}
      </div>`).join('')}</div>${K.legend()}
      <div class="card cg-panel">
        <div class="cg-panel-head"><div><h2>${p.name}</h2><p class="cg-desc">${p.description}</p></div>${K.planActions()}</div>
        ${K.daysHead()}${K.days(p)}
      </div>`;
  }

  // Lista ordenada por uso, con lo que no se usa aparte.
  function ranked(items, usedIn, row, cls = '') {
    const sorted = [...items].sort((a, b) => b[usedIn].length - a[usedIn].length);
    const idle = sorted.filter((x) => !x[usedIn].length);
    return `<div class="card cg-lanes${cls}">${sorted.filter((x) => x[usedIn].length).map(row).join('')}</div>
      ${idle.length ? `<section><h2 class="cg-sectitle">Sin usar</h2><div class="card cg-lanes${cls}">${idle.map(row).join('')}</div></section>` : ''}`;
  }
  const use = (n, max, one, many) => `<div class="cg-uses"><b>${n}</b><small>${n === 1 ? one : many}</small><div class="cg-use-bar"><span style="width:${Math.round((n / max) * 100)}%"></span></div></div>`;

  function sessions() {
    const now = C.sessions[1];
    return `<div class="cg-split"><div class="stack">${ranked(C.sessions, 'usedInPlans', (s) => `<div class="cg-lane${s === now ? ' is-selected' : ''}">
        ${use(s.usedInPlans.length, C.plans.length, 'plan', 'planes')}
        <div class="cg-who"><a class="cg-name" href="${K.href('sessions')}"${s === now ? ' aria-current="true"' : ''}>${s.name}</a><small>${s.exercises.map(K.exLabel).join(', ')}</small></div>${K.more(s.name)}
      </div>`)}</div>${K.preview(now)}</div>`;
  }

  const exercises = () => `${K.bulkBar()}<div class="stack">${ranked(C.exercises, 'usedInSessions', (e) => `<div class="cg-lane${K.isSelected(e.name) ? ' is-selected' : ''}">
      ${use(e.usedInSessions.length, C.sessions.length, 'sesión', 'sesiones')}
      <div class="cg-who"><b>${e.name}</b><small>${e.detail}</small></div><div class="cg-lane-end">${K.kindChip(e.name)}${K.checkbox(e.name)}</div>
    </div>`, ' is-two')}</div>`;

  S.pulso = Object.assign(S.pulso || {}, { catalog: K.screen('pulso', { head, views: { plans, sessions, exercises }, plan: PLAN_PRESET, session: SESSION_PRESET, exercise: EXERCISE_PRESET }) });
})();
