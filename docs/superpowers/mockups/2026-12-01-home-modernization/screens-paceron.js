// Paceron — la dirección que aplica DESIGN.md: Base como esqueleto, la
// composición de Pista y el orden de Pulso. Acá viven Inicio, Equipo,
// Rendimiento y Sesión en vivo; Competencias y la comparación A/B vienen de Base.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const P = window.PACERON;
  const X = window.PACERON_DATA;
  const icon = (n, c = 'icon-sm') => P.icon(n, c);
  const href = (s, v) => P.href(s, v);

  // ---------------------------------------------------------------- piezas
  const card = (title, body, { action = '', cls = '' } = {}) => `<section class="card pc-card ${cls}">
    <header class="pc-card-head"><h2>${title}</h2>${action}</header>${body}</section>`;
  const link = (label, to) => `<a class="pc-link" href="${to}">${label}${icon('chevron')}</a>`;
  const subPill = (id) => window.TEAM.pill(id);

  // ---------------------------------------------------------------- inicio
  function hero(ctx) {
    const n = ctx.d.next;
    const trainer = ctx.role === 'trainer';
    const web = trainer
      ? `<a class="btn btn-primary" href="${href('attendance')}">${icon('qr')}Tomar asistencia</a>`
      : `<a class="btn btn-primary" href="${href('calendar', 'day')}">Ver entrenamiento</a>`;
    const app = `<a class="btn btn-primary" href="${href('session', 'prestart')}">${icon('play')}Iniciar entrenamiento</a>
      ${trainer ? `<a class="btn btn-quiet" href="${href('attendance')}">${icon('qr')}Tomar asistencia</a>` : ''}`;
    return `<section class="pc-hero" aria-label="Próximo entrenamiento">
      <div class="pc-hero-time"><span>Hoy</span><b class="num">${n.time}</b><small class="num">hasta las ${n.end}</small></div>
      <div class="pc-hero-copy">
        <h2>${n.title}</h2>
        <p>${ctx.d.team.name} · ${n.group} · ${n.type}</p>
        <p>${icon('pin')}${n.place}</p>
      </div>
      <div class="pc-hero-actions">
        <div class="pc-only-web">${web}${trainer ? `<a class="btn btn-quiet" href="${href('calendar', 'day')}">Ver detalle</a>` : ''}</div>
        <div class="pc-only-app">${app}</div>
      </div>
    </section>`;
  }

  // Lo que espera una respuesta o un pago va pegado a la próxima sesión, antes
  // que cualquier resumen. Sin pendientes, el bloque no aparece.
  const pay = '<button class="btn btn-on-warn btn-sm" data-noop>Pagar</button>';
  const see = (to, what) => `<a class="btn btn-quiet btn-sm" href="${to}" aria-label="Ver ${what}">Ver</a>`;
  const owed = X.trainerKpis.find((k) => k.owed);
  const waiting = (role) => {
    const d = X.due[role];
    const rows = role === 'runner' ? [[`Cuota de ${d.title}, ${d.amount}`, d.sub.replace(' · ', ', '), pay]] : [
      [`Te deben ${owed.value}`, `${owed.unit} de corredores sin pagar`, see(href('finances', 'received'), 'lo adeudado')],
      [`${d.title}, ${d.amount}`, d.sub.replace(' · ', ', '), pay],
      [`${window.TEAM.trainer.requests[0].name} quiere entrar`, 'Runners Mendoza, hace 2 h', see(href('team', 'roster'), 'la solicitud')],
      ...window.CAL.clashes().map((c) => [`${c.day}: horarios superpuestos`, 'Dos presenciales a la vez', see(href('calendar', 'month'), 'el cruce')]),
    ];
    return `<section class="pc-wait${rows.length === 1 ? ' is-single' : ''}" aria-label="Pendientes"><h2>${icon('alert')}${rows.length === 1 ? '1 pendiente' : `${rows.length} pendientes`}</h2>
      <div>${rows.map(([title, sub, act]) => `<div><p><b>${title}</b><small>${sub}</small></p>${act}</div>`).join('')}</div></section>`;
  };

  const after = (role) => card('Después', `<div class="list">${X.after[role].map((r) => `<a class="row pc-next" href="${href('calendar', 'day')}">
      <span class="time num">${r.when}</span><span class="row-main"><b>${r.title}</b><small>${r.group ? `${window.CAL.grp(r.group)} · ` : ''}${r.sub}</small></span>${icon('chevron')}
    </a>`).join('')}</div>`, { action: link('Calendario', href('calendar')), cls: 'pc-after' });

  const week = (role) => card('Esta semana', `<div class="pc-week">${X.calendar[role].slice(0, 7).map((day) => {
    const items = day.items.filter((a) => !a.cancelled);
    const count = items.length;
    const more = count - 2;
    return `<a class="pc-day${day.today ? ' is-today' : ''}" href="${href('calendar', 'day')}"
        aria-label="${day.long} ${day.n}: ${count === 1 ? '1 sesión' : `${count} sesiones`}">
      <span class="pc-day-head"><span>${day.dow}</span><b class="num">${day.n}</b></span>
      <span class="pc-day-items">${count ? items.slice(0, 2).map((a) => `<span class="cd-chip"${window.CAL.tag(a)}>${a.time ? `<i class="num">${a.time}</i>` : ''}${a.title}</span>`).join('') : '<em>Sin sesiones</em>'}
        ${more > 0 ? `<strong>+${more} más</strong>` : ''}</span>
      <span class="pc-day-count num">${count || '–'}</span>
    </a>`;
  }).join('')}</div>${window.CAL.key()}`, { cls: 'pc-week-card' });

  const figures = (rows) => `<dl class="pc-figures">${rows.map((k) => `<div><dt>${k.label}</dt>
    <dd class="num">${k.owed ? `<span class="is-owed">${k.value}</span>` : k.value}${k.unit ? `<small>${k.unit}</small>` : ''}</dd>${k.part ? window.PACERON.part(...k.part) : ''}</div>`).join('')}</dl>`;

  const select = (label) => `<button class="pc-select" data-noop>${label}${icon('chevron-down')}</button>`;

  window.PC = { card, link, select };

  function trainerHome(ctx) {
    return `${hero(ctx)}
      ${waiting('trainer')}
      <div class="pc-cols">
        <div class="stack">${week('trainer')}</div>
        <aside class="stack">${after('trainer')}</aside>
      </div>
      ${card('Resumen de noviembre', `${figures(X.trainerKpis)}<p class="pc-foot">Hoy tenés 2 equipos y 17 corredores activos.</p>`, { action: select('Mes') })}`;
  }

  function runnerHome(ctx) {
    const d = ctx.d;
    const labels = ['Distancia recorrida', 'Mayor distancia en un día', 'Mejor velocidad', 'Velocidad promedio'];
    const pct = Object.fromEntries(d.comparison.map((c) => [c.title, c.pct]));
    const recent = d.recent.map((r) => `<a class="row pc-next" href="${href('history')}">
      <span class="row-main"><b>${r.title}</b><small>${r.date} · ${r.meta}</small></span>
      ${pct[r.title] != null && r.date !== 'Hoy 07:00' ? `<span class="pill pill-accent">${pct[r.title]} % cumplido</span>` : ''}${icon('chevron')}
    </a>`).slice(1).join('');
    const comp = d.competitions[0];
    return `${hero(ctx)}
      ${waiting('runner')}
      <div class="pc-cols">
        <div class="stack">
          ${card('Tus números', figures(d.kpis.map((k, i) => ({ ...k, label: labels[i] }))), { action: select('Este mes') })}
          ${week('runner')}
          ${card('Entrenamientos recientes', `<div class="list">${recent}</div>`, { action: link('Historial', href('history')) })}
        </div>
        <aside class="stack">
          ${card('Racha y logros', `<p class="pc-streak">${icon('flame', '')}<b class="num">${d.streak.days}</b><span>días seguidos<br>Mejor racha: 9 días</span></p>
            <div class="pc-goal"><p><b>${d.achievement.name}</b><span>${d.achievement.hint}</span></p>
            <div class="bar" role="img" aria-label="${d.achievement.value} % completado"><span style="width:${d.achievement.value}%"></span></div></div>`)}
          ${card('Competencia activa', `<p class="pc-comp"><b>${comp.name}</b><span>Vas 3.º, cierra en ${comp.days} días</span></p>`, { action: link('Ver', href('team', 'competitions')) })}
        </aside>
      </div>`;
  }

  // ------------------------------------------------------------ corredores
  function teamHead(ctx, view = 'roster') {
    const trainer = ctx.role === 'trainer';
    const t = trainer ? window.TEAM.meta : window.TEAM.runnerMeta;
    const tabs = [['roster', 'Corredores'], trainer && ['groups', 'Grupos'], ['leaderboard', 'Leaderboard'], ['competitions', 'Competencias'], ['performance', 'Rendimiento']].filter(Boolean);
    return `<header class="pc-team">
        <span class="avatar lg pc-crest" aria-hidden="true">${t.initials}</span>
        <div><h1>${t.team}</h1><p>${t.location} · ${t.members} corredores · ${t.groups} ${t.groups === 1 ? 'grupo' : 'grupos'}</p></div>
        <div class="pc-team-acts">${trainer
    ? `<button class="btn btn-primary" data-noop aria-label="Invitar corredores">${icon('send')}<span>Invitar</span></button><button class="icon-btn" data-noop aria-label="Más acciones del equipo">${icon('more', '')}</button>`
    : `<button class="icon-btn" data-noop aria-label="Más acciones del equipo">${icon('more', '')}</button>`}</div>
      </header>
      <nav class="tabs" aria-label="Secciones del equipo">${tabs.map(([v, l]) => `<a href="${v === 'performance' ? href('performance') : href('team', v)}"${v === view ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;
  }

  const rate = (r) => (r.rate == null
    ? '<span class="muted">Sin datos</span>'
    : `<span class="pc-rate"><span class="bar" aria-hidden="true"><span${window.TEAM.low(r.rate)} style="width:${r.rate}%"></span></span><b class="num">${r.rate} %</b></span>`);

  function trainerRoster() {
    const rq = window.TEAM.trainer.requests[0];
    const rows = window.TEAM.trainer.roster;
    const debt = window.TEAM.owed;
    return `<section class="pc-request" aria-label="Solicitud de ingreso">
        <span class="avatar">${rq.initials}</span>
        <p><b>${rq.name} quiere entrar al equipo</b><span>${rq.email} · ${rq.when}</span></p>
        <div><button class="btn btn-quiet" data-noop>Rechazar</button><button class="btn btn-tonal" data-noop>${icon('check')}Aceptar</button></div>
      </section>
      <div class="pc-tools">
        <label class="pc-search">${icon('search')}<input type="search" placeholder="Buscar por nombre o email" aria-label="Buscar corredor"></label>
        ${select('Todos los grupos')}
        <button class="pc-select is-warn" data-noop>${icon('alert')}Cuota vencida: <b class="num">${debt}</b></button>
        <span class="pc-tools-note">Actividad de los últimos 30 días</span>
      </div>
      <section class="card flush pc-roster">
        <table class="table">
          <thead><tr><th>Corredor</th><th>Grupo</th><th aria-sort="descending">Cuota ${icon('chevron-down')}</th><th class="right">Sesiones</th><th class="right">Distancia</th><th>Cumplimiento</th><th>En el equipo</th><th><span class="pc-sr">Acciones</span></th></tr></thead>
          <tbody>${rows.map((r) => `<tr>
            <td><span class="tm-person"><span class="avatar">${r.initials}</span><span><b>${r.name}</b><small>${r.email}</small></span></span></td>
            <td>${window.CAL.grp(r.group)}</td><td>${subPill(r.sub)}</td>
            <td class="right num">${r.sessions ?? '–'}</td><td class="right num">${r.km ? `${r.km} km` : '–'}</td>
            <td>${rate(r)}</td><td>${r.since}</td>
            <td class="right"><button class="icon-btn" data-noop aria-label="Acciones de ${r.name}">${icon('more', '')}</button></td>
          </tr>`).join('')}</tbody>
        </table>
        <div class="pc-people">${rows.map((r) => `<div class="row">
          <span class="avatar">${r.initials}</span>
          <span class="row-main"><b>${r.name}</b><small>${r.group} · ${r.sessions == null ? 'sin actividad' : `${r.sessions} ses. · ${r.rate} %`}</small></span>
          ${subPill(r.sub)}<button class="icon-btn" data-noop aria-label="Acciones de ${r.name}">${icon('more', '')}</button>
        </div>`).join('')}</div>
      </section>
      <p class="pc-foot">${rows.length} corredores. La cuota mensual es de $ 15.000.</p>`;
  }

  // Un grupo por tarjeta, a lo ancho: cómo viene y quiénes son, del que menos
  // cumple al que más.
  function groups() {
    const all = window.TEAM.trainer.roster;
    return `${window.TEAM.trainer.groups.map((g) => {
      const list = all.filter((r) => r.group === g.name).sort((a, b) => (a.rate ?? 101) - (b.rate ?? 101));
      const rated = list.filter((r) => r.rate != null);
      const avg = Math.round(rated.reduce((sum, r) => sum + r.rate, 0) / rated.length);
      const km = list.reduce((sum, r) => sum + (r.km ? parseFloat(r.km.replace(',', '.')) : 0), 0);
      const [when, session] = g.next.split(', ');
      return `<section class="card pc-card pc-group"${window.CAL.groupAttr(g.name)}>
        <header class="pc-card-head"><h2>${window.CAL.grp(g.name)}${g.default ? '<small>Grupo principal</small>' : ''}</h2>
          <div><a class="btn btn-tonal" href="${href('calendar')}">${icon('calendar')}<span>Calendario</span></a><button class="btn btn-quiet" data-noop>Editar</button>${g.default ? '' : `<button class="icon-btn is-danger" data-noop aria-label="Eliminar ${g.name}">${icon('trash')}</button>`}</div></header>
        ${figures([{ label: 'Corredores', value: g.members }, { label: 'Cumplimiento promedio', value: `${avg} %` }, { label: 'Distancia, 30 días', value: Math.round(km), unit: 'km' }, { label: `Próxima: ${session}`, value: when }])}
        <ul class="pc-members">${list.map((r) => `<li><span class="avatar">${r.initials}</span><span>${r.name}</span><b class="num${r.rate != null && r.rate < 80 ? ' is-owed' : ''}">${r.rate == null ? 'Sin datos' : `${r.rate} %`}</b></li>`).join('')}</ul>
      </section>`;
    }).join('')}
      <div><button class="btn btn-ghost" data-noop>${icon('plus')}Agregar grupo</button></div>`;
  }

  // La tabla del mes: posición, quién y cuánto le falta para el de arriba.
  function leaderboard(ctx) {
    const rows = window.TEAM[ctx.role].leaderboard;
    const n = (r) => parseFloat(r.value.replace(',', '.'));
    return `<section class="card pc-card"><header class="pc-card-head"><h2>Top 5</h2><div>${select('Distancia')}${select('Este mes')}</div></header>
      <ol class="pc-board">${rows.map((r, i) => `<li class="${r.pos === 1 ? 'is-first' : ''}${r.you ? ' is-you' : ''}"><b class="num pos">${r.pos}</b><span class="avatar">${r.initials}</span>
        <p><b>${r.name}${r.you ? ' (vos)' : ''}</b><small>${ctx.role === 'trainer' ? window.TEAM.groupOf(r.name) : ''}</small></p>
        <span class="bar" aria-hidden="true"><span style="width:${r.pct}%"></span></span>
        <p class="val"><b class="num">${r.value}</b><small class="num">${i ? `a ${P.decimals(n(rows[i - 1]) - n(r))} km` : 'Va primero'}</small></p></li>`).join('')}</ol></section>`;
  }

  function runnerRoster() {
    const s = window.TEAM.runner.subscription;
    return `<section class="pc-member">
        <p><b>Membresía al día</b><span>Próxima cuota: ${s.fee}, vence el ${s.next}</span></p>
        <button class="btn btn-tonal" data-noop>Pagar cuota</button>
      </section>
      ${card('Tus compañeros', `<div class="pc-mates">${window.TEAM.runner.roster.map((m) => `<div>
        <span class="avatar${m.you ? ' accent' : ''}">${m.initials}</span>
        <p><b>${m.name}${m.you ? ' (vos)' : ''}</b><small>${m.since} en el equipo · General</small></p></div>`).join('')}</div>`)}`;
  }

  // ----------------------------------------------------------- rendimiento
  function performance(ctx) {
    const trainer = ctx.role === 'trainer';
    const d = window.PERF[ctx.role];
    const k = d.kpis;
    const targeted = P.BANDS.reduce((t, b) => t + d.bands[b.id], 0);
    const pct = P.decimals((d.bands.met / targeted) * 100);
    const labels = d.buckets.map((b) => `<span>${b.label}</span>`).join('');
    const scope = `${trainer ? 'Avanzado · ' : ''}Rodaje suave 8K · 5 a 8 km · 31/10 al 29/11`;
    const evolution = card('Evolución del ritmo', `<div class="pf-legend-inline"><span><i class="is-a"></i>Logrado</span><span><i class="is-ref"></i>Esperado por el plan</span><span>km/h</span></div>
            ${P.lineSVG({ primary: d.buckets.map((b) => b.achieved), secondary: d.buckets.map((b) => b.target), labels: d.buckets.map((b) => b.label) })}
            <div class="pf-axis-row">${labels}</div>`, { action: select('Por semana') });
    const bands = card('Cumplimiento por período', `<div class="pc-bands">
            <div>${P.complianceAreaSVG(d.buckets)}<div class="pf-axis-row">${labels}</div></div>
            <div><p class="pc-big"><b class="num">${pct} %</b><span>${d.bands.met} de ${targeted} series cumplidas</span></p>
              <div class="pf-legend">${P.BANDS.map((b) => `<div class="pf-legend-row"><i data-band="${b.id}"></i>${b.label}<b>${d.bands[b.id]}</b></div>`).join('')}</div></div>
          </div>`);
    const profile = card(trainer ? 'Perfil del equipo' : 'Tu perfil', `<div class="pc-profile"><div>${P.radarSVG(d.radar, 230)}</div><div>${P.axisBars(d.radar)}</div></div>`);
    const lowest = () => card('Menor cumplimiento', `<div class="list">${d.lowest.map((r) => `<a class="row pc-next" href="${href('team', 'roster')}">
            <span class="avatar">${r.initials}</span><span class="row-main"><b>${r.name}</b><small>${r.sessions} sesiones</small></span><b class="num${parseFloat(r.rate) < 80 ? ' is-owed' : ''}">${r.rate}</b></a>`).join('')}</div>`, { action: link('Todos', href('team', 'roster')) });
    return `<section class="page pc pf">
      <header class="page-head">
        <div><p class="pf-crumb">Equipos › ${ctx.d.team.name}</p><h1>Rendimiento</h1></div>
        <div class="page-actions"><button class="btn btn-quiet" data-noop>${icon('download')}CSV</button><button class="btn btn-quiet" data-noop>${icon('file')}PDF</button></div>
      </header>
      <div class="pc-perf-bar">
        <nav class="tabs" aria-label="Vistas de rendimiento"><a href="${href('performance', 'metrics')}" aria-current="page">Métricas</a><a href="${href('performance', 'comparison')}">Comparación</a></nav>
        <div class="pc-perf-tools">
          <button class="pc-select" data-noop aria-expanded="false">${icon('filter')}Filtros: <b class="num">${trainer ? 7 : 6}</b>${icon('chevron-down')}</button>
          <button class="pc-select is-warn" data-noop aria-expanded="false">${icon('alert')}Calidad: <b class="num">5</b> avisos${icon('chevron-down')}</button>
        </div>
      </div>
      <p class="pc-scope">${scope}</p>
      <dl class="pc-figures pc-kpis">${[k[3], k[0], k[1], k[2], k[4], k[5]].map((x) => `<div><dt>${x.label}</dt>
        <dd class="num">${x.value}${x.unit ? `<small>${x.unit}</small>` : ''}</dd><p>${x.note}</p></div>`).join('')}</dl>
      ${trainer ? `<div class="pc-cols is-even"><div class="stack">${evolution}</div><aside class="stack">${lowest()}</aside></div>` : evolution}
      <div class="pc-pair">${bands}${profile}</div>
    </section>`;
  }

  // -------------------------------------------------------- sesión en vivo
  // Las dos pantallas son nativas (sin barra superior). En web la ruta no
  // existe: arriba de 600 px se muestra el aviso.
  const onlyApp = (ctx) => `<div class="pc-only-app-notice">
      ${icon('mobile', 'icon-lg')}<h1>La sesión en vivo se usa desde la app</h1>
      <p>${ctx.role === 'trainer'
    ? 'Necesita el mapa y la conexión del teléfono. Desde acá podés tomar asistencia y, cuando termine, revisar los registros.'
    : 'Necesita el GPS del teléfono. Desde acá podés cargar o revisar tus series cuando termines.'}</p>
      <div>${ctx.role === 'trainer' ? `<a class="btn btn-primary" href="${href('attendance')}">Tomar asistencia</a>` : `<a class="btn btn-primary" href="${href('session', 'review')}">Revisar mis series</a>`}
      <a class="btn btn-quiet" href="${href('calendar')}">Volver al calendario</a></div>
    </div>`;

  const slide = (label, ic, cls = '') => `<button class="pc-slide ${cls}" data-noop aria-label="Deslizar para ${label.toLowerCase()}"><span>${icon(ic, 'icon-lg')}</span>${label}${icon('chevron')}</button>`;
  const sheet = (label, ic, sub) => `<button class="pc-sheet" data-noop>${icon(ic)}<span><b>${label}</b><small>${sub}</small></span>${icon('chevron-down', 'icon-sm pc-up')}</button>`;

  function liveRunner() {
    const l = window.SESSION.live;
    return `<div class="pc-live">
      <header><button class="icon-btn" data-noop aria-label="Volver a la vista general">${icon('chevron-left', '')}</button>
        <p><b>${l.series.exercise}</b><span>Serie ${l.series.n} de ${l.series.of}</span></p>
        <span class="pc-conn">${icon('activity')}En vivo</span></header>
      <ol class="pc-sets" aria-label="Progreso de las series">${[1, 2, 3, 4].map((n) => `<li class="${n < l.series.n ? 'is-done' : n === l.series.n ? 'is-now' : ''}">${n < l.series.n ? icon('check') : n}</li>`).join('')}</ol>
      <div class="pc-clock"><small>Tiempo de la serie</small><b class="num">${l.clock}</b>
        <p class="num">412<span>m</span></p><small>${icon('pin')}GPS activo · objetivo 400 m en 1:40</small></div>
      <div class="pc-sheets">${sheet('Mapa', 'map', '412 m en esta serie')}${sheet('Series', 'check-circle', '3 de 5 completas')}</div>
      <div class="pc-controls">${slide('Pausar', 'pause')}${slide('Finalizar', 'flag', 'is-main')}</div>
      <button class="pc-hold" data-noop>Mantené para cancelar la sesión</button>
    </div>`;
  }

  function liveTrainer() {
    const M = window.SESSION;
    const by = (ids) => M.participantsLive.filter((p) => ids.includes(p.status));
    const tone = { rose: 'rose', amber: 'amber', ok: 'ok', live: 'accent', quiet: '' };
    const block = (title, list) => `<section><h2>${title}<span class="num">${list.length}</span></h2>${list.map((p) => {
      const s = M.status(p.status);
      return `<button class="pc-athlete" data-noop><span class="avatar">${p.initials}</span><span><b>${p.name}</b><small>${p.activity}</small></span>
        <span class="pill ${tone[s.tone] ? `pill-${tone[s.tone]}` : ''}">${s.label}</span></button>`;
    }).join('')}</section>`;
    return `<div class="pc-live is-trainer">
      <header><button class="icon-btn" data-noop aria-label="Volver">${icon('chevron-left', '')}</button>
        <p><b>${M.meta.title}</b><span>${M.meta.group} · ${M.meta.time}</span></p>
        <span class="pc-conn">${icon('activity')}En vivo</span></header>
      <div class="pc-athletes">
        ${block('Para mirar', by(['paused', 'disconnected', 'not_joined']))}
        ${block('Conectados', by(['in_progress', 'connected']))}
        ${block('Terminaron', by(['finished']))}
      </div>
      <div class="pc-quick"><button data-noop>${icon('map', '')}Mapa</button><button data-noop>${icon('qr', '')}Asistencia</button><button data-noop>${icon('send', '')}Mensajes</button><button data-noop>${icon('file', '')}Registros</button></div>
      ${slide('Finalizar para todos', 'flag', 'is-end')}
    </div>`;
  }

  // -------------------------------------------------------------- registro
  const base = S.base;
  S.paceron = Object.assign({}, base, {
    home(ctx) {
      return `<section class="page pc"><header class="pc-hello"><h1>Hola, ${ctx.d.user.name}</h1><p>Martes 1 de diciembre</p></header>
        ${ctx.role === 'trainer' ? trainerHome(ctx) : runnerHome(ctx)}</section>`;
    },
    team(ctx) {
      if (ctx.view === 'new-competition') return window.PC.newCompetition(ctx);
      if (ctx.view && ctx.view !== 'roster') return `<section class="page pc tm tm-base">${teamHead(ctx, ctx.view)}${ctx.view === 'groups' ? groups() : ctx.view === 'leaderboard' ? leaderboard(ctx) : window.PC.competitions(ctx)}</section>`;
      return `<section class="page pc">${teamHead(ctx)}${ctx.role === 'trainer' ? trainerRoster() : runnerRoster()}</section>`;
    },
    performance(ctx) { return ctx.view === 'comparison' ? base.performance(ctx) : performance(ctx); },
    session(ctx) {
      if (ctx.view !== 'live') return base.session(ctx);
      return `${ctx.role === 'trainer' ? liveTrainer() : liveRunner()}${onlyApp(ctx)}`;
    },
  });
})();
