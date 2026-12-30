(function () {
  const P = window.PACERON;

  // Sesiones programadas de esta semana (calendario), no actividad pasada.
  const weekOf = (role) => window.CAL.days[role].slice(0, 7).map((d) => ({ d: d.dow, v: d.items.filter((a) => !a.cancelled).length, today: d.today }));
  const heroAction = (role) => (role === 'trainer'
    ? `<a class="btn btn-primary ss-web" href="${P.href('attendance', 'registro')}">${P.icon('qr', 'icon-sm')}Tomar asistencia</a>
       <a class="btn btn-primary ss-app" href="${P.href('session', 'prestart')}">${P.icon('play', 'icon-sm')}Iniciar entrenamiento</a>`
    : `<a class="btn btn-primary ss-web" href="${P.href('calendar', 'day')}">Ver entrenamiento</a>
       <a class="btn btn-primary ss-app" href="${P.href('session', 'prestart')}">${P.icon('play', 'icon-sm')}Iniciar entrenamiento</a>`);

  const weekBars = (week) => {
    const max = Math.max(...week.map((w) => w.v), 1);
    return `<div class="p-weeks" aria-label="Sesiones programadas esta semana">
      ${week.map((w) => `
        <div class="p-week${w.today ? ' today' : ''}">
          <b class="num">${w.v || ''}</b><span class="bar" style="height:${w.v ? Math.round((w.v / max) * 54) : 2}px"></span>
          <span>${w.d}</span>
        </div>`).join('')}
    </div>`;
  };

  const hero = (d, role) => {
    const facts = [
      ['Grupo', d.next.group],
      ['Modalidad', d.next.type],
      ['Termina', d.next.end],
    ];
    return `
    <section class="p-hero">
      <div class="p-time">
        <div class="p-lane-top"><span>Hoy</span></div>
        <strong>${d.next.time}</strong>
        <span class="meta">${d.next.duration}</span>
      </div>
      <div class="p-copy">
        <h2>${d.next.title}</h2>
        <p class="place">${d.team.name}, ${d.next.place}</p>
        <div class="p-facts cols-${facts.length}">
          ${facts.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}
        </div>
      </div>
      <div class="p-action">
        ${heroAction(role)}
      </div>
    </section>`;
  };

  const strip = (items) => `
    <section class="p-strip cols-${items.length}">
      ${items.map((s) => `<div${s.warn ? ' class="is-warn"' : ''}><b>${s.value}${s.unit ? `<small>${s.unit}</small>` : ''}</b><span>${s.warn ? P.icon('alert', 'icon-sm') : ''}${s.label}</span></div>`).join('')}
    </section>`;

  const trainer = (ctx) => {
    const { d } = ctx;
    return `
      <section class="page p-home">
        <header class="p-head">
          <div>
            <h1>Hola, ${d.user.name}</h1>
            <p class="who">Martes 1 de diciembre · ${d.team.name}, 2 grupos</p>
          </div>
          <div class="page-actions">
            <a class="btn btn-tonal btn-sm" href="${P.href('team', 'groups')}">${P.icon('users', 'icon-sm')}Abrir grupo</a>
            <a class="btn btn-quiet btn-sm" href="${P.href('calendar')}">${P.icon('calendar', 'icon-sm')}Ver calendario</a>
          </div>
        </header>

        ${hero(d, 'trainer')}
        ${strip([
          { value: window.CAL.trainer.totals.today, label: 'Sesiones hoy' },
          { value: window.CAL.trainer.totals.week, label: 'Próximos 7 días' },
          { value: d.stats.runners, label: 'Corredores activos' },
          { value: window.CAL.trainer.totals.conflicts, label: 'Día con conflicto', warn: true },
        ])}

        <div class="p-grid">
          <section>
            <header class="p-panel-head"><h2>Agenda de hoy</h2><a href="${P.href('calendar')}">Ver calendario</a></header>
            <div class="p-lanes">
              ${window.CAL.trainer.day.map((ev, i) => `
                <a class="p-lane"${window.CAL.tag(ev)} href="${P.href('calendar', 'day')}">
                  <span class="hour">${ev.t || 'Hoy'}</span>
                  <div class="lane-main"><b>${ev.title}</b><small>${window.CAL.grp(ev.group)}${ev.location ? ` · ${ev.location}` : ''}</small></div>
                  ${i === 0 ? '<span class="pill pill-accent">Ahora</span>' : window.CAL.mode(ev.kind)}
                </a>`).join('')}
            </div>

            <section class="p-sub">
              <header class="p-panel-head"><h2>Esta semana</h2><span class="small muted">Sesiones por día</span></header>
              ${weekBars(weekOf('trainer'))}
            </section>

            <section class="p-sub">
              <header class="p-panel-head"><h2>Solicitudes</h2></header>
              <div class="p-request">
                <span class="avatar">JA</span>
                <div class="copy"><b>${d.requests[0].name}</b><small>${d.requests[0].team} · ${d.requests[0].when}</small></div>
                <a class="btn btn-tonal" href="${P.href('team', 'roster')}">Revisar</a>
              </div>
            </section>
          </section>

          <aside class="p-side">
            <section class="p-block is-due">
              <p class="label">${P.icon('alert', 'icon-sm')}Cuota por vencer</p>
              <dl class="p-ledger"><div><dt>Suscripción Premium, vence el 05/12</dt><dd class="num">$ 12.000</dd></div></dl>
              <button class="btn btn-on-warn btn-sm">Pagar</button>
            </section>

            <section class="p-block">
              <p class="label">Noviembre</p>
              <dl class="p-ledger">
                ${[['Sesiones realizadas', '12 de 18'], ['Presenciales realizadas', '9 de 14'], ['Cobrado, neto', '$ 179.550'], ['Adeudado', '<span class="is-owed">$ 46.550</span>']].map(([k, v]) => `<div><dt>${k}</dt><dd class="num">${v}</dd></div>`).join('')}
              </dl>
            </section>

          </aside>
        </div>
      </section>`;
  };

  const runner = (ctx) => {
    const { d } = ctx;
    return `
      <section class="page p-home">
        <header class="p-head">
          <div>
            <h1>Hola, ${d.user.name}</h1>
            <p class="who">Martes 1 de diciembre · ${d.team.name}</p>
          </div>
          <div class="page-actions">
            <a class="btn btn-quiet btn-sm" href="${P.href('history')}">${P.icon('activity', 'icon-sm')}Ver historial</a>
          </div>
        </header>

        ${hero(d, 'runner')}
        ${strip([
          { value: d.kpis[0].value, unit: d.kpis[0].unit, label: 'Este mes' },
          { value: d.kpis[3].value, unit: d.kpis[3].unit, label: 'Velocidad media' },
          { value: d.kpis[1].value, unit: d.kpis[1].unit, label: 'Mejor día' },
        ])}

        <div class="p-grid">
          <section>
            <header class="p-panel-head"><h2>Últimos entrenamientos</h2><a href="${P.href('history')}">Ver historial</a></header>
            <div class="p-lanes">
              ${d.recent.slice(1).map((r) => `
                <article class="p-lane">
                  <span class="hour">${r.date.split(' ')[0]}</span>
                  <div class="lane-main"><b>${r.title}</b><small>${r.meta}</small></div>
                  <span class="tag">Completada</span>
                </article>`).join('')}
            </div>

            <section class="p-sub">
              <header class="p-panel-head"><h2>Competencias</h2></header>
              <div class="p-comps">
                ${d.competitions.map((c) => `
                  <div class="p-comp">
                    <div class="top"><b>${c.name}</b><span class="pill ${c.state === 'Activa' ? 'pill-accent' : ''}">${c.state}</span></div>
                    <small>${c.state === 'Activa' ? `Cierra en ${c.days} días` : c.progress}</small>
                  </div>`).join('')}
              </div>
            </section>
          </section>

          <aside class="p-side">
            <section class="p-block">
              <p class="label">Logro en curso</p>
              <div class="p-ring-row">
                <div class="p-ring">${P.ring(d.achievement.value)}<span class="center"><b>${d.achievement.value}%</b></span></div>
                <div><p class="big">7<small>días</small></p><p class="note">${d.streak.label}. ${d.achievement.hint}.</p></div>
              </div>
              ${weekBars(weekOf('runner'))}
            </section>

            <section class="p-block is-due">
              <p class="label">${P.icon('alert', 'icon-sm')}Próxima cuota</p>
              <p class="big">$ 15.000</p>
              <p class="note">${d.payments.upcoming[0].due}</p>
              <button class="btn btn-on-warn btn-sm" style="margin-top:10px">Pagar cuota</button>
            </section>
          </aside>
        </div>
      </section>`;
  };

  window.SCREENS = window.SCREENS || {};
  window.SCREENS.pista = {
    home(ctx) { return ctx.role === 'trainer' ? trainer(ctx) : runner(ctx); },
  };
})();
