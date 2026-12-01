// Sesión — dirección Pista: el tiempo manda y el registro es una lista de control.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('session', v);

  function bar(view) {
    const views = [{ id: 'prestart', label: 'Previo' }, { id: 'live', label: 'En vivo' }, { id: 'review', label: 'Revisión' }];
    const seg = views.map((v) => `<a href="${href(v.id)}" ${v.id === view ? 'aria-current="true"' : ''}>${v.label}</a>`).join('');
    return `<div class="fi-bar"><div class="cal-seg" role="group" aria-label="Vista">${seg}</div></div>`;
  }

  function sets(ex) {
    return ex.sets.map((s) => `<div class="ss-set">
      <span class="n">${s.n}</span>
      <span class="plan">${s.plan}</span>
      <span class="done" ${s.done === '—' ? 'data-empty="true"' : ''}>${s.done}</span>
      <span class="state">${s.done === '—' ? '' : '<span class="pill pill-accent">Hecho</span>'}</span>
    </div>`).join('');
  }

  function exercises(d) {
    return d.session.exercises.map((ex) => `<div class="ss-ex">
      <div class="ss-ex-head"><b>${ex.name}</b><small>${ex.detail}</small></div>${sets(ex)}
    </div>`).join('');
  }

  function prestart(role, d) {
    return `<div class="stack">
      <div class="ss-facts">
        <div class="ss-fact"><div class="k">Sesión</div><div class="v">07:00</div></div>
        <div class="ss-fact"><div class="k">Duración</div><div class="v">45 min</div></div>
        <div class="ss-fact"><div class="k">${role === 'trainer' ? 'Anotados' : 'Tipo'}</div><div class="v">${role === 'trainer' ? '6' : 'Asíncrona'}</div></div>
      </div>
      <div class="split">
        <div class="card"><div class="section-head"><h2 class="card-title">${d.session.title}</h2><span class="small muted">${d.session.date}</span></div>${exercises(d)}</div>
        <aside class="stack">
          <div class="card">
            <div class="section-head"><h2 class="card-title">Antes de salir</h2></div>
            <div class="pr-rows">
              <div class="pr-row plain"><div><div class="k">Grupo</div><div class="v">General · 6 corredores</div></div><span class="end"></span></div>
              <div class="pr-row plain"><div><div class="k">Encuentro</div><div class="v">Parque General San Martín</div></div><span class="end"></span></div>
              <div class="pr-row plain"><div><div class="k">Asistencia</div><div class="v">QR de la sesión</div></div><a class="small strong" href="${window.PACERON.href('attendance')}">Abrir</a></div>
            </div>
          </div>
          <button class="btn btn-primary" data-noop style="justify-content:center">${icon('play', 'icon-sm')} ${role === 'trainer' ? 'Iniciar sesión' : 'Empezar'}</button>
        </aside>
      </div>
    </div>`;
  }

  function live(role, d) {
    return `<div class="ss-live">
      <div class="card">
        <div class="section-head"><h2 class="card-title">En curso</h2><span class="small muted">Serie 1 de ${d.session.exercises[0].sets.length}</span></div>
        ${exercises({ session: { exercises: [d.session.exercises[0]] } })}
        <div class="ss-note" style="margin-top:10px">Al terminar cada serie, confirmá con el botón. Lo que no se registra queda pendiente para la revisión.</div>
      </div>
      <aside class="stack">
        <div class="ss-timer"><div class="big">20:12</div><div class="lab">Trote suave · Z2</div><button class="btn btn-primary btn-sm" data-noop>${icon('pause', 'icon-sm')} Pausar</button></div>
        <div class="card"><div class="ss-slide">
          <button class="primary" data-noop>${icon('check', 'icon-sm')} Serie hecha</button>
          <button data-noop>Saltear</button>
          <button data-noop>Pausa</button>
          <button data-noop>${icon('flag', 'icon-sm')} ${role === 'trainer' ? 'Cerrar' : 'Finalizar'}</button>
        </div></div>
      </aside>
    </div>`;
  }

  function review(role, d) {
    return `<div class="stack">
      <div class="card"><div class="section-head"><h2 class="card-title">${d.session.title}</h2><span class="pill pill-accent">Completada</span></div>${exercises(d)}</div>
      <div class="split">
        <div class="card"><div class="section-head"><h2 class="card-title">Cierre</h2></div>
          <div class="pr-rows">
            <div class="pr-row plain"><div><div class="k">Duración real</div><div class="v">46:20</div></div><span class="end">45 min plan</span></div>
            <div class="pr-row plain"><div><div class="k">Series registradas</div><div class="v">4 de 5</div></div><span class="end">1 pendiente</span></div>
            <div class="pr-row plain"><div><div class="k">Reporte</div><div class="v">${role === 'trainer' ? 'Entrenador' : 'Corredor'}</div></div><span class="end"></span></div>
          </div>
        </div>
        <aside class="stack"><button class="btn btn-primary" data-noop>${icon('check', 'icon-sm')} Guardar</button><a class="btn btn-ghost" href="${window.PACERON.href('history', 'comparison')}" style="justify-content:center">Ver comparación</a></aside>
      </div>
    </div>`;
  }

  S.pista = Object.assign(S.pista || {}, {
    session(ctx) {
      const view = ctx.view || 'prestart';
      const d = ctx.d;
      const body = view === 'live' ? live(ctx.role, d) : view === 'review' ? review(ctx.role, d) : prestart(ctx.role, d);
      return `<section class="page ss ss-pista">
        <div class="page-head"><div><h1>${view === 'review' ? 'Registro' : 'Sesión'}</h1><p class="sub">${d.session.date} · ${d.team.name}</p></div></div>
        ${bar(view)}
        ${body}
      </section>`;
    },
  });
})();
