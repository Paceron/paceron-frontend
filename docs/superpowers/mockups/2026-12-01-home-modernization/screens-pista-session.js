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
    return `<div class="ss-bar"><div class="cal-seg" role="group" aria-label="Vista">${seg}</div><span class="ss-note"><span class="ss-dot" data-tone="live"></span>${note}</span></div>`;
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
    const actions = role === 'trainer'
      ? `<button class="btn btn-primary" data-noop>${icon('play', 'icon-sm')} Iniciar sesión</button>`
      : `<button class="btn btn-primary" data-noop>${icon('play', 'icon-sm')} Empezar</button>`;
    const note = role === 'trainer' ? 'Ya abierta: Reanudar' : 'En web: solo registro';
    const strip = [
      [String(X.plan.exercises), 'Ejercicios'],
      [String(X.plan.sets), 'Series'],
      [X.plan.duration, 'Duración plan'],
      [role === 'trainer' ? String(X.participantsLive.length) : X.meta.kind, role === 'trainer' ? 'Anotados' : 'Tipo'],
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
      <div class="ss-panel" data-kind="amber">
        <div class="ss-panel-head">${icon('info', 'icon-sm')}<b>En web no hay registro en vivo</b></div>
        <p>“El inicio y registro del entrenamiento solo está disponible en la app nativa.” Queda el previo informativo y la revisión.</p>
      </div>
      <div class="p-grid">
        <div>
          <div class="p-panel-head"><h2>Carriles de estado</h2><span class="ss-note">Lo que puede encontrar al entrar</span></div>
          <div class="ss-lanes">
            ${states.map(([n, label, when, foot, act], i) => `<div class="ss-lane${i === 0 ? ' is-now' : ''}">
              <span class="n">${n}</span>
              <div><b>${label}</b><small>${when}</small></div>
              <div class="ss-lane-copy">${foot}</div>
              <span class="act">${act}</span>
            </div>`).join('')}
          </div>
          <div style="margin-top:26px">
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
            <span class="label">${role === 'trainer' ? 'Supervisión' : 'Tu lugar'}</span>
            ${role === 'trainer'
              ? `<p class="note">Se muestran 5 participantes; “Ver todos (6)” despliega la búsqueda. Carga y error tienen su propia línea.</p>
                 <div class="ss-people" style="margin-top:10px">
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
          <div class="p-block">
            <span class="label">Pie del previo</span>
            <div class="ss-rules" style="margin-top:8px">
              <div class="ss-rule">${icon('play', 'icon-sm')}<div><b>Play</b><small>Botón circular; spinner mientras pide GPS.</small></div></div>
              <div class="ss-rule">${icon('clock', 'icon-sm')}<div><b>Sala de espera</b><small>Presencial sin abrir: “esperando que el entrenador inicie la sesión”. Consulta cada 5 s y avisa con un toast cuando abre.</small></div></div>
              <div class="ss-rule">${icon('lock', 'icon-sm')}<div><b>Cerrada</b><small>El entrenador cerró antes de que arranques: no hay ingreso ni registro.</small></div></div>
              <div class="ss-rule">${icon('file', 'icon-sm')}<div><b>Registro de Sesión</b><small>Con la sesión terminada o interrumpida, o de una fecha pasada.</small></div></div>
            </div>
          </div>
          <div class="p-block">
            <span class="label">Asistencia</span>
            <p class="note">El QR de la sesión se registra desde el escáner de la app (solo nativo y presencial). El entrenador lo abre como modal desde acá o desde la sesión en vivo.</p>
          </div>
        </aside>
      </div>
    </div>`;
  }

  function mapPanel(role) {
    return `<div class="ss-map">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Mapa del recorrido y participantes">
        <g class="base" fill="none" stroke-width="1">
          <path d="M0 26h100M0 52h100M0 78h100M18 0v100M42 0v100M66 0v100M88 0v100" vector-effect="non-scaling-stroke"/>
          <path d="M4 88c12-9 17-24 29-23s16 16 27 8 9-27 36-30" vector-effect="non-scaling-stroke" opacity=".7"/>
        </g>
        <path class="route" d="M12 78c10-3 13-22 23-24s15 15 26 9 9-24 19-26" fill="none" stroke-width="3" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
      </svg>
      <span class="ss-pin" style="left:12%;top:78%"></span>
      <span class="ss-pin" style="left:35%;top:54%"></span>
      <span class="ss-pin" style="left:61%;top:63%"></span>
      <span class="ss-pin" data-tone="quiet" style="left:80%;top:37%"></span>
      <div class="ss-map-head">
        <span class="ss-conn" data-tone="live"><span class="ss-dot" data-tone="live"></span> En vivo · 4 puntos</span>
        <div class="ss-map-tools"><button class="icon-btn" data-noop aria-label="Pantalla completa">${icon('arrow', 'icon-sm')}</button></div>
      </div>
      <div class="ss-map-foot">
        <span class="ss-tag">${icon('pin', 'icon-sm')}${X.meta.place}</span>
        <span class="ss-tag">${role === 'trainer' ? 'Reencuadrar / ver todos' : '412 m · serie 3'}</span>
      </div>
    </div>`;
  }

  function liveRunner() {
    const statuses = X.live.statusOrder;
    const counts = X.live.counts;
    return `<div class="stack">
      <div class="p-hero">
        ${heroClock(X.live.clock, 'Serie en curso', '400 m fuertes · serie 3/4')}
        ${heroCopy('En curso · 26:48 de sesión', [`<b>${X.live.distance}</b> GPS`, `${counts.completed} de ${X.plan.sets} series`, 'Cronómetro local'])}
        ${heroAction(`<span class="ss-badge" data-tone="live">${icon('activity', 'icon-sm')} En vivo</span><span class="ss-badge">${icon('pin', 'icon-sm')} ${X.live.distance}</span>`, '', 'Controles de la serie, abajo a la derecha')}
      </div>
      ${mapPanel('runner')}
      <div class="p-grid">
        <div>
          <div class="p-panel-head"><h2>Series del bloque</h2><span class="ss-note">${X.meta.date} · ${X.meta.time}</span></div>
          <div class="ss-chips">
            <span class="ss-chip" data-tone="ok">${counts.completed} completadas</span>
            <span class="ss-chip">${counts.skipped} salteadas</span>
            <span class="ss-chip">${counts.pending} pendientes</span>
          </div>
          <div class="stack" style="margin-top:14px">
            ${X.exercises.map((ex, exIndex) => {
              const offset = exIndex === 0 ? 0 : X.exercises[0].sets.length;
              return `<div class="ss-live-ex${exIndex === 1 ? ' is-next' : ''}">
                <div class="ss-live-ex-head"><b>${ex.name}</b>${exIndex === 1 ? icon('play', 'icon-sm') : icon('check', 'icon-sm')}</div>
                <div class="ss-dots">${ex.sets.map((s, i) => {
                  const status = statuses[offset + i];
                  const tone = status === 'completed' ? 'ok' : status === 'running' ? 'live' : 'quiet';
                  return `<span class="ss-dot-num" data-tone="${tone}">${s.n}</span>`;
                }).join('')}</div>
                <small class="ss-note">${exIndex === 0 ? 'Resuelto' : `Serie ${X.live.series.n} en curso · resto bloqueado hasta resolverla`}</small>
              </div>`;
            }).join('')}
          </div>
          <div class="ss-panels" style="margin-top:16px">
            <div class="ss-panel" data-kind="danger">
              <div class="ss-panel-head">${icon('alert', 'icon-sm')}<b>Cancelar sesión</b><span class="ss-badge" data-tone="rose">3 s</span></div>
              <p>Las series completadas o salteadas se sincronizan; la serie en curso se descarta. No se puede deshacer.</p>
              <div class="ss-btn-row"><button class="ss-btn-ghost" data-noop>Seguir entrenando</button><button class="ss-btn-ghost is-danger" data-noop>Cancelar sesión</button></div>
            </div>
            <div class="ss-panel" data-kind="ok">
              <div class="ss-panel-head">${icon('check-circle', 'icon-sm')}<b>Cierre</b><span class="ss-badge" data-tone="ok">3 registradas</span></div>
              <p>“¡Sesión completada!” 3 series completadas y 0 salteadas. Sin error: “Ver comparación”. Con error: “Reintentar” o “Salir igualmente”.</p>
              <span class="ss-sync" data-tone="amber">${icon('alert', 'icon-sm')} ${X.sync.error} · queda en el dispositivo</span>
            </div>
          </div>
        </div>
        <aside class="p-side">
          <div class="p-block">
            <span class="label">Control de la serie</span>
            <div class="ss-slide" style="margin-top:10px">
              <div class="ss-slide-btn" data-variant="pause"><span class="thumb">${icon('pause', 'icon-sm')}</span>Pausar<span class="chev">${icon('chevron', 'icon-sm')}</span></div>
              <div class="ss-slide-btn" data-variant="finish"><span class="thumb">${icon('flag', 'icon-sm')}</span>Finalizar<span class="chev">${icon('chevron', 'icon-sm')}</span></div>
            </div>
            <div class="ss-hold" style="margin-top:10px">${icon('stop', 'icon-sm')} Mantené para cancelar<span class="track"><span></span></span></div>
            <p class="note" style="margin-top:8px">Listo: “Iniciar serie” + Saltear. Pausa: Saltear + Reanudar / Finalizar. En curso: Pausar / Finalizar.</p>
          </div>
          <div class="p-block">
            <span class="label">Cuenta regresiva</span>
            <div class="ss-countdown"><b>3</b><small class="ss-note">Empezamos en · Cancelar inicio</small></div>
            <p class="note">Al terminar una serie: Tiempo total, Tiempo activo y Distancia (si hay GPS), con “Siguiente”.</p>
          </div>
          <div class="p-block">
            <span class="label">Saltear</span>
            <p class="note">“Saltar esta serie” o “Saltar todo el ejercicio”. La serie salteada queda como omitida y no se puede editar en vivo.</p>
          </div>
          <div class="p-block">
            <span class="label">Conexión</span>
            <div class="ss-kv"><div><span class="k">En vivo</span><span class="v">Online</span></div><div><span class="k">Reconectando</span><span class="v">Amarillo</span></div><div><span class="k">Sin conexión</span><span class="v">Local</span></div></div>
            <p class="note">Si el entrenador finaliza para todos, la serie se corta y la sesión queda interrumpida. En presencial, la vista general suma Mensajes y el atajo de asistencia por QR.</p>
          </div>
        </aside>
      </div>
    </div>`;
  }

  function liveTrainer() {
    return `<div class="stack">
      <div class="p-hero">
        ${heroClock('26:48', 'Sesión abierta', `${X.meta.title} · ${X.meta.time}`)}
        ${heroCopy('En vivo · 07:00', [`<b>4 de 6</b> activos`, 'Registros en vivo', 'Mensajes'])}
        ${heroAction(`<span class="ss-badge" data-tone="live">${icon('activity', 'icon-sm')} En vivo</span><span class="ss-badge">${icon('users', 'icon-sm')} 4 de 6 activos</span>`, '', 'Cierre en el panel de controles')}
      </div>
      ${mapPanel('trainer')}
      <div class="p-grid">
        <div>
          <div class="p-panel-head"><h2>Participantes</h2><span class="ss-note">Ordenados por nombre · estado en vivo</span></div>
          <div class="ss-people">
            ${X.participantsLive.map((p) => `<div class="ss-person">
              <span class="avatar">${p.initials}</span>
              <div><b>${p.name}</b><small>${p.activity}</small></div>
              ${tag(p.status)}
            </div>`).join('')}
          </div>
          <div style="margin-top:20px">
            <div class="p-panel-head"><h2>Registros</h2><span class="ss-note">Filtrables por corredor</span></div>
            <div class="ss-rules">
              ${X.feed.map((f) => `<div class="ss-rule">${icon('check', 'icon-sm')}<div><b>${f.time} · ${f.athlete}</b><small>${f.text}</small></div></div>`).join('')}
            </div>
          </div>
        </div>
        <aside class="p-side">
          <div class="p-block">
            <span class="label">Controles</span>
            <div class="ss-ctrl" style="margin-top:10px">
              <button class="ss-ctrl-btn" data-noop>${icon('qr', 'icon-sm')} Asistencia</button>
              <button class="ss-ctrl-btn" data-noop>${icon('send', 'icon-sm')} Mensajes</button>
              <button class="ss-ctrl-btn" data-noop>${icon('users', 'icon-sm')} Participantes</button>
              <button class="ss-ctrl-btn" data-noop>${icon('file', 'icon-sm')} Registros</button>
              <div class="ss-slide-btn is-wide" data-variant="finish"><span class="thumb">${icon('flag', 'icon-sm')}</span>Deslizá para finalizar<span class="chev">${icon('chevron', 'icon-sm')}</span></div>
            </div>
          </div>
          <div class="p-block">
            <span class="label">Confirmar cierre</span>
            <p class="note">“Todavía hay 2 corredores que no completaron su sesión: Martín Gómez, Sofía Rodríguez. Al finalizar se cierra para todos.”</p>
            <div class="ss-btn-row" style="margin-top:8px"><button class="ss-btn-ghost" data-noop>Seguir</button><button class="ss-btn-ghost is-danger" data-noop>Finalizar igual</button></div>
          </div>
          <div class="p-block">
            <span class="label">Mensajes</span>
            <p class="note">Hilo por sesión: mensaje al grupo o respuesta directa. Un hilo se puede ocultar; no borrar.</p>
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
        ${heroAction(`<span class="ss-badge" data-tone="rose">${icon('alert', 'icon-sm')} Sesión interrumpida</span>`, `<a class="btn btn-primary" href="${window.PACERON.href('history', 'comparison')}">${icon('chart', 'icon-sm')} Comparar</a>`, 'Si llegó a completarse, el badge es verde')}
      </div>
      <div class="p-strip">
        <div><b>${X.counts().completed}</b><span>Completadas</span></div>
        <div><b>${X.counts().skipped}</b><span>Salteadas</span></div>
        <div><b>${X.counts().unregistered}</b><span>Sin registro</span></div>
        <div><b>26:48</b><span>Duración real</span></div>
      </div>
      ${role === 'trainer' ? `<div class="ss-panels">
        <div class="ss-panel">
          <div class="ss-panel-head">${icon('users', 'icon-sm')}<b>Resumen de la sesión</b><span class="ss-badge">5 de 6</span></div>
          <div class="ss-people">
            ${X.participantsReview.map((p) => `<div class="ss-person"><span class="avatar">${p.initials}</span><div><b>${p.name}</b><small>${p.detail}</small></div>${tag(p.status)}</div>`).join('')}
          </div>
        </div>
        <div class="ss-panel">
          <div class="ss-panel-head">${icon('file', 'icon-sm')}<b>Registros y asistencia</b></div>
          <p>“Ver registros (5)” abre el feed filtrable por corredor. Asistencia se abre como modal sin salir de la sesión.</p>
          <div class="ss-kv"><div><span class="k">Participantes</span><span class="v">5 de 6</span></div><div><span class="k">Registros</span><span class="v">12 series</span></div><div><span class="k">Asistencia</span><span class="v">4 presentes</span></div></div>
          <div class="ss-athlete"><span class="avatar">LF</span><div><b>Lucía Fernández</b><small>3 de 5 series · edita como el dueño</small></div>${tag('interrupted')}</div>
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
                <div><b>Serie ${s.n} · ${s.plan}</b><small>${s.status === 'completed' ? `${s.total} · ${s.distance} · ${s.start.slice(11)}–${s.end.slice(11)}` : s.status === 'skipped' ? 'Salteada — se puede cargar igual' : 'Sin registro — se crea al guardar'}</small></div>
                ${tag(s.status)}
              </div>`).join('')}
            </div>
          </div>`;
          }).join('')}
          <div class="ss-bulk">
            <div class="ss-panel-head">${icon('copy', 'icon-sm')}<b>Guardar todas las pendientes de 400 m</b><span class="ss-badge">1 serie</span></div>
            <div class="ss-fields">
              <div class="ss-field"><span class="ss-field-k">Tiempo total</span><span class="ss-input">330 → 3:30</span></div>
              <div class="ss-field"><span class="ss-field-k">Tiempo activo</span><span class="ss-input">320 → 3:20</span></div>
              <div class="ss-field"><span class="ss-field-k">Distancia (m)</span><span class="ss-input is-error">4o0</span><span class="ss-field-error">Distancia: ingresá un número de metros.</span></div>
            </div>
            <div class="ss-btn-row"><button class="btn btn-primary btn-sm" data-noop>Guardar ejercicio</button><button class="btn btn-ghost btn-sm" data-noop>Cerrar</button></div>
          </div>
          <p class="ss-note" style="margin-top:14px">Modo revisión con datos; en modo manual el mismo listado arranca en “Sin registro”. Al completar todas, la sesión pasa a finished sola.</p>
        </div>
        <aside class="p-side">
          <div class="p-block">
            <span class="label">Serie 2 · detalle</span>
            <div class="ss-fields" style="margin-top:8px">
              <div class="ss-field"><span class="ss-field-k">Inicio</span><span class="ss-field-v">01/12 07:27</span></div>
              <div class="ss-field"><span class="ss-field-k">Fin</span><span class="ss-field-v">01/12 07:29</span></div>
              <div class="ss-field"><span class="ss-field-k">Duración</span><span class="ss-field-v">1:41</span><span class="ss-field-h">101.000 ms</span></div>
              <div class="ss-field"><span class="ss-field-k">Activo</span><span class="ss-field-v">1:39</span></div>
              <div class="ss-field"><span class="ss-field-k">Distancia</span><span class="ss-field-v">405 m</span></div>
              <div class="ss-field"><span class="ss-field-k">GPS</span><span class="ss-field-v">39 puntos</span></div>
            </div>
            <p class="note">Anotaciones con dictado y lectura en voz alta. Trayectoria de la serie y origen del registro (corredor o entrenador).</p>
            <div class="ss-btn-row" style="margin-top:8px"><button class="btn btn-primary btn-sm" data-noop>${icon('check', 'icon-sm')} Guardar serie</button></div>
          </div>
          <div class="p-block">
            <span class="label">Validaciones</span>
            <div class="ss-rules" style="margin-top:8px">
              ${X.validations.map((v) => `<div class="ss-rule">${icon('check', 'icon-sm')}<div><b>${v.label}</b><small>${v.rule}</small></div></div>`).join('')}
            </div>
          </div>
          <div class="p-block">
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
      const sub = view === 'live'
        ? `${X.meta.title} · ${X.meta.time} · ${teamFor(ctx.role)} · ${ctx.role === 'trainer' ? 'supervisión' : 'registro local'}`
        : view === 'review'
          ? `${X.meta.title} · ${X.meta.date} · ${teamFor(ctx.role)} · ${X.meta.group}`
          : `${X.meta.title} · ${X.meta.date} · ${X.meta.time} · ${teamFor(ctx.role)}`;
      const body = view === 'live' ? (ctx.role === 'trainer' ? liveTrainer() : liveRunner()) : view === 'review' ? review(ctx.role) : prestart(ctx.role);
      return `<section class="page ss ss-pista">
        ${head(view, ctx.role, sub)}
        ${bar(view, ctx.role)}
        ${body}
      </section>`;
    },
  });
})();
