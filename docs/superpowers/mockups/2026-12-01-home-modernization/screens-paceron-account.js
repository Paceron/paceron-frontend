// Finanzas, Historial y Perfil — dirección Paceron. Mismas piezas que Inicio:
// un bloque verde con lo que importa, la tabla a lo ancho y los filtros
// cerrados con su conteo.
(function () {
  const P = window.PACERON;
  const icon = (n, c = 'icon-sm') => P.icon(n, c);
  const href = (s, v) => P.href(s, v);
  const F = window.FIN;
  const H = window.HIST;
  const ars = F.ars;
  const { card, link, select } = window.PC;
  const base = window.SCREENS.base;

  const state = (label, tone) => (tone === 'ok' ? `<span class="state">${label}</span>` : `<span class="pill pill-${tone === 'bad' ? 'rose' : 'amber'}">${label}</span>`);
  const filters = (n) => `<button class="pc-select" data-noop aria-expanded="false">${icon('filter')}Filtros${n ? `: <b class="num">${n}</b>` : ''}${icon('chevron-down')}</button>`;
  const more = (shown, total, noun) => `<div class="pc-more"><span>${shown} de ${total} ${noun}</span><button class="btn btn-quiet" data-noop>Cargar más</button></div>`;
  const quota = (concept) => `Cuota ${concept.match(/#(\d+)/)[1]}`;

  // -------------------------------------------------------------- finanzas
  const finHead = (view, role) => `<header class="page-head"><h1>${role === 'trainer' ? 'Finanzas' : 'Pagos'}</h1></header>
    ${role === 'trainer' ? `<nav class="tabs" aria-label="Vista">${[['received', 'Cobros'], ['history', 'Pagos']].map(([v, l]) => `<a href="${href('finances', v)}"${v === view ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>` : ''}`;

  function received() {
    const k = F.kpi;
    const dueRows = (block, late) => block.items.map((i) => `<div class="row"><span class="row-main"><b>${i.payer}</b><small${late ? ' class="is-owed"' : ''}>${late ? 'Venció el' : 'Vence el'} ${i.due.slice(0, 5)}</small></span><b class="num">${ars(i.amount)}</b></div>`).join('');
    const best = Math.max(...F.teams.map((t) => t.net));
    return `<section class="page pc pc-fin">${finHead('received', 'trainer')}
      <section class="pc-hero pc-money" aria-label="Resumen del mes">
        <div class="is-main"><span>${k.month.label}, neto</span><b class="num">${ars(k.month.value)}</b><small>${k.month.count} cuotas, <span class="num">+${ars(k.mom.delta)}</span> contra octubre</small></div>
        <div><span>Adeudado</span><b class="num is-owed">${ars(k.pending.value)}</b><small>${k.pending.count} cuotas sin pagar</small></div>
        <div><span>Rechazado</span><b class="num">${ars(k.rejected.value)}</b><small>${k.rejected.count} cuota, último intento</small></div>
        ${select('Todas')}
      </section>
      <div class="pc-cols">
        <div class="stack">
          <section class="card flush pc-table"><header class="pc-card-head"><h2>Cobros</h2>${filters(0)}</header>
            <table class="table"><thead><tr><th>Fecha</th><th>Corredor</th><th>Equipo</th><th>Detalle</th><th>Estado</th><th class="right">Neto</th></tr></thead>
              <tbody>${F.received.map((r) => `<tr><td class="num">${r.date.slice(0, 5)}</td><td><b>${r.payer}</b><small class="is-narrow">${quota(r.concept)}, ${r.team}</small></td><td>${r.team}</td><td>${quota(r.concept)}</td><td>${state(r.status, r.tone)}</td><td class="right num"><b>${ars(r.net)}</b></td></tr>`).join('')}</tbody></table>
            ${more(F.receivedShown, F.receivedTotal, 'cobros')}</section>
          ${card('Ingresos por mes', `${F.chartBody()}
            <div class="fi-legend"><span><i class="is-coll"></i>Cobrado, neto</span><span><i class="is-pend"></i>Adeudado que vence en el mes</span></div>`, { action: F.windowNav() })}
        </div>
        <aside class="stack">
          ${card('Por cobrar', `<div class="list">${dueRows(F.due.overdue, true)}${dueRows(F.due.soon, false)}</div>`, { action: `<span class="muted small">${F.due.overdue.count + F.due.soon.count} cuotas</span>` })}
          ${card('Por equipo', F.teams.map((t) => `<div class="fi-team"><div class="fi-team-head"><span>${t.name}</span><b>${ars(t.net)}</b></div>
            <div class="bar"><span style="width:${Math.round((t.net / best) * 100)}%"></span></div><div class="fi-team-meta">${t.approved} cobros</div></div>`).join(''), { action: `<span class="muted small">${F.range}</span>` })}
          ${card('Cuenta de noviembre', `<dl class="pc-ledger">${F.tooltip.rows.slice(0, 3).map((r) => `<div${r.label === 'Neto' ? ' class="is-total"' : ''}><dt>${r.label === 'Comisión' ? `Comisión de Paceron, ${r.detail}` : r.label}</dt><dd class="num">${r.label === 'Comisión' ? '−' : ''}${ars(r.value)}</dd></div>`).join('')}</dl>`)}
        </aside>
      </div>
      <p class="fi-scope" data-doc>El selector del bloque verde cambia solo Adeudado y Rechazado. «Cuenta de noviembre» es el detalle del mes tocado en el gráfico.</p>
    </section>`;
  }

  function paid(role) {
    const u = F.upcoming[role][0];
    const name = (c) => c.replace(/^Membresía de ([^,(]+?)(?: \(entrenador: ([^)]+)\))?, /, '$1, ').replace('#', '');
    return `<section class="page pc">${finHead('history', role)}
      <section class="pc-due is-wide"><p><b>${u.title}, cuota ${u.installment}</b><span>${u.subtitle}, vence el ${u.due}</span></p><footer><b class="num">${ars(u.amount)}</b><button class="btn btn-on-warn" data-noop>Pagar</button></footer></section>
      <section class="card flush pc-table is-paid"><header class="pc-card-head"><h2>Pagos hechos</h2>${filters(0)}</header>
        <table class="table"><thead><tr><th>Fecha</th><th>Detalle</th><th>Tipo</th><th>Medio</th><th>Estado</th><th class="right">Monto</th><th><span class="pc-sr">Comprobante</span></th></tr></thead>
          <tbody>${F.payments[role].map((r) => `<tr><td class="num">${r.date.slice(0, 5)}</td><td><b>${name(r.concept)}</b><small class="is-narrow">${r.type}, ${r.method}</small></td><td>${r.type}</td><td>${r.method}</td><td>${state(r.status, r.tone)}</td><td class="right num"><b>${ars(r.amount)}</b></td><td class="right">${r.receipt ? `<button class="btn btn-quiet btn-sm" data-noop aria-label="Descargar comprobante">${icon('download')}PDF</button>` : ''}</td></tr>`).join('')}</tbody></table>
        ${more(4, F.paymentsTotal[role], 'pagos')}</section>
    </section>`;
  }

  // ------------------------------------------------------------- historial
  function historyList(role) {
    const data = H[role];
    const f = H.filters[role];
    const trainer = role === 'trainer';
    const sets = (r) => `<span class="pc-rate"><span class="hs-meter" data-tone="${H.seriesTone(r)}"><span style="width:${Math.round((r.done / r.total) * 100)}%"></span></span><b class="num">${r.done} de ${r.total}</b></span>`;
    let last = '';
    const rows = data.rows.map((r) => {
      const first = r.date !== last;
      last = r.date;
      return `<tr${first ? ' class="is-first"' : ''}><td class="num">${first ? `<b>${r.date}</b>` : `<span class="pc-sr">${r.date}</span>`}</td>
        <td><a href="${href('session', 'review')}"><b>${r.session ?? 'Sesión eliminada'}</b></a><small class="is-narrow">${trainer ? r.athlete : r.team}${r.distance ? `, ${r.distance}` : ''}</small></td>
        <td>${trainer ? r.athlete : r.team}</td><td>${trainer ? window.CAL.grp(r.group) : r.group}</td><td>${r.mode}</td>
        <td class="right num">${r.duration ?? '–'}</td><td class="right num">${r.distance ?? '–'}</td><td>${sets(r)}</td>
        <td class="right"><button class="icon-btn" data-noop aria-label="Más opciones">${icon('more', '')}</button></td></tr>`;
    }).join('');
    return `<section class="page pc hs"><header class="page-head"><h1>Historial</h1>
        ${trainer ? '' : `<a class="btn btn-primary" href="${href('history', 'comparison')}">${icon('chart')}Comparar entrenamientos</a>`}</header>
      <div class="pc-tools">${filters(f.active)}<button class="pc-select" data-noop>${icon('sort')}${f.order}</button><span class="pc-tools-note">${f.team}, ${f.from.slice(0, 5)} al ${f.to.slice(0, 5)}</span></div>
      <section class="card flush pc-table is-history"><table class="table"><thead><tr><th>Fecha</th><th>Sesión</th><th>${trainer ? 'Corredor' : 'Equipo'}</th><th>Grupo</th><th>Modalidad</th><th class="right">Duración</th><th class="right">Distancia</th><th>Series</th><th><span class="pc-sr">Acciones</span></th></tr></thead><tbody>${rows}</tbody></table>
        ${more(data.shown, data.total, 'sesiones')}</section>
    </section>`;
  }

  // ---------------------------------------------------------------- perfil
  function profile(ctx) {
    const p = window.PROFILE[ctx.role];
    const pay = (label, amount, due) => `<div><dt>${label}</dt><dd class="num">${amount}</dd><small>Vence el ${due}</small><button class="btn btn-primary btn-sm" data-noop>Pagar cuota</button></div>`;
    const cells = p.hasTrainerRole
      ? `${pay(`Suscripción, cuota ${p.membership.renewal.number}`, p.membership.renewal.amount, p.membership.renewal.due)}
        <div><dt>Tier actual</dt><dd>${p.membership.tier}</dd><small>Suscripción de entrenador</small><button class="btn btn-quiet btn-sm" data-noop>${p.membership.action}</button></div>
        <div><dt>Mercado Pago</dt><dd>${p.mp.label}</dd><small>${p.mp.detail}</small></div>
        <div><dt>Cobrado en noviembre</dt><dd class="num">${p.finance.collected}</dd><small><span class="is-owed num">${p.finance.owed}</span> adeudado</small>${link('Ver finanzas', href('finances', 'received'))}</div>`
      : `${pay(`${p.next.team}, cuota ${p.next.number}`, p.next.amount, p.next.due)}
        <div><dt>Pagos</dt><dd class="num">${F.paymentsTotal.runner}</dd><small>Con comprobante en PDF</small>${link('Ver historial', href('finances', 'history'))}</div>
        <div><dt>Perfil de entrenador</dt><dd>Sin activar</dd><small>Pide conectar Mercado Pago</small><button class="btn btn-quiet btn-sm" data-noop>Activar</button></div>`;
    const group = (title, fields) => `<section><h2>${title}</h2><dl>${fields.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></section>`;
    return `<section class="page pc"><header class="page-head"><h1>Mi perfil</h1></header>
      <section class="pc-hero pc-id"><button class="pc-photo" data-noop aria-label="Cambiar foto de perfil">${p.initials}<i>${icon('camera')}</i></button>
        <div class="pc-hero-copy"><h2>${p.name}</h2><p>${p.email}</p><p>${p.role}${p.tier ? `, plan ${p.tier}` : ''}</p></div>
        <div class="pc-hero-actions"><div><button class="btn btn-quiet" data-noop>${icon('edit')}Editar datos</button></div></div></section>
      <dl class="pc-cells">${cells}</dl>
      <section class="card pc-card pc-data">${group('Datos personales', p.personal)}${group('Contacto', p.contact)}${group('Dirección', p.address)}</section>
      <section class="pc-leave" aria-label="Dar de baja">
        ${p.hasTrainerRole ? '<div><p><b>Dejar de ser entrenador</b><span>Volvés a quedar solo como corredor. Podés reactivarlo cuando quieras.</span></p><button class="btn btn-quiet is-danger" data-noop>Dar de baja</button></div>' : ''}
        <div><p><b>Borrar tu cuenta</b><span>Perdés el acceso a Paceron. Podés pedir la reactivación más adelante.</span></p><button class="btn btn-quiet is-danger" data-noop>Borrar cuenta</button></div></section>
    </section>`;
  }

  Object.assign(window.SCREENS.paceron, {
    finances: (ctx) => (ctx.role === 'trainer' && ctx.view !== 'history' ? received() : paid(ctx.role)),
    history: (ctx) => (ctx.role === 'runner' && ['comparison', 'detail'].includes(ctx.view) ? base.history(ctx) : historyList(ctx.role)),
    profile,
  });
})();
