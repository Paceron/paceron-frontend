// Sesión — dirección Pulso: el reloj como pieza central, el progreso alrededor
// y el registro como señal de lo hecho contra lo planificado.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('session', v);
  const X = window.SESSION;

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
    return `<div class="ss-bar"><div class="cal-seg" role="group" aria-label="Vista">${seg}</div><span class="ss-note"><span class="ss-dot" data-tone="live"></span>${note}</span></div>`;
  }

  function head(view, role) {
    const sub = view === 'live'
      ? `${X.meta.title} · ${X.meta.team} · ${X.meta.group} · sesión en curso`
      : view === 'review'
        ? `${X.meta.date} · ${X.meta.team} · ${X.meta.group} · registro`
        : `${X.meta.date} · ${X.meta.time} · ${X.meta.team} · ${X.meta.group}`;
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
             <a class="btn btn-ghost btn-sm" href="${window.PACERON.href('calendar', 'detail')}">${icon('calendar', 'icon-sm')} Calendario</a>`}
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
        <div class="u-hour"><small>${X.meta.dateShort}</small><strong>07:00</strong><span>${X.meta.time}</span></div>
        <div class="u-hero-copy">
          <span class="eyebrow">${X.meta.kind} · ${X.meta.group}</span>
          <h2>${X.meta.title}</h2>
          <p>${X.meta.team} · ${X.meta.place}</p>
          <div class="ss-chips">
            <span class="ss-chip">${icon('book', 'icon-sm')} ${X.plan.exercises} ejercicios</span>
            <span class="ss-chip">${icon('refresh', 'icon-sm')} ${X.plan.sets} series</span>
            <span class="ss-chip">${icon('clock', 'icon-sm')} ${X.plan.duration}</span>
          </div>
        </div>
        <div class="u-hero-action">
          ${role === 'trainer'
            ? `<span class="ss-badge" data-tone="accent">${icon('users', 'icon-sm')} ${X.participantsLive.length} corredores</span>
               <button class="btn btn-primary" data-noop>${icon('play', 'icon-sm')} Iniciar sesión</button><small>Ya abierta: Reanudar</small>`
            : `<span class="ss-badge" data-tone="accent">${icon('play', 'icon-sm')} Abierta por el entrenador</span>
               <button class="btn btn-primary" data-noop>${icon('play', 'icon-sm')} Empezar</button><small>En web: solo registro</small>`}
        </div>
      </div>
      ${stats([[`${X.plan.sets}`, 'Series en el plan'], [X.plan.duration, 'Duración prevista'], [role === 'trainer' ? `${X.participantsLive.length}` : X.meta.kind, role === 'trainer' ? 'Corredores' : 'Tipo']])}
      <div class="ss-toast" data-tone="amber">${icon('info', 'icon-sm')}<span>El registro en vivo es solo de la app nativa. En web queda el aviso y la revisión.</span></div>
      <div class="u-grid">
        <div>
          <div class="u-title"><h2>Estados del previo</h2><span class="ss-note">El pie cambia según el estado</span></div>
          <div class="ss-states">
            ${stateList.map(([label, when, foot, tone, ico], i) => `<div class="ss-state${i === 0 ? ' is-now' : ''}" data-tone="${tone}">
              <div class="ss-state-head">${icon(ico, 'icon-sm')}<b>${label}</b><span class="ss-dot" data-tone="${tone}"></span></div>
              <span class="when">${when}</span>
              <span class="foot">${foot}</span>
            </div>`).join('')}
          </div>
          <div class="u-title" style="margin-top:22px"><h2>Plan de la sesión</h2><span class="ss-note">${X.plan.exercises} ejercicios · ${X.plan.sets} series</span></div>
          ${X.exercises.map((ex) => `<div class="ss-ex">
            <div class="ss-ex-head"><b>${ex.name}</b><small>${ex.detail} · descanso ${ex.rest}</small></div>
            <div class="ss-dots">${ex.sets.map((s) => `<span class="ss-dot-num">${s.n}</span>`).join('')}</div>
            <p class="ss-note" style="margin-top:6px">Objetivo ${ex.sets.map((s) => s.plan).join(' · ')}${ex.sets.length > 1 ? ' · pausa 1:45' : ''}</p>
          </div>`).join('')}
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
          <div class="card">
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

  function mapPanel(role) {
    return `<div class="ss-map">
      <svg viewBox="0 0 320 188" role="img" aria-label="Mapa del recorrido y participantes">
        <g class="base" fill="none" stroke-width="1">
          <path d="M0 44h320M0 96h320M0 148h320M64 0v188M152 0v188M236 0v188" opacity=".5"/>
          <path d="M18 160c42-18 58-46 96-44s54 30 88 14 30-52 100-58" opacity=".7"/>
        </g>
        <path class="route" d="M42 136c34-8 44-40 78-44s48 26 82 16 28-42 58-46" fill="none" stroke-width="3" stroke-linecap="round"/>
        <circle cx="42" cy="136" r="6" fill="var(--primary)"/>
        <circle cx="42" cy="136" r="12" fill="none" stroke="var(--primary)" stroke-opacity=".3" stroke-width="2"/>
        <circle cx="128" cy="90" r="4.5" fill="var(--primary)" opacity=".8"/>
        <circle cx="210" cy="106" r="4.5" fill="var(--primary)" opacity=".6"/>
        <circle cx="262" cy="60" r="4" fill="var(--surface-3)"/>
      </svg>
      <div class="ss-map-head">
        <span class="ss-conn" data-tone="live"><span class="ss-dot" data-tone="live"></span> En vivo</span>
        <div class="ss-map-tools"><button class="icon-btn" data-noop aria-label="Pantalla completa">${icon('arrow', 'icon-sm')}</button></div>
      </div>
      <div class="ss-map-foot">
        <span class="ss-tag">${icon('pin', 'icon-sm')}${X.meta.place}</span>
        <span class="ss-tag">${role === 'trainer' ? '4 ubicaciones' : '412 m'}</span>
      </div>
    </div>`;
  }

  function timerCard() {
    return `<div class="ss-timer">
      <div class="ss-timer-top">
        <span class="ss-phase"><span class="ss-dot" data-tone="live"></span>En curso</span>
        <span class="ss-badge">Serie 3 de 4</span>
      </div>
      <div class="progress-ring" style="width:96px;height:96px;margin:10px auto 2px">
        ${window.PACERON.ring(60, 96, 8)}
        <div class="center"><b>60 %</b><small>Del bloque</small></div>
      </div>
      <span class="ex">${X.live.series.exercise}</span>
      <span class="ss-gps">${icon('pin', 'icon-sm')}${X.live.distance}</span>
      <div class="ss-timer-big">${X.live.clock}</div>
      <span class="ss-timer-lab">Tiempo de la serie · ${X.live.elapsed} de sesión</span>
      <div class="ss-slide" style="width:100%">
        <div class="ss-slide-btn" data-variant="pause"><span class="thumb">${icon('pause', 'icon-sm')}</span>Pausar<span class="chev">${icon('chevron', 'icon-sm')}</span></div>
        <div class="ss-slide-btn" data-variant="finish"><span class="thumb">${icon('flag', 'icon-sm')}</span>Finalizar<span class="chev">${icon('chevron', 'icon-sm')}</span></div>
      </div>
      <div class="ss-hold" style="width:100%">${icon('stop', 'icon-sm')} Mantené para cancelar<span class="track"><span></span></span></div>
    </div>`;
  }

  function overviewCard() {
    return `<div class="card">
      <div class="section-head"><h2 class="card-title">${X.meta.title}</h2><span class="small muted">${X.meta.date}</span></div>
      <div class="ss-chips">
        <span class="ss-chip" data-tone="ok">${X.live.counts.completed} completadas</span>
        <span class="ss-chip">${X.live.counts.skipped} salteadas</span>
        <span class="ss-chip">${X.live.counts.pending} pendientes</span>
      </div>
      <div class="stack" style="margin-top:12px">
        ${X.exercises.map((ex, i) => `<div class="ss-live-ex${i === 1 ? ' is-next' : ''}">
          <div class="ss-live-ex-head"><b>${ex.name}</b>${i === 1 ? icon('play', 'icon-sm') : icon('check', 'icon-sm')}</div>
          <div class="ss-dots">${ex.sets.map((s, k) => {
            const status = X.live.statusOrder[(i === 0 ? 0 : X.exercises[0].sets.length) + k];
            const tone = status === 'completed' ? 'ok' : status === 'running' ? 'live' : 'quiet';
            return `<span class="ss-dot-num" data-tone="${tone}">${s.n}</span>`;
          }).join('')}</div>
          <span class="ss-note">${i === 0 ? 'Resuelto' : 'En curso · el resto se habilita al resolver'}</span>
        </div>`).join('')}
      </div>
    </div>`;
  }

  function liveRunner() {
    return `<div class="stack">
      <div class="u-grid">
        <div>${timerCard()}</div>
        <aside class="u-side">
          <div class="card">
            <div class="section-head"><h2 class="card-title">${icon('activity', 'icon-sm')} Señal de la sesión</h2></div>
            <div class="ss-kv">
              <div><span class="k">Series</span><span class="v">${X.live.counts.completed} de ${X.plan.sets}</span></div>
              <div><span class="k">Distancia</span><span class="v">3.993 m en total</span></div>
              <div><span class="k">GPS</span><span class="v">Activo · 412 m</span></div>
              <div><span class="k">Conexión</span><span class="v">En vivo</span></div>
            </div>
          </div>
          <div class="card">
            <div class="section-head"><h2 class="card-title">${icon('refresh', 'icon-sm')} Cambios de estado</h2></div>
            <div class="ss-rules">
              <div class="ss-rule">${icon('play', 'icon-sm')}<div><b>Listo</b><small>Iniciar serie + Saltear. Cuenta regresiva de 3 s cancelable.</small></div></div>
              <div class="ss-rule">${icon('pause', 'icon-sm')}<div><b>Pausa</b><small>Saltear + Reanudar / Finalizar. Salir a la vista general también pausa.</small></div></div>
              <div class="ss-rule">${icon('alert', 'icon-sm')}<div><b>Sin señal GPS</b><small>La serie sigue sin distancia; no frena el registro.</small></div></div>
              <div class="ss-rule">${icon('activity', 'icon-sm')}<div><b>Sin conexión</b><small>“Guardando localmente”. El cierre muestra qué falló y permite reintentar.</small></div></div>
            </div>
          </div>
        </aside>
      </div>
      ${mapPanel('runner')}
      <div class="u-grid">
        <div>
          <div class="u-title"><h2>Series del bloque</h2><span class="ss-note">Tocar un ejercicio abre su pendiente</span></div>
          ${overviewCard()}
          <div class="ss-panels" style="margin-top:16px">
            <div class="ss-panel" data-kind="danger">
              <div class="ss-panel-head">${icon('alert', 'icon-sm')}<b>Cancelar la sesión</b><span class="ss-badge" data-tone="rose">Mantener</span></div>
              <p>Se sincronizan las series completadas o salteadas; la que está en curso se descarta.</p>
              <div class="ss-btn-row"><button class="ss-btn-ghost" data-noop>Seguir entrenando</button><button class="ss-btn-ghost is-danger" data-noop>Cancelar sesión</button></div>
            </div>
            <div class="ss-panel" data-kind="ok">
              <div class="ss-panel-head">${icon('check-circle', 'icon-sm')}<b>¡Sesión completada!</b></div>
              <p>3 completadas y 0 salteadas. Al cerrar la última serie se sube el registro solo.</p>
              <span class="ss-sync" data-tone="ok">${icon('check', 'icon-sm')} ${X.sync.ok}</span>
              <span class="ss-sync" data-tone="amber">${icon('alert', 'icon-sm')} ${X.sync.error} · Reintentar o salir igual</span>
            </div>
          </div>
        </div>
        <aside class="u-side">
          <div class="card">
            <div class="section-head"><h2 class="card-title">${icon('flag', 'icon-sm')} Después de la serie</h2></div>
            <p class="ss-note">Al finalizar cada serie se muestra el resumen: tiempo total, tiempo activo y distancia. “Siguiente” pasa a la próxima pendiente sin volver al listado.</p>
            <div class="ss-countdown" style="margin-top:8px"><b>3</b><small class="ss-note">Empezamos en · Cancelar inicio</small></div>
          </div>
          <div class="card">
            <div class="section-head"><h2 class="card-title">${icon('skip', 'icon-sm')} Saltear</h2></div>
            <p class="ss-note">“Saltar esta serie” o “Saltar todo el ejercicio”. La serie queda omitida y no se edita en vivo.</p>
          </div>
          <div class="card">
            <div class="section-head"><h2 class="card-title">${icon('users', 'icon-sm')} Si el entrenador cierra</h2></div>
            <p class="ss-note">La sesión se corta para todos: queda interrumpida con lo registrado y el resto sin registro. En presencial además hay Mensajes y atajo de asistencia por QR.</p>
          </div>
        </aside>
      </div>
    </div>`;
  }

  function liveTrainer() {
    return `<div class="stack">
      <div class="u-grid">
        <div class="card">
          <div class="section-head"><h2 class="card-title">${icon('activity', 'icon-sm')} Pulso del grupo</h2><span class="small muted">26:48 de sesión</span></div>
          <div class="ss-chips">
            <span class="ss-chip" data-tone="live">1 en curso</span>
            <span class="ss-chip" data-tone="ok">1 completó</span>
            <span class="ss-chip">1 pausado · 1 conectado</span>
            <span class="ss-chip">2 fuera</span>
          </div>
          <div class="stack" style="margin-top:12px">
            ${X.participantsLive.map((p) => `<div class="ss-person"><span class="avatar">${p.initials}</span><div><b>${p.name}</b><small>${p.activity}</small></div>${badge(p.status)}</div>`).join('')}
          </div>
        </div>
        <aside class="u-side">
          <div class="card">
            <div class="section-head"><h2 class="card-title">${icon('map', 'icon-sm')} Controles</h2></div>
            <div class="ss-ctrl">
              <button class="ss-ctrl-btn" data-noop>${icon('qr', 'icon-sm')} Asistencia</button>
              <button class="ss-ctrl-btn" data-noop>${icon('send', 'icon-sm')} Mensajes</button>
              <button class="ss-ctrl-btn" data-noop>${icon('users', 'icon-sm')} Participantes</button>
              <button class="ss-ctrl-btn" data-noop>${icon('file', 'icon-sm')} Registros</button>
            </div>
            <div class="ss-slide-btn is-wide" data-variant="finish" style="margin-top:8px"><span class="thumb">${icon('flag', 'icon-sm')}</span>Deslizá para finalizar<span class="chev">${icon('chevron', 'icon-sm')}</span></div>
          </div>
          <div class="ss-panel" data-kind="danger">
            <div class="ss-panel-head">${icon('alert', 'icon-sm')}<b>Finalizar con activos</b></div>
            <p>“Todavía hay 2 corredores que no completaron su sesión: Martín Gómez, Sofía Rodríguez.”</p>
            <div class="ss-btn-row"><button class="ss-btn-ghost" data-noop>Seguir</button><button class="ss-btn-ghost is-danger" data-noop>Finalizar igual</button></div>
          </div>
        </aside>
      </div>
      ${mapPanel('trainer')}
      <div class="u-grid">
        <div>
          <div class="u-title"><h2>Registros en vivo</h2><span class="ss-note">Filtrables por corredor</span></div>
          <div class="ss-rules">
            ${X.feed.map((f) => `<div class="ss-rule">${icon('check', 'icon-sm')}<div><b>${f.time} · ${f.athlete}</b><small>${f.text}</small></div></div>`).join('')}
          </div>
        </div>
        <aside class="u-side">
          <div class="card">
            <div class="section-head"><h2 class="card-title">${icon('send', 'icon-sm')} Mensajes</h2></div>
            <p class="ss-note">Hilo de la sesión, mensaje al grupo o respuesta directa. Los hilos se ocultan, no se borran.</p>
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
          <p>${X.meta.team} · ${X.meta.group} · ${X.meta.date}</p>
          <div class="ss-chips">
            <span class="ss-badge" data-tone="rose">${icon('alert', 'icon-sm')} Sesión interrumpida</span>
          </div>
        </div>
        <div class="u-hero-action">
          <a class="btn btn-primary" href="${window.PACERON.href('history', 'comparison')}">${icon('chart', 'icon-sm')} Comparar</a>
          <small>RPE y desvíos en la comparación · si se completó, el badge es verde</small>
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
          <p>El feed de la sesión se filtra por corredor; asistencia abre el modal de la sesión.</p>
          <div class="ss-kv"><div><span class="k">Participantes</span><span class="v">5 de 6</span></div><div><span class="k">Registros</span><span class="v">12 series</span></div><div><span class="k">Asistencia</span><span class="v">4 presentes</span></div></div>
          <div class="ss-athlete"><span class="avatar">LF</span><div><b>Lucía Fernández</b><small>3 de 5 series · edita como el dueño</small></div>${badge('interrupted')}</div>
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
                <div><b>Serie ${s.n}</b><small>${s.status === 'completed' ? `${s.total} · ${s.distance}` : s.status === 'skipped' ? 'Salteada — se puede completar' : 'Sin registro — se crea al guardar'}</small></div>
                ${badge(s.status)}
              </div>`).join('')}
            </div>
          </div>`;
          }).join('')}
          <div class="ss-bulk">
            <div class="ss-panel-head">${icon('copy', 'icon-sm')}<b>Tanda de series</b><span class="ss-badge">Mismos valores</span></div>
            <div class="ss-fields">
              <div class="ss-field"><span class="ss-field-k">Tiempo total</span><span class="ss-input">330 → 3:30</span></div>
              <div class="ss-field"><span class="ss-field-k">Tiempo activo</span><span class="ss-input">320 → 3:20</span></div>
              <div class="ss-field"><span class="ss-field-k">Distancia (m)</span><span class="ss-input is-error">4o0</span><span class="ss-field-error">Ingresá un número de metros.</span></div>
            </div>
            <div class="ss-btn-row"><button class="btn btn-primary btn-sm" data-noop>Guardar ejercicio</button><button class="btn btn-ghost btn-sm" data-noop>Cerrar</button></div>
          </div>
          <div class="stack" style="margin-top:14px">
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
              <div class="ss-field"><span class="ss-field-k">Duración</span><span class="ss-field-v">1:41</span><span class="ss-field-h">101.000 ms</span></div>
              <div class="ss-field"><span class="ss-field-k">Activo</span><span class="ss-field-v">1:39</span></div>
              <div class="ss-field"><span class="ss-field-k">Distancia</span><span class="ss-field-v">405 m</span></div>
              <div class="ss-field"><span class="ss-field-k">GPS</span><span class="ss-field-v">39 puntos</span></div>
            </div>
            <p class="ss-note" style="margin-top:8px">Anotaciones con dictado y lectura. Trayectoria de la serie y origen del registro.</p>
            <button class="btn btn-primary btn-sm" data-noop style="margin-top:8px">${icon('check', 'icon-sm')} Guardar serie</button>
          </div>
          <div class="card">
            <div class="section-head"><h2 class="card-title">${icon('check', 'icon-sm')} Validaciones</h2></div>
            <div class="ss-rules">
              ${X.validations.map((v) => `<div class="ss-rule">${icon('check', 'icon-sm')}<div><b>${v.label}</b><small>${v.rule}</small></div></div>`).join('')}
            </div>
          </div>
          <div class="ss-panel">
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
      const body = view === 'live' ? (ctx.role === 'trainer' ? liveTrainer() : liveRunner()) : view === 'review' ? review(ctx.role) : prestart(ctx.role);
      return `<section class="page ss ss-pulso">
        ${head(view, ctx.role)}
        ${bar(view, ctx.role)}
        ${body}
      </section>`;
    },
  });
})();
