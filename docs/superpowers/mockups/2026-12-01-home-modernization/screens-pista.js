(function () {
  const P = window.PACERON;

  const weekBars = (week) => {
    const max = Math.max(...week.map((w) => w.v), 1);
    return `<div class="p-weeks" aria-label="Sesiones de los últimos siete días">
      ${week.map((w, i) => `
        <div class="p-week${i === week.length - 1 ? ' today' : ''}">
          <span class="bar" style="height:${Math.max(8, Math.round((w.v / max) * 54))}px"></span>
          <span>${w.d}</span>
        </div>`).join('')}
    </div>`;
  };

  const hero = (d, role) => {
    const facts = [
      ['Grupo', d.next.group],
      ['Modalidad', d.next.type],
    ];
    if (role === 'trainer') facts.push(['Anotados', `${d.next.count} corredores`]);
    else facts.push(['Asistencia', 'QR en la app']);
    return `
    <section class="p-hero">
      <div class="p-time">
        <div class="p-lane-top"><span>Próximo</span><span>01 / 03</span></div>
        <strong>${d.next.time}</strong>
        <span class="meta">${d.next.duration}</span>
      </div>
      <div class="p-copy">
        <p class="kicker">Hoy · ${d.next.time}–${d.next.end}</p>
        <h2>${d.next.title}</h2>
        <p class="place">${d.next.place}</p>
        <div class="p-facts cols-${facts.length}">
          ${facts.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}
        </div>
      </div>
      <div class="p-action">
        <button class="btn btn-primary">${role === 'trainer' ? 'Reanudar' : 'Ver sesión'}${P.icon('arrow', 'icon-sm')}</button>
        <small>${role === 'trainer' ? 'Asistencia abierta' : 'Empieza en 2 h'}</small>
      </div>
    </section>`;
  };

  const strip = (items) => `
    <section class="p-strip cols-${items.length}">
      ${items.map((s) => `<div><b>${s.value}${s.unit ? `<small>${s.unit}</small>` : ''}</b><span>${s.label}</span></div>`).join('')}
    </section>`;

  const trainer = (ctx) => {
    const { d } = ctx;
    const compParts = d.competition.progress.split(' de ').map(Number);
    const compPct = Math.round((compParts[0] / compParts[1]) * 100);
    return `
      <section class="page p-home">
        <header class="p-head">
          <div>
            <p class="stamp">Martes 01 · Diciembre</p>
            <h1>Hola, ${d.user.name}</h1>
            <p class="who">Entrenador · ${d.team.name} · 2 grupos</p>
          </div>
          <div class="page-actions">
            <a class="btn btn-ghost btn-sm" href="${P.href('team', 'groups')}">${P.icon('users', 'icon-sm')}Abrir grupo</a>
            <a class="btn btn-ghost btn-sm" href="${P.href('calendar')}">${P.icon('calendar', 'icon-sm')}Ver calendario</a>
          </div>
        </header>

        ${hero(d, 'trainer')}
        ${strip([
          { value: d.stats.upcoming, label: 'Próximos 7 días' },
          { value: d.stats.teams, label: 'Equipos con agenda' },
          { value: d.stats.runners, label: 'Corredores' },
          { value: d.stats.conflicts, label: 'Conflictos' },
        ])}

        <div class="p-grid">
          <section>
            <header class="p-panel-head"><h2>Agenda de hoy</h2><a href="${P.href('calendar')}">Ver calendario</a></header>
            <div class="p-lanes">
              ${d.today.map((item, i) => `
                <article class="p-lane">
                  <span class="hour">${item.time}</span>
                  <div class="lane-main"><b>${item.title}</b><small>${item.group} · ${item.count} corredores</small></div>
                  <span class="tag${i === 0 ? ' live' : ''}">${i === 0 ? 'Ahora' : item.tag}</span>
                </article>`).join('')}
            </div>

            <section class="p-sub">
              <header class="p-panel-head"><h2>Solicitudes</h2></header>
              <div class="p-request">
                <span class="avatar">JA</span>
                <div class="copy"><b>${d.requests[0].name}</b><small>${d.requests[0].team} · ${d.requests[0].when}</small></div>
                <button class="btn btn-primary">Aceptar</button>
              </div>
            </section>
          </section>

          <aside class="p-side">
            <section class="p-block">
              <p class="label">Pulso del equipo</p>
              <div class="p-ring-row">
                <div class="p-ring">${P.ring(82)}<span class="center"><b>14/17</b></span></div>
                <div><p class="big">82<small>% activo</small></p><p class="note">14 de 17 corredores activos este mes.</p></div>
              </div>
              ${weekBars(d.week)}
            </section>

            <section class="p-block">
              <p class="label">Competencia activa</p>
              <div class="p-comp">
                <div class="top"><b>${d.competition.name}</b><span class="pill pill-accent">${d.competition.state}</span></div>
                <div class="bar"><span style="width:${compPct}%"></span></div>
                <small>${d.competition.progress} corredores · cierra en ${d.competition.days} días</small>
              </div>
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
            <p class="stamp">Martes 01 · Diciembre</p>
            <h1>Hola, ${d.user.name}</h1>
            <p class="who">Corredor · ${d.team.name}</p>
          </div>
          <div class="page-actions">
            <a class="btn btn-ghost btn-sm" href="${P.href('history')}">${P.icon('activity', 'icon-sm')}Ver historial</a>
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
            <header class="p-panel-head"><h2>Tu semana</h2><a href="${P.href('history')}">Ver historial</a></header>
            <div class="p-lanes">
              ${d.recent.map((r) => `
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
                    <small>${c.progress}</small>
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
              ${weekBars(d.week)}
            </section>

            <section class="p-block">
              <p class="label">Próxima cuota</p>
              <p class="big">$ 15.000</p>
              <p class="note">${d.payments.upcoming[0].due}</p>
              <button class="btn btn-ghost btn-sm" style="margin-top:10px">Pagar cuota</button>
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
