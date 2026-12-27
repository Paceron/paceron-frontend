// Inicio — dirección Base: el Home real, usando el ancho.
// Parte del orden real (components/home/authenticated-home-screen.jsx) con dos
// cambios: el próximo entrenamiento va antes que las cuotas, y en desktop lo
// secundario pasa a una columna lateral. El entrenador
// suma "Resumen de tus equipos"; el corredor suma racha/logro, "Tus números",
// competencias y entrenamientos recientes. No hay accesos rápidos propios del
// Home: "Abrir grupo" y "Nueva sesión" viven en el calendario, no acá.
(function () {
  const icon = (n, c) => window.PACERON.icon(n, c);

  const picker = (label) => `<span class="b-picker">${label}${icon('chevron-down', 'icon-sm')}</span>`;

  const dueCard = (d, role) => {
    const item = role === 'trainer'
      ? { title: 'Suscripción Premium', sub: 'Cuota 9', due: 'Vence el 05/12', amount: '$ 12.000' }
      : { title: d.team.name, sub: 'Cuota mensual', due: d.payments.upcoming[0].due, amount: d.payments.upcoming[0].amount };
    return `<article class="card b-due">
      <div class="b-due-head">${icon('alert', 'icon-sm')}<b>Cuotas por vencer</b><span class="b-due-count">1 cuota</span></div>
      <div class="b-due-body">
        <div class="b-due-row">
          <span class="b-due-icon">${icon(role === 'trainer' ? 'card' : 'users', 'icon-sm')}</span>
          <div class="b-due-copy"><b>${item.title}</b><small>${item.sub} · ${item.due}</small></div>
          <b class="b-due-amount num">${item.amount}</b>
          <button class="btn btn-on-warn btn-sm">Pagar</button>
        </div>
      </div>
    </article>`;
  };

  const nextCard = (d, role) => `
    <article class="card b-next">
      <span class="b-next-icon">${icon(d.next.type === 'Presencial' ? 'pin' : 'run')}</span>
      <div class="b-next-body">
        <h2>${d.next.title}</h2>
        <p class="b-next-date num">Hoy, de ${d.next.time} a ${d.next.end}</p>
        <p class="b-next-place">${d.team.name}, ${d.next.group}${d.next.place ? `<br>${d.next.place}` : ''}</p>
      </div>
      <div class="b-next-act">${role === 'trainer'
    ? `<a class="btn btn-primary ss-web" href="${window.PACERON.href('attendance', 'registro')}">${icon('qr', 'icon-sm')} Tomar asistencia</a>`
    : `<a class="btn btn-primary ss-web" href="${window.PACERON.href('calendar', 'day')}">Ver entrenamiento</a>`}
        <a class="btn btn-primary ss-app" href="${window.PACERON.href('session', 'prestart')}">${icon('play', 'icon-sm')} Iniciar entrenamiento</a></div>
    </article>`;

  const trainerHome = (ctx) => {
    const { d } = ctx;
    const period = [
      ['Sesiones realizadas', '12<small>de 18</small>', window.PACERON.part(12, 18)],
      ['Presenciales realizadas', '9<small>de 14</small>', window.PACERON.part(9, 14)],
      ['Cobrado, neto', '$ 179.550', ''],
      ['Adeudado', '<span class="is-owed">$ 46.550</span><small>3 cuotas</small>', ''],
    ];
    const structure = [
      ['Equipos activos', '2', 'users'],
      ['Corredores activos', '17', 'run'],
    ];
    return `
      <section class="page b-home">
        <header class="b-home-head">
          <h1>Hola, ${d.user.name}</h1>
          <p class="b-home-role">Entrenador · ${d.team.name}</p>
        </header>

        <div class="b-cols"><div class="b-main">
        ${nextCard(d, 'trainer')}
        <article class="card b-kpi-card">
          <div class="b-card-head">
            <span class="b-card-icon">${icon('chart', 'icon-sm')}</span>
            <h2>Resumen de tus equipos</h2>
          </div>
          <div class="b-period-row">
            <b>Noviembre 2026</b>
            ${picker('Mes')}
          </div>
          <div class="b-kpi-grid">
            ${period.map(([label, value, part]) => `<div class="b-kpi">
              <p class="b-kpi-label">${label}</p>
              <p class="b-kpi-value num">${value}</p>${part}
            </div>`).join('')}
          </div>
        </article></div>
        <aside class="b-aside">${dueCard(d, 'trainer')}
        <article class="card b-kpi-card">
          <div class="b-card-head"><span class="b-card-icon">${icon('users', 'icon-sm')}</span><h2>Tus equipos</h2></div>
          <div class="list">${structure.map(([label, value]) => `<a class="row" href="${window.PACERON.href('team', 'roster')}"><span class="row-main"><b>${label}</b></span><b class="b-kpi-value num">${value}</b>${icon('chevron', 'icon-sm')}</a>`).join('')}</div>
        </article></aside></div>
      </section>`;
  };

  const gamification = (d) => `
    <div class="b-gamify">
      <article class="card b-streak">
        <p class="b-kicker">Estado de racha</p>
        <div class="b-streak-row">
          <span class="b-flame">${icon('flame', 'icon-sm')}</span>
          <div>
            <b>${d.streak.days} días consecutivos entrenando</b>
            <small>Mejor racha: 9 días</small>
          </div>
        </div>
        <div class="b-streak-dots" aria-hidden="true">
          ${[1, 1, 0, 1, 1, 0, 1].map((on) => `<i class="${on ? 'is-on' : ''}"></i>`).join('')}
        </div>
      </article>
      <article class="card b-achievement">
        <p class="b-kicker">Logro más cercano</p>
        <div class="b-ach-row">
          <span class="b-ach-icon">${icon('trophy', 'icon-sm')}</span>
          <b>${d.achievement.name}</b>
        </div>
        <div class="b-ach-progress">
          <div class="bar"><span style="width:${d.achievement.value}%"></span></div>
          <small>${d.achievement.hint}</small>
        </div>
      </article>
    </div>`;

  const runnerKpis = (d) => `
    <article class="card b-kpi-card">
      <div class="b-card-head">
        <span class="b-card-icon">${icon('chart', 'icon-sm')}</span>
        <h2>Tus números</h2>
      </div>
      <div class="b-period-row">
        <b>Este mes</b>
        <div class="b-picker-row">${picker('Mes')}${picker('Números generales')}</div>
      </div>
      <div class="b-kpi-grid">
        ${d.kpis.map((k, i) => `<div class="b-kpi">
          <p class="b-kpi-label">${['Distancia recorrida', 'Mayor distancia en un día', 'Mejor velocidad', 'Velocidad promedio'][i] || k.label}</p>
          <p class="b-kpi-value num">${k.value}<small>${k.unit}</small></p>
        </div>`).join('')}
      </div>
    </article>`;

  const competitions = (d) => {
    const active = d.competitions.filter((c) => c.state === 'Activa');
    return `
    <article class="card b-comp-card">
      <div class="b-card-head">
        <span class="b-card-icon">${icon('trophy', 'icon-sm')}</span>
        <h2>Tus competencias</h2>
      </div>
      <div class="b-comp-row">
        ${active.map((c) => `<div class="b-comp-box">
          <div class="b-comp-title">${icon('flag', 'icon-sm')}<b>${c.name}</b></div>
          <p class="b-comp-dates">${icon('calendar', 'icon-sm')}1 – ${1 + c.days} dic</p>
          <p class="b-comp-team">${icon('users', 'icon-sm')}${d.team.name}</p>
          <p class="b-comp-state">${icon('clock', 'icon-sm')} Cierra en ${c.days} días</p>
        </div>`).join('')}
        <button class="b-vermas">${icon('more', 'icon-sm')} Ver más</button>
      </div>
    </article>`;
  };

  const recent = (d) => {
    const pctByTitle = Object.fromEntries((d.comparison || []).map((c) => [c.title, c.pct]));
    return `
    <article class="card b-recent">
      <div class="b-card-head">
        <span class="b-card-icon">${icon('activity', 'icon-sm')}</span>
        <h2>Tus entrenamientos recientes</h2>
      </div>
      <div class="b-recent-list">
        ${d.recent.slice(1).map((r) => `<div class="b-recent-row">
          <span class="b-recent-icon">${icon('check', 'icon-sm')}</span>
          <div class="b-recent-main">
            <b>${r.title}</b>
            <small>${r.date} · ${d.team.name} · ${r.meta}</small>
          </div>
          ${pctByTitle[r.title] != null ? `<span class="pill pill-accent">${pctByTitle[r.title]} %</span>` : '<span class="pill">—</span>'}
          ${icon('chevron', 'icon-sm')}
        </div>`).join('')}
      </div>
      <button class="btn btn-quiet btn-sm b-recent-more">Ver historial ${icon('chevron', 'icon-sm')}</button>
    </article>`;
  };

  const runnerHome = (ctx) => {
    const { d } = ctx;
    return `
      <section class="page b-home">
        <header class="b-home-head">
          <h1>Hola, ${d.user.name}</h1>
          <p class="b-home-role">Corredor · ${d.team.name}</p>
        </header>

        <div class="b-cols">
          <div class="b-main">${nextCard(d, 'runner')}${runnerKpis(d)}${recent(d)}</div>
          <aside class="b-aside">${dueCard(d, 'runner')}${gamification(d)}${competitions(d)}</aside>
        </div>
      </section>`;
  };

  window.SCREENS = window.SCREENS || {};
  window.SCREENS.base = {
    home(ctx) { return ctx.role === 'trainer' ? trainerHome(ctx) : runnerHome(ctx); },
  };
})();
