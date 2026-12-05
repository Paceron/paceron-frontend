(function () {
  const P = window.PACERON;

  const pulse = (week) => {
    const max = Math.max(...week.map((w) => w.v), 1);
    const W = 700;
    const H = 86;
    const pad = 8;
    const pts = week.map((item, i) => {
      const cell = W / week.length;
      const x = cell * (i + 0.5);
      const y = H - pad - (item.v / max) * (H - pad * 2);
      return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
    });
    const line = pts.map((p) => p.join(',')).join(' ');
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Actividad de los últimos siete días">
      <defs>
        <linearGradient id="pulse-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--primary)" stop-opacity=".28"/>
          <stop offset="100%" stop-color="var(--primary)" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <polygon points="0,${H} ${line} ${W},${H}" fill="url(#pulse-fill)"/>
      <polyline points="${line}" fill="none" stroke="var(--chart-line)" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>
    </svg>`;
  };

  const pulseBand = (week, label, legend) => `
    <section class="u-pulse">
      <div class="u-pulse-top"><span class="label">${label}</span><span class="legend"><i></i>${legend}</span></div>
      ${pulse(week)}
      <div class="u-days">${week.map((w, i) => `<span class="${i === week.length - 1 ? 'today' : ''}">${w.d}</span>`).join('')}</div>
    </section>`;

  const hero = (d, role) => `
    <section class="u-hero">
      <div class="u-hour">
        <small>Hoy</small>
        <strong>${d.next.time}</strong>
        <span>– ${d.next.end}</span>
      </div>
      <div class="u-hero-copy">
        <p class="eyebrow">Próximo entrenamiento</p>
        <h2>${d.next.title}</h2>
        <p>${d.next.group} · ${d.next.place} · ${d.next.duration}</p>
      </div>
      <div class="u-hero-action">
        <button class="btn btn-primary">${role === 'trainer' ? 'Abrir sesión' : 'Ver entrenamiento'}${P.icon('arrow', 'icon-sm')}</button>
        <small>${role === 'trainer' ? d.next.count + ' corredores en el grupo' : 'Presencial · 6 corredores'}</small>
      </div>
    </section>`;

  const trainer = (ctx) => {
    const { d } = ctx;
    return `
      <section class="page u-home">
        <header class="u-head">
          <div>
            <p class="stamp">Martes 01 · Diciembre</p>
            <h1>Hola, ${d.user.name}</h1>
            <p class="who">Entrenador · ${d.team.name}</p>
          </div>
          <div class="page-actions">
            <button class="btn btn-ghost btn-sm">${P.icon('users', 'icon-sm')}Abrir grupo</button>
            <button class="btn btn-ghost btn-sm">${P.icon('plus', 'icon-sm')}Nuevo entrenamiento</button>
          </div>
        </header>

        ${pulseBand(d.week, 'Actividad del equipo · últimos 7 días', 'Sesiones por día')}
        ${hero(d, 'trainer')}

        <section class="u-stats">
          <div><p class="value">${d.stats.upcoming}</p><p class="label">Próximos 7 días</p></div>
          <div><p class="value">${d.stats.teams}</p><p class="label">Equipos con agenda</p></div>
          <div><p class="value">${d.stats.conflicts}</p><p class="label">Conflictos</p></div>
        </section>

        <div class="u-grid">
          <section>
            <header class="u-title"><h2>Lo que viene</h2><a href="${P.href('calendar')}">Ver calendario</a></header>
            <div class="u-rows">
              ${d.agenda.map((item) => `
                <div class="u-row">
                  <span class="hour">${item.time}</span>
                  <div class="lane-main"><b>${item.title}</b><small>${item.day} · ${item.group} · ${item.count} corredores</small></div>
                  <span class="mark">${P.icon('chevron', 'icon-sm')}</span>
                </div>`).join('')}
            </div>

            <section class="u-block u-sub">
              <p class="label">Solicitudes</p>
              <div class="u-request">
                <span class="avatar">JA</span>
                <div class="copy"><b>${d.requests[0].name}</b><small>${d.requests[0].when}</small></div>
                <button class="btn btn-primary">Aprobar</button>
              </div>
            </section>
          </section>

          <aside class="u-side">
            <section class="u-block accent">
              <p class="label">Carga del equipo</p>
              <p class="big">4 de 6<small>corredores</small></p>
              <p class="note">entrenaron esta semana</p>
              <div class="bar"><span style="width:67%"></span></div>
            </section>

            <section class="u-block">
              <p class="label">Tu equipo</p>
              ${d.roster.slice(0, 4).map((m) => `
                <div class="u-member">
                  <span class="avatar">${m.initials}</span>
                  <div class="copy"><b>${m.name}</b><small>${m.group} · ${m.last}</small></div>
                  <span class="pill">${m.status}</span>
                </div>`).join('')}
            </section>
          </aside>
        </div>
      </section>`;
  };

  const runner = (ctx) => {
    const { d } = ctx;
    return `
      <section class="page u-home">
        <header class="u-head">
          <div>
            <p class="stamp">Martes 01 · Diciembre</p>
            <h1>Hola, ${d.user.name}</h1>
            <p class="who">Corredor · ${d.team.name}</p>
          </div>
          <div class="page-actions">
            <button class="btn btn-ghost btn-sm">${P.icon('activity', 'icon-sm')}Registrar actividad</button>
          </div>
        </header>

        ${pulseBand(d.week, 'Tu actividad · últimos 7 días', 'Sesiones')}
        ${hero(d, 'runner')}

        <section class="u-stats">
          <div><p class="value">84,25<small>km</small></p><p class="label">Esta semana</p></div>
          <div><p class="value">4</p><p class="label">Sesiones</p></div>
          <div><p class="value">12<small>km</small></p><p class="label">Mejor día</p></div>
        </section>

        <div class="u-grid">
          <section>
            <header class="u-title"><h2>Tu semana</h2><a href="${P.href('history')}">Ver historial</a></header>
            <div class="u-rows">
              ${d.recent.map((r) => `
                <div class="u-row">
                  <span class="hour">${r.date.split(' ')[0]}</span>
                  <div class="lane-main"><b>${r.title}</b><small>${r.meta}</small></div>
                  <span class="mark">${P.icon('check', 'icon-sm')}</span>
                </div>`).join('')}
            </div>

            <section class="u-block u-sub">
              <p class="label">Competencias</p>
              ${d.competitions.map((c) => `
                <div class="u-member">
                  <div class="copy"><b>${c.name}</b><small>${c.progress}</small></div>
                  <span class="pill ${c.state === 'Activa' ? 'pill-accent' : ''}">${c.state}</span>
                </div>`).join('')}
            </section>
          </section>

          <aside class="u-side">
            <section class="u-block accent">
              <p class="label">Racha actual</p>
              <p class="big">${d.streak.days}<small>días</small></p>
              <p class="note">${d.streak.label}</p>
              <div class="bar"><span style="width:80%"></span></div>
            </section>

            <section class="u-block">
              <p class="label">Logro más cercano</p>
              <p class="big">80<small>%</small></p>
              <p class="note">${d.achievement.name} · ${d.achievement.hint}</p>
            </section>

            <section class="u-block">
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
  window.SCREENS.pulso = {
    home(ctx) { return ctx.role === 'trainer' ? trainer(ctx) : runner(ctx); },
  };
})();
