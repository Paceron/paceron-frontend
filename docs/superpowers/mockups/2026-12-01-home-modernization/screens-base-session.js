// Sesión — dirección Base: previo, en vivo y revisión con el mismo lenguaje de tabla.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('session', v);

  const sessions = (d) => d.session.exercises.reduce((a, e) => a + e.sets.length, 0);

  function bar(view) {
    const views = [{ id: 'prestart', label: 'Previo' }, { id: 'live', label: 'En vivo' }, { id: 'review', label: 'Revisión' }];
    const seg = views.map((v) => `<a href="${href(v.id)}" ${v.id === view ? 'aria-current="true"' : ''}>${v.label}</a>`).join('');
    return `<div class="fi-bar"><div class="cal-seg" role="group" aria-label="Vista">${seg}</div></div>`;
  }

  function sets(ex) {
    return ex.sets.map((s) => `<div class="ss-set">
      <span class="n">${s.n}</span>
      <span class="plan">${s.plan}</span>
      <span class="done" ${s.done === '—' ? 'data-empty="true"' : ''}>${s.done === '—' ? 'Sin registro' : s.done}</span>
      <span class="state"><span class="pill ${s.done === '—' ? '' : 'pill-accent'}">${s.done === '—' ? 'Pendiente' : 'Hecho'}</span></span>
    </div>`).join('');
  }

  function exercises(d, live) {
    return d.session.exercises.map((ex, i) => `<div class="ss-ex">
      <div class="ss-ex-head"><b>${ex.name}</b><small>${ex.detail}</small></div>
      ${sets({ sets: live ? ex.sets.slice(0, i === 0 ? ex.sets.length : Math.min(2, ex.sets.length)) : ex.sets })}
    </div>`).join('');
  }

  function prestart(role, d) {
    return `<div class="stack">
      <div class="ss-hero">
        <div><b>${d.session.title}</b><small>${d.session.date} · 07:00–08:00 · ${d.team.name}</small></div>
        <button class="btn btn-primary" data-noop>${icon('play', 'icon-sm')} ${role === 'trainer' ? 'Iniciar sesión' : 'Empezar'}</button>
      </div>
      <div class="ss-facts">
        <div class="ss-fact"><div class="k">Ejercicios</div><div class="v">${d.session.exercises.length}</div></div>
        <div class="ss-fact"><div class="k">Series</div><div class="v">${sessions(d)}</div></div>
        <div class="ss-fact"><div class="k">Duración</div><div class="v">45 min</div></div>
      </div>
      <div class="card"><div class="section-head"><h2 class="card-title">Plan de la sesión</h2><span class="small muted">${role === 'trainer' ? '6 corredores' : 'Asíncrona'}</span></div>${exercises(d)}</div>
    </div>`;
  }

  function live(role, d) {
    return `<div class="ss-live">
      <div class="card"><div class="section-head"><h2 class="card-title">${d.session.exercises[0].name}</h2><span class="small muted">Serie 1 de ${d.session.exercises[0].sets.length}</span></div>${exercises(d, true)}</div>
      <aside class="stack">
        <div class="ss-timer"><div class="big">20:12</div><div class="lab">Tiempo en curso</div><button class="btn btn-primary btn-sm" data-noop>${icon('pause', 'icon-sm')} Pausar</button></div>
        <div class="card"><div class="section-head"><h2 class="card-title">Registro</h2></div><div class="ss-slide">
          <button data-noop>${icon('check', 'icon-sm')} Serie hecha</button>
          <button data-noop>Saltear</button>
          <button class="primary" data-noop>${icon('flag', 'icon-sm')} ${role === 'trainer' ? 'Terminar' : 'Finalizar'}</button>
          <button data-noop>Pausa</button>
        </div></div>
      </aside>
    </div>`;
  }

  function review(role, d) {
    return `<div class="stack">
      <div class="ss-hero">
        <div><b>${d.session.title}</b><small>${d.session.date} · ${role === 'trainer' ? 'registrado por el entrenador' : 'tu registro'}</small></div>
        <span class="pill pill-accent">Sesión completada</span>
      </div>
      <div class="card"><div class="section-head"><h2 class="card-title">Series</h2><span class="small muted">Editá tiempos y distancias</span></div>${exercises(d)}</div>
      <div style="display:flex;flex-wrap:wrap;gap:10px"><button class="btn btn-primary btn-sm" data-noop>${icon('check', 'icon-sm')} Guardar cambios</button><a class="btn btn-ghost btn-sm" href="${window.PACERON.href('history', 'comparison')}">${icon('chart', 'icon-sm')} Comparar con lo planificado</a></div>
    </div>`;
  }

  S.base = Object.assign(S.base || {}, {
    session(ctx) {
      const view = ctx.view || 'prestart';
      const d = ctx.d;
      const body = view === 'live' ? live(ctx.role, d) : view === 'review' ? review(ctx.role, d) : prestart(ctx.role, d);
      return `<section class="page ss ss-base">
        <div class="page-head"><div><h1>${view === 'review' ? 'Registro de sesión' : 'Sesión'}</h1><p class="sub">${d.session.title} · ${d.session.date}</p></div></div>
        ${bar(view)}
        ${body}
      </section>`;
    },
  });
})();
