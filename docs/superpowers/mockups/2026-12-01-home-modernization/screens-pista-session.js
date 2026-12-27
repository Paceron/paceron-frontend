// Sesión — dirección Pista: el tiempo manda. Bloque lima con la hora, hechos
// en tira, estados como carriles y el registro como lista de control.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('session', v);
  const X = window.SESSION;
  const teamFor = (role) => (window.PACERON.data[role] && window.PACERON.data[role].team.name) || X.meta.team;

  const st = (id) => X.status(id);
  const tag = (id) => `<span class="ss-badge" data-tone="${st(id).tone}">${st(id).label}</span>`;

  function bar(view, role) {
    const views = [{ id: 'prestart', label: 'Previo' }, { id: 'live', label: 'En vivo' }, { id: 'review', label: 'Revisión' }];
    const seg = views.map((v) => `<a href="${href(v.id)}" ${v.id === view ? 'aria-current="true"' : ''}>${v.label}</a>`).join('');
    const note = view === 'live'
      ? (role === 'trainer' ? 'Supervisión · marcador y panel' : 'Registro local · reloj y GPS')
      : view === 'review'
        ? 'Serie por serie · plan contra realidad'
        : (role === 'trainer' ? 'Abrir · supervisar · cerrar' : 'Esperar · correr · registrar');
    return `<div class="ss-bar" data-doc><div class="cal-seg" role="group" aria-label="Vista">${seg}</div><span class="ss-note"><span class="ss-dot" data-tone="live"></span>${note}</span></div>`;
  }

  function head(view, role, sub) {
    return `<div class="p-head">
      <div>
        <p class="stamp">Entrenamientos › Sesión${view === 'review' ? ' › Registro' : view === 'live' ? ' › En vivo' : ''}</p>
        <h1>${view === 'review' ? 'Registro' : view === 'live' ? 'En vivo' : 'Sesión'}</h1>
        <p class="who">${sub}</p>
      </div>
      <div class="page-actions">
        ${view === 'review'
          ? `<a class="btn btn-ghost btn-sm" href="${window.PACERON.href('history', 'comparison')}">${icon('chart', 'icon-sm')} Comparación</a>`
          : `${role === 'trainer' ? `<button class="btn btn-ghost btn-sm" data-noop>${icon('qr', 'icon-sm')} Asistencia</button>` : ''}
             <a class="btn btn-ghost btn-sm" href="${window.PACERON.href('calendar', 'day')}">${icon('calendar', 'icon-sm')} Día</a>`}
      </div>
    </div>`;
  }

  function heroClock(value, top, meta) {
    return `<div class="p-time">
      <div class="p-lane-top"><span>${top}</span><span>${X.meta.kind}</span></div>
      <strong>${value}</strong>
      <div class="meta">${meta}</div>
    </div>`;
  }

  function heroCopy(kicker, chips, withFacts = true) {
    return `<div class="p-copy">
      <span class="kicker">${kicker}</span>
      <h2>${X.meta.title}</h2>
      <span class="place">${icon('pin', 'icon-sm')} ${X.meta.place}</span>
      <div class="p-chips">${chips.map((c) => `<span class="p-chip">${c}</span>`).join('')}</div>
      ${withFacts ? `<div class="p-facts">
        <div><span>Ejercicios</span><b>${X.plan.exercises}</b></div>
        <div><span>Series</span><b>${X.plan.sets}</b></div>
        <div><span>Plan</span><b>${X.plan.duration}</b></div>
        <div><span>Descanso</span><b>${X.plan.rest}</b></div>
      </div>` : ''}
    </div>`;
  }

  function heroAction(badge, actions, note) {
    return `<div class="p-action">${badge}${actions}${note ? `<small>${note}</small>` : ''}</div>`;
  }

  function prestart(role) {
    const badge = role === 'trainer'
      ? `<span class="ss-badge" data-tone="accent">${icon('users', 'icon-sm')} ${X.participantsLive.length} corredores</span>`
      : `<span class="ss-badge" data-tone="accent">${icon('play', 'icon-sm')} Abierta por el entrenador</span>`;
    const actions = `<button class="btn btn-primary ss-app" data-noop>${icon('play', 'icon-sm')} ${role === 'trainer' ? 'Reanudar' : 'Iniciar entrenamiento'}</button>`;
    const note = '';
    const strip = [
      [String(X.plan.exercises), 'Ejercicios'],
      [String(X.plan.sets), 'Series'],
      [X.plan.duration, 'Duración plan'],
      [role === 'trainer' ? String(X.participantsLive.length) : X.meta.kind, role === 'trainer' ? 'Corredores' : 'Tipo'],
    ];
    const states = role === 'trainer'
      ? [
        ['01', 'Abrir', 'Todavía no abrió', 'El Play abre la sesión para todos. Pide GPS.', 'Play'],
        ['02', 'Reanudar', 'Volvió a entrar', 'Misma sesión: no reinicia series.', 'Reanudar'],
        ['03', 'Supervisar', 'Sesión abierta', 'Mapa, participantes, registros, mensajes.', 'Deslizá para finalizar'],
        ['04', 'Cerrar', 'Con corredores activos', 'Se cierra para todos; el resto queda sin registro.', 'Finalizar igual'],
        ['05', 'Resumen', 'Después del cierre', 'Quién vino y cómo le fue. De ahí, a cada registro.', 'Ver registros'],
      ]
      : X.states.map((s, i) => [String(i + 1).padStart(2, '0'), s.label, s.when, s.foot, s.action]);
    return `<div class="stack">
      <div class="p-hero">
        ${heroClock('07:00', `${X.meta.dateShort}`, `${X.meta.time} · inicio`)}
        ${heroCopy(X.meta.kind + ' · ' + X.meta.group, [`<b>${teamFor(role)}</b>`, role === 'trainer' ? 'Asistencia por QR' : 'Asistencia en la app', role === 'trainer' ? 'Comparte ubicación' : 'Tu registro'], false)}
        ${heroAction(badge, actions, note)}
      </div>
      <div class="p-strip">${strip.map(([v, k]) => `<div><b>${v}</b><span>${k}</span></div>`).join('')}</div>
      <div class="ss-panel ss-web">
        <div class="ss-panel-head">${icon('phone', 'icon-sm')}<b>Se inicia desde la app</b></div>
        <p>El registro en vivo necesita el GPS del teléfono. Desde acá podés ver el plan.</p>
      </div>
      <div class="p-grid">
        <div>
          <div data-doc><div class="p-panel-head"><h2>Carriles de estado</h2><span class="ss-note">Lo que puede encontrar al entrar</span></div>
          <div class="ss-lanes">
            ${states.map(([n, label, when, foot, act], i) => `<div class="ss-lane${i === 0 ? ' is-now' : ''}">
              <span class="n">${n}</span>
              <div><b>${label}</b><small>${when}</small></div>
              <div class="ss-lane-copy">${foot}</div>
              <span class="act">${act}</span>
            </div>`).join('')}
          </div></div>
          <div>
            <div class="p-panel-head"><h2>Plan de la sesión</h2><span class="ss-note">${X.plan.exercises} ejercicios · ${X.plan.sets} series</span></div>
            ${X.exercises.map((ex) => `<div class="ss-ex">
              <div class="ss-ex-head"><b>${ex.name}</b><small>${ex.detail} · descanso ${ex.rest}</small></div>
              <div class="ss-sets">${ex.sets.map((s) => `<div class="ss-plan-row">
                <span class="ss-set-n">${s.n}</span>
                <span class="ss-set-plan">Objetivo <b>${s.plan}</b></span>
                <span class="rest">Descanso ${ex.rest}</span>
              </div>`).join('')}</div>
            </div>`).join('')}
          </div>
        </div>
        <aside class="p-side">
          <div class="p-block">
            <span class="label">${role === 'trainer' ? 'Corredores' : 'Antes de salir'}</span>
            ${role === 'trainer'
              ? `<div class="ss-people" style="margin-top:10px">
                   ${X.participantsLive.map((p) => `<div class="ss-person">
                     <span class="avatar">${p.initials}</span>
                     <div><b>${p.name}</b><small>${p.activity}</small></div>
                     ${tag(p.status)}
                   </div>`).join('')}
                 </div>`
              : `<div class="ss-kv">
                   <div><span class="k">Plan</span><span class="v">20 min + 4 × 400 m</span></div>
                   <div><span class="k">GPS</span><span class="v">Pide permiso al tocar Play</span></div>
                   <div><span class="k">Sin GPS</span><span class="v">Corre igual, sin distancia</span></div>
                   <div><span class="k">Sin red</span><span class="v">El sync reintenta</span></div>
                 </div>`}
          </div>
          <div class="p-block" data-doc>
            <span class="label">Pie del previo</span>
            <div class="ss-rules" style="margin-top:8px">
              <div class="ss-rule">${icon('play', 'icon-sm')}<div><b>Play</b><small>Botón circular; spinner mientras pide GPS.</small></div></div>
              <div class="ss-rule">${icon('clock', 'icon-sm')}<div><b>Sala de espera</b><small>Presencial sin abrir: “esperando que el entrenador inicie la sesión”. Consulta cada 5 s y avisa con un toast cuando abre.</small></div></div>
              <div class="ss-rule">${icon('lock', 'icon-sm')}<div><b>Cerrada</b><small>El entrenador cerró antes de que arranques: no hay ingreso ni registro.</small></div></div>
              <div class="ss-rule">${icon('file', 'icon-sm')}<div><b>Registro de Sesión</b><small>Con la sesión terminada o interrumpida, o de una fecha pasada.</small></div></div>
            </div>
          </div>
          <div class="p-block" data-doc>
            <span class="label">Asistencia</span>
            <p class="note">El QR de la sesión se registra desde el escáner de la app (solo nativo y presencial). El entrenador lo abre como modal desde acá o desde la sesión en vivo.</p>
          </div>
        </aside>
      </div>
    </div>`;
  }

  function review(role) {
    return `<div class="stack">
      <div class="p-hero">
        ${heroClock(`${X.counts().completed}/${X.plan.sets}`, `${X.meta.dateShort}`, 'series registradas')}
        ${heroCopy(`Registro · ${role === 'trainer' ? 'Lucía Fernández' : 'tu sesión'}`, [`<b>${teamFor(role)}</b>`, X.meta.group, `${X.counts().skipped} salteada`, `${X.counts().unregistered} sin registro`])}
        ${heroAction(`<span class="ss-badge" data-tone="rose">${icon('alert', 'icon-sm')} Sesión interrumpida</span>`, `<a class="btn btn-primary" href="${window.PACERON.href('history', 'comparison')}">${icon('chart', 'icon-sm')} Comparar</a>`, '')}
      </div>
      <div class="p-strip">
        <div><b>${X.counts().completed}</b><span>Completadas</span></div>
        <div><b>${X.counts().skipped}</b><span>Salteadas</span></div>
        <div><b>${X.counts().unregistered}</b><span>Sin registro</span></div>
        <div><b>26:48</b><span>Duración real</span></div>
      </div>
      ${role === 'trainer' ? `<div class="ss-panels is-review">
        <div class="ss-panel">
          <div class="ss-panel-head">${icon('users', 'icon-sm')}<b>Resumen de la sesión</b><span class="ss-badge">5 de 6</span></div>
          <div class="ss-people">
            ${X.participantsReview.map((p) => `<div class="ss-person"><span class="avatar">${p.initials}</span><div><b>${p.name}</b><small>${p.detail}</small></div>${tag(p.status)}</div>`).join('')}
          </div>
        </div>
        <div class="ss-panel">
          <div class="ss-panel-head">${icon('file', 'icon-sm')}<b>Registros y asistencia</b></div>
          
          <div class="ss-kv"><div><span class="k">Participantes</span><span class="v">5 de 6</span></div><div><span class="k">Registros</span><span class="v">12 series</span></div><div><span class="k">Asistencia</span><span class="v">4 asistieron</span></div></div>
          <div class="ss-athlete"><span class="avatar">LF</span><div><b>Lucía Fernández</b><small>3 de 5 series</small></div>${tag('interrupted')}</div>
          <div class="ss-btn-row"><button class="ss-btn-ghost" data-noop>${icon('file', 'icon-sm')} Ver registros (5)</button><button class="ss-btn-ghost" data-noop>${icon('qr', 'icon-sm')} Asistencia</button></div>
        </div>
      </div>` : ''}
      <div class="p-grid">
        <div>
          <div class="p-panel-head"><h2>Lista de control</h2><span class="ss-note">Tocar una serie abre el detalle</span></div>
          ${X.exercises.map((ex) => {
            const editable = ex.sets.filter((s) => s.status === 'completed' || s.status === 'unregistered').length;
            return `<div class="ss-ex">
            <div class="ss-ex-head"><b>${ex.name}</b><small>${ex.detail}</small>${editable > 1 ? `<button class="ss-btn-ghost" data-noop>${icon('copy', 'icon-sm')} Guardar todo</button>` : ''}</div>
            <div class="ss-rows">
              ${ex.sets.map((s) => `<div class="ss-row" data-tone="${st(s.status).tone}">
                ${icon(st(s.status).icon, 'icon-sm')}
                <div><b>Serie ${s.n} · ${s.plan}</b><small>${s.status === 'completed' ? `${s.total} · ${s.distance} · ${s.start.slice(11)}–${s.end.slice(11)}` : s.status === 'skipped' ? 'Salteada. Se puede cargar igual' : 'Sin registro'}</small></div>
                ${tag(s.status)}
              </div>`).join('')}
            </div>
          </div>`;
          }).join('')}
          <details class="ss-bulk"><summary>Completar las pendientes de 400 m</summary>
            <div class="ss-fields">
              <div class="ss-field"><span class="ss-field-k">Tiempo total</span><span class="ss-input">mm:ss</span></div>
              <div class="ss-field"><span class="ss-field-k">Tiempo activo</span><span class="ss-input">mm:ss</span></div>
              <div class="ss-field"><span class="ss-field-k">Distancia (m)</span><span class="ss-input">metros</span></div>
            </div>
            <div class="ss-btn-row"><button class="btn btn-primary btn-sm" data-noop>Guardar ejercicio</button><button class="btn btn-ghost btn-sm" data-noop>Cerrar</button></div>
          </details>
          <p class="ss-note" data-doc style="margin-top:14px">Modo revisión con datos; en modo manual el mismo listado arranca en “Sin registro”. Al completar todas, la sesión pasa a finished sola.</p>
        </div>
        <aside class="p-side">
          <div class="p-block">
            <span class="label">Serie 2 · detalle</span>
            <div class="ss-fields" style="margin-top:8px">
              <div class="ss-field"><span class="ss-field-k">Inicio</span><span class="ss-field-v">01/12 07:27</span></div>
              <div class="ss-field"><span class="ss-field-k">Fin</span><span class="ss-field-v">01/12 07:29</span></div>
              <div class="ss-field"><span class="ss-field-k">Duración</span><span class="ss-field-v">1:41</span></div>
              <div class="ss-field"><span class="ss-field-k">Activo</span><span class="ss-field-v">1:39</span></div>
              <div class="ss-field"><span class="ss-field-k">Distancia</span><span class="ss-field-v">405 m</span></div>
              <div class="ss-field"><span class="ss-field-k">GPS</span><span class="ss-field-v">39 puntos</span></div>
            </div>
            <p class="note" data-doc>Anotaciones con dictado y lectura en voz alta. Trayectoria de la serie y origen del registro (corredor o entrenador).</p>
            <div class="ss-btn-row" style="margin-top:8px"><button class="btn btn-primary btn-sm" data-noop>${icon('check', 'icon-sm')} Guardar serie</button></div>
          </div>
          <div class="p-block" data-doc>
            <span class="label">Validaciones</span>
            <div class="ss-rules" style="margin-top:8px">
              ${X.validations.map((v) => `<div class="ss-rule">${icon('check', 'icon-sm')}<div><b>${v.label}</b><small>${v.rule}</small></div></div>`).join('')}
            </div>
          </div>
          <div class="p-block" data-doc>
            <span class="label">Estados de guardado</span>
            <p class="note">“Sincronizando el registro…” bloquea al volver de una sesión que todavía sube. Salir con cambios pide confirmación; en mobile, deslizar hacia abajo refresca el registro.</p>
          </div>
        </aside>
      </div>
    </div>`;
  }

  S.pista = Object.assign(S.pista || {}, {
    session(ctx) {
      const view = ctx.view || 'prestart';
      if (view === 'live') return window.PACERON.live('pista', ctx.role);
      const sub = view === 'review'
          ? `${X.meta.title} · ${X.meta.date} · ${teamFor(ctx.role)} · ${X.meta.group}`
          : `${X.meta.title} · ${X.meta.date} · ${X.meta.time} · ${teamFor(ctx.role)}`;
      const body = view === 'review' ? review(ctx.role) : prestart(ctx.role);
      return `<section class="page ss ss-pista">
        ${head(view, ctx.role, sub)}
        ${bar(view, ctx.role)}
        ${body}
      </section>`;
    },
  });
})();
