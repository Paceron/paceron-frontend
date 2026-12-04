// Calendario — dirección Pista: la agenda se lee como una pista, con la hora mandando.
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
      </div>
      <div class="page-actions">
        <div class="cal-seg" role="group" aria-label="Vista">${seg}</div>
        ${trainer
          ? `<button class="btn btn-primary btn-sm">${icon('plus', 'icon-sm')} Nueva sesión</button>`
          : `<a class="btn btn-primary btn-sm" href="${window.PACERON.href('session', 'prestart')}">Ver entrenamiento</a>`}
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
      <div class="cal-groupchips">${f.groups.map((g) => `<span class="cal-groupchip ${g === f.group ? 'is-on' : ''}">${g}</span>`).join('')}</div>
      <a class="btn btn-ghost btn-sm" href="${window.PACERON.href('team', 'groups')}">${icon('calendar', 'icon-sm')} Abrir grupo</a>
    </div>`;
  }

  function facts(ctx) {
    const t = ctx.role === 'trainer' ? window.CAL.trainer.totals : window.CAL.runner.totals;
    const items = ctx.role === 'trainer'
      ? [[String(t.sessions), 'Sesiones del mes'], [String(t.runners), 'Corredores'], [String(t.conflicts), t.conflicts === 1 ? 'Conflicto' : 'Conflictos']]
      : [[String(t.sessions), 'Planificadas'], ['45 min', 'Sesión de hoy'], ['9 días', 'Desafío 10K']];
    return `<div class="cal-summary">${items.map(([v, k]) => `<div><span class="k">${k}</span><span class="v">${v}</span></div>`).join('')}</div>`;
  }

  function agendaToday(ctx) {
    const evs = window.CAL[ctx.role].day;
    return `<div class="card">
      <div class="section-head"><h3 class="card-title">Agenda de hoy</h3><span class="pill pill-accent">3</span></div>
      <div class="list">
        ${evs.map((ev) => `<div class="row">
          <span class="time strong">${ev.t}</span>
          <div class="row-main"><b>${ev.title}</b><small>${ev.t}–${ev.e} · ${ev.group}</small></div>
          <div class="row-end"><span class="pill">${ev.n}</span></div>
        </div>`).join('')}
      </div>
    </div>`;
  }

  function month(ctx) {
    const cal = window.CAL[ctx.role];
    const totals = window.CAL[ctx.role].totals;
    const cells = cal.cells.map((cell) => {
      if (!cell) return '<div class="cm-cell is-empty"></div>';
      const today = cell.day === window.CAL.today;
      const evs = cell.events.filter((e) => !e.rest);
      const shown = evs.slice(0, 2).map((ev) => `<div class="cm-ev ${ev.cancelled ? 'is-cancelled' : ''}"><i>${ev.t}</i><span title="${ev.title}">${ev.title}</span></div>`).join('');
      const dots = evs.slice(0, 4).map((e) => `<i class="${e.cancelled ? 'is-cancelled' : ''}"></i>`).join('');
      const collision = evs.some((e) => e.collision) ? `<span class="cm-collision" title="Cruce de horario">${icon('alert')}</span>` : '';
      const closed = evs.length && evs.every((e) => e.cancelled);
      const rest = cell.rest ? '<span class="cm-rest"><span>Descanso</span></span>' : '';
      return `<div class="cm-cell ${today ? 'is-today' : ''} ${closed ? 'is-cancelled' : ''}">
        ${collision}
        <span class="cm-num">${cell.day}</span>
        ${rest}
        <div class="cm-events">${shown}</div>
        <div class="cm-dots">${dots}</div>
      </div>`;
    }).join('');
    const aside = ctx.role === 'trainer'
      ? `${agendaToday(ctx)}
        <div class="card">
          <h3 class="card-title">Reparto del mes</h3>
          <div class="list">
            <div class="row"><div class="row-main"><b>General</b><small>18 sesiones</small></div><div class="row-end strong num">67%</div></div>
            <div class="row"><div class="row-main"><b>Avanzado</b><small>9 sesiones</small></div><div class="row-end strong num">33%</div></div>
          </div>
        </div>
        <div class="cal-alert cal-alert--aside">
          ${icon('alert', 'icon-sm')}
          <div><b>1 cruce de horario</b><span>Series 18:00–19:40 y Movilidad 19:30–20:15 · hoy</span></div>
        </div>`
      : `<div class="card">
          <h3 class="card-title">Tu semana</h3>
          <div class="list">
            <div class="row"><div class="row-main"><b>4 sesiones</b><small>3 asíncronas · 1 presencial</small></div></div>
            <div class="row"><div class="row-main"><b>32,4 km</b><small>Planificado</small></div><div class="row-end"><span class="pill pill-accent">+8%</span></div></div>
            <div class="row"><div class="row-main"><b>Descanso</b><small>Mié 2 y vie 4</small></div></div>
          </div>
        </div>
        <div class="card">
          <h3 class="card-title">Competencia</h3>
          <div class="list">
            <div class="row"><div class="row-main"><b>Desafío 10K</b><small>10 dic · 10:00</small></div><div class="row-end"><span class="pill pill-ink">9 días</span></div></div>
          </div>
        </div>`;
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
      const evs = day.events.filter((e) => !e.rest);
      const today = day.day === window.CAL.today;
      const head = `<div class="cw-head"><b>${window.CAL.dow[day.dow]}</b><span>${day.day}</span></div>`;
      const body = evs.length
        ? evs.map((ev) => `<div class="cw-ev ${ev.state === 'race' ? 'cw-race' : ''} ${ev.cancelled ? 'is-cancelled' : ''}">
            <span class="cw-time">${ev.t}</span><b>${ev.title}</b>
            <small>${ev.cancelled ? `Cancelada · ${ev.reason}` : ctx.role === 'trainer' ? `${ev.group} · ${ev.n}` : `${ev.kind} · ${ev.n} ${ev.unit || 'min'}`}</small>
          </div>`).join('')
        : `<div class="cw-rest">${ctx.role === 'runner' ? 'Descanso' : 'Libre'}</div>`;
      return `<div class="cw-col ${today ? 'is-today' : ''}">${head}<div class="cw-body">${body}</div></div>`;
    }).join('');
    return `<div class="cal-week">${cols}</div>`;
  }

  function day(ctx) {
    const evs = window.CAL[ctx.role].day;
    const rows = HOURS.map((h) => {
      const list = evs.filter((ev) => parseInt(ev.t, 10) === h);
      const inside = list.map((ev) => `<div class="cd-event ${ev.cancelled ? 'is-cancelled' : ''}">
          <b>${ev.title}</b>
          <small>${ev.cancelled ? `Cancelada · ${ev.reason}` : `${ev.t}–${ev.e} · ${ctx.role === 'trainer' ? `${ev.group} · ${ev.kind}` : ev.kind}`}</small>
          <span class="pill ${ev.state === 'next' ? 'pill-accent' : ''} cd-state">${ev.state === 'next' ? 'En curso' : ctx.role === 'trainer' ? `${ev.n} anotados` : `${ev.n} ${ev.unit || 'min'}`}</span>
        </div>`).join('');
      return `<div class="cd-row ${list.length ? 'has-ev' : ''}">
        <span class="cd-hour">${String(h).padStart(2, '0')}:00</span>
        <div class="cd-slot ${list.length ? 'has' : ''}">${inside}</div>
      </div>`;
    }).join('');
    const side = ctx.role === 'trainer'
      ? `<div class="card">
          <h3 class="card-title">Sesiones de hoy</h3>
          <div class="list">
            <div class="row"><div class="row-main"><b>3</b><small>General 2 · Avanzado 1</small></div></div>
            <div class="row"><div class="row-main"><b>14</b><small>Corredores anotados</small></div><div class="row-end"><span class="pill">de 17</span></div></div>
            <div class="row"><div class="row-main"><b>1 cruce</b><small>Hoy · Series 18:00 / Movilidad 19:30</small></div><div class="row-end"><span class="pill pill-amber">Revisar</span></div></div>
          </div>
        </div>
        <div class="card">
          <h3 class="card-title">Abrir</h3>
          <div class="list">
            <a class="row" href="${window.PACERON.href('session', 'prestart')}"><div class="row-main"><b>Fondo suave</b><small>07:00 · General</small></div><div class="row-end">${icon('chevron')}</div></a>
            <a class="row" href="${window.PACERON.href('attendance')}"><div class="row-main"><b>Asistencia</b><small>QR y manual</small></div><div class="row-end">${icon('chevron')}</div></a>
            <a class="row" href="${window.PACERON.href('team', 'roster')}"><div class="row-main"><b>Corredores</b><small>17 en el equipo</small></div><div class="row-end">${icon('chevron')}</div></a>
          </div>
        </div>`
      : `<div class="card">
          <h3 class="card-title">Hoy</h3>
          <div class="list">
            <div class="row"><div class="row-main"><b>Fondo suave</b><small>45 min · Asíncrona</small></div><div class="row-end"><span class="pill pill-accent">Ahora</span></div></div>
            <div class="row"><div class="row-main"><b>Racha</b><small>7 días</small></div><div class="row-end strong">7</div></div>
          </div>
        </div>
        <div class="card">
          <h3 class="card-title">Abrir</h3>
          <div class="list">
            <a class="row" href="${window.PACERON.href('session', 'prestart')}"><div class="row-main"><b>Entrenamiento</b><small>Ver series y plan</small></div><div class="row-end">${icon('chevron')}</div></a>
            <a class="row" href="${window.PACERON.href('history')}"><div class="row-main"><b>Historial</b><small>Últimas sesiones</small></div><div class="row-end">${icon('chevron')}</div></a>
          </div>
        </div>`;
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
      <time>${ev.t}</time>
      <div><b>${ev.title}</b><small>${ev.group} · ${ev.kind}${ev.cancelled ? ` · ${ev.reason}` : ''}</small></div>
      <div class="end">${ev.collision ? '<span class="pill pill-amber">Cruce</span>' : ''}<span class="pill cal-status ${ev.state === 'next' ? 'pill-accent' : ev.cancelled ? 'pill-rose' : ''}">${ev.state === 'next' ? 'En curso' : ev.cancelled ? 'Cancelada' : isT ? `${ev.n} anotados` : `${ev.n} ${ev.unit || 'min'}`}</span>${icon('chevron')}</div>
    </div>`).join('');
    const facts = isT
      ? [['Grupo', main.group], ['Ejercicios', String(main.exercises)], ['Horario', `${main.t}–${main.e}`], ['Lugar', main.location || 'Sin sede']]
      : [['Tipo', main.kind], ['Duración', `${main.n} ${main.unit || 'min'}`], ['Ejercicios', String(main.exercises)], ['Series', String(main.series)]];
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
      ? `<a class="btn btn-primary" href="${window.PACERON.href('session', 'prestart')}">${icon('play', 'icon-sm')} Abrir sesión</a>
         <a class="btn btn-ghost" href="${window.PACERON.href('attendance')}">${icon('qr', 'icon-sm')} Pasar asistencia</a>
         <button class="btn btn-ghost" data-noop>${icon('edit', 'icon-sm')} Editar</button>
         <div class="end-group">
           <button class="btn is-danger" data-noop>${icon('trash', 'icon-sm')} Vaciar día</button>
           <button class="btn is-danger" data-noop>Cancelar sesión</button>
         </div>`
      : `<a class="btn btn-primary" href="${window.PACERON.href('session', 'prestart')}">${icon('play', 'icon-sm')} Iniciar entrenamiento</a>
         <a class="btn btn-ghost" href="${window.PACERON.href('history')}">Ver historial</a>`;
    return `<div class="cal-detail">
      ${month(ctx)}
      <div class="cal-modal" role="dialog" aria-modal="true" aria-labelledby="cal-detail-title">
        <div class="cal-modal-veil"></div>
        <div class="cal-modal-card">
          <div class="cal-modal-head">
            <div><span class="k">Hoy · Martes</span><h2 id="cal-detail-title">1 de diciembre</h2><p class="small muted">${evs.length} asignaciones · ${window.CAL[ctx.role].filters.team} · ${window.CAL[ctx.role].filters.group}</p></div>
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

  S.pista = S.pista || {};
  S.pista.calendar = (ctx) => {
    const view = ctx.view || 'month';
    return `<section class="page cal cal-pista">
      <div class="page-head">
        <div><h1>Calendario</h1><p class="sub">${ctx.d.team.name} · ${ctx.role === 'trainer' ? '2 grupos · 17 corredores' : 'Atletas del Río'}</p></div>
        ${bar(ctx, view)}
      </div>
      ${context(ctx)}
      ${view === 'detail' ? detail(ctx) : `${facts(ctx)}${view === 'week' ? week(ctx) : view === 'day' ? day(ctx) : month(ctx)}`}
    </section>`;
  };
})();
