// Inicio — dirección Pulso: el panel de tinta dice qué se corre ahora y qué
// sigue; debajo, la carga de la semana y lo que espera una decisión.
(function () {
  const P = window.PACERON;
  const C = window.CAL;
  const ic = (n) => P.icon(n, 'icon-sm');
  const link = (label, to) => `<a class="u-link" href="${to}">${label}${ic('chevron')}</a>`;
  const panel = (title, body, action = '', cls = '') => `<section class="u-panel ${cls}"><header><h2>${title}</h2>${action}</header>${body}</section>`;
  const select = (label) => `<button class="u-select" data-noop>${label}${ic('chevron-down')}</button>`;

  const now = (d, role) => {
    const action = role === 'trainer'
      ? `<a class="btn btn-primary ss-web" href="${P.href('attendance', 'registro')}">${ic('qr')}Tomar asistencia</a>`
      : `<a class="btn btn-primary ss-web" href="${P.href('calendar', 'day')}">Ver entrenamiento</a>`;
    const later = C[role].upcoming.slice(1, role === 'trainer' ? 4 : 3);
    return `<section class="u-now" aria-label="Entrenamientos de hoy">
      <div class="u-now-main">
        <p class="u-clock"><b class="num">${d.next.time}</b><span>hoy, hasta las <span class="num">${d.next.end}</span></span></p>
        <h2>${d.next.title}</h2>
        <p class="u-where">${C.grp(d.next.group)}${C.mode(d.next.type)}<span>${d.next.place}</span></p>
        <div class="u-now-act">${action}<a class="btn btn-primary ss-app" href="${P.href('session', 'prestart')}">${ic('play')}Iniciar entrenamiento</a>
          ${role === 'trainer' ? `<a class="btn btn-quiet" href="${P.href('calendar', 'day')}">Ver detalle</a>` : ''}</div>
      </div>
      <div class="u-next"><h3>Después</h3>${later.map((a) => `<a href="${P.href('calendar', 'day')}">
        <span class="when">${a.time === 'sin hora' ? `<b>${a.when}</b><small>sin horario</small>` : `<b class="num">${a.time}</b><small>${a.when}</small>`}</span>
        <span class="what"><b>${a.title}</b><small>${role === 'trainer' ? `${C.grp(a.group)} · ` : ''}${a.kind}</small></span>${ic('chevron')}</a>`).join('')}</div>
    </section>`;
  };

  // Carga de la semana: un bloque por sesión, con el color del grupo, el
  // relleno de la modalidad y su hora de inicio.
  const load = (role) => panel('Esta semana', `<div class="u-load">${C.days[role].slice(0, 7).map((day) => {
    const items = day.items.filter((a) => !a.cancelled);
    return `<a class="${day.today ? 'is-today' : ''}" href="${P.href('calendar', 'day')}" aria-label="${day.long} ${day.n}: ${C.plural(items.length, 'sesión', 'sesiones')}">
        <span class="col">${items.length ? items.map((a) => `<i class="num"${C.tag(a)}>${a.time || P.icon('run', 'icon-sm')}</i>`).join('') : '<em>–</em>'}</span>
        <span class="day">${day.dow} <b class="num">${day.n}</b></span></a>`;
  }).join('')}</div>`, C.key());

  const figures = (rows) => `<dl class="u-figs">${rows.map(([k, v, s]) => `<div><dt>${k}</dt><dd class="num">${v}</dd>${s || ''}</div>`).join('')}</dl>`;

  const trainerFigures = () => panel('Noviembre', figures([
    ['Sesiones realizadas', '12<small>de 18</small>', P.part(12, 18)],
    ['Presenciales realizadas', '9<small>de 14</small>', P.part(9, 14)],
    ['Cobrado, neto', '$ 179.550', '<small>12 cuotas</small>'],
    ['Adeudado', '<span class="is-owed">$ 46.550</span>', '<small>3 cuotas sin pagar</small>'],
  ]), select('Mes'));

  const runnerFigures = (d) => {
    const labels = ['Distancia recorrida', 'Mayor distancia en un día', 'Mejor velocidad', 'Velocidad promedio'];
    return panel('Tus números', figures(labels.map((l, i) => [l, `${d.kpis[i].value}<small>${d.kpis[i].unit}</small>`])), `<span class="u-selects">${select('Este mes')}${select('Generales')}</span>`);
  };

  // Todo lo que espera una decisión, en un solo bloque ámbar: la cuota propia,
  // las solicitudes de ingreso y los horarios que se superponen.
  const waiting = (rows) => `<section class="u-wait" aria-label="Pendientes"><h2>${ic('alert')}${rows.length === 1 ? 'Cuota por vencer' : `${rows.length} pendientes`}</h2>
    ${rows.map(([title, sub, act]) => `<div><p><b>${title}</b><small>${sub}</small></p>${act}</div>`).join('')}</section>`;
  const pay = '<button class="btn btn-on-warn btn-sm" data-noop>Pagar</button>';
  const see = (to, what) => `<a class="btn btn-quiet btn-sm" href="${to}" aria-label="Ver ${what}">Ver</a>`;

  const trainerWaiting = () => waiting([
    ['Suscripción Premium, $ 12.000', 'Cuota 9, vence el 05/12', pay],
    [`${window.TEAM.trainer.requests[0].name} quiere entrar`, 'Runners Mendoza, hace 2 h', see(P.href('team', 'roster'), 'la solicitud')],
    ...C.clashes().map((c) => [`${c.day}: horarios superpuestos`, 'Dos presenciales a la vez', see(P.href('calendar', 'month'), 'el cruce')]),
  ]);

  const runnerSide = (d) => {
    const u = d.payments.upcoming[0];
    return `${waiting([[`${d.team.name}, ${u.amount}`, `Cuota mensual, ${u.due.toLowerCase()}`, pay]])}
      ${panel('Racha y logros', `<p class="u-streak"><b class="num">${d.streak.days}</b><span>días seguidos entrenando</span></p>
        <div class="u-goal"><p><b>${d.achievement.name}</b><span class="num">${d.achievement.value} %</span></p>
        <div class="bar" role="img" aria-label="${d.achievement.value} % completado"><span style="width:${d.achievement.value}%"></span></div><small>${d.achievement.hint}</small></div>`)}
      ${panel('Competencias', `<div class="u-rows">${d.competitions.map((c) => `<a href="${P.href('team', 'competitions')}"><p><b>${c.name}</b><small>${c.state === 'Activa' ? `Cierra en ${c.days} días` : `Pendiente, empieza en ${c.days} días`}</small></p>${ic('chevron')}</a>`).join('')}</div>`)}`;
  };

  const recent = (d) => panel('Entrenamientos recientes', `<div class="u-rows is-log">${d.recent.slice(1).map((r) => {
    const [km, time] = r.meta.split(' · ');
    return `<a href="${P.href('history')}"><p><b>${r.title}</b><small>${r.date}</small></p><b class="num">${km}</b><span class="num">${time}</span>${ic('chevron')}</a>`;
  }).join('')}</div>`, link('Historial', P.href('history')));

  const page = (ctx, sub, main, side) => `<section class="page u-home">
      <header class="page-head"><div><h1>Hola, ${ctx.d.user.name}</h1><p class="sub">${sub}</p></div></header>
      ${now(ctx.d, ctx.role)}
      <div class="u-cols"><div class="stack">${main}</div><aside class="stack">${side}</aside></div>
    </section>`;

  // La misma tira de carga elige el día en el calendario.
  window.PULSO = { load, select, panel, link };

  window.SCREENS = window.SCREENS || {};
  window.SCREENS.pulso = {
    home(ctx) {
      return ctx.role === 'trainer'
        ? page(ctx, 'Martes 1 de diciembre · 2 equipos, 17 corredores activos', `${load('trainer')}${trainerFigures()}`, trainerWaiting())
        : page(ctx, `Martes 1 de diciembre · ${ctx.d.team.name}`, `${load('runner')}${runnerFigures(ctx.d)}${recent(ctx.d)}`, runnerSide(ctx.d));
    },
  };
})();
