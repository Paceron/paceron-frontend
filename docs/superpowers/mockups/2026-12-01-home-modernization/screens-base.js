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
      <div class="b-next-watermark" aria-hidden="true">${icon(d.next.type === 'Presencial' ? 'pin' : 'run', 'icon-lg')}</div>
      <div class="b-next-body">
        <p class="b-next-kicker">Siguiente entrenamiento</p>
        <div class="b-next-title-row">
          <span class="b-next-icon">${icon(d.next.type === 'Presencial' ? 'pin' : 'run', 'icon-sm')}</span>
          <div>
            <h2>${d.next.title}</h2>
            <p class="b-next-date">Hoy, 01/12/2026</p>
          </div>
        </div>
        <div class="b-next-scope">
          <span>${icon('users', 'icon-sm')}${d.team.name}</span>
          <span>${icon('users', 'icon-sm')}${d.next.group}</span>
        </div>
        <p class="b-next-place">${icon('pin', 'icon-sm')}${d.next.time}–${d.next.end}${d.next.place ? ` · ${d.next.place}` : ''}</p>
      </div>
      <div class="b-next-act">${role === 'trainer'
    ? `<a class="btn btn-primary ss-web" href="${window.PACERON.href('attendance', 'registro')}">${icon('qr', 'icon-sm')} Tomar asistencia</a>`
    : `<a class="btn btn-primary ss-web" href="${window.PACERON.href('calendar', 'day')}">Ver entrenamiento</a>`}
        <a class="btn btn-primary ss-app" href="${window.PACERON.href('session', 'prestart')}">${icon('play', 'icon-sm')} Iniciar entrenamiento</a></div>
    </article>`;

  const trainerHome = (ctx) => {
    const { d } = ctx;
    const period = [
      ['Sesiones realizadas', '12<small>de 18</small>', 'calendar'],
      ['Presenciales realizadas', '9<small>de 14</small>', 'users'],
      ['Cobrado, neto', '$ 179.550', 'card'],
      ['Adeudado', '$ 46.550', 'clock'],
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
            ${period.map(([label, value, ic]) => `<div class="b-kpi">
              <span class="b-kpi-icon">${icon(ic, 'icon-sm')}</span>
              <p class="b-kpi-label">${label}</p>
              <p class="b-kpi-value num">${value}</p>
            </div>`).join('')}
          </div>
        </article></div>
        <aside class="b-aside">${dueCard(d, 'trainer')}
        <article class="card b-kpi-card">
          <p class="b-structure-head">${icon('users', 'icon-sm')} Tu estructura actual</p>
          <div class="b-kpi-grid is-pair">
            ${structure.map(([label, value, ic]) => `<div class="b-kpi">
              <span class="b-kpi-icon">${icon(ic, 'icon-sm')}</span>
              <p class="b-kpi-label">${label}</p>
              <p class="b-kpi-value num">${value}</p>
            </div>`).join('')}
          </div>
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
      <button class="btn btn-ghost btn-sm b-recent-more">Ver historial ${icon('chevron', 'icon-sm')}</button>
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
