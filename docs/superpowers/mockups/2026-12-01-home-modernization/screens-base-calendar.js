// Calendario — dirección Base: el diseño familiar, adaptado a cada viewport.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('calendar', v);
  const HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

  function bar(ctx, view) {
    const trainer = ctx.role === 'trainer';
    const seg = ['month', 'week', 'day']
      .map((v) => `<a href="${href(v)}" ${v === view ? 'aria-current="true"' : ''}>${v === 'month' ? 'Mes' : v === 'week' ? 'Semana' : 'Día'}</a>`)
      .join('');
    return `<div class="cal-bar">
      <div class="cal-nav">
        <button class="icon-btn" data-noop aria-label="Período anterior">${icon('chevron-left')}</button>
        <span class="cal-period">${window.CAL.monthLabel}</span>
        <button class="icon-btn" data-noop aria-label="Período siguiente">${icon('chevron')}</button>
        <button class="btn btn-ghost btn-sm" data-noop>Hoy</button>
      </div>
      <div class="page-actions">
        <div class="cal-seg" role="group" aria-label="Vista">${seg}</div>
        ${trainer ? `<button class="btn btn-primary btn-sm">${icon('plus', 'icon-sm')} Nueva sesión</button>` : ''}
      </div>
    </div>`;
  }

  function summary(ctx) {
    const t = ctx.role === 'trainer' ? window.CAL.trainer.totals : window.CAL.runner.totals;
    const items = ctx.role === 'trainer'
      ? [['Sesiones del mes', t.sessions], ['Corredores', t.runners], ['Conflictos', '0']]
      : [['Sesiones planificadas', t.sessions], ['Completadas', t.done], ['Próxima', 'Hoy 07:00']];
    return `<div class="cal-summary">${items.map(([k, v]) => `<div><span class="k">${k}</span><span class="v">${v}</span></div>`).join('')}</div>`;
  }

  function eventLine(ev) {
    return `<div class="cm-ev"><i>${ev.t}</i><span>${ev.title}</span></div>`;
  }

  function month(ctx) {
    const cal = window.CAL[ctx.role];
    const cells = cal.cells.map((cell) => {
      if (!cell) return '<div class="cm-cell is-empty"></div>';
      const today = cell.day === window.CAL.today;
      const evs = cell.events.filter((e) => !e.rest);
      const shown = evs.slice(0, 2).map(eventLine).join('');
      const more = evs.length > 2 ? `<span class="cm-more">+${evs.length - 2} más</span>` : '';
      const dots = evs.slice(0, 4).map(() => '<i></i>').join('');
      return `<div class="cm-cell ${today ? 'is-today' : ''}">
        <span class="cm-num">${cell.day}</span>
        <div class="cm-events">${shown}${more}</div>
        <div class="cm-dots">${dots}</div>
      </div>`;
    }).join('');
    return `<div class="card flush cal-month">
      <div class="cm-head"><b>${window.CAL.monthLabel}</b><span class="tiny muted">Semana del 1 al 7 · vista de ejemplo</span></div>
      <div class="cm-weekdays">${window.CAL.dow.map((d) => `<span>${d}</span>`).join('')}</div>
      <div class="cm-grid">${cells}</div>
      <p class="cm-note">Tocar un día abre el detalle. La agenda del día reúne todas las asignaciones del grupo.</p>
    </div>`;
  }

  function week(ctx) {
    const cal = window.CAL[ctx.role];
    const cols = cal.week.map((day) => {
      const evs = day.events.filter((e) => !e.rest);
      const body = evs.length
        ? evs.map((ev) => `<div class="cw-ev ${ev.state === 'race' ? 'cw-race' : ''}">
            <span class="cw-time">${ev.t}</span><b>${ev.title}</b>
            <small>${ctx.role === 'trainer' ? `${ev.group} · ${ev.n} corredores` : `${ev.kind} · ${ev.n} ${ev.unit || 'min'}`}</small>
          </div>`).join('')
        : `<div class="cw-rest">${ctx.role === 'runner' ? 'Descanso' : 'Sin sesiones'}</div>`;
      return `<div class="cw-col">
        <div class="cw-head"><b>${window.CAL.dow[day.dow]}</b><span>${day.day}</span></div>
        <div class="cw-body">${body}</div>
      </div>`;
    }).join('');
    return `<div class="cal-week">${cols}</div>`;
  }

  function day(ctx) {
    const evs = window.CAL[ctx.role].day;
    const rows = HOURS.map((h) => {
      const list = evs.filter((ev) => parseInt(ev.t, 10) === h);
      const has = list.length > 0;
      const inside = list.map((ev) => `<div class="cd-event">
          <b>${ev.title}</b>
          <small>${ev.t}–${ev.e} · ${ctx.role === 'trainer' ? `${ev.group} · ${ev.kind}` : ev.kind}</small>
          ${ev.state === 'next' ? '<span class="pill pill-accent cd-state">Hoy</span>' : ev.state === 'race' ? '<span class="pill pill-ink cd-state">Competencia</span>' : `<span class="pill cd-state">${ctx.role === 'trainer' ? `${ev.n} anotados` : `${ev.n} ${ev.unit || 'min'}`}</span>`}
        </div>`).join('');
      return `<div class="cd-row ${list.length ? 'has-ev' : ''}">
        <span class="cd-hour">${String(h).padStart(2, '0')}:00</span>
        <div class="cd-slot ${has ? 'has' : ''}">${inside}</div>
      </div>`;
    }).join('');
    const side = ctx.role === 'trainer'
      ? `<div class="card">
          <h3 class="card-title">Resumen del día</h3>
          <div class="list">
            <div class="row"><div class="row-main"><b>3 sesiones</b><small>General y Avanzado</small></div><div class="row-end strong">14</div></div>
            <div class="row"><div class="row-main"><b>Corredores anotados</b><small>De 17 en el equipo</small></div><div class="row-end strong">14</div></div>
            <div class="row"><div class="row-main"><b>Conflictos</b><small>Sin cruces de horario</small></div><div class="row-end"><span class="pill pill-accent">0</span></div></div>
          </div>
        </div>
        <div class="card">
          <h3 class="card-title">Acciones</h3>
          <div class="stack" style="gap:8px">
            <a class="btn btn-primary" ${window.PACERON.href('session', 'prestart') ? `href="${window.PACERON.href('session', 'prestart')}"` : ''}>Abrir sesión</a>
            <a class="btn btn-ghost" href="${window.PACERON.href('attendance')}">Pasar asistencia</a>
            <a class="btn btn-ghost" href="${window.PACERON.href('team', 'roster')}">Ver corredores</a>
          </div>
        </div>`
      : `<div class="card">
          <h3 class="card-title">Tu miércoles</h3>
          <div class="list">
            <div class="row"><div class="row-main"><b>1 sesión</b><small>Fondo suave · 45 min</small></div><div class="row-end"><span class="pill pill-accent">Hoy</span></div></div>
            <div class="row"><div class="row-main"><b>Racha</b><small>7 días seguidos</small></div><div class="row-end strong">7</div></div>
            <div class="row"><div class="row-main"><b>Próxima competencia</b><small>Desafío 10K · 10 dic</small></div><div class="row-end"><span class="pill">9 días</span></div></div>
          </div>
        </div>
        <div class="card">
          <h3 class="card-title">Acciones</h3>
          <div class="stack" style="gap:8px">
            <a class="btn btn-primary" href="${window.PACERON.href('session', 'prestart')}">Ver entrenamiento</a>
            <a class="btn btn-ghost" href="${window.PACERON.href('team')}">Mi equipo</a>
          </div>
        </div>`;
    return `<div class="cal-day">
      <div class="card cd-rail">
        <div class="section-head"><h3 class="card-title">${window.CAL.dowLong[1]} 1 de diciembre</h3><span class="pill pill-accent">Hoy</span></div>
        ${rows}
      </div>
      <aside class="stack">${side}</aside>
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
      ${summary(ctx)}
      ${view === 'week' ? week(ctx) : view === 'day' ? day(ctx) : month(ctx)}
    </section>`;
  };
})();
