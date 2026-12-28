// Calendario y Asistencia — dirección Paceron.
// Calendario: el detalle del día deja de ser un modal; en 1280 acompaña al mes
// y en angosto va debajo o en su propia vista.
// Asistencia: solo presenciales. La app conoce dos estados, «Asistió» y «Sin
// confirmar»; no existe «Ausente».
(function () {
  const P = window.PACERON;
  const X = window.PACERON_DATA;
  const icon = (n, c = 'icon-sm') => P.icon(n, c);
  const href = (s, v) => P.href(s, v);
  const select = (label) => `<button class="pc-select" data-noop>${label}${icon('chevron-down')}</button>`;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  // ------------------------------------------------------------- calendario
  const when = (a) => (a.time ? `${a.time} a ${a.end}` : 'Sin horario');

  const assignment = (a, day, role) => {
    const actions = a.cancelled ? '' : role === 'trainer'
      ? `${a.inPerson && day.today ? `<a class="btn btn-tonal" href="${href('attendance', 'registro')}">${icon('qr')}Asistencia</a>` : ''}<button class="btn btn-quiet" data-noop>Abrir en el grupo</button>`
      : day.today ? `<a class="btn btn-tonal" href="${href('session', 'prestart')}">Ver entrenamiento</a>` : '';
    return `<article class="cd-item${a.cancelled ? ' is-off' : ''}"${window.CAL.tag(a)}>
      <p class="cd-when num">${when(a)}</p>
      <div><h3>${a.title}</h3><p>${role === 'trainer' ? `${window.CAL.grp(a.group)} ` : ''}${window.CAL.mode(a.inPerson ? 'Presencial' : 'Asíncrona')}</p>${a.place ? `<p>${icon('pin')}${a.place}</p>` : ''}
        ${a.cancelled ? `<p class="cd-off">Cancelada: ${a.cancelled.toLowerCase()}</p>` : ''}
        ${actions ? `<div class="cd-acts">${actions}</div>` : ''}</div>
    </article>`;
  };

  const dayPanel = (day, role) => `<section class="card pc-card cd-panel" aria-label="Detalle del día">
      <header class="pc-card-head"><h2>${day.long} ${day.n}</h2><span class="muted small">${plural(day.items.length, 'sesión', 'sesiones')}</span></header>
      ${day.clash ? `<p class="cd-clash">${icon('alert')}<span>Hay dos presenciales a la misma hora.</span></p>` : ''}
      ${day.items.length ? day.items.map((a) => assignment(a, day, role)).join('') : '<p class="cd-none">Sin sesiones este día.</p>'}
    </section>`;

  const calHead = (view, role, label) => `<header class="cd-head">
      <h1>${role === 'trainer' ? 'Entrenamientos' : 'Mis entrenamientos'}</h1>
      <div class="cd-nav"><button class="icon-btn" data-noop aria-label="Anterior">${icon('chevron-left', '')}</button><b>${label}</b><button class="icon-btn" data-noop aria-label="Siguiente">${icon('chevron', '')}</button><button class="pc-select" data-noop>Hoy</button></div>
      <nav class="cal-seg" aria-label="Vista del calendario">${[['month', 'Mes'], ['week', 'Semana'], ['day', 'Día']].map(([v, l]) => `<a href="${href('calendar', v)}"${v === view ? ' aria-current="true"' : ''}>${l}</a>`).join('')}</nav>
      <div class="cd-tools">${select(role === 'trainer' ? 'Equipos' : 'Todos los equipos')}${role === 'trainer' ? `${select('Grupos')}<button class="btn btn-primary" data-noop>${icon('calendar')}<span>Abrir grupo</span></button>` : ''}</div>
    </header>`;

  const chip = (a) => `<span class="cd-chip${a.cancelled ? ' is-off' : ''}"${window.CAL.tag(a)}>${a.time ? `<i class="num">${a.time}</i> ` : ''}${a.title}</span>`;

  const month = (days, role) => {
    const today = days[1];
    return `<div class="cd-month-layout">
      <section class="card flush cd-month" aria-label="Diciembre 2026">
        <div class="cd-dow" aria-hidden="true">${['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => `<span>${d}</span>`).join('')}</div>
        <div class="cd-grid">${days.map((day) => {
    const more = day.items.length - 2;
    return `<button class="cd-cell${day.today ? ' is-today' : ''}${day.inMonth ? '' : ' is-out'}" data-noop aria-label="${day.long} ${day.n}: ${plural(day.items.length, 'sesión', 'sesiones')}${day.clash ? ', con horarios superpuestos' : ''}"${day.today ? ' aria-pressed="true"' : ''}>
            <span class="cd-num num">${day.n}${day.clash ? icon('alert') : ''}</span>
            ${day.items.slice(0, 2).map(chip).join('')}${more > 0 ? `<strong>+${more} más</strong>` : ''}
            <span class="cd-count num${day.items.length ? '' : ' is-zero'}">${day.items.length || ''}</span></button>`;
  }).join('')}</div>
        <footer class="cd-key">${window.CAL.key()}</footer>
      </section>
      ${dayPanel(today, role)}</div>`;
  };

  const week = (days, role) => `<section class="card flush cd-weekcard"><div class="cd-week">${days.slice(0, 7).map((day) => `<section class="cd-col${day.today ? ' is-today' : ''}">
      <h2><span>${day.dow}</span> <b class="num">${day.n}</b>${day.clash ? `<em>${icon('alert')}<span class="pc-sr">Horarios superpuestos</span></em>` : ''}</h2>
      ${day.items.length ? day.items.map((a) => `<a class="cd-block${a.cancelled ? ' is-off' : ''}"${window.CAL.tag(a)} href="${href('calendar', 'day')}"><span class="num">${when(a)}</span><b>${a.title}</b><small>${a.cancelled ? 'Cancelada' : role === 'trainer' ? a.group : a.inPerson ? 'Presencial' : 'Asíncrona'}</small></a>`).join('') : '<p>Sin sesiones</p>'}
    </section>`).join('')}</div><footer class="cd-key">${window.CAL.key()}</footer></section>`;

  // Al lado del día, lo que viene: para no volver al mes a cada rato.
  const nextDays = (days, role) => `<section class="card pc-card"><header class="pc-card-head"><h2>Lo que sigue</h2><a class="pc-link" href="${href('calendar', 'week')}">Semana${icon('chevron')}</a></header>
      <div class="list">${days.slice(2, 6).flatMap((day) => day.items.filter((a) => !a.cancelled).map((a) => `<a class="row pc-next" href="${href('calendar', 'day')}"><span class="time">${day.dow} ${day.n}</span><span class="row-main"><b>${a.title}</b><small>${role === 'trainer' ? `${window.CAL.grp(a.group)} ` : ''}${a.time ?? 'Sin horario'}</small></span>${icon('chevron')}</a>`)).join('')}</div></section>`;

  function calendar(ctx) {
    const days = X.calendar[ctx.role];
    const view = ['month', 'week', 'day'].includes(ctx.view) ? ctx.view : 'month';
    const label = { month: 'Diciembre 2026', week: '30 nov al 6 dic', day: 'Martes 1 de diciembre' }[view];
    const body = view === 'month' ? month(days, ctx.role) : view === 'week' ? week(days, ctx.role) : `<div class="cd-day pc-cols">${dayPanel(days[1], ctx.role)}<aside class="stack">${nextDays(days, ctx.role)}</aside></div>`;
    return `<section class="pc page cd">${calHead(view, ctx.role, label)}${body}</section>`;
  }

  // ------------------------------------------------------------- asistencia
  const A = window.ATT;
  const now = { title: 'Fondo suave', sub: 'Runners Mendoza · General', time: '07:00', end: '08:00' };

  function pick() {
    const others = A.sessions.filter((s) => !s.current);
    const row = (s) => `<a href="${href('attendance', 'registro')}"><span class="time num">${s.day === 'Hoy' ? s.time : s.dateShort}</span><span class="row-main"><b>${s.name}</b><small>${window.CAL.grp(s.group)}${s.day === 'Hoy' ? '' : ` ${s.time}`}</small></span>
        <span class="bar" aria-hidden="true"><span${window.TEAM.low((s.attended / s.total) * 100)} style="width:${Math.round((s.attended / s.total) * 100)}%"></span></span><b class="num">${s.attended ? `${s.attended} de ${s.total}` : `${s.total} esperados`}</b>${icon('chevron')}</a>`;
    return `<section class="pc page"><header class="page-head"><h1>Asistencia</h1></header>
      <section class="pc-hero" aria-label="Sesión de ahora">
        <div class="pc-hero-time"><span>Hoy</span><b class="num">${now.time}</b><small class="num">hasta las ${now.end}</small></div>
        <div class="pc-hero-copy"><h2>${now.title}</h2><p>${now.sub}</p><p>${A.done.length} de ${A.rows.length} ya asistieron</p></div>
        <div class="pc-hero-actions"><div><a class="btn btn-primary" href="${href('attendance', 'registro')}">${icon('check')}Tomar asistencia</a></div></div>
      </section>
      <section class="card pc-card at-others"><header class="pc-card-head"><h2>Otras sesiones</h2><div>${select('Runners Mendoza')}${select('Todos los grupos')}</div></header>
        <h3>Hoy</h3>${others.filter((s) => s.day === 'Hoy').map(row).join('')}
        <h3>Anteriores</h3>${others.filter((s) => s.day !== 'Hoy').map(row).join('')}</section>
    </section>`;
  }

  function register() {
    const { done, open } = A;
    return `<section class="pc page at-page">
      <header class="at-head"><a class="icon-btn" href="${href('attendance', 'seleccion')}" aria-label="Elegir otra sesión">${icon('chevron-left', '')}</a>
        <div><h1>${now.title}</h1><p>Hoy, ${now.time} · ${now.sub}</p></div>
        <button class="btn btn-tonal at-qr-open" data-noop>${icon('qr')}Código QR</button></header>
      <div class="pc-cols">
        <section class="card pc-card at-list">
          <header class="pc-card-head"><h2>${done.length} de ${A.rows.length} asistieron</h2><button class="icon-btn" data-noop aria-label="Actualizar">${icon('refresh', '')}</button></header>
          <label class="pc-search">${icon('search')}<input type="search" placeholder="Filtrar por nombre" aria-label="Filtrar por nombre"></label>
          <h3>Sin confirmar <span class="num">${open.length}</span></h3>
          ${open.map((r) => `<label class="at-row"><input type="checkbox"${r.marked ? ' checked' : ''}><span class="avatar">${r.initials}</span><b>${r.name}</b></label>`).join('')}
          <h3>Asistieron <span class="num">${done.length}</span></h3>
          ${done.map((r) => `<div class="at-row"><span class="at-ok">${icon('check')}</span><span class="avatar">${r.initials}</span><span><b>${r.name}</b><small>${r.source === 'QR' ? 'Con QR' : 'Cargada a mano'}, <span class="num">${r.at}</span></small></span><button class="icon-btn" data-noop aria-label="Eliminar la asistencia de ${r.name}">${icon('trash')}</button></div>`).join('')}
        </section>
        <aside class="stack at-side"><section class="card pc-card"><header class="pc-card-head"><h2>Código QR de la sesión</h2></header>
          <div class="at-qr">${P.qr()}</div><p class="pc-foot">Cada corredor lo escanea desde la app.</p>
          <div class="at-qr-acts"><button class="btn btn-quiet" data-noop>${icon('download')}PDF</button><button class="btn btn-quiet" data-noop>${icon('send')}Compartir</button></div></section></aside>
      </div>
      <div class="at-save"><p><b>2 marcados</b><span>Todavía no se guardaron</span></p><button class="btn btn-primary" data-noop>Guardar asistencia</button></div>
    </section>`;
  }

  const runner = () => `<section class="pc page"><header class="page-head"><h1>Asistencia</h1></header>
      <section class="pc-hero at-runner"><div class="pc-hero-time"><span>Hoy</span><b class="num">07:00</b><small class="num">hasta las 08:00</small></div>
        <div class="pc-hero-copy"><h2>Fondo suave</h2><p>Atletas del Río · General</p></div>
        <div class="pc-hero-actions"><div class="pc-only-web"><p>Escaneá el código desde la app.</p></div><div class="pc-only-app"><button class="btn btn-primary" data-noop>${icon('qr')}Escanear código</button></div></div></section>
      <p class="pc-foot">Tu entrenador muestra el código al empezar. Si no podés escanearlo, pedile que te marque a mano.</p></section>`;

  Object.assign(window.SCREENS.paceron, {
    calendar,
    attendance: (ctx) => (ctx.role === 'runner' ? runner() : ctx.view === 'seleccion' ? pick() : register()),
  });
})();
