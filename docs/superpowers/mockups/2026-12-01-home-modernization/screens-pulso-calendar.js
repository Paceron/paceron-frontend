// Calendario — dirección Pulso: la carga de la semana y el día como señal deportiva.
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
    const trainer = ctx.role === 'trainer';
    return `<div class="cal-context">
      <div class="cal-crumb"><b>${f.team}</b><span class="sep">/</span><b>${f.group}</b>${trainer ? '<span class="pill">2 grupos</span>' : ''}</div>
      <div class="cal-context-actions">
        ${trainer ? `<button class="btn btn-ghost btn-sm" data-noop>Cambiar filtro</button><a class="btn btn-ghost btn-sm" href="${window.PACERON.href('team', 'groups')}">${icon('calendar', 'icon-sm')} Abrir grupo</a>` : ''}
      </div>
    </div>`;
  }

  function metrics(ctx, view) {
    const t = ctx.role === 'trainer' ? window.CAL.trainer.totals : window.CAL.runner.totals;
    let items;
    if (ctx.role === 'trainer') {
      items = view === 'day'
        ? [[String(t.sessions), 'Sesiones del mes'], [String(t.runners), 'Corredores'], [String(t.conflicts), 'Cruces del mes']]
        : [[String(t.sessions), 'Sesiones'], ['14', 'Hoy anotados'], ['82%', 'Asistencia del mes']];
    } else {
      items = view === 'day'
        ? [[String(t.sessions), 'Sesiones del mes'], ['32,4 km', 'Semana planificada'], ['9 días', 'Desafío 10K']]
        : [['45 min', 'Sesión de hoy'], ['32,4 km', 'Semana planificada'], ['9 días', 'Desafío 10K']];
    }
    return `<div class="cal-summary">${items.map(([v, k]) => `<div><span class="k">${k}</span><span class="v">${v}</span></div>`).join('')}</div>`;
  }

  function month(ctx) {
    const cal = window.CAL[ctx.role];
    const cells = cal.cells.map((cell) => {
      if (!cell) return '<div class="cm-cell is-empty"></div>';
      const today = cell.day === window.CAL.today;
      const evs = cell.events.filter((e) => !e.rest);
      const shown = evs.slice(0, 1).map((ev) => `<div class="cm-ev ${ev.cancelled ? 'is-cancelled' : ''}"><i>${ev.t}</i><span title="${ev.title}">${ev.title}</span></div>`).join('');
      const dots = evs.slice(0, 4).map((e) => `<i class="${e.cancelled ? 'is-cancelled' : ''}"></i>`).join('');
      const collision = evs.some((e) => e.collision) ? `<span class="cm-collision" title="Cruce de horario">${icon('alert')}</span>` : '';
      const closed = evs.length && evs.every((e) => e.cancelled);
      const rest = cell.rest ? '<span class="cm-rest"><span>Descanso</span></span>' : '';
      return `<div class="cm-cell ${today ? 'is-today' : ''} ${closed ? 'is-cancelled' : ''} ${evs.length ? 'has-load' : ''}">
        ${collision}
        <span class="cm-num">${cell.day}</span>
        ${rest}
        <div class="cm-events">${shown}</div>
        <div class="cm-dots">${dots}</div>
      </div>`;
    }).join('');
    const aside = ctx.role === 'trainer'
      ? `<div class="card">
          <h3 class="card-title">Carga del mes</h3>
          <div class="stack" style="gap:10px">
            ${[['Semana 1', 82], ['Semana 2', 64], ['Semana 3', 71], ['Semana 4', 38]].map(([k, v]) => `
              <div><div class="section-head" style="margin:0 0 5px"><span class="small muted">${k}</span><b class="small num">${v}%</b></div><div class="bar"><span style="width:${v}%"></span></div></div>`).join('')}
          </div>
        </div>
        <div class="card">
          <h3 class="card-title">Hoy en el equipo</h3>
          <div class="list">
            <div class="row"><div class="row-main"><b>14 de 17</b><small>Confirmaron asistencia</small></div></div>
            <div class="row"><div class="row-main"><b>1 cruce</b><small>Hoy · Series 18:00 / Movilidad 19:30</small></div><div class="row-end"><span class="pill pill-amber">Revisar</span></div></div>
          </div>
        </div>`
      : `<div class="card">
          <h3 class="card-title">Tu semana</h3>
          <div class="stack" style="gap:10px">
            ${[['Lun', 0], ['Mar', 45], ['Mié', 0], ['Jue', 50], ['Vie', 0], ['Sáb', 60], ['Dom', 0]].map(([k, v]) => `
              <div><div class="section-head" style="margin:0 0 5px"><span class="small muted">${k}</span><b class="small num">${v ? `${v} min` : 'Descanso'}</b></div>${v ? `<div class="bar"><span style="width:${Math.round((v / 60) * 100)}%"></span></div>` : ''}</div>`).join('')}
          </div>
        </div>
        <div class="card">
          <h3 class="card-title">Próxima competencia</h3>
          <div class="list"><div class="row"><div class="row-main"><b>Desafío 10K</b><small>10 dic · 10:00</small></div><div class="row-end"><span class="pill pill-ink">9 días</span></div></div></div>
        </div>`;
    return `<div class="split">
      <div class="card flush cal-month">
        <div class="cm-head"><b>${window.CAL.monthLabel}</b><span class="tiny muted">Sesiones por día</span></div>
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
          <small>${ev.cancelled ? `Cancelada · ${ev.reason}` : `${ev.t}–${ev.e} · ${ctx.role === 'trainer' ? `${ev.group} · ${ev.kind}` : `${ev.kind} · ${ev.n} ${ev.unit || 'min'}`}`}</small>
          ${ev.state === 'next' ? '<span class="pill pill-accent cd-state">En curso</span>' : ''}
        </div>`).join('');
      return `<div class="cd-row ${list.length ? 'has-ev' : ''}">
        <span class="cd-hour">${String(h).padStart(2, '0')}:00</span>
        <div class="cd-slot ${list.length ? 'has' : ''}">${inside}</div>
      </div>`;
    }).join('');
    const side = ctx.role === 'trainer'
      ? `<div class="card">
          <h3 class="card-title">Carga de hoy</h3>
          <div class="grid-3" style="gap:10px">
            <div class="stat"><span class="label">Sesiones</span><span class="value">3</span></div>
            <div class="stat"><span class="label">Anotados</span><span class="value">14</span></div>
            <div class="stat"><span class="label">Asistencia</span><span class="value">82<span class="small">%</span></span></div>
          </div>
        </div>
        <div class="card">
          <h3 class="card-title">Abrir</h3>
          <div class="list">
            <a class="row" href="${window.PACERON.href('session', 'prestart')}"><div class="row-main"><b>Fondo suave</b><small>07:00 · General</small></div><div class="row-end">${icon('chevron')}</div></a>
            <a class="row" href="${window.PACERON.href('attendance')}"><div class="row-main"><b>Asistencia</b><small>QR y manual</small></div><div class="row-end">${icon('chevron')}</div></a>
          </div>
        </div>`
      : `<div class="card">
          <h3 class="card-title">Tu sesión</h3>
          <div class="grid-3" style="gap:10px">
            <div class="stat"><span class="label">Duración</span><span class="value">45<span class="small">min</span></span></div>
            <div class="stat"><span class="label">Zona</span><span class="value">Z2</span></div>
            <div class="stat"><span class="label">Racha</span><span class="value">7</span></div>
          </div>
        </div>
        <div class="card">
          <h3 class="card-title">Abrir</h3>
          <div class="list">
            <a class="row" href="${window.PACERON.href('session', 'prestart')}"><div class="row-main"><b>Entrenamiento</b><small>Series y plan</small></div><div class="row-end">${icon('chevron')}</div></a>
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
            <div><span class="k">Martes · Día 1</span><h2 id="cal-detail-title">1 de diciembre</h2><p class="small muted">${evs.length} asignaciones · ${window.CAL[ctx.role].filters.team} · ${window.CAL[ctx.role].filters.group}</p></div>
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

  S.pulso = S.pulso || {};
  S.pulso.calendar = (ctx) => {
    const view = ctx.view || 'month';
    return `<section class="page cal cal-pulso">
      <div class="page-head">
        <div><h1>Calendario</h1><p class="sub">${ctx.d.team.name} · ${ctx.role === 'trainer' ? '2 grupos' : 'Plan de diciembre'}</p></div>
        ${bar(ctx, view)}
      </div>
      ${context(ctx)}
      ${view === 'detail' ? detail(ctx) : `${metrics(ctx, view)}${view === 'week' ? week(ctx) : view === 'day' ? day(ctx) : month(ctx)}`}
    </section>`;
  };
})();
