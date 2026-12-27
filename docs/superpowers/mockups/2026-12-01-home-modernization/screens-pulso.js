(function () {
  const P = window.PACERON;

  // Sesiones programadas de esta semana (calendario), no actividad pasada.
  const weekOf = (role) => window.CAL.days[role].slice(0, 7).map((d) => ({ d: d.dow, v: d.items.filter((a) => !a.cancelled).length, today: d.today }));
  const heroAction = (role) => (role === 'trainer'
    ? `<a class="btn btn-primary ss-web" href="${P.href('attendance', 'registro')}">${P.icon('qr', 'icon-sm')}Tomar asistencia</a>
       <a class="btn btn-primary ss-app" href="${P.href('session', 'prestart')}">${P.icon('play', 'icon-sm')}Iniciar entrenamiento</a>`
    : `<a class="btn btn-primary ss-web" href="${P.href('calendar', 'day')}">Ver entrenamiento</a>
       <a class="btn btn-primary ss-app" href="${P.href('session', 'prestart')}">${P.icon('play', 'icon-sm')}Iniciar entrenamiento</a>`);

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
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Sesiones programadas esta semana">
      <polygon points="0,${H} ${line} ${W},${H}" fill="var(--primary)" fill-opacity=".12"/>
      <polyline points="${line}" fill="none" stroke="var(--chart-line)" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>
    </svg>`;
  };

  const pulseBand = (week, label, legend) => `
    <section class="u-pulse">
      <div class="u-pulse-top"><span class="label">${label}</span><span class="legend"><i></i>${legend}</span></div>
      ${pulse(week)}
      <div class="u-days">${week.map((w) => `<span class="${w.today ? 'today' : ''}">${w.d}<b class="num">${w.v}</b></span>`).join('')}</div>
    </section>`;

  const hero = (d, role) => `
    <section class="u-hero">
      <div class="u-hour">
        <small>Hoy</small>
        <strong>${d.next.time}</strong>
        <span>hasta las ${d.next.end}</span>
      </div>
      <div class="u-hero-copy">
        <p class="eyebrow">Próximo entrenamiento</p>
        <h2>${d.next.title}</h2>
        <p>${d.next.group} · ${d.next.type} · ${d.next.place}</p>
      </div>
      <div class="u-hero-action">
        ${heroAction(role)}
      </div>
    </section>`;

  const picker = (label, value) => `<span class="u-picker"><span>${label}</span>${value}${P.icon('chevron-down', 'icon-sm')}</span>`;

  const dueCard = (role, d) => {
    const item = role === 'trainer'
      ? { title: 'Suscripción Premium', sub: 'Cuota 9 · vence el 05/12', amount: '$ 12.000' }
      : { title: d.team.name, sub: `Cuota mensual · ${d.payments.upcoming[0].due}`, amount: d.payments.upcoming[0].amount };
    return `<section class="u-due">
      <div class="u-due-head">${P.icon('alert', 'icon-sm')} Cuotas por vencer<span class="pill pill-amber">1 cuota</span></div>
      <div class="u-due-row">
        <b>${item.title}</b>
        <span class="amount num">${item.amount}</span>
        <small>${item.sub}</small>
      </div>
      <button class="btn btn-on-warn btn-sm">Pagar</button>
    </section>`;
  };

  const trainerSummary = (d) => {
    const kpis = [
      ['Sesiones realizadas', '12<small>de 18</small>', 'En el período'],
      ['Presenciales realizadas', '9<small>de 14</small>', 'Dentro del total'],
      ['Cobrado', '$ 179.550', 'Neto, comisión 5 %'],
      ['Adeudado', '$ 46.550', '3 cuotas sin pagar'],
    ];
    return `<section class="u-card">
      <header class="u-card-head">${P.icon('chart', 'icon-sm')}<h2>Resumen de tus equipos</h2><span class="right">Noviembre</span></header>
      <div class="u-pickers">${picker('Período', 'Mes')}</div>
      <div class="u-kpi-grid">
        ${kpis.map(([k, v, s]) => `<div class="u-kpi"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`).join('')}
      </div>
    </section>`;
  };

  const runnerSummary = (d) => {
    const kpis = [
      ['Distancia recorrida', `${d.kpis[0].value}<small>${d.kpis[0].unit}</small>`],
      ['Mayor distancia en un día', `${d.kpis[1].value}<small>${d.kpis[1].unit}</small>`],
      ['Mejor velocidad', `${d.kpis[2].value}<small>${d.kpis[2].unit}</small>`],
      ['Velocidad promedio', `${d.kpis[3].value}<small>${d.kpis[3].unit}</small>`],
    ];
    return `<section class="u-card">
      <header class="u-card-head">${P.icon('chart', 'icon-sm')}<h2>Tus números</h2><span class="right">Este mes</span></header>
      <div class="u-pickers">${picker('Período', 'Mes')}${picker('Tipo', 'Números generales')}</div>
      <div class="u-kpi-grid">
        ${kpis.map(([k, v]) => `<div class="u-kpi"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('')}
      </div>
    </section>`;
  };

  const trainerTeamStructure = () => `<section class="u-card">
    <header class="u-card-head">${P.icon('users', 'icon-sm')}<h2>Tu estructura actual</h2></header>
    <div class="u-kpi-grid">
      <div class="u-kpi"><div class="k">Equipos activos</div><div class="v">2</div></div>
      <div class="u-kpi"><div class="k">Corredores activos</div><div class="v">17</div></div>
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
            <p class="who">Entrenador · ${d.team.name} · 2 grupos</p>
          </div>
        </header>

        ${hero(d, 'trainer')}
        ${pulseBand(weekOf('trainer'), 'Esta semana', 'Sesiones por día')}

        <div class="u-grid">
          <div class="stack">${trainerSummary(d)}</div>
          <aside class="u-side">
            ${dueCard('trainer', d)}
            ${trainerTeamStructure()}
          </aside>
        </div>
      </section>`;
  };

  const competitions = (d) => `<section class="u-card">
    <header class="u-card-head">${P.icon('trophy', 'icon-sm')}<h2>Tus competencias</h2><a class="right" href="${P.href('team', 'competitions')}">Ver todas</a></header>
    <div class="u-list">
      ${d.competitions.map((c) => `<a class="u-list-row" href="${P.href('team', 'competitions')}">
        <div class="copy"><b>${c.name}</b><small>${c.state === 'Activa' ? `Cierra en ${c.days} días` : `Empieza en ${c.days} días`}</small></div>
        <span class="pill ${c.state === 'Activa' ? 'pill-accent' : ''}">${c.state}</span>
        ${P.icon('chevron', 'icon-sm')}
      </a>`).join('')}
    </div>
  </section>`;

  const recent = (d) => `<section class="u-card">
    <header class="u-card-head">${P.icon('activity', 'icon-sm')}<h2>Entrenamientos recientes</h2><a class="right" href="${P.href('history')}">Ver historial</a></header>
    <div class="u-list">
      ${d.recent.slice(1).map((r) => `<div class="u-list-row">
        <div class="copy"><b>${r.title}</b><small>${r.date} · ${r.meta}</small></div>
        ${P.icon('check', 'icon-sm')}
      </div>`).join('')}
    </div>
  </section>`;

  const streakBlock = (d) => `<section class="u-block">
    <p class="label">Estado de racha</p>
    <p class="value">${d.streak.days}<small>días</small></p>
    <p class="note">Días consecutivos entrenando</p>
  </section>`;

  const achievementBlock = (d) => `<section class="u-block">
    <p class="label">Logro más cercano</p>
    <p class="value">${d.achievement.value}<small>%</small></p>
    <p class="note">${d.achievement.name} · ${d.achievement.hint}</p>
    <div class="bar"><span style="width:${d.achievement.value}%"></span></div>
  </section>`;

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
        </header>

        ${hero(d, 'runner')}
        ${pulseBand(weekOf('runner'), 'Tu semana', 'Sesiones por día')}

        <div class="u-grid">
          <div class="stack">${runnerSummary(d)}${achievementBlock(d)}</div>
          <aside class="u-side">
            ${dueCard('runner', d)}
            ${streakBlock(d)}
            ${competitions(d)}
          </aside>
        </div>
        ${recent(d)}
      </section>`;
  };

  window.SCREENS = window.SCREENS || {};
  window.SCREENS.pulso = {
    home(ctx) { return ctx.role === 'trainer' ? trainer(ctx) : runner(ctx); },
  };
})();
