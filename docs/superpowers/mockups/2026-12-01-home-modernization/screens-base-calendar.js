// Calendario — dirección Base: el diseño familiar, adaptado a cada viewport.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('calendar', v);

  function bar(ctx, view) {
    const trainer = ctx.role === 'trainer';
    const seg = ['month', 'week', 'day']
      .map((v) => `<a href="${href(v)}" ${v === view ? 'aria-current="true"' : ''}>${v === 'month' ? 'Mes' : v === 'week' ? 'Semana' : 'Día'}</a>`)
      .join('');
    const label = view === 'week' ? '01/12 – 07/12' : view === 'day' ? 'Martes, 1 de diciembre' : window.CAL.monthLabel;
    return `<div class="cal-bar">
      <div class="cal-nav">
        <button class="icon-btn" data-noop aria-label="Período anterior">${icon('chevron-left')}</button>
        <span class="cal-period">${label}</span>
        <button class="icon-btn" data-noop aria-label="Período siguiente">${icon('chevron')}</button>
        <button class="btn btn-ghost btn-sm" data-noop>Hoy</button>
      </div>
      <div class="page-actions">
        <div class="cal-seg" role="group" aria-label="Vista">${seg}</div>
        ${trainer ? `<button class="btn btn-ghost btn-sm" data-noop>${icon('calendar', 'icon-sm')} Abrir grupo</button>` : ''}
      </div>
    </div>`;
  }

  function context(ctx) {
    const f = window.CAL[ctx.role].filters;
    const trainer = ctx.role === 'trainer';
    return `<div class="cal-context">
      <div class="cal-select ${trainer ? '' : 'is-readonly'}"><span class="k">Equipo</span><b>${f.team}</b>${trainer ? icon('chevron-down', 'icon-sm') : ''}</div>
      <div class="cal-select ${trainer ? '' : 'is-readonly'}"><span class="k">Grupo</span><b>${f.group}</b>${trainer ? icon('chevron-down', 'icon-sm') : ''}</div>
    </div>`;
  }

  function summary(ctx) {
    if (ctx.role !== 'trainer') return '';
    const t = window.CAL.trainer.totals;
    const tiles = [
      ['Hoy', 3, 'calendar'],
      ['Próximos 7 días', 7, 'calendar'],
      ['Equipos con agenda', 1, 'users'],
      ['Conflictos', t.conflicts, 'alert'],
    ];
    return `<div class="card b-cal-summary">
      <div class="b-cal-sum-head">
        <span class="b-panel-icon">${icon('chart', 'icon-sm')}</span>
        <b>Resumen</b>
        <div class="b-cal-sum-actions">
          <a class="b-sum-action" href="${window.PACERON.href('history', 'list')}">${icon('history', 'icon-sm')} Historial</a>
          <a class="b-sum-action" href="${window.PACERON.href('attendance', 'registro')}">${icon('qr', 'icon-sm')} Asistencia</a>
          <a class="b-sum-action" href="${window.PACERON.href('catalog', 'sessions')}">${icon('book', 'icon-sm')} Sesiones</a>
        </div>
      </div>
      <div class="b-cal-sum-tiles">
        ${tiles.map(([label, value, ic]) => `<div class="b-cal-sum-tile">
          <span class="b-cal-sum-icon">${icon(ic, 'icon-sm')}</span>
          <div><small>${label}</small><b class="num">${value}</b></div>
        </div>`).join('')}
      </div>
    </div>`;
  }

  function eventLine(ev) {
    return `<div class="cm-ev ${ev.cancelled ? 'is-cancelled' : ''}"><i>${ev.t}</i><span title="${ev.title}">${ev.title}</span></div>`;
  }

  function month(ctx) {
    const cal = window.CAL[ctx.role];
    const totals = window.CAL[ctx.role].totals;
    const cells = cal.cells.map((cell) => {
      if (!cell) return '<div class="cm-cell is-empty"></div>';
      const today = cell.day === window.CAL.today;
      const evs = cell.events.filter((e) => !e.rest);
      const shown = evs.slice(0, 2).map(eventLine).join('');
      const more = evs.length > 2 ? `<span class="cm-more">+${evs.length - 2} más</span>` : '';
      const dots = evs.slice(0, 4).map((e) => `<i class="${e.cancelled ? 'is-cancelled' : ''}"></i>`).join('');
      const collision = evs.some((e) => e.collision) ? `<span class="cm-collision" title="Cruce de horario">${icon('alert')}</span>` : '';
      const closed = evs.length && evs.every((e) => e.cancelled);
      const rest = cell.rest ? '<span class="cm-rest"><span>Descanso</span></span>' : '';
      return `<div class="cm-cell ${today ? 'is-today' : ''} ${closed ? 'is-cancelled' : ''}">
        ${collision}
        <span class="cm-num">${cell.day}</span>
        ${rest}
        <div class="cm-events">${shown}${more}</div>
        <div class="cm-dots">${dots}</div>
      </div>`;
    }).join('');
    const meta = ctx.role === 'trainer'
      ? `${totals.sessions} sesiones · ${totals.conflicts} ${totals.conflicts === 1 ? 'cruce' : 'cruces'}`
      : `${totals.sessions} sesiones planificadas`;
    return `<div class="card flush cal-month">
      <div class="cm-head"><b>${window.CAL.monthLabel}</b><span class="tiny muted">${meta}</span></div>
      <div class="cm-weekdays">${window.CAL.dow.map((d) => `<span>${d}</span>`).join('')}</div>
      <div class="cm-grid">${cells}</div>
      <p class="cm-note">Tocar un día abre el detalle. La agenda del día reúne todas las asignaciones del grupo.</p>
    </div>`;
  }

  function week(ctx) {
    const cal = window.CAL[ctx.role];
    const cols = cal.week.map((day) => {
      const evs = day.events.filter((e) => !e.rest);
      const today = day.day === window.CAL.today;
      const body = evs.length
        ? evs.map((ev) => `<div class="cw-ev ${ev.state === 'race' ? 'cw-race' : ''} ${ev.cancelled ? 'is-cancelled' : ''}">
            <span class="cw-time">${ev.t}</span><b>${ev.title}</b>
            <small>${ev.cancelled ? `Cancelada · ${ev.reason}` : ctx.role === 'trainer' ? `${ev.group} · ${ev.n} corredores` : `${ev.kind} · ${ev.n} ${ev.unit || 'min'}`}</small>
          </div>`).join('')
        : `<div class="cw-rest">${ctx.role === 'runner' ? 'Descanso' : 'Sin sesiones'}</div>`;
      return `<div class="cw-col ${today ? 'is-today' : ''}">
        <div class="cw-head"><b>${window.CAL.dow[day.dow]}</b><span>${day.day}</span></div>
        <div class="cw-body">${body}</div>
      </div>`;
    }).join('');
    return `<div class="cal-week">${cols}</div>`;
  }

  function day(ctx) {
    const evs = window.CAL[ctx.role].day.filter((ev) => !ev.rest);
    const rows = evs.map((ev) => `<div class="card cd-event-row ${ev.cancelled ? 'is-cancelled' : ''}">
      <div class="cd-ev-time"><b class="num">${ev.t}</b><small>${ev.e}</small></div>
      <div class="cd-ev-main">
        <b>${ev.title}</b>
        <small>${ctx.role === 'trainer' ? `${ev.group} · ${ev.kind} · ${ev.n} corredores` : `${ev.group} · ${ev.kind} · ${ev.n} ${ev.unit || 'min'}`}</small>
        ${ev.cancelled ? `<span class="cd-ev-cancel">Cancelada · ${ev.reason}</span>` : ''}
      </div>
      <div class="cd-ev-end">
        ${ev.state === 'next' ? '<span class="pill pill-accent">En curso</span>' : ev.state === 'race' ? '<span class="pill pill-ink">Competencia</span>' : ev.cancelled ? '<span class="pill pill-rose">Cancelada</span>' : `<span class="pill">${ctx.role === 'trainer' ? `${ev.n} anotados` : `${ev.n} ${ev.unit || 'min'}`}</span>`}
        ${icon('chevron', 'icon-sm')}
      </div>
    </div>`).join('');
    return `<div class="card b-day">
      <div class="b-panel-head">
        <span class="b-panel-icon">${icon('calendar', 'icon-sm')}</span>
        <b>${window.CAL.dowLong[1]} 1 de diciembre</b>
        <span class="pill pill-accent">Hoy</span>
        <span class="b-panel-sub">${evs.length} ${evs.length === 1 ? 'asignación' : 'asignaciones'}</span>
      </div>
      <div class="b-day-list">${rows || '<div class="empty">Sin asignaciones para este día.</div>'}</div>
    </div>`;
  }

  function detail(ctx) {
    const isT = ctx.role === 'trainer';
    const evs = window.CAL[ctx.role].day;
    const main = evs[0];
    const rows = evs.map((ev, i) => `<div class="cal-assign-row ${i === 0 ? 'is-on' : ''} ${ev.cancelled ? 'is-cancelled' : ''}">
      <time>${ev.t}</time>
      <div><b>${ev.title}</b><small>${ev.group} · ${ev.kind}${ev.cancelled ? ` · ${ev.reason}` : ''}</small></div>
      <div class="end">${ev.collision ? '<span class="pill pill-amber">Cruce</span>' : ''}<span class="pill cal-status ${ev.state === 'next' ? 'pill-accent' : ev.cancelled ? 'pill-rose' : ''}">${ev.state === 'next' ? 'En curso' : ev.cancelled ? 'Cancelada' : isT ? `${ev.n} anotados` : `${ev.n} ${ev.unit || 'min'}`}</span>${icon('chevron')}</div>
    </div>`).join('');
    const facts = isT
      ? [['Grupo', `${main.group}`], ['Ejercicios', `${main.exercises}`], ['Horario', `${main.t}–${main.e}`], ['Lugar', main.location || 'Sin sede']]
      : [['Tipo', main.kind], ['Duración', `${main.n} ${main.unit || 'min'}`], ['Ejercicios', `${main.exercises}`], ['Series', `${main.series}`]];
    const conflicts = [];
    evs.forEach((ev) => {
      if (!ev.collision) return;
      evs.forEach((other) => {
        if (other === ev) return;
        if (ev.t < other.e && other.t < ev.e) conflicts.push(`${ev.title} (${ev.t}–${ev.e}) y ${other.title} (${other.t}–${other.e})`);
      });
    });
    const alert = conflicts.length ? `<div class="cal-alert">${icon('alert', 'icon-sm')}<span><b>Cruce de horario.</b> ${[...new Set(conflicts)].join(' · ')}</span></div>` : '';
    const actions = isT
      ? `<a class="btn btn-primary" href="${window.PACERON.href('session', 'prestart')}">${icon('play', 'icon-sm')} Iniciar entrenamiento</a>
         <button class="btn btn-ghost" data-noop>${icon('edit', 'icon-sm')} Editar</button>
         <div class="end-group">
           <button class="btn is-danger" data-noop>${icon('trash', 'icon-sm')} Vaciar día</button>
           <button class="btn is-danger" data-noop>Cancelar sesión</button>
         </div>`
      : `<a class="btn btn-primary" href="${window.PACERON.href('session', 'prestart')}">${icon('play', 'icon-sm')} Iniciar entrenamiento</a>`;
    return `<div class="cal-detail">
      ${month(ctx)}
      <div class="cal-modal" role="dialog" aria-modal="true" aria-labelledby="cal-detail-title">
        <div class="cal-modal-veil"></div>
        <div class="cal-modal-card">
          <div class="cal-modal-head">
            <div><span class="k">Martes</span><h2 id="cal-detail-title">1 de diciembre</h2><p class="small muted">${evs.length} ${evs.length === 1 ? 'asignación' : 'asignaciones'} · ${window.CAL[ctx.role].filters.team} · ${window.CAL[ctx.role].filters.group}</p></div>
            <button class="icon-btn" data-noop aria-label="Cerrar detalle">${icon('close')}</button>
          </div>
          <div class="cal-assign-list">${rows}</div>
          <div class="cal-assign-panel">
            <div class="section-head"><h3 class="card-title">${main.title}</h3></div>
            <div class="cal-detail-facts">${facts.map(([k, v]) => `<div class="cal-detail-fact"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('')}</div>
            ${alert}
            <div class="cal-actions ${isT ? '' : 'cal-actions--pair'}">${actions}</div>
          </div>
        </div>
      </div>
    </div>`;
  }

  function upcoming(ctx) {
    const list = window.CAL[ctx.role].upcoming || [];
    return `<div class="card b-upcoming">
      <div class="b-upcoming-head">
        <b>Próximos entrenamientos</b>
      </div>
      <div class="b-upcoming-list">${list.map((u) => `<a class="b-upcoming-row" href="${window.PACERON.href('session', 'prestart')}">
        <div class="b-upcoming-main">
          <small>${u.when}${u.time ? ` · ${u.time}` : ''} · ${u.group}</small>
          <b>${u.title}</b>
          ${u.unit ? `<span>${u.n} ${u.unit}</span>` : `<span>${u.n} corredores · Presencial</span>`}
        </div>
        ${icon('chevron', 'icon-sm')}
      </a>`).join('')}</div>
    </div>`;
  }

  S.base = S.base || {};
  S.base.calendar = (ctx) => {
    const view = ctx.view || 'month';
    return `<section class="page cal cal-base">
      <div class="page-head">
        <div><h1>Calendario</h1><p class="sub">${ctx.d.team.name} · ${ctx.role === 'trainer' ? '2 grupos' : '1 grupo'}</p></div>
        ${bar(ctx, view)}
      </div>
      ${context(ctx)}
      ${view === 'detail' ? detail(ctx) : `${summary(ctx)}${view === 'week' ? week(ctx) : view === 'day' ? day(ctx) : `${month(ctx)}${upcoming(ctx)}`}`}
    </section>`;
  };
})();
