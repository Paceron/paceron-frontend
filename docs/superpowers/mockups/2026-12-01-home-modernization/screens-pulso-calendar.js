// Calendario — dirección Pulso: el día de hoy en el panel de tinta y el mes a
// todo el ancho, con el nombre de cada sesión a la vista.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const C = window.CAL;
  const icon = (n, c = 'icon-sm') => window.PACERON.icon(n, c);
  const go = (s, v) => window.PACERON.href(s, v);
  const href = (v) => go('calendar', v);
  const U = window.PULSO;

  function head(ctx, view) {
    const label = { week: C.weekLabel, day: 'Martes 1 de diciembre' }[view] || C.monthLabel;
    return `<header class="u-calhead">
      <h1>${ctx.role === 'trainer' ? 'Entrenamientos' : 'Mis entrenamientos'}</h1>
      <div class="nav-dates"><button class="icon-btn" data-noop aria-label="Período anterior">${icon('chevron-left', '')}</button><b>${label}</b><button class="icon-btn" data-noop aria-label="Período siguiente">${icon('chevron', '')}</button>${view === 'month' || view === 'detail' ? '' : '<button class="btn btn-quiet btn-sm" data-noop>Hoy</button>'}</div>
      <nav class="cal-seg" aria-label="Vista del calendario">${[['month', 'Mes'], ['week', 'Semana'], ['day', 'Día']].map(([v, l]) => `<a href="${href(v)}"${v === view ? ' aria-current="true"' : ''}>${l}</a>`).join('')}</nav>
      ${ctx.role === 'trainer' ? `<div class="u-filters">${U.select('Todos los equipos')}${U.select('Todos los grupos')}<a class="btn btn-tonal btn-sm" href="${go('team', 'groups')}" aria-label="Abrir el calendario de un grupo">${icon('calendar')}<span>Abrir grupo</span></a></div>` : ''}
    </header>`;
  }

  // Aviso del mes: solo dos presenciales a la misma hora chocan.
  const clash = (role) => (role === 'trainer' ? C.clashes().map((c) => `<p class="u-clash">${icon('alert')}<span><b>${c.day}</b>: ${c.names} se superponen.</span><a class="btn btn-quiet btn-sm" href="${href('day')}">Ver el día</a></p>`).join('') : '');

  // Hoy: una columna por sesión. En el día lleva además la línea de horas.
  const FROM = 6;
  const TO = 21;
  const at = (t) => { const [h, m] = t.split(':').map(Number); return ((h + m / 60 - FROM) / (TO - FROM)) * 100; };
  const track = (items) => `<div class="u-track" aria-hidden="true"><div class="lane">${items.filter((a) => a.time).map((a) => `<i${C.tag(a)} style="left:${at(a.time).toFixed(2)}%;width:${(at(a.end) - at(a.time)).toFixed(2)}%"></i>`).join('')}</div>
      <div class="hours">${[6, 9, 12, 15, 18, 21].map((h) => `<span class="num" style="left:${((h - FROM) / (TO - FROM)) * 100}%">${String(h).padStart(2, '0')}</span>`).join('')}</div></div>`;

  function today(role, withTrack) {
    const { items } = C.days[role][1];
    const trainer = role === 'trainer';
    // Una sola lima: la sesión que está por empezar.
    const action = (a, i) => {
      if (!trainer) return `<a class="btn btn-primary btn-sm" href="${go('session', 'prestart')}">Ver entrenamiento</a>`;
      return a.inPerson
        ? `<a class="btn ${i ? 'btn-tonal' : 'btn-primary'} btn-sm" href="${go('attendance', 'registro')}">${icon('qr')}Asistencia</a>`
        : '<button class="btn btn-quiet btn-sm" data-noop>Abrir en el grupo</button>';
    };
    return `<section class="u-now is-day" aria-label="Sesiones de hoy">
      <header><h2>Hoy, martes 1</h2><span>${C.plural(items.length, 'sesión', 'sesiones')}</span></header>
      ${withTrack ? track(items) : ''}
      <div class="u-today">${items.map((a, i) => `<article>
        <p class="u-clock">${a.time ? `<b class="num">${a.time}</b><span>hasta las <span class="num">${a.end}</span></span>` : '<b class="is-text">Sin horario</b>'}</p>
        <h3>${a.title}</h3>
        <p class="u-where">${trainer ? C.grp(a.group) : ''}${C.mode(a.inPerson ? 'Presencial' : 'Asíncrona')}${a.place ? `<span>${a.place}</span>` : ''}</p>
        ${action(a, i)}</article>`).join('')}</div>
    </section>`;
  }

  function month(ctx) {
    const cells = C[ctx.role].cells.map((cell) => {
      if (!cell) return '<div class="cm-cell is-empty"></div>';
      const evs = cell.events;
      const shown = evs.slice(0, 2).map((ev) => `<div class="cm-ev ${ev.cancelled ? 'is-cancelled' : ''}"${C.tag(ev)}>${ev.t ? `<i>${ev.t}</i>` : ''}<span>${ev.title}</span></div>`).join('');
      return `<div class="cm-cell${cell.today ? ' is-today' : ''}">
        ${evs.some((e) => e.collision) ? `<span class="cm-collision" title="Dos presenciales a la misma hora">${icon('alert', '')}</span>` : ''}
        <span class="cm-num">${cell.day}</span>
        <div class="cm-events">${shown}${evs.length > 2 ? `<span class="cm-more">+${evs.length - 2} más</span>` : ''}</div>
        ${evs.length ? `<span class="cm-count">${evs.length}</span>` : ''}
      </div>`;
    }).join('');
    return `<div class="card flush cal-month" aria-label="${C.monthLabel}">
      <div class="cm-weekdays">${C.dow.map((d) => `<span>${d}</span>`).join('')}</div>
      <div class="cm-grid">${cells}</div>
      <footer>${C.key()}</footer>
    </div>`;
  }

  // En el teléfono la grilla solo cuenta: los nombres van en esta lista.
  const upcoming = (role) => `<div class="u-only-narrow">${U.panel('Próximos días', `<div class="u-rows">${C[role].upcoming.filter((u) => u.when !== 'Hoy').map((u) => `<a href="${href('day')}"><p><b>${u.title}</b><small>${u.when}, ${u.time}${role === 'trainer' ? ` · ${C.grp(u.group)}` : ''}</small></p>${icon('chevron')}</a>`).join('')}</div>`)}</div>`;

  function week(ctx) {
    return `<div class="cal-week">${C[ctx.role].week.map((day) => `<div class="cw-col${day.today ? ' is-today' : ''}"><div class="cw-head"><b>${C.dow[day.dow]}</b><span>${day.day}</span></div>
      <div class="cw-body">${day.events.length ? day.events.map((ev) => `<div class="cw-ev${ev.collision ? ' is-clash' : ''}${ev.cancelled ? ' is-cancelled' : ''}"${C.tag(ev)}>
        <span class="cw-time">${C.when(ev)}</span><b>${ev.title}</b><small>${ev.cancelled ? C.meta(ev, ctx.role) : ev.location || ev.kind}</small></div>`).join('') : '<div class="cw-rest">Sin sesiones</div>'}</div></div>`).join('')}</div>
      ${C.key()}`;
  }

  function detail(ctx) {
    const isT = ctx.role === 'trainer';
    const evs = window.CAL[ctx.role].day;
    const main = evs[0];
    const rows = evs.map((ev, i) => `<div class="cal-assign-row ${i === 0 ? 'is-on' : ''} ${ev.cancelled ? 'is-cancelled' : ''}"${C.tag(ev)}>
      <time>${C.when(ev)}</time>
      <div><b>${ev.title}</b><small>${ev.group}${ev.cancelled ? ` · ${ev.reason}` : ''}</small></div>
      <div class="end">${ev.collision ? '<span class="pill pill-amber">Cruce</span>' : ''}<span class="pill cal-status ${ev.state === 'next' ? 'pill-accent' : ev.cancelled ? 'pill-rose' : ''}">${ev.state === 'next' ? 'Ahora' : ev.cancelled ? 'Cancelada' : ev.kind}</span>${icon('chevron')}</div>
    </div>`).join('');
    const facts = [['Grupo', main.group], ['Tipo', main.kind], ['Horario', window.CAL.range(main)], ['Lugar', main.location || 'Sin lugar']];
    const actions = isT
      ? `<a class="btn btn-primary ss-app" href="${window.PACERON.href('session', 'prestart')}">${icon('play', 'icon-sm')} Iniciar entrenamiento</a>
         <a class="btn btn-primary ss-web" href="${window.PACERON.href('attendance', 'registro')}">${icon('qr', 'icon-sm')} Tomar asistencia</a>
         <button class="btn btn-ghost" data-noop>${icon('edit', 'icon-sm')} Editar</button>
         <div class="end-group"><button class="btn is-danger" data-noop>Cancelar sesión</button></div>`
      : `<a class="btn btn-primary" href="${window.PACERON.href('session', 'prestart')}">Ver entrenamiento</a>`;
    return `<div class="cal-detail">
      ${month(ctx)}
      <div class="cal-modal" role="dialog" aria-modal="true" aria-labelledby="cal-detail-title">
        <div class="cal-modal-veil"></div>
        <div class="cal-modal-card">
          <div class="cal-modal-head">
            <div><span class="k">Martes · Día 1</span><h2 id="cal-detail-title">1 de diciembre</h2><p class="small muted">${C.plural(evs.length, 'sesión', 'sesiones')}</p></div>
            ${isT ? `<button class="btn btn-quiet is-danger btn-sm" data-noop>${icon('trash', 'icon-sm')} Vaciar día</button>` : ''}<button class="icon-btn" data-noop aria-label="Cerrar detalle">${icon('close')}</button>
          </div>
          <div class="cal-assign-list">${rows}</div>
          <div class="cal-assign-panel">
            <div class="section-head"><h3 class="card-title">${main.title}</h3></div>
            <div class="cal-detail-facts">${facts.map(([k, v]) => `<div class="cal-detail-fact"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('')}</div>
            <div class="cal-actions ${isT ? '' : 'cal-actions--pair'}">${actions}</div>
          </div>
        </div>
      </div>
    </div>`;
  }

  S.pulso = S.pulso || {};
  S.pulso.calendar = (ctx) => {
    const view = ctx.view || 'month';
    const { role } = ctx;
    const body = {
      month: () => `${today(role)}${clash(role)}${month(ctx)}${upcoming(role)}`,
      week: () => `${clash(role)}${week(ctx)}`,
      day: () => `${U.load(role)}${today(role, true)}`,
      detail: () => detail(ctx),
    }[view];
    return `<section class="page cal cal-pulso is-${view}">${head(ctx, view)}${body()}</section>`;
  };
})();
