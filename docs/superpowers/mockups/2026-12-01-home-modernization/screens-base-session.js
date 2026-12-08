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

  function notice(text, tone) {
    return `<div class="ss-toast" data-tone="${tone || 'quiet'}">${icon(tone === 'ok' ? 'check-circle' : tone === 'amber' ? 'alert' : 'info', 'icon-sm')}<span>${text}</span></div>`;
  }

  function identity(role) {
    return `<div class="card ss-identity">
      <p class="ss-identity-date">${X.meta.date}${X.meta.time ? ` · ${X.meta.time}` : ''} · ${X.meta.kind}</p>
      <h2 class="ss-identity-name">${X.meta.title}</h2>
      <div class="ss-identity-scope">
        <span>${icon('users', 'icon-sm')}${teamFor(role)}</span>
        <span>${icon('users', 'icon-sm')}${X.meta.group}</span>
        ${X.meta.place ? `<span class="is-link">${icon('pin', 'icon-sm')}${X.meta.place}</span>` : ''}
      </div>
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
    return `<div class="card b-states-card">
      <div class="b-states-head"><span class="b-panel-icon">${icon('info', 'icon-sm')}</span><b>Estados del pie</b><span class="b-panel-sub">lo que puede encontrar al entrar</span></div>
      <div class="b-states">${list.map((st) => `<div class="b-state">
        <b>${st.label}</b>
        <p>${st.when}. ${st.foot}</p>
      </div>`).join('')}</div>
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
    </div>`;
  }

  function prestart(role) {
    const web = role === 'trainer'
      ? notice('El inicio y registro del entrenamiento solo está disponible en la app nativa', 'ok')
      : notice('El registro en vivo y el GPS solo están disponibles en la app nativa', 'ok');
    const action = role === 'trainer'
      ? `<button class="btn btn-primary" data-noop style="justify-content:center;width:100%">${icon('play', 'icon-sm')} Iniciar sesión</button>
         <p class="ss-action-note">Ya abierta: «Reanudar sesión», mismo Play. Al abrir se dispara el POST que habilita el ingreso de los corredores.</p>`
      : `<button class="btn btn-primary" data-noop style="justify-content:center;width:100%">${icon('play', 'icon-sm')} Empezar</button>
         <p class="ss-action-note">El Play pide permiso de GPS. Si se niega, la sesión corre igual pero sin distancias. Cerrada: candado con «El entrenador ya cerró esta sesión»; con registro: botón «Registro de Sesión».</p>`;
    return `<div class="stack ss-prestart">
      ${identity(role)}
      ${web}
      ${planCard()}
      ${role === 'trainer'
        ? participants(false)
        : `<div class="card">
            <div class="section-head"><h2 class="card-title">${icon('whistle', 'icon-sm')} Entrenador</h2></div>
            <div class="ss-athlete"><span class="avatar accent">DM</span><div><b>Demo Paceron</b><small>Dueño del equipo · comparte su ubicación</small></div></div>
          </div>`}
      <div class="card ss-action">
        ${action}
      </div>
      ${poseStates(role)}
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
    const ruler = [
      ['Listo', '“Iniciar serie” + Saltear. Al tocar Play arranca una cuenta de 3 s que se puede cancelar.'],
      ['Pausa', 'Saltear + Reanudar / Finalizar. El tiempo se guarda al pausar y al salir a la vista general.'],
      ['En curso', 'Pausar / Finalizar por deslizamiento. El GPS suma solo mientras corre la serie.'],
      ['GPS sin señal', '“Sin señal GPS — esta serie no registra distancia”. No frena el registro.'],
      ['Saltear', 'Una serie o todo el ejercicio; queda como omitida y se puede cargar en la revisión.'],
      ['Cuenta regresiva', '“Empezamos en 3” antes de arrancar, con “Cancelar inicio”.'],
    ];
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
        <div class="card b-states-card">
          <div class="b-states-head"><span class="b-panel-icon">${icon('refresh', 'icon-sm')}</span><b>Estados del reloj y la conexión</b></div>
          <div class="b-states">${ruler.map(([label, foot]) => `<div class="b-state"><b>${label}</b><p>${foot}</p></div>`).join('')}</div>
          <p class="ss-note" style="margin-top:10px">Si el entrenador finaliza la sesión desde su app, se corta y queda como interrumpida, con lo registrado hasta ahí. Sin conexión se guarda local y se reintenta al cerrar.</p>
        </div>
      </div>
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
      <div class="card ss-review-head">
        <div>
          <p class="ss-eyebrow">${X.meta.date} · ${X.meta.time} · ${X.meta.kind}</p>
          <div class="ss-review-title-row">
            <h2 class="ss-title">${X.meta.title}</h2>
            ${role === 'trainer'
              ? `<span class="ss-badge" data-tone="rose">${icon('alert', 'icon-sm')} Sesión interrumpida</span>`
              : `<span class="ss-badge" data-tone="ok">${icon('check-circle', 'icon-sm')} Sesión completada</span>`}
          </div>
          <p class="small muted">${teamFor(role)} · ${X.meta.group}${role === 'trainer' ? ' · Lucía Fernández' : ''}</p>
          <p class="small muted">${role === 'trainer' ? 'Modo revisión: la sesión ya se cerró (completa o interrumpida).' : 'Revisión con datos cargados. En modo manual el mismo listado arranca vacío.'}</p>
        </div>
        <div class="ss-review-total">${X.counts().completed}/${X.plan.sets}<small>Series registradas</small></div>
      </div>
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
      return `<section class="page ss ss-base is-${view}">
        ${head(view, ctx.role)}
        ${bar(view, ctx.role)}
        ${body}
      </section>`;
    },
  });
})();
