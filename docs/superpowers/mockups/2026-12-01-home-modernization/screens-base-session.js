// Sesión — dirección Base: el flujo completo con el lenguaje actual
// (cards con borde, tablas de series, acciones lima y avisos discretos).
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('session', v);
  const X = window.SESSION;
  const teamFor = (role) => (window.PACERON.data[role] && window.PACERON.data[role].team.name) || X.meta.team;

  const st = (id) => X.status(id);
  const pill = (id) => `<span class="ss-badge" data-tone="${st(id).tone}">${icon(st(id).icon, 'icon-sm')}${st(id).label}</span>`;

  function bar(view, role) {
    const views = [{ id: 'prestart', label: 'Previo' }, { id: 'live', label: 'En vivo' }, { id: 'review', label: 'Revisión' }];
    const seg = views.map((v) => `<a href="${href(v.id)}" ${v.id === view ? 'aria-current="true"' : ''}>${v.label}</a>`).join('');
    const note = {
      prestart: role === 'trainer' ? 'El Play abre la sesión presencial para todos' : 'Sala de espera, Play o Registro según el estado',
      live: role === 'trainer' ? 'Supervisión de la sesión abierta' : 'Registro local · se sincroniza al cerrar',
      review: role === 'trainer' ? 'Mismo registro que edita el corredor' : 'Series planificadas vs. registradas',
    }[view];
    return `<div class="ss-bar" data-doc><div class="tabs" role="group" aria-label="Vista">${seg}</div><span class="ss-note">${icon('info', 'icon-sm')}${note}</span></div>`;
  }

  function head(view, role) {
    const copy = {
      prestart: ['Sesión', teamFor(role)],
      live: [role === 'trainer' ? 'En vivo' : 'Entrenamiento en curso', `${X.meta.title} · ${X.meta.start || X.meta.time} · ${teamFor(role)}`],
      review: ['Registro de sesión', `${X.meta.date} · ${teamFor(role)}`],
    }[view];
    const actions = view === 'review'
      ? `<a class="btn btn-tonal btn-sm" href="${window.PACERON.href('history', 'comparison')}">${icon('chart', 'icon-sm')} Ver comparación</a>`
      : view === 'prestart'
        ? `${role === 'trainer' ? `<button class="btn btn-tonal btn-sm" data-noop>${icon('qr', 'icon-sm')} Asistencia</button>` : ''}
           <a class="btn btn-quiet btn-sm" href="${window.PACERON.href('calendar', 'day')}">${icon('calendar', 'icon-sm')} Calendario</a>`
        : `<span class="ss-badge" data-tone="live">${icon('activity', 'icon-sm')} En vivo</span>`;
    return `<div class="page-head"><div><h1>${copy[0]}</h1><p class="sub">${copy[1]}</p></div><div class="page-actions">${actions}</div></div>`;
  }

  function notice(text, tone) {
    return `<div class="ss-toast" data-tone="${tone || 'quiet'}">${icon(tone === 'ok' ? 'check-circle' : tone === 'amber' ? 'alert' : 'info', 'icon-sm')}<span>${text}</span></div>`;
  }

  // Paceron abre con la hora sobre el verde profundo, igual que Inicio y
  // Asistencia; Base la deja en una card con sus datos.
  const green = () => document.documentElement.dataset.dir === 'paceron';
  const tags = () => `${window.CAL.grp(X.meta.group)} ${window.CAL.mode(X.meta.kind)}`;

  function identity(role) {
    const [from, to] = X.meta.time.split('–');
    const web = role === 'trainer'
      ? 'La sesión se abre desde la app: usa el mapa y el GPS del teléfono.'
      : 'Se inicia desde la app: usa el GPS del teléfono.';
    const action = `<button class="btn btn-primary ss-app" data-noop>${icon('play', 'icon-sm')} ${role === 'trainer' ? 'Iniciar sesión' : 'Iniciar entrenamiento'}</button>
      <p class="ss-web ss-where">${icon('mobile', 'icon-sm')} ${web}</p>`;
    if (green()) return `<section class="pc-hero" aria-label="Sesión de hoy">
      <div class="pc-hero-time"><span>Hoy</span><b class="num">${from}</b><small class="num">hasta las ${to}</small></div>
      <div class="pc-hero-copy"><h2>${X.meta.title}</h2><p>${tags()}</p><p>${icon('pin', 'icon-sm')} ${X.meta.place}</p></div>
      <div class="pc-hero-actions"><div>${action}</div></div>
    </section>`;
    return `<div class="card ss-identity">
      <div><h2>${X.meta.title}</h2>
        <p class="ss-identity-tags">${tags()}</p>
        <p class="ss-identity-line">${icon('clock', 'icon-sm')} ${X.meta.date}, ${from} a ${to}</p>
        <p class="ss-identity-line">${icon('pin', 'icon-sm')} ${X.meta.place}</p></div>
      <div class="ss-identity-act">${action}</div>
    </div>`;
  }

  function poseStates(role) {
    const list = role === 'trainer'
      ? [
        { id: 'open', label: 'Abrir', tone: 'accent', when: 'Todavía no abrió la sesión', foot: 'Play abre la sesión presencial para todos los corredores.' },
        { id: 'resume', label: 'Reanudar', tone: 'accent', when: 'Ya la abrió y volvió a entrar', foot: 'Sigue la misma sesión: no crea otra ni reinicia series.' },
        { id: 'live', label: 'Supervisar', tone: 'live', when: 'Sesión abierta', foot: 'Mapa, participantes, registros y mensajes.' },
        { id: 'finish', label: 'Finalizar', tone: 'amber', when: 'Con corredores sin terminar', foot: 'Se cierra para todos: lo hecho queda, el resto sin registro.' },
        { id: 'summary', label: 'Resumen', tone: 'ok', when: 'Después del cierre', foot: 'Quién vino y cómo le fue, con acceso al registro de cada uno.' },
      ]
      : [
        { id: 'play', label: 'Play', tone: 'accent', when: 'Sesión presencial abierta por el entrenador', foot: 'Pide GPS; sin permiso la sesión corre igual pero sin distancias.' },
        { id: 'waiting', label: 'Sala de espera', tone: 'quiet', when: 'El entrenador todavía no abrió', foot: 'Espera con el estado de la sesión; se actualiza sola.' },
        { id: 'closed', label: 'Cerrada', tone: 'rose', when: 'El entrenador ya cerró', foot: 'Solo lectura: queda el aviso y el acceso al registro.' },
        { id: 'review', label: 'Registro de Sesión', tone: 'ok', when: 'Ya hay un runner_session', foot: 'Ingreso manual o revisión de lo registrado, según el estado.' },
      ];
    return window.PACERON.docs('Estados del pie', list.map((st) => [st.label, `${st.when}. ${st.foot}`]));
  }

  function planCard() {
    const exercises = X.exercises.map((ex) => {
      const plans = [...new Set(ex.sets.map((s) => s.plan))];
      return `<div class="ss-ex">
      <div class="ss-ex-head"><b>${ex.name}</b><small>${ex.detail} · descanso ${ex.rest}</small></div>
      <p class="ss-goal">${ex.sets.length === 1 ? '1 serie' : `${ex.sets.length} series`} de <b>${plans.join(' · ')}</b>${ex.sets.length === 1 ? ', distancia libre' : ''}</p>
    </div>`;
    }).join('');
    return `<div class="card">
      <div class="section-head"><h2 class="card-title">${icon('book', 'icon-sm')} Plan de la sesión</h2><span class="small muted">${X.plan.exercises} ejercicios · ${X.plan.sets} series</span></div>
      ${exercises}
    </div>`;
  }

  function participants(compact) {
    return `<div class="card">
      <div class="section-head"><h2 class="card-title">${icon('users', 'icon-sm')} Participantes (${X.participantsLive.length})</h2><span class="small muted">${'Estado del grupo'}</span></div>
      <div class="ss-people is-grid">
        ${X.participantsLive.map((p) => `<div class="ss-person">
          <span class="avatar">${p.initials}</span>
          <div><b>${p.name}</b><small>${p.activity}</small></div>
          ${pill(p.status)}
        </div>`).join('')}
      </div>
    </div>`;
  }

  function prestart(role) {
    return `<div class="stack ss-prestart">
      ${identity(role)}
      <div class="split">
        ${planCard()}
        <aside class="stack">${role === 'trainer' ? participants() : `<div class="card">
            <div class="section-head"><h2 class="card-title">${icon('whistle', 'icon-sm')} Tu entrenador</h2></div>
            <div class="ss-person"><span class="avatar">DM</span><div><b>Demo Paceron</b><small>Comparte su ubicación al abrir la sesión</small></div></div>
          </div>`}</aside>
      </div>
      ${poseStates(role)}
    </div>`;
  }

  function reviewRows() {
    return X.exercises.map((ex) => `<section class="ss-ex">
      <div class="ss-ex-head"><b>${ex.name}</b><small>${ex.detail}</small></div>
      <div class="ss-rows">${ex.sets.map((s) => X.row(s)).join('')}</div>
    </section>`).join('');
  }

  function reviewHead(role) {
    const c = X.counts();
    const state = `<span class="ss-badge" data-tone="rose">${icon('alert', 'icon-sm')} Sesión interrumpida</span>`;
    const rest = `${c.skipped} salteada, ${c.unregistered} sin registro`;
    if (green()) return `<section class="pc-hero" aria-label="Resumen del registro">
      <div class="pc-hero-time"><span>Registradas</span><b class="num">${c.completed}/${c.total}</b><small>${rest}</small></div>
      <div class="pc-hero-copy"><h2>${X.meta.title}</h2><p>${role === 'trainer' ? 'Lucía Fernández · ' : ''}${tags()}</p><p>${state} <b class="num">${X.live.elapsed}</b> de actividad</p></div>
    </section>`;
    return `<div class="card ss-review-head">
      <div><h2>${X.meta.title}</h2><p class="ss-identity-tags">${role === 'trainer' ? 'Lucía Fernández ' : ''}${tags()}</p>${state}</div>
      <dl class="cg-factline"><div><dd>${c.completed} de ${c.total}</dd><dt>series</dt></div><div><dd>${X.live.elapsed}</dd><dt>de actividad</dt></div></dl>
    </div>`;
  }

  function review(role) {
    return `<div class="stack">
      ${reviewHead(role)}
      ${role === 'trainer' ? `<div class="split">
        <div class="card">
          <div class="section-head"><h2 class="card-title">${icon('users', 'icon-sm')} Resumen de la sesión</h2><span class="small muted">5 de 6 participaron</span></div>
          <div class="ss-people">
            ${X.participantsReview.map((p) => `<div class="ss-person"><span class="avatar">${p.initials}</span><div><b>${p.name}</b><small>${p.detail}</small></div>${pill(p.status)}</div>`).join('')}
          </div>
        </div>
        <aside class="stack">
          <div class="card">
            <div class="section-head"><h2 class="card-title">${icon('file', 'icon-sm')} Registros y asistencia</h2></div>
            <button class="btn btn-tonal btn-sm" data-noop>${icon('file', 'icon-sm')} Ver registros (5)</button>
            <div class="ss-btn-row" style="margin-top:8px"><button class="btn btn-quiet btn-sm" data-noop>${icon('qr', 'icon-sm')} Asistencia</button></div>
            <p class="ss-note" data-doc style="margin-top:8px">El feed se filtra por corredor; tocar un participante abre su registro, con el mismo editor.</p>
          </div>
        </aside>
      </div>` : ''}
      <div class="ss-review">
        <div class="ss-main">
          <div class="card">
            <div class="section-head"><h2 class="card-title">${icon('file', 'icon-sm')} Series de la sesión</h2><span class="small muted">Tocá una serie para editarla</span></div>
            ${reviewRows()}
            <p class="ss-note" data-doc style="margin-top:10px">${role === 'trainer' ? 'Modo revisión: la sesión ya se cerró (completa o interrumpida).' : 'Modo revisión con datos cargados. En modo manual el mismo listado arranca vacío.'}</p>
          </div>
          <details class="ss-bulk"><summary>Completar un ejercicio entero</summary>
            <div class="ss-fields">
              <div class="ss-field"><span class="ss-field-k">Tiempo total</span><span class="ss-input">mm:ss</span></div>
              <div class="ss-field"><span class="ss-field-k">Tiempo activo</span><span class="ss-input">mm:ss</span></div>
              <div class="ss-field"><span class="ss-field-k">Distancia (m)</span><span class="ss-input">metros</span></div>
            </div>
            <div class="ss-field"><span class="ss-field-k">Anotaciones</span><span class="ss-input">Mismo texto para las series elegidas…</span></div>
            <div class="ss-btn-row"><button class="btn btn-tonal btn-sm" data-noop>${icon('check', 'icon-sm')} Guardar ejercicio</button><button class="btn btn-quiet btn-sm" data-noop>${icon('close', 'icon-sm')} Cerrar</button></div>
          </details>
          <div class="stack" data-doc>
            ${notice('“Sincronizando el registro…” bloquea la pantalla al volver de una sesión que todavía está subiendo.', 'quiet')}
            ${notice('Al guardar la última serie de un ingreso manual, la sesión se completa sola (PATCH finished).', 'ok')}
            ${notice('En mobile, deslizar hacia abajo vuelve a pedir el registro (pull to refresh).', 'quiet')}
          </div>
        </div>
        <aside class="ss-side">
          ${X.editor()}
          <div class="card" data-doc>
            <div class="section-head"><h2 class="card-title">${icon('info', 'icon-sm')} Lo que se valida</h2></div>
            <div class="ss-rules">
              ${X.validations.map((v) => `<div class="ss-rule">${icon('check', 'icon-sm')}<div><b>${v.label}</b><small>${v.rule}</small></div></div>`).join('')}
            </div>
          </div>
          <div class="ss-panel" data-doc>
            <div class="ss-panel-head">${icon('alert', 'icon-sm')}<b>Salir sin guardar</b></div>
            <p>“Seguir editando” o “Salir sin guardar”. Aplica al botón de volver y al gesto del sistema.</p>
          </div>
          <div class="ss-panel" data-doc>
            <div class="ss-panel-head">${icon('map', 'icon-sm')}<b>Serie 3 · salteada</b></div>
            <p>“Esta serie fue salteada — no tiene valores para editar en esta versión.” Se puede cargar igual desde la fila.</p>
          </div>
        </aside>
      </div>
    </div>`;
  }

  S.base = Object.assign(S.base || {}, {
    session(ctx) {
      const view = ctx.view || 'prestart';
      if (view === 'live') return window.PACERON.live('base', ctx.role);
      const body = view === 'review' ? review(ctx.role) : prestart(ctx.role);
      return `<section class="page ss ss-base is-${view}">
        ${head(view, ctx.role)}
        ${bar(view, ctx.role)}
        ${body}
      </section>`;
    },
  });
})();
