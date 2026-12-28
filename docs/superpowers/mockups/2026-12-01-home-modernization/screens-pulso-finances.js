// Finanzas — dirección Pulso: el mes como señal. Un número dominante, la deuda
// como banda y los movimientos con nombre propio.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('finances', v);
  const F = window.FIN;
  const U = window.PULSO;
  const ars = (n) => F.ars(n);

  const pillCls = { wait: 'pill-amber', bad: 'pill-rose' };
  const statusPill = (status, tone) => (tone === 'ok' ? `<span class="state">${status}</span>` : `<span class="pill ${pillCls[tone] || ''}">${status}</span>`);
  const initials = (name) => name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  const shortConcept = (concept) => concept.replace(/^Membresía de [^,]+, /, '');

  const shortPaid = (concept) => concept.replace(/^Membresía de ([^,(]+?)(?: \(entrenador: ([^)]+)\))?, /, '$1, ');

  const bar = (view, role) => (role !== 'trainer' ? '' : `<nav class="tabs" aria-label="Vista">${[['received', 'Cobros'], ['history', 'Pagos']].map(([v, l]) => `<a href="${href(v)}"${v === view ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`);

  const head = (title, role) => `<div class="page-head"><div><h1>${title}</h1>${role === 'trainer' ? '' : '<p class="sub">Lo que les pagaste a tus entrenadores</p>'}</div></div>`;

  // Lo cobrado manda; lo que falta queda al lado, con su propio selector.
  function hero() {
    const k = F.kpi;
    return `<section class="fi-hero" aria-label="Resumen del mes">
      <div class="fi-hero-main">
        <span class="fi-kicker">${k.month.label}</span>
        <div class="fi-hero-value">${ars(k.month.value)}</div>
        <div class="fi-hero-meta">${k.month.count} cuotas · <b class="num">+${ars(k.mom.delta)}</b> contra octubre (+${k.mom.pct} %)</div>
      </div>
      <dl class="u-debt">
        <div><dt>Adeudado</dt><dd class="is-owed">${ars(k.pending.value)}</dd><small>${k.pending.count} cuotas sin pagar</small></div>
        <div><dt>Rechazado</dt><dd class="is-bad">${ars(k.rejected.value)}</dd><small>${k.rejected.count} cuota, último intento</small></div>
        ${U.select('Período: todas')}
      </dl>
      <p class="fi-scope" data-doc>Período: todas (vencidas + mes en curso), mes en curso, mes pasado o último trimestre. Cambia solo Adeudado y Rechazado.</p>
    </section>`;
  }

  function due() {
    const rows = (block, late) => block.items.map((i) => `<div><span class="avatar">${initials(i.payer)}</span>
        <p><b>${i.payer}</b><small>${i.team}, cuota ${i.installment}</small></p>
        <p class="end"><b class="num">${ars(i.amount)}</b><small${late ? ' class="is-owed"' : ''}>${late ? 'Venció' : 'Vence'} ${i.due.slice(0, 5)}</small></p></div>`).join('');
    return U.panel('Por cobrar', `<div class="u-lines">${rows(F.due.overdue, true)}${rows(F.due.soon, false)}</div>`,
      `<span class="fi-note">1 vencida, 2 por vencer</span>`);
  }

  // El detalle del mes va como cuenta: de lo cobrado a lo que queda.
  function chartCard() {
    const [gross, fee, net] = F.tooltip.rows;
    return U.panel('Ingresos por mes', `${F.chartBody()}
      <div class="fi-legend"><span><i class="is-coll"></i>Cobrado, neto</span><span><i class="is-pend"></i>Adeudado que vence en el mes</span></div>
      <div class="u-sum" role="note" aria-label="Detalle de ${F.tooltip.month}"><span><small>Noviembre, cobrado</small><b class="num">${ars(gross.value)}</b></span><i>−</i><span><small>Comisión ${fee.detail}</small><b class="num">${ars(fee.value)}</b></span><i>=</i><span><small>Neto</small><b class="num">${ars(net.value)}</b></span></div>
      <p class="fi-netnote" data-doc>La cuenta de abajo es la del mes tocado en el gráfico. Neto = lo cobrado menos la comisión de Paceron.</p>`, F.windowNav());
  }

  function teamsCard() {
    const total = F.teams.reduce((sum, t) => sum + t.net, 0);
    return U.panel('Cobros por equipo', F.teams.map((t) => `<div class="fi-team">
        <div class="fi-team-head"><span>${t.name}</span><b>${ars(t.net)}</b></div>
        <div class="bar"><span style="width:${Math.round((t.net / total) * 100)}%"></span></div>
        <div class="fi-team-meta">${t.approved} cobros${t.pending ? ` · ${t.pending} sin pagar` : ''}${t.rejected ? ` · ${t.rejected} rechazado` : ''}</div>
      </div>`).join(''), `<span class="fi-note">${F.range}</span>`);
  }

  function receivedList() {
    return U.panel('Cobros', `<div class="u-lines">${F.received.map((r) => `<div><span class="avatar">${initials(r.payer)}</span>
        <p><b>${r.payer}</b><small>${r.team}, ${shortConcept(r.concept)}</small></p>
        <span class="date num">${r.date.slice(0, 5)}</span>
        <p class="end"><b class="num">${ars(r.net)}</b></p><span class="st">${statusPill(r.status, r.tone)}</span></div>`).join('')}</div>
      ${foot(F.receivedShown, F.receivedTotal, 'cobros', 'received')}`, U.select(`${icon('filter', 'icon-sm')}Filtros`));
  }

  function historyList(role) {
    return U.panel(role === 'trainer' ? 'Pagos hechos' : 'Tus pagos', `<div class="u-lines">${F.payments[role].map((p) => `<div><span class="fi-pmark">${icon(p.type === 'Suscripción' ? 'card' : 'users', 'icon-sm')}</span>
        <p><b>${shortPaid(p.concept)}</b><small>${p.type}, ${p.method}</small></p>
        <span class="date num">${p.date.slice(0, 5)}</span>
        <p class="end"><b class="num">${ars(p.amount)}</b></p><span class="st">${statusPill(p.status, p.tone)}</span>
        <span class="act">${p.receipt ? `<button class="btn btn-quiet btn-sm" data-noop aria-label="Descargar comprobante">${icon('download', 'icon-sm')} PDF</button>` : ''}</span></div>`).join('')}</div>
      ${foot(4, F.paymentsTotal[role], 'pagos', 'history')}`, U.select(`${icon('filter', 'icon-sm')}Filtros`));
  }

  function foot(shown, total, noun, variant) {
    const empty = variant === 'received' ? F.states.emptyReceived : F.states.emptyHistory;
    return `<div class="fi-list-foot">
      <span class="fi-note">${shown} de ${total} ${noun}</span>
      <button class="btn btn-quiet btn-sm" data-noop>Cargar más</button>
    </div>
    <div class="fi-states" data-doc>
      <span><b>Cargando</b> esqueleto de 4 filas</span>
      <span><b>Sin resultados</b> «${empty}»</span>
      <span><b>Error</b> «${F.states.error}» · ${F.states.retry}</span>
      <span><b>Filtro rechazados</b> ${F.states.rejectedNote}</span>
      <span><b>Pago en curso</b> «Confirmando…» hasta que el webhook acredita la cuota</span>
    </div>`;
  }

  function nextCard(role) {
    const u = F.upcoming[role][0];
    return `<div class="fi-next" data-tone="${u.tone}">
      <div class="fi-next-main">
        <span class="fi-kicker">Próximo vencimiento</span>
        <b>${u.title}</b>
        <small>${u.subtitle} · cuota ${u.installment} · ${u.toneText} ${u.due}</small>
      </div>
      <div class="fi-next-end"><b>${ars(u.amount)}</b><button class="btn btn-on-warn btn-sm" data-noop>Pagar</button></div>
    </div>`;
  }

  const historyPage = (role) => `<section class="page fi fi-pulso">
      ${head(role === 'trainer' ? 'Finanzas' : 'Pagos', role)}
      ${bar('history', role)}
      ${nextCard(role)}
      ${historyList(role)}
    </section>`;

  S.pulso = Object.assign(S.pulso || {}, {
    finances(ctx) {
      const role = ctx.role;
      const view = role === 'trainer' ? (ctx.view || 'received') : 'history';
      if (view === 'history') return historyPage(role);
      return `<section class="page fi fi-pulso">
        ${head('Finanzas', role)}
        ${bar(view, role)}
        ${hero()}
        <div class="u-cols"><div class="stack">${chartCard()}${receivedList()}</div><div class="stack">${due()}${teamsCard()}</div></div>
      </section>`;
    },
  });
})();
