// Sesión — dirección Pulso: el reloj como pieza central, el progreso alrededor
// y el registro como señal de lo hecho contra lo planificado.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('session', v);
  const X = window.SESSION;
  const teamFor = (role) => (window.PACERON.data[role] && window.PACERON.data[role].team.name) || X.meta.team;

  const st = (id) => X.status(id);
  const badge = (id) => `<span class="ss-badge" data-tone="${st(id).tone}">${icon(st(id).icon, 'icon-sm')}${st(id).label}</span>`;

  function bar(view, role) {
    const views = [{ id: 'prestart', label: 'Previo' }, { id: 'live', label: 'En vivo' }, { id: 'review', label: 'Revisión' }];
    const seg = views.map((v) => `<a href="${href(v.id)}" ${v.id === view ? 'aria-current="true"' : ''}>${v.label}</a>`).join('');
    const note = view === 'prestart'
      ? (role === 'trainer' ? 'Abrir y supervisar' : 'Esperar, correr, registrar')
      : view === 'live'
        ? (role === 'trainer' ? 'El pulso del grupo, en vivo' : 'Tu pulso, serie por serie')
        : 'Lo hecho contra lo planificado';
    return `<div class="ss-bar" data-doc><div class="cal-seg" role="group" aria-label="Vista">${seg}</div><span class="ss-note"><span class="ss-dot" data-tone="live"></span>${note}</span></div>`;
  }

  function head(view, role) {
    const sub = view === 'live'
      ? `${X.meta.title} · ${teamFor(role)} · ${X.meta.group} · sesión en curso`
      : view === 'review'
        ? `${X.meta.date} · ${teamFor(role)} · ${X.meta.group} · registro`
        : `${X.meta.date} · ${X.meta.time} · ${teamFor(role)} · ${X.meta.group}`;
    return `<div class="u-head">
      <div>
        <p class="stamp">Entrenamientos · ${view === 'review' ? 'registro' : view === 'live' ? 'en vivo' : 'previo'}</p>
        <h1>${view === 'review' ? 'Registro' : view === 'live' ? 'En vivo' : 'Sesión'}</h1>
        <p class="who">${sub}</p>
      </div>
      <div class="page-actions">
        ${view === 'review'
          ? `<a class="btn btn-ghost btn-sm" href="${window.PACERON.href('history', 'comparison')}">${icon('chart', 'icon-sm')} Comparación</a>`
          : `${role === 'trainer' ? `<button class="btn btn-ghost btn-sm" data-noop>${icon('qr', 'icon-sm')} Asistencia</button>` : ''}
             <a class="btn btn-ghost btn-sm" href="${window.PACERON.href('calendar', 'day')}">${icon('calendar', 'icon-sm')} Calendario</a>`}
      </div>
    </div>`;
  }

  function stats(items) {
    return `<div class="u-stats">${items.map(([v, k]) => `<div><div class="value">${v}</div><div class="label">${k}</div></div>`).join('')}</div>`;
  }

  function prestart(role) {
    const stateList = role === 'trainer'
      ? [
        ['Abrir', 'Todavía no abrió', 'Play abre la sesión para todos y pide GPS.', 'accent', 'play'],
        ['Reanudar', 'Volvió a entrar', 'La misma sesión sigue abierta, no se reinicia.', 'accent', 'refresh'],
        ['Supervisar', 'Sesión abierta', 'Mapa, participantes y registros en vivo.', 'live', 'map'],
        ['Cerrar', 'Con corredores activos', 'Se cierra para todos; el resto queda sin registro.', 'amber', 'flag'],
        ['Resumen', 'Después del cierre', 'Quién vino y cómo le fue, con acceso a cada registro.', 'ok', 'users'],
      ]
      : X.states.map((s) => [s.label, s.when, s.foot, s.tone, s.icon]);
    return `<div class="stack">
      <div class="u-hero">
        <div class="u-hour"><small>${X.meta.dateShort}</small><strong>${X.meta.time.split('–')[0]}</strong><span>a ${X.meta.time.split('–')[1]}</span></div>
        <div class="u-hero-copy">
          <span class="eyebrow">${X.meta.kind} · ${X.meta.group}</span>
          <h2>${X.meta.title}</h2>
          <p>${teamFor(role)} · ${X.meta.place}</p>
        </div>
        <div class="u-hero-action">
          ${role === 'trainer'
            ? `<span class="ss-badge" data-tone="accent">${icon('users', 'icon-sm')} ${X.participantsLive.length} corredores</span>
               <button class="btn btn-primary ss-app" data-noop>${icon('play', 'icon-sm')} Reanudar sesión</button>`
            : `<span class="ss-badge" data-tone="accent">${icon('play', 'icon-sm')} Abierta por el entrenador</span>
               <button class="btn btn-primary ss-app" data-noop>${icon('play', 'icon-sm')} Iniciar entrenamiento</button>`}
        </div>
      </div>
      ${stats([[`${X.plan.sets}`, 'Series en el plan'], [X.plan.duration, 'Duración prevista'], [role === 'trainer' ? `${X.participantsLive.length}` : X.meta.kind, role === 'trainer' ? 'Corredores' : 'Tipo']])}
      <div class="ss-toast ss-web">${icon('phone', 'icon-sm')}<span>La sesión se inicia desde la app, que usa el GPS del teléfono.</span></div>
      <div class="u-grid">
        <div>
          <div data-doc><div class="u-title"><h2>Estados del previo</h2><span class="ss-note">El pie cambia según el estado</span></div>
          <div class="ss-states">
            ${stateList.map(([label, when, foot, tone, ico], i) => `<div class="ss-state${i === 0 ? ' is-now' : ''}" data-tone="${tone}">
              <div class="ss-state-head">${icon(ico, 'icon-sm')}<b>${label}</b><span class="ss-dot" data-tone="${tone}"></span></div>
              <span class="when">${when}</span>
              <span class="foot">${foot}</span>
            </div>`).join('')}
          </div></div>
          <div class="u-title"><h2>Plan de la sesión</h2><span class="ss-note">${X.plan.exercises} ejercicios · ${X.plan.sets} series</span></div>
          ${X.exercises.map((ex) => {
            const plans = [...new Set(ex.sets.map((s) => s.plan))];
            const objective = plans.length === 1 ? `${plans[0]} por serie` : plans.join(' · ');
            return `<div class="ss-ex">
            <div class="ss-ex-head"><b>${ex.name}</b><small>${ex.detail} · descanso ${ex.rest}</small></div>
            <div class="ss-dots">${ex.sets.map((s) => `<span class="ss-dot-num">${s.n}</span>`).join('')}</div>
            <p class="ss-note" style="margin-top:6px">Objetivo ${objective}</p>
          </div>`;
          }).join('')}
        </div>
        <aside class="u-side">
          ${role === 'trainer'
            ? `<div class="card">
                 <div class="section-head"><h2 class="card-title">${icon('users', 'icon-sm')} Participantes</h2><span class="small muted">5 de 6 · Ver todos</span></div>
                 <div class="ss-people">
                   ${X.participantsLive.map((p) => `<div class="ss-person"><span class="avatar">${p.initials}</span><div><b>${p.name}</b><small>${p.activity}</small></div>${badge(p.status)}</div>`).join('')}
                 </div>
               </div>`
            : `<div class="card">
                 <div class="section-head"><h2 class="card-title">${icon('run', 'icon-sm')} Antes de salir</h2></div>
                 <div class="ss-kv">
                   <div><span class="k">GPS</span><span class="v">Pide permiso al tocar Play</span></div>
                   <div><span class="k">Sin permiso</span><span class="v">Corre sin distancia</span></div>
                   <div><span class="k">Sin red</span><span class="v">Se reintenta solo</span></div>
                   <div><span class="k">Asistencia</span><span class="v">QR solo en la app</span></div>
                 </div>
               </div>`}
          <div class="card" data-doc>
            <div class="section-head"><h2 class="card-title">${icon('info', 'icon-sm')} Acciones del pie</h2></div>
            <div class="ss-rules">
              <div class="ss-rule">${icon('play', 'icon-sm')}<div><b>Play</b><small>Circular; spinner mientras pide GPS.</small></div></div>
              <div class="ss-rule">${icon('clock', 'icon-sm')}<div><b>Sala de espera</b><small>Presencial sin abrir. Consulta cada 5 s y avisa cuando el entrenador abre.</small></div></div>
              <div class="ss-rule">${icon('lock', 'icon-sm')}<div><b>Cerrada</b><small>Sin ingreso: “El entrenador ya cerró esta sesión”.</small></div></div>
              <div class="ss-rule">${icon('file', 'icon-sm')}<div><b>Registro de Sesión</b><small>Con la sesión terminada, interrumpida o de una fecha pasada.</small></div></div>
            </div>
          </div>
        </aside>
      </div>
    </div>`;
  }

  function review(role) {
    return `<div class="stack">
      <div class="u-hero">
        <div class="u-hour"><small>${X.meta.dateShort}</small><strong>${X.counts().completed}/${X.plan.sets}</strong><span>series registradas</span></div>
        <div class="u-hero-copy">
          <span class="eyebrow">Registro · ${role === 'trainer' ? 'Lucía Fernández' : 'tu sesión'}</span>
          <h2>${X.meta.title}</h2>
          <p>${teamFor(role)} · ${X.meta.group} · ${X.meta.date}</p>
          <div class="ss-chips">
            <span class="ss-badge" data-tone="rose">${icon('alert', 'icon-sm')} Sesión interrumpida</span>
          </div>
        </div>
        <div class="u-hero-action">
          <a class="btn btn-primary" href="${window.PACERON.href('history', 'comparison')}">${icon('chart', 'icon-sm')} Comparar</a>
        </div>
      </div>
      ${stats([[`${X.counts().completed}`, 'Completadas'], [`${X.counts().skipped}`, 'Salteadas'], [`${X.counts().unregistered}`, 'Sin registro']])}
      ${role === 'trainer' ? `<div class="ss-panels">
        <div class="ss-panel">
          <div class="ss-panel-head">${icon('users', 'icon-sm')}<b>Resumen de la sesión</b><span class="ss-badge">5 de 6</span></div>
          <div class="ss-people">
            ${X.participantsReview.map((p) => `<div class="ss-person"><span class="avatar">${p.initials}</span><div><b>${p.name}</b><small>${p.detail}</small></div>${badge(p.status)}</div>`).join('')}
          </div>
        </div>
        <div class="ss-panel">
          <div class="ss-panel-head">${icon('file', 'icon-sm')}<b>Registros y asistencia</b></div>
          
          <div class="ss-kv"><div><span class="k">Participantes</span><span class="v">5 de 6</span></div><div><span class="k">Registros</span><span class="v">12 series</span></div><div><span class="k">Asistencia</span><span class="v">4 asistieron</span></div></div>
          <div class="ss-athlete"><span class="avatar">LF</span><div><b>Lucía Fernández</b><small>3 de 5 series</small></div>${badge('interrupted')}</div>
          <div class="ss-btn-row"><button class="ss-btn-ghost" data-noop>${icon('file', 'icon-sm')} Ver registros (5)</button><button class="ss-btn-ghost" data-noop>${icon('qr', 'icon-sm')} Asistencia</button></div>
        </div>
      </div>` : ''}
      <div class="u-grid">
        <div>
          <div class="u-title"><h2>Lo registrado</h2><span class="ss-note">Tocar una serie abre el detalle</span></div>
          ${X.exercises.map((ex) => {
            const editable = ex.sets.filter((s) => s.status === 'completed' || s.status === 'unregistered').length;
            return `<div class="ss-ex">
            <div class="ss-ex-head"><b>${ex.name}</b><small>${ex.detail}</small>${editable > 1 ? `<button class="ss-btn-ghost" data-noop>${icon('copy', 'icon-sm')} Guardar todo</button>` : ''}</div>
            <div class="ss-rows">
              ${ex.sets.map((s) => `<div class="ss-row" data-tone="${st(s.status).tone}">
                ${icon(st(s.status).icon, 'icon-sm')}
                <div><b>Serie ${s.n}</b><small>${s.status === 'completed' ? `${s.total} · ${s.distance}` : s.status === 'skipped' ? 'Salteada. Se puede completar' : 'Sin registro'}</small></div>
                ${badge(s.status)}
              </div>`).join('')}
            </div>
          </div>`;
          }).join('')}
          <details class="ss-bulk"><summary>Completar varias series a la vez</summary>
            <div class="ss-fields">
              <div class="ss-field"><span class="ss-field-k">Tiempo total</span><span class="ss-input">mm:ss</span></div>
              <div class="ss-field"><span class="ss-field-k">Tiempo activo</span><span class="ss-input">mm:ss</span></div>
              <div class="ss-field"><span class="ss-field-k">Distancia (m)</span><span class="ss-input">metros</span></div>
            </div>
            <div class="ss-btn-row"><button class="btn btn-primary btn-sm" data-noop>Guardar ejercicio</button><button class="btn btn-ghost btn-sm" data-noop>Cerrar</button></div>
          </details>
          <div class="stack" data-doc style="margin-top:14px">
            <div class="ss-toast" data-tone="ok">${icon('check-circle', 'icon-sm')}<span>Al guardar la última serie de un ingreso manual, la sesión se completa sola (finished).</span></div>
            <div class="ss-toast">${icon('refresh', 'icon-sm')}<span>“Sincronizando el registro…” aparece al volver mientras el cierre todavía sube. En mobile, deslizar hacia abajo refresca.</span></div>
          </div>
        </div>
        <aside class="u-side">
          <div class="card">
            <div class="section-head"><h2 class="card-title">Serie 2 · 400 m</h2>${badge('completed')}</div>
            <div class="ss-fields">
              <div class="ss-field"><span class="ss-field-k">Inicio</span><span class="ss-field-v">07:27</span></div>
              <div class="ss-field"><span class="ss-field-k">Fin</span><span class="ss-field-v">07:29</span></div>
              <div class="ss-field"><span class="ss-field-k">Duración</span><span class="ss-field-v">1:41</span></div>
              <div class="ss-field"><span class="ss-field-k">Activo</span><span class="ss-field-v">1:39</span></div>
              <div class="ss-field"><span class="ss-field-k">Distancia</span><span class="ss-field-v">405 m</span></div>
              <div class="ss-field"><span class="ss-field-k">GPS</span><span class="ss-field-v">39 puntos</span></div>
            </div>
            <p class="ss-note" data-doc style="margin-top:8px">Anotaciones con dictado y lectura. Trayectoria de la serie y origen del registro.</p>
            <button class="btn btn-primary btn-sm" data-noop style="margin-top:8px">${icon('check', 'icon-sm')} Guardar serie</button>
          </div>
          <div class="card" data-doc>
            <div class="section-head"><h2 class="card-title">${icon('check', 'icon-sm')} Validaciones</h2></div>
            <div class="ss-rules">
              ${X.validations.map((v) => `<div class="ss-rule">${icon('check', 'icon-sm')}<div><b>${v.label}</b><small>${v.rule}</small></div></div>`).join('')}
            </div>
          </div>
          <div class="ss-panel" data-doc>
            <div class="ss-panel-head">${icon('alert', 'icon-sm')}<b>Salir sin guardar</b></div>
            <p>“Seguir editando” o “Salir sin guardar”. Cubre el botón de volver y el gesto del sistema.</p>
          </div>
        </aside>
      </div>
    </div>`;
  }

  S.pulso = Object.assign(S.pulso || {}, {
    session(ctx) {
      const view = ctx.view || 'prestart';
      if (view === 'live') return window.PACERON.live('pulso', ctx.role);
      const body = view === 'review' ? review(ctx.role) : prestart(ctx.role);
      return `<section class="page ss ss-pulso">
        ${head(view, ctx.role)}
        ${bar(view, ctx.role)}
        ${body}
      </section>`;
    },
  });
})();
