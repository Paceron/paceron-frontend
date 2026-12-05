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
    return `<div class="ss-bar"><div class="cal-seg" role="group" aria-label="Vista">${seg}</div><span class="ss-note">${icon('info', 'icon-sm')}${note}</span></div>`;
  }

  function head(view, role) {
    const copy = {
      prestart: ['Sesión', `${X.meta.title} · ${X.meta.dateShort} · ${X.meta.time} · ${teamFor(role)} · ${X.meta.group}`],
      live: [role === 'trainer' ? 'En vivo' : 'Entrenamiento en curso', `${X.meta.title} · ${X.meta.start || X.meta.time} · ${teamFor(role)}`],
      review: ['Registro de sesión', `${X.meta.title} · ${X.meta.date} · ${teamFor(role)} · ${X.meta.group}`],
    }[view];
    const actions = view === 'review'
      ? `<a class="btn btn-ghost btn-sm" href="${window.PACERON.href('history', 'comparison')}">${icon('chart', 'icon-sm')} Ver comparación</a>`
      : view === 'prestart'
        ? `${role === 'trainer' ? `<button class="btn btn-ghost btn-sm" data-noop>${icon('qr', 'icon-sm')} Asistencia</button>` : ''}
           <a class="btn btn-ghost btn-sm" href="${window.PACERON.href('calendar', 'detail')}">${icon('calendar', 'icon-sm')} Calendario</a>`
        : `<span class="ss-badge" data-tone="live">${icon('activity', 'icon-sm')} En vivo</span>`;
    return `<div class="page-head"><div><h1>${copy[0]}</h1><p class="sub">${copy[1]}</p></div><div class="page-actions">${actions}</div></div>`;
  }

  function hero(role, view) {
    const badge = view === 'review'
      ? `<span class="ss-badge" data-tone="rose">${icon('alert', 'icon-sm')} Sesión interrumpida</span>`
      : view === 'live'
        ? `<span class="ss-badge" data-tone="live">${icon('activity', 'icon-sm')} Serie 3 de 4</span>`
        : role === 'trainer'
          ? `<span class="ss-badge">${icon('clock', 'icon-sm')} Sin abrir</span>`
          : `<span class="ss-badge" data-tone="accent">${icon('play', 'icon-sm')} Abierta por el entrenador</span>`;
    const side = view === 'prestart'
      ? `<div class="ss-plan-time">${X.plan.duration}<small>Duración plan</small></div>`
      : view === 'live'
        ? `<div class="ss-plan-time">${X.live.elapsed}<small>Total de la sesión</small></div>`
        : `<div class="ss-plan-time">${X.counts().completed}/${X.plan.sets}<small>Series registradas</small></div>`;
    return `<div class="ss-hero">
      <div>
        <p class="ss-eyebrow">${X.meta.date} · ${X.meta.time} · ${X.meta.kind}</p>
        <h2 class="ss-title">${X.meta.title}</h2>
        <div class="ss-tags">
          <span class="ss-tag">${icon('users', 'icon-sm')}${teamFor(role)} · ${X.meta.group}</span>
          <span class="ss-tag is-link">${icon('pin', 'icon-sm')}${X.meta.place}</span>
          <span class="ss-tag">${icon('book', 'icon-sm')}${X.plan.exercises} ejercicios · ${X.plan.sets} series</span>
          ${role === 'trainer' ? `<span class="ss-tag">${icon('users', 'icon-sm')}${X.participantsLive.length} corredores</span>` : ''}
        </div>
      </div>
      <div class="ss-hero-side">${badge}${side}</div>
    </div>`;
  }

  function facts(role, view) {
    const items = view === 'live'
      ? [
        [`${X.live.counts.completed} de ${X.plan.sets}`, 'Series completadas', 'Quedan 2 por resolver'],
        [X.live.clock, 'Serie en curso', 'Cronómetro local'],
        [X.live.distance, 'Distancia GPS', 'Serie 3 acumulada'],
        [role === 'trainer' ? '4 de 6' : 'En vivo', role === 'trainer' ? 'Participantes activos' : 'Conexión', role === 'trainer' ? '2 sin unirse' : 'Se reconecta sola'],
      ]
      : [
        [String(X.plan.exercises), 'Ejercicios', 'Uno o más series cada uno'],
        [String(X.plan.sets), 'Series', `Descanso ${X.plan.rest}`],
        [X.plan.duration, 'Duración plan', 'La real sale del cronómetro'],
        [role === 'trainer' ? String(X.participantsLive.length) : X.meta.kind, role === 'trainer' ? 'Participantes' : 'Tipo', role === 'trainer' ? 'Grupo General' : 'Sesión del grupo'],
      ];
    return `<div class="ss-facts">${items.map(([v, k, s]) => `<div class="ss-fact"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`).join('')}</div>`;
  }

  function notice(text, tone) {
    return `<div class="ss-toast" data-tone="${tone || 'quiet'}">${icon(tone === 'ok' ? 'check-circle' : tone === 'amber' ? 'alert' : 'info', 'icon-sm')}<span>${text}</span></div>`;
  }

  function states(role) {
    const list = role === 'trainer'
      ? [
        { id: 'open', label: 'Abrir', tone: 'accent', icon: 'play', when: 'Todavía no abrió la sesión', foot: 'Play abre la sesión presencial para todos los corredores.', action: 'Play · pide permiso de GPS' },
        { id: 'resume', label: 'Reanudar', tone: 'accent', icon: 'refresh', when: 'Ya la abrió y volvió a entrar', foot: 'Sigue la misma sesión: no crea otra ni reinicia series.', action: 'Reanudar sesión' },
        { id: 'live', label: 'Supervisar', tone: 'live', icon: 'map', when: 'Sesión abierta', foot: 'Mapa, participantes, registros y mensajes.', action: 'Deslizá para finalizar' },
        { id: 'finish', label: 'Finalizar', tone: 'amber', icon: 'flag', when: 'Con corredores sin terminar', foot: 'Se cierra para todos: lo hecho queda, el resto sin registro.', action: 'Confirmar — Finalizar igual' },
        { id: 'summary', label: 'Resumen', tone: 'ok', icon: 'users', when: 'Después del cierre', foot: 'Quién vino y cómo le fue, con acceso al registro de cada uno.', action: 'Ver registros' },
      ]
      : X.states.map((s) => ({ ...s, foot: s.foot, action: s.action }));
    const now = role === 'trainer' ? 'open' : 'open';
    return `<div class="stack">
      <div class="section-head"><h2 class="card-title">${icon('history', 'icon-sm')} Estados del pie</h2><span class="small muted">Lo que puede encontrar al entrar</span></div>
      <div class="ss-states">
        ${list.map((s) => `<div class="ss-state${s.id === now ? ' is-now' : ''}" data-tone="${s.tone}">
          <div class="ss-state-head">${icon(s.icon, 'icon-sm')}<b>${s.label}</b><span class="ss-dot" data-tone="${s.tone}"></span></div>
          <span class="when">${s.when || s.label}</span>
          <span class="foot">${s.foot}</span>
          <span class="act">${s.action}</span>
        </div>`).join('')}
      </div>
    </div>`;
  }

  function planCard() {
    const exercises = X.exercises.map((ex) => {
      const plans = [...new Set(ex.sets.map((s) => s.plan))];
      const objective = plans.length === 1
        ? `Objetivo por serie: ${plans[0]}`
        : `Objetivo por serie: ${plans.join(' · ')}`;
      return `<div class="ss-ex">
      <div class="ss-ex-head"><b>${ex.name}</b><small>${ex.detail} · descanso ${ex.rest}</small></div>
      <div class="ss-dots">${ex.sets.map((s) => `<span class="ss-dot-num">${s.n}</span>`).join('')}</div>
      <p class="ss-note" style="margin-top:6px">${objective}${ex.sets.length === 1 ? ' · distancia libre' : ''}</p>
    </div>`;
    }).join('');
    return `<div class="card">
      <div class="section-head"><h2 class="card-title">${icon('book', 'icon-sm')} Plan de la sesión</h2><span class="small muted">${X.plan.exercises} ejercicios · ${X.plan.sets} series</span></div>
      ${exercises}
      <p class="ss-note">Las series se muestran al expandir cada ejercicio. Al corredor le sirve para saber qué viene; al entrenador, para confirmar la carga antes de abrir.</p>
    </div>`;
  }

  function participants(compact) {
    return `<div class="card">
      <div class="section-head"><h2 class="card-title">${icon('users', 'icon-sm')} Participantes (${X.participantsLive.length})</h2><span class="small muted">${compact ? 'Búsqueda al expandir' : 'Estado del grupo'}</span></div>
      <div class="ss-people is-grid">
        ${X.participantsLive.map((p) => `<div class="ss-person">
          <span class="avatar">${p.initials}</span>
          <div><b>${p.name}</b><small>${p.activity}</small></div>
          ${pill(p.status)}
        </div>`).join('')}
      </div>
      <p class="ss-note" style="margin-top:10px">${compact ? 'El estado se actualiza con cada serie; el modal de participantes suma la búsqueda por nombre.' : 'Se muestran 5 y “Ver todos (6)”, con búsqueda al expandir. Mientras carga: “Cargando participantes…”; si falla: “No pudimos cargar los participantes”.'}</p>
    </div>`;
  }

  function prestart(role) {
    const runnerNotes = `<div class="card">
      <div class="section-head"><h2 class="card-title">${icon('info', 'icon-sm')} Antes de empezar</h2></div>
      <div class="ss-rules">
        <div class="ss-rule">${icon('pin', 'icon-sm')}<div><b>El Play pide permiso de GPS</b><small>Si se niega, la sesión corre igual pero sin distancias. La ubicación no bloquea el inicio.</small></div></div>
        <div class="ss-rule">${icon('refresh', 'icon-sm')}<div><b>El estado wip del corredor es idempotente</b><small>Si el Play arranca sin red, el sync reintenta antes de subir la primera serie.</small></div></div>
        <div class="ss-rule">${icon('qr', 'icon-sm')}<div><b>Asistencia por QR</b><small>Disponible en la app nativa para sesiones presenciales; en web no hay cámara y el acceso no se muestra.</small></div></div>
      </div>
    </div>`;
    const web = notice('En web no se puede iniciar ni registrar la sesión en vivo: queda el aviso y la revisión del registro.', 'amber');
    return `<div class="stack">
      ${hero(role, 'prestart')}
      ${facts(role, 'prestart')}
      ${web}
      ${states(role)}
      <div class="split">
        ${planCard()}
        <aside class="stack">
          ${role === 'trainer'
            ? `<div class="card">
                <div class="section-head"><h2 class="card-title">${icon('whistle', 'icon-sm')} Entrenador</h2></div>
                <div class="ss-athlete"><span class="avatar accent">DM</span><div><b>Demo Paceron</b><small>Dueño del equipo · comparte su ubicación</small></div></div>
                <div class="ss-btn-row" style="margin-top:10px"><button class="btn btn-ghost btn-sm" data-noop>${icon('qr', 'icon-sm')} Asistencia</button></div>
              </div>`
            : `<div class="card">
                <div class="section-head"><h2 class="card-title">${icon('run', 'icon-sm')} Tu lugar</h2></div>
                <div class="ss-kv">
                  <div><span class="k">Corredor</span><span class="v">Lucía Fernández</span></div>
                  <div><span class="k">Registro</span><span class="v">Propio · se edita después</span></div>
                  <div><span class="k">Entrenador</span><span class="v">Demo Paceron</span></div>
                </div>
              </div>`}
          <div class="card">
            <div class="section-head"><h2 class="card-title">${icon('play', 'icon-sm')} Acción del pie</h2></div>
            ${role === 'trainer'
              ? `<button class="btn btn-primary" data-noop style="justify-content:center;width:100%">${icon('play', 'icon-sm')} Iniciar sesión</button>
                 <p class="ss-note" style="margin-top:8px">Ya abierta: “Reanudar sesión”, mismo Play. Al abrir se dispara el POST que habilita el ingreso de los corredores.</p>`
              : `<button class="btn btn-primary" data-noop style="justify-content:center;width:100%">${icon('play', 'icon-sm')} Empezar</button>
                 <p class="ss-note" style="margin-top:8px">Cerrada: candado con “El entrenador ya cerró esta sesión”. Con registro: botón “Registro de Sesión”.</p>`}
          </div>
        </aside>
      </div>
      ${role === 'trainer' ? participants(false) : runnerNotes}
    </div>`;
  }

  function mapPanel(role) {
    const pins = role === 'trainer'
      ? `<span class="ss-pin" style="left:12%;top:78%"></span>
         <span class="ss-pin" style="left:35%;top:54%"></span>
         <span class="ss-pin" style="left:61%;top:63%"></span>
         <span class="ss-pin" data-tone="quiet" style="left:80%;top:37%"></span>`
      : `<span class="ss-pin is-live" style="left:35%;top:54%"></span>`;
    return `<div class="ss-map">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Mapa del recorrido y participantes">
        <g class="base" fill="none" stroke-width="1">
          <path d="M0 26h100M0 52h100M0 78h100M18 0v100M42 0v100M66 0v100M88 0v100" vector-effect="non-scaling-stroke"/>
          <path d="M4 88c12-9 17-24 29-23s16 16 27 8 9-27 36-30" vector-effect="non-scaling-stroke" opacity=".8"/>
        </g>
        <path class="route" d="M12 78c10-3 13-22 23-24s15 15 26 9 9-24 19-26" fill="none" stroke-width="3" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
      </svg>
      ${pins}
      <div class="ss-map-head">
        <span class="ss-conn" data-tone="live"><span class="ss-dot" data-tone="live"></span> En vivo</span>
        <div class="ss-map-tools"><button class="icon-btn" data-noop aria-label="Pantalla completa">${icon('arrow', 'icon-sm')}</button></div>
      </div>
      <div class="ss-map-foot">
        <span class="ss-tag">${icon('pin', 'icon-sm')}${X.meta.place}</span>
        <span class="ss-tag">${icon('run', 'icon-sm')}${role === 'trainer' ? '4 ubicaciones' : '412 m en la serie'}</span>
      </div>
    </div>`;
  }

  function overviewCard() {
    const flat = X.allSets();
    const statuses = X.live.statusOrder;
    return `<div class="card">
      <div class="section-head"><h2 class="card-title">${X.meta.title}</h2><span class="small muted">${X.meta.date} · ${X.meta.time}</span></div>
      <div class="ss-chips">
        <span class="ss-chip" data-tone="ok">${icon('check', 'icon-sm')} ${X.live.counts.completed} completadas</span>
        <span class="ss-chip">${icon('skip', 'icon-sm')} ${X.live.counts.skipped} salteadas</span>
        <span class="ss-chip">${icon('clock', 'icon-sm')} ${X.live.counts.pending} pendientes</span>
      </div>
      <div class="stack" style="margin-top:12px">
        ${X.exercises.map((ex, exIndex) => {
          const isNext = exIndex === X.exercises.length - 1;
          const offset = exIndex === 0 ? 0 : X.exercises[0].sets.length;
          return `<div class="ss-live-ex${isNext ? ' is-next' : ''}">
            <div class="ss-live-ex-head"><b>${ex.name}</b>${isNext ? icon('play', 'icon-sm') : ''}</div>
            <div class="ss-dots">${ex.sets.map((s, i) => {
              const status = statuses[offset + i];
              const tone = status === 'completed' ? 'ok' : status === 'running' ? 'live' : status === 'skipped' ? 'rose' : 'quiet';
              return `<span class="ss-dot-num" data-tone="${tone}">${s.n}</span>`;
            }).join('')}</div>
            ${isNext ? '' : `<span class="ss-locked">${icon('lock', 'icon-sm')}${exIndex === 0 ? 'Resuelto en este run' : 'Se habilita al terminar las anteriores'}</span>`}
          </div>`;
        }).join('')}
      </div>
      <p class="ss-note" style="margin-top:10px">Los puntos son las series: ${flat.length} en total. Tocar un ejercicio abre su primera serie pendiente; el resto queda bloqueado hasta resolver la anterior.</p>
    </div>`;
  }

  function liveRunner() {
    return `<div class="ss-live is-runner">
      ${mapPanel('runner')}
      <div class="ss-timer">
        <div class="ss-timer-top"><span class="ss-phase"><span class="ss-dot" data-tone="live"></span>En curso</span><span class="ss-badge">Serie 3 de 4</span></div>
        <span class="ex">${X.live.series.exercise}</span>
        <span class="ser">${X.meta.time} · ${teamFor('runner')}</span>
        <span class="ss-gps">${icon('pin', 'icon-sm')}${X.live.distance}</span>
        <div class="ss-timer-big">${X.live.clock}</div>
        <span class="ss-timer-lab">Tiempo total de la serie · ${X.live.elapsed} de sesión</span>
        <div class="ss-slide">
          <div class="ss-slide-btn" data-variant="pause"><span class="thumb">${icon('pause', 'icon-sm')}</span>Pausar<span class="chev">${icon('chevron', 'icon-sm')}</span></div>
          <div class="ss-slide-btn" data-variant="finish"><span class="thumb">${icon('flag', 'icon-sm')}</span>Finalizar<span class="chev">${icon('chevron', 'icon-sm')}</span></div>
        </div>
        <div class="ss-hold">${icon('stop', 'icon-sm')} Mantené para cancelar<span class="track"><span></span></span></div>
      </div>
      <div class="ss-main">
        ${overviewCard()}
        <div class="card">
          <div class="section-head"><h2 class="card-title">${icon('flag', 'icon-sm')} Cómo se cierra</h2></div>
          <div class="ss-panels">
            <div class="ss-panel" data-kind="danger">
              <div class="ss-panel-head">${icon('alert', 'icon-sm')}<b>Cancelar sesión</b><span class="ss-badge" data-tone="rose">Mantener 3 s</span></div>
              <p>Vas a cancelar toda la sesión. Las series ya completadas o salteadas se sincronizan; la que esté en curso se descarta.</p>
              <div class="ss-btn-row"><button class="ss-btn-ghost" data-noop>Seguir entrenando</button><button class="ss-btn-ghost is-danger" data-noop>${icon('close', 'icon-sm')} Cancelar sesión</button></div>
            </div>
            <div class="ss-panel" data-kind="ok">
              <div class="ss-panel-head">${icon('check-circle', 'icon-sm')}<b>¡Sesión completada!</b></div>
              <p>${X.live.counts.completed} series completadas y 0 salteadas. El registro se sube solo al cerrar la última.</p>
              <span class="ss-sync" data-tone="ok">${icon('check', 'icon-sm')} ${X.sync.ok}</span>
              <span class="ss-sync" data-tone="amber">${icon('refresh', 'icon-sm')} Variante: ${X.sync.error} → Reintentar</span>
              <div class="ss-btn-row"><button class="ss-btn-ghost" data-noop>${icon('chart', 'icon-sm')} Ver comparación</button><button class="ss-btn-ghost" data-noop>Terminar</button></div>
            </div>
            <div class="ss-panel is-wide">
              <div class="ss-panel-head">${icon('flag', 'icon-sm')}<b>Serie finalizada</b><span class="ss-badge">Resumen</span></div>
              <div class="ss-kv">
                <div><span class="k">Tiempo total</span><span class="v">1:12</span></div>
                <div><span class="k">Tiempo activo</span><span class="v">1:09</span></div>
                <div><span class="k">Distancia</span><span class="v">412 m</span></div>
              </div>
              <div class="ss-btn-row"><button class="ss-btn-ghost" data-noop>Siguiente</button></div>
            </div>
          </div>
          <p class="ss-note" style="margin-top:10px">En presencial, la vista general suma Mensajes y el atajo de asistencia por QR. El entrenador puede cerrar la sesión para todos desde la suya.</p>
        </div>
      </div>
      <aside class="ss-side">
        <div class="card">
          <div class="section-head"><h2 class="card-title">${icon('refresh', 'icon-sm')} Estados del reloj</h2></div>
          <div class="ss-rules">
            <div class="ss-rule">${icon('play', 'icon-sm')}<div><b>Listo</b><small>“Iniciar serie” + Saltear. Al tocar Play arranca una cuenta de 3 s que se puede cancelar.</small></div></div>
            <div class="ss-rule">${icon('pause', 'icon-sm')}<div><b>Pausa</b><small>Saltear + Reanudar / Finalizar. El tiempo se guarda al pausar y al salir a la vista general.</small></div></div>
            <div class="ss-rule">${icon('circle-half', 'icon-sm')}<div><b>En curso</b><small>Pausar / Finalizar por deslizamiento. El GPS suma solo mientras corre la serie.</small></div></div>
            <div class="ss-rule">${icon('alert', 'icon-sm')}<div><b>GPS sin señal</b><small>“Sin señal GPS — esta serie no registra distancia”. No frena el registro.</small></div></div>
            <div class="ss-rule">${icon('skip', 'icon-sm')}<div><b>Saltear</b><small>Una serie o todo el ejercicio; queda como omitida y se puede cargar en la revisión.</small></div></div>
            <div class="ss-rule">${icon('clock', 'icon-sm')}<div><b>Cuenta regresiva</b><small>“Empezamos en 3” antes de arrancar, con “Cancelar inicio”.</small></div></div>
          </div>
        </div>
        <div class="card">
          <div class="section-head"><h2 class="card-title">${icon('map', 'icon-sm')} Conexión</h2></div>
          <div class="ss-kv">
            <div><span class="k">En vivo</span><span class="v">Online</span></div>
            <div><span class="k">Conectando / reconectando</span><span class="v">Amarillo</span></div>
            <div><span class="k">Sin conexión</span><span class="v">Guardando local</span></div>
          </div>
          <p class="ss-note" style="margin-top:8px">Si el entrenador finaliza la sesión desde su app, se corta y queda como interrumpida, con lo registrado hasta ahí.</p>
        </div>
      </aside>
    </div>`;
  }

  function liveTrainer() {
    return `<div class="ss-live">
      <div class="ss-main">
        ${mapPanel('trainer')}
        <div class="card">
          <div class="section-head"><h2 class="card-title">${icon('map', 'icon-sm')} Controles de la sesión</h2><span class="small muted">Mapa + panel fijo abajo</span></div>
          <div class="ss-ctrl">
            <button class="ss-ctrl-btn" data-noop>${icon('qr', 'icon-sm')} Asistencia</button>
            <button class="ss-ctrl-btn" data-noop>${icon('send', 'icon-sm')} Mensajes</button>
            <button class="ss-ctrl-btn" data-noop>${icon('users', 'icon-sm')} Participantes</button>
            <button class="ss-ctrl-btn" data-noop>${icon('file', 'icon-sm')} Registros</button>
            <div class="ss-slide-btn is-wide" data-variant="finish"><span class="thumb">${icon('flag', 'icon-sm')}</span>Deslizá para finalizar la sesión<span class="chev">${icon('chevron', 'icon-sm')}</span></div>
          </div>
          <p class="ss-note" style="margin-top:10px">Finalizar pide confirmación: si hay corredores sin terminar, los nombra y avisa que se cierra para todos. El mapa suma pantalla completa, recentrar y encuadrar a todos.</p>
        </div>
        ${participants(true)}
      </div>
      <aside class="ss-side">
        <div class="card">
          <div class="section-head"><h2 class="card-title">${icon('file', 'icon-sm')} Registros</h2><span class="small muted">En vivo</span></div>
          <div class="ss-rules">
            ${X.feed.map((f) => `<div class="ss-rule">${icon('check', 'icon-sm')}<div><b>${f.athlete} · ${f.time}</b><small>${f.text}</small></div></div>`).join('')}
          </div>
          <p class="ss-note" style="margin-top:8px">Se filtran por corredor. Cada serie registrada llega acá apenas se cierra.</p>
        </div>
        <div class="ss-panel" data-kind="danger">
          <div class="ss-panel-head">${icon('alert', 'icon-sm')}<b>Finalizar con corredores activos</b></div>
          <p>Todavía hay 2 corredores que no completaron su sesión: Martín Gómez, Sofía Rodríguez. Al finalizar se cierra para todos; quedan registrados hasta donde llegaron.</p>
          <div class="ss-btn-row"><button class="ss-btn-ghost" data-noop>Seguir</button><button class="ss-btn-ghost is-danger" data-noop>${icon('flag', 'icon-sm')} Finalizar igual</button></div>
        </div>
        <div class="card">
          <div class="section-head"><h2 class="card-title">${icon('send', 'icon-sm')} Mensajes</h2></div>
          <p class="ss-note">Hilo por sesión, con envío a todo el grupo o respuesta directa. No se pueden borrar mensajes: solo ocultar el hilo.</p>
          <div class="ss-toast" style="margin-top:8px">${icon('info', 'icon-sm')}<span>“Aviso del entrenador” llega como toast en la app del corredor.</span></div>
        </div>
      </aside>
    </div>`;
  }

  function live(role) {
    return role === 'trainer' ? liveTrainer() : liveRunner();
  }

  function reviewRows() {
    return X.exercises.map((ex) => {
      const editable = ex.sets.filter((s) => s.status === 'completed' || s.status === 'unregistered').length;
      return `<div class="ss-ex-card">
      <div class="ss-ex-card-head"><b>${ex.name}</b>${editable > 1 ? `<button class="ss-btn-ghost" data-noop>${icon('copy', 'icon-sm')} Guardar todo</button>` : ''}</div>
      <div class="ss-rows">
        ${ex.sets.map((s) => `<div class="ss-row" data-tone="${st(s.status).tone}">
          ${icon(st(s.status).icon, 'icon-sm')}
          <div><b>Serie ${s.n}</b><small>${s.status === 'completed' ? `${s.total} · ${s.distance}` : s.status === 'skipped' ? 'Salteada — se puede cargar igual' : 'Sin registro — se crea al guardar'}</small></div>
          ${pill(s.status)}
        </div>`).join('')}
      </div>
    </div>`;
    }).join('');
  }

  function detailCard() {
    const field = (label, value, hint, edit) => `<div class="ss-field">
      <div class="ss-field-head"><span class="ss-field-k">${label}</span>${icon('edit', 'icon-sm')}</div>
      ${edit ? `<span class="ss-input${edit.error ? ' is-error' : ''}">${edit.value}</span>${edit.error ? `<span class="ss-field-error">${edit.error}</span>` : ''}` : `<span class="ss-field-v">${value}</span>`}
      ${hint ? `<span class="ss-field-h">${hint}</span>` : ''}
    </div>`;
    return `<div class="card">
      <div class="section-head"><h2 class="card-title">Serie 2 · 400 m fuertes</h2>${pill('completed')}</div>
      <div class="ss-fields">
        ${field('Inicio', '01/12/2026 07:27')}
        ${field('Fin', '01/12/2026 07:29')}
        ${field('Duración', '1:41', 'Se guarda como 101.000 ms')}
        ${field('Tiempo activo', '1:39')}
        ${field('Distancia', '405 m')}
        ${field('Anotaciones', 'Ritmo parejo, buena pisada.')}
      </div>
      <div class="ss-fieldgroup">
        <span class="label">Editando · lápiz activo</span>
        <div class="ss-fields">
          ${field('Distancia (m)', '', 'Metros, entero ≥ 0', { value: '40a5', error: 'Distancia: ingresá un número de metros.' })}
          ${field('Duración', '', 'Solo dígitos · 330 → 3:30', { value: '1:4' })}
        </div>
      </div>
      <div class="ss-btn-row" style="margin-top:10px">
        <button class="btn btn-primary btn-sm" data-noop>${icon('check', 'icon-sm')} Guardar serie</button>
        <button class="btn btn-ghost btn-sm" data-noop>${icon('close', 'icon-sm')} Cancelar edición</button>
      </div>
      <p class="ss-note" style="margin-top:8px">El lápiz habilita la edición; sin cambios el guardado queda deshabilitado. Al salir con datos sin guardar se pide confirmación. Si la sesión se cortó a mitad de camino, el badge pasa a “Sesión interrumpida”.</p>
    </div>`;
  }

  function review(role) {
    return `<div class="stack">
      ${hero(role, 'review')}
      ${facts(role, 'review')}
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
            <button class="btn btn-primary btn-sm" data-noop style="width:100%;justify-content:center">${icon('file', 'icon-sm')} Ver registros (5)</button>
            <div class="ss-btn-row" style="margin-top:8px"><button class="ss-btn-ghost" data-noop>${icon('qr', 'icon-sm')} Asistencia</button><button class="ss-btn-ghost" data-noop>${icon('calendar', 'icon-sm')} Volver al calendario</button></div>
            <p class="ss-note" style="margin-top:8px">El feed se filtra por corredor; tocar un participante abre su registro, con el mismo editor.</p>
          </div>
          <div class="ss-athlete"><span class="avatar">LF</span><div><b>Lucía Fernández</b><small>3 de 5 series · edita como el dueño</small></div>${pill('interrupted')}</div>
        </aside>
      </div>` : ''}
      <div class="ss-review">
        <div class="ss-main">
          <div class="card">
            <div class="section-head"><h2 class="card-title">${icon('file', 'icon-sm')} Series de la sesión</h2><span class="small muted">Tocá una serie para editarla</span></div>
            <div class="stack">${reviewRows()}</div>
            <p class="ss-note" style="margin-top:10px">${role === 'trainer' ? 'Modo revisión: la sesión ya se cerró (completa o interrumpida).' : 'Modo revisión con datos cargados. En modo manual el mismo listado arranca vacío.'}</p>
          </div>
          <div class="ss-bulk">
            <div class="section-head"><h2 class="card-title">${icon('copy', 'icon-sm')} Guardar todo un ejercicio</h2><span class="small muted">Series sin registro</span></div>
            <div class="ss-fields">
              <div class="ss-field"><span class="ss-field-k">Tiempo total</span><span class="ss-input">330 → 3:30</span></div>
              <div class="ss-field"><span class="ss-field-k">Tiempo activo</span><span class="ss-input">320 → 3:20</span></div>
              <div class="ss-field"><span class="ss-field-k">Distancia (m)</span><span class="ss-input is-error">4o0</span><span class="ss-field-error">Distancia: ingresá un número de metros.</span></div>
            </div>
            <div class="ss-field"><span class="ss-field-k">Anotaciones</span><span class="ss-input">Mismo texto para las series elegidas…</span></div>
            <div class="ss-btn-row"><button class="btn btn-primary btn-sm" data-noop>${icon('check', 'icon-sm')} Guardar ejercicio</button><button class="btn btn-ghost btn-sm" data-noop>${icon('close', 'icon-sm')} Cerrar</button></div>
          </div>
          <div class="stack">
            ${notice('“Sincronizando el registro…” bloquea la pantalla al volver de una sesión que todavía está subiendo.', 'quiet')}
            ${notice('Al guardar la última serie de un ingreso manual, la sesión se completa sola (PATCH finished).', 'ok')}
            ${notice('En mobile, deslizar hacia abajo vuelve a pedir el registro (pull to refresh).', 'quiet')}
          </div>
        </div>
        <aside class="ss-side">
          ${detailCard()}
          <div class="card">
            <div class="section-head"><h2 class="card-title">${icon('map', 'icon-sm')} Trayectoria y metadatos</h2><span class="small muted">Serie 2</span></div>
            <div class="ss-kv">
              <div><span class="k">Puntos GPS</span><span class="v">39 puntos</span></div>
              <div><span class="k">Origen</span><span class="v">Corredor</span></div>
              <div><span class="k">Reporte</span><span class="v">${role === 'trainer' ? 'Del dueño' : 'Propio'}</span></div>
            </div>
            <p class="ss-note" style="margin-top:8px">Sin puntos GPS la trayectoria no se dibuja; los valores cargados a mano siguen valiendo.</p>
          </div>
          <div class="card">
            <div class="section-head"><h2 class="card-title">${icon('info', 'icon-sm')} Lo que se valida</h2></div>
            <div class="ss-rules">
              ${X.validations.map((v) => `<div class="ss-rule">${icon('check', 'icon-sm')}<div><b>${v.label}</b><small>${v.rule}</small></div></div>`).join('')}
            </div>
          </div>
          <div class="ss-panel">
            <div class="ss-panel-head">${icon('alert', 'icon-sm')}<b>Salir sin guardar</b></div>
            <p>“Seguir editando” o “Salir sin guardar”. Aplica al botón de volver y al gesto del sistema.</p>
          </div>
          <div class="ss-panel">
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
      const body = view === 'live' ? live(ctx.role) : view === 'review' ? review(ctx.role) : prestart(ctx.role);
      return `<section class="page ss ss-base">
        ${head(view, ctx.role)}
        ${bar(view, ctx.role)}
        ${body}
      </section>`;
    },
  });
})();
