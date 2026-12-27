// Calendario — dirección Pista: la agenda se lee como una pista, con la hora mandando.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('calendar', v);

  function bar(ctx, view) {
    const seg = ['month', 'week', 'day']
      .map((v) => `<a href="${href(v)}" ${v === view ? 'aria-current="true"' : ''}>${v === 'month' ? 'Mes' : v === 'week' ? 'Semana' : 'Día'}</a>`)
      .join('');
    return `<div class="cal-bar">
      <div class="cal-nav">
        <button class="icon-btn" data-noop aria-label="Período anterior">${icon('chevron-left')}</button>
        <span class="cal-period">${view === 'week' ? window.CAL.weekLabel : view === 'day' ? 'Martes 1 dic' : window.CAL.monthLabel}</span>
        <button class="icon-btn" data-noop aria-label="Período siguiente">${icon('chevron')}</button>
      </div>
      <div class="page-actions">
        <button class="btn btn-ghost btn-sm" data-noop>Hoy</button>
        <div class="cal-seg" role="group" aria-label="Vista">${seg}</div>
      </div>
    </div>`;
  }

  function context(ctx) {
    const f = window.CAL[ctx.role].filters;
    if (ctx.role !== 'trainer') {
      return `<div class="cal-context">
        <div class="cal-select"><span class="k">Equipo</span><b>${f.team}</b></div>
        <div class="cal-select is-readonly"><span class="k">Grupo</span><b>${f.group}</b></div>
      </div>`;
    }
    const teams = f.teams.map(([name, short], i) => `<a href="#" data-noop class="${i === 0 ? 'is-on' : ''}" ${i === 0 ? 'aria-current="true"' : ''}>${short}</a>`).join('');
    return `<div class="cal-context">
      <div class="cal-seg" role="group" aria-label="Equipo">${teams}</div>
      <div class="cal-groupchips">${f.groups.map((g) => `<span class="cal-groupchip ${g === f.groups[0] ? 'is-on' : ''}">${g}</span>`).join('')}</div>
      <a class="btn btn-ghost btn-sm" href="${window.PACERON.href('team', 'groups')}">${icon('calendar', 'icon-sm')} Abrir grupo</a>
    </div>`;
  }

  function facts(ctx) {
    const t = ctx.role === 'trainer' ? window.CAL.trainer.totals : window.CAL.runner.totals;
    const items = ctx.role === 'trainer'
      ? [[String(t.today), 'Hoy'], [String(t.week), 'Próximos 7 días'], [String(t.conflicts), t.conflicts === 1 ? 'Conflicto' : 'Conflictos']]
      : [[String(t.today), 'Hoy'], [String(t.week), 'Próximos 7 días'], [String(t.sessions), 'En el mes']];
    return `<div class="cal-summary">${items.map(([v, k]) => `<div><span class="k">${k}</span><span class="v">${v}</span></div>`).join('')}</div>`;
  }

  function agendaToday(ctx) {
    const evs = window.CAL[ctx.role].day;
    return `<div class="card">
      <div class="section-head"><h3 class="card-title">Martes 1</h3><a class="small" href="${href('day')}">Ver el día</a></div>
      <div class="list">
        ${evs.map((ev) => `<a class="row" href="${href('detail')}">
          <span class="time strong">${window.CAL.when(ev)}</span>
          <div class="row-main"><b>${ev.title}</b><small>${window.CAL.meta(ev, ctx.role)}</small></div>
          <div class="row-end">${icon('chevron')}</div>
        </a>`).join('')}
      </div>
    </div>`;
  }

  function next(ctx) {
    const list = window.CAL[ctx.role].upcoming.filter((u) => u.when !== 'Hoy').slice(0, 3);
    return `<div class="card"><h3 class="card-title">Sigue</h3><div class="list">${list.map((u) => `<div class="row">
      <span class="time">${u.when}</span><div class="row-main"><b>${u.title}</b><small>${u.time} · ${ctx.role === 'trainer' ? u.group : u.kind}</small></div></div>`).join('')}</div></div>`;
  }

  function month(ctx) {
    const cal = window.CAL[ctx.role];
    const totals = window.CAL[ctx.role].totals;
    const cells = cal.cells.map((cell) => {
      if (!cell) return '<div class="cm-cell is-empty"></div>';
      const today = cell.today;
      const evs = cell.events;
      const shown = evs.slice(0, 2).map((ev) => `<div class="cm-ev ${ev.cancelled ? 'is-cancelled' : ''}">${ev.t ? `<i>${ev.t}</i>` : ''}<span>${ev.title}</span></div>`).join('');
      const more = evs.length > 2 ? `<span class="cm-more">+${evs.length - 2} más</span>` : '';
      const count = evs.length ? `<span class="cm-count">${evs.length}</span>` : '';
      const collision = evs.some((e) => e.collision) ? `<span class="cm-collision" title="Dos presenciales a la misma hora">${icon('alert')}</span>` : '';
      const closed = evs.length && evs.every((e) => e.cancelled);
      return `<div class="cm-cell ${today ? 'is-today' : ''} ${closed ? 'is-cancelled' : ''}">
        ${collision}
        <span class="cm-num">${cell.day}</span>
        <div class="cm-events">${shown}${more}</div>
        ${count}
      </div>`;
    }).join('');
    const clashes = ctx.role === 'trainer' ? window.CAL.clashes() : [];
    const aside = `${clashes.map((c) => `<div class="cal-alert cal-alert--aside">${icon('alert', 'icon-sm')}
          <div><b>${c.day}: dos a la misma hora</b><span>${c.names}</span></div></div>`).join('')}${agendaToday(ctx)}${next(ctx)}`;
    return `<div class="split">
      <div class="card flush cal-month">
        <div class="cm-head"><b>${window.CAL.monthLabel}</b><span class="tiny muted">${ctx.role === 'trainer' ? `${totals.sessions} sesiones · ${totals.conflicts} ${totals.conflicts === 1 ? 'cruce' : 'cruces'}` : `${totals.sessions} sesiones`}</span></div>
        <div class="cm-weekdays">${window.CAL.dow.map((d) => `<span>${d}</span>`).join('')}</div>
        <div class="cm-grid">${cells}</div>
      </div>
      <aside class="stack">${aside}</aside>
    </div>`;
  }

  function week(ctx) {
    const cal = window.CAL[ctx.role];
    const cols = cal.week.map((day) => {
      const evs = day.events;
      const today = day.today;
      const head = `<div class="cw-head"><b>${window.CAL.dow[day.dow]}</b><span>${day.day}</span></div>`;
      const body = evs.length
        ? evs.map((ev) => `<div class="cw-ev ${ev.collision ? 'is-clash' : ''} ${ev.cancelled ? 'is-cancelled' : ''}">
            <span class="cw-time">${window.CAL.when(ev)}</span><b>${ev.title}</b>
            <small>${window.CAL.meta(ev, ctx.role)}</small>
          </div>`).join('')
        : `<div class="cw-rest">Sin sesiones</div>`;
      return `<div class="cw-col ${today ? 'is-today' : ''}">${head}<div class="cw-body">${body}</div></div>`;
    }).join('');
    return `<div class="cal-week">${cols}</div>`;
  }

  function day(ctx) {
    const evs = window.CAL[ctx.role].day;
    // Solo las horas con algo: sin renglones vacíos entre medio.
    const rows = evs.map((ev) => `<div class="cd-row has-ev">
        <span class="cd-hour">${window.CAL.when(ev)}</span>
        <div class="cd-slot has"><div class="cd-event ${ev.cancelled ? 'is-cancelled' : ''}">
          <div><b>${ev.title}</b><small>${window.CAL.meta(ev, ctx.role)}${ev.e ? ` · hasta las ${ev.e}` : ''}</small>${ev.location ? `<small>${ev.location}</small>` : ''}</div>
          ${ev.state === 'next' ? '<span class="pill pill-accent cd-state">Ahora</span>' : ''}</div></div>
      </div>`).join('');
    const links = ctx.role === 'trainer'
      ? [['Asistencia', 'Fondo suave, 07:00', window.PACERON.href('attendance', 'registro')], ['Corredores', 'Cuota y grupo', window.PACERON.href('team', 'roster')]]
      : [['Entrenamiento', 'Ver series y plan', window.PACERON.href('session', 'prestart')], ['Historial', 'Últimas sesiones', window.PACERON.href('history')]];
    const side = `<div class="card"><h3 class="card-title">Ir a</h3><div class="list">${links.map(([l, m, to]) => `<a class="row" href="${to}"><div class="row-main"><b>${l}</b><small>${m}</small></div><div class="row-end">${icon('chevron')}</div></a>`).join('')}</div></div>${next(ctx)}`;
    return `<div class="cal-day">
      <div class="card cd-rail">
        <div class="section-head"><h3 class="card-title">Martes 1</h3><span class="pill pill-accent">Hoy</span></div>
        ${rows}
      </div>
      <aside class="stack">${side}</aside>
    </div>`;
  }

  function detail(ctx) {
    const isT = ctx.role === 'trainer';
    const evs = window.CAL[ctx.role].day;
    const main = evs[0];
    const rows = evs.map((ev, i) => `<div class="cal-assign-row ${i === 0 ? 'is-on' : ''} ${ev.cancelled ? 'is-cancelled' : ''}">
      <time>${window.CAL.when(ev)}</time>
      <div><b>${ev.title}</b><small>${ev.group}${ev.cancelled ? ` · ${ev.reason}` : ''}</small></div>
      <div class="end">${ev.collision ? '<span class="pill pill-amber">Cruce</span>' : ''}<span class="pill cal-status ${ev.state === 'next' ? 'pill-accent' : ev.cancelled ? 'pill-rose' : ''}">${ev.state === 'next' ? 'Ahora' : ev.cancelled ? 'Cancelada' : ev.kind}</span>${icon('chevron')}</div>
    </div>`).join('');
    const facts = [['Grupo', main.group], ['Tipo', main.kind], ['Horario', window.CAL.range(main)], ['Lugar', main.location || 'Sin lugar']];
    const actions = isT
      ? `<a class="btn btn-primary ss-app" href="${window.PACERON.href('session', 'prestart')}">${icon('play', 'icon-sm')} Iniciar entrenamiento</a>
         <a class="btn btn-primary ss-web" href="${window.PACERON.href('attendance', 'registro')}">${icon('qr', 'icon-sm')} Tomar asistencia</a>
         <button class="btn btn-ghost" data-noop>${icon('edit', 'icon-sm')} Editar</button>
         <div class="end-group"><button class="btn is-danger" data-noop>Cancelar sesión</button></div>`
      : `<a class="btn btn-primary" href="${window.PACERON.href('session', 'prestart')}">Ver entrenamiento</a>
         <a class="btn btn-ghost" href="${window.PACERON.href('history')}">Ver historial</a>`;
    return `<div class="cal-detail">
      ${month(ctx)}
      <div class="cal-modal" role="dialog" aria-modal="true" aria-labelledby="cal-detail-title">
        <div class="cal-modal-veil"></div>
        <div class="cal-modal-card">
          <div class="cal-modal-head">
            <div><span class="k">Hoy · Martes</span><h2 id="cal-detail-title">1 de diciembre</h2><p class="small muted">${window.CAL.plural(evs.length, 'sesión', 'sesiones')}</p></div>
            ${isT ? `<button class="btn btn-ghost btn-sm" data-noop>${icon('trash', 'icon-sm')} Vaciar día</button>` : ''}<button class="icon-btn" data-noop aria-label="Cerrar detalle">${icon('close')}</button>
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

  S.pista = S.pista || {};
  S.pista.calendar = (ctx) => {
    const view = ctx.view || 'month';
    return `<section class="page cal cal-pista">
      <div class="page-head">
        <div><h1>Calendario</h1><p class="sub">${ctx.d.team.name} · ${ctx.role === 'trainer' ? '2 grupos · 17 corredores' : '1 grupo'}</p></div>
        ${bar(ctx, view)}
      </div>
      ${context(ctx)}
      ${view === 'detail' ? detail(ctx) : `${facts(ctx)}${view === 'week' ? week(ctx) : view === 'day' ? day(ctx) : month(ctx)}`}
    </section>`;
  };
})();
