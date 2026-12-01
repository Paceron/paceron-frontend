// Sesión — dirección Pulso: el reloj como pieza central y el registro debajo.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('session', v);

  function bar(view) {
    const views = [{ id: 'prestart', label: 'Previo' }, { id: 'live', label: 'En vivo' }, { id: 'review', label: 'Revisión' }];
    const seg = views.map((v) => `<a href="${href(v.id)}" ${v.id === view ? 'aria-current="true"' : ''}>${v.label}</a>`).join('');
    return `<div class="fi-bar"><div class="cal-seg" role="group" aria-label="Vista">${seg}</div></div>`;
  }

  function metrics(role) {
    const items = [['45 min', 'Duración', 'Prevista'], ['5', 'Series', '2 ejercicios'], [role === 'trainer' ? '6' : '1', role === 'trainer' ? 'Corredores' : 'Registro', role === 'trainer' ? 'Anotados' : 'Propio']];
    return `<div class="ss-metrics">${items.map(([v, k, s]) => `<div class="ss-metric"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`).join('')}</div>`;
  }

  function sets(ex) {
    return ex.sets.map((s) => `<div class="ss-set">
      <span class="n">${s.n}</span>
      <span class="plan">${s.plan}</span>
      <span class="done" ${s.done === '—' ? 'data-empty="true"' : ''}>${s.done}</span>
      <span class="state"><span class="pill ${s.done === '—' ? '' : 'pill-accent'}">${s.done === '—' ? 'Pendiente' : 'Hecho'}</span></span>
    </div>`).join('');
  }

  function exercises(d) {
    return d.session.exercises.map((ex) => `<div class="ss-ex"><div class="ss-ex-head"><b>${ex.name}</b><small>${ex.detail}</small></div>${sets(ex)}</div>`).join('');
  }

  function prestart(role, d) {
    return `<div class="stack">
      ${metrics(role)}
      <div class="ss-hero">
        <div><b>${d.session.title}</b><small>${d.session.date} · 07:00 · ${d.team.name}</small></div>
        <button class="btn btn-primary" data-noop>${icon('play', 'icon-sm')} ${role === 'trainer' ? 'Iniciar' : 'Empezar'}</button>
      </div>
      <div class="card"><div class="section-head"><h2 class="card-title">Qué toca</h2></div>${exercises(d)}</div>
    </div>`;
  }

  function live(role, d) {
    return `<div class="ss-live">
      <div class="card">
        <div class="section-head"><h2 class="card-title">En curso</h2><span class="small muted">Trote suave · Z2</span></div>
        <div class="ss-timer" style="border:0;padding:8px 0 16px"><div class="big">20:12</div><div class="lab">Serie 1 de 5</div></div>
        <div class="ss-slide">
          <button class="primary" data-noop>${icon('check', 'icon-sm')} Serie hecha</button>
          <button data-noop>Saltear serie</button>
          <button data-noop>${icon('pause', 'icon-sm')} Pausar</button>
          <button data-noop>${icon('flag', 'icon-sm')} ${role === 'trainer' ? 'Cerrar sesión' : 'Finalizar'}</button>
        </div>
      </div>
      <aside class="card"><div class="section-head"><h2 class="card-title">Después</h2></div>${exercises({ session: { exercises: [d.session.exercises[1]] } })}</aside>
    </div>`;
  }

  function review(role, d) {
    return `<div class="stack">
      ${metrics(role)}
      <div class="card"><div class="section-head"><h2 class="card-title">${d.session.title} · series</h2><span class="pill pill-accent">Completada</span></div>${exercises(d)}</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-primary btn-sm" data-noop>${icon('check', 'icon-sm')} Guardar</button><a class="btn btn-ghost btn-sm" href="${window.PACERON.href('history', 'comparison')}">Comparación</a></div>
    </div>`;
  }

  S.pulso = Object.assign(S.pulso || {}, {
    session(ctx) {
      const view = ctx.view || 'prestart';
      const d = ctx.d;
      const body = view === 'live' ? live(ctx.role, d) : view === 'review' ? review(ctx.role, d) : prestart(ctx.role, d);
      return `<section class="page ss ss-pulso">
        <div class="page-head"><div><h1>${view === 'review' ? 'Registro' : 'Sesión'}</h1><p class="sub">${d.session.title} · ${d.session.date}</p></div></div>
        ${bar(view)}
        ${body}
      </section>`;
    },
  });
})();
