// Finanzas — dirección Pista: el mes como tablero. Cifras en banda, deuda y
// vencimientos en carriles, y el gráfico como pista principal.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('finances', v);
  const F = window.FIN;
  const ars = (n) => F.ars(n);

  const pillCls = { wait: 'pill-amber', bad: 'pill-rose' };
  const statusPill = (status, tone) => (tone === 'ok' ? `<span class="state">${status}</span>` : `<span class="pill ${pillCls[tone] || ''}">${status}</span>`);

  function bar(view, role) {
    const views = [];
    if (role === 'trainer') views.push({ id: 'received', label: 'Cobros' });
    views.push({ id: 'history', label: 'Pagos' });
    const seg = role === 'trainer'
      ? `<div class="tabs" role="group" aria-label="Vista">${views.map((v) => `<a href="${href(v.id)}" ${v.id === view ? 'aria-current="true"' : ''}>${v.label}</a>`).join('')}</div>`
      : `<span class="fi-title-note">${icon('card', 'icon-sm')} Historial de pagos</span>`;
    return `<div class="fi-bar">${seg}<span class="fi-note">${view === 'received' ? 'Neto = cobrado − comisión Paceron 5%' : 'Comprobante en PDF · pagos aprobados'}</span></div>`;
  }

  function head(title, sub) {
    return `<div class="page-head">
      <div><h1>${title}</h1><p class="sub">${sub}</p></div>
      
    </div>`;
  }

  function top() {
    const k = F.kpi;
    return `<div class="fi-pista-top">
      <div class="fi-pista-block">
        <span class="fi-kicker">${k.month.label}</span>
        <div class="fi-big">${ars(k.month.value)}<small>neto</small></div>
        <div class="fi-subline"><b class="fi-up">+${ars(k.mom.delta)} (+${k.mom.pct}%)</b> ${k.mom.label} · ${k.mom.prevCount} cuotas</div>
        <div class="fi-facts-row">
          <div><b>${k.month.count}</b><span>cuotas cobradas</span></div>
          <div><b>${k.pending.count}</b><span>sin pagar</span></div>
          <div><b>${k.rejected.count}</b><span>rechazada</span></div>
        </div>
      </div>
      <div class="fi-pista-block fi-pista-debt">
        <div class="fi-block-head">
          <span class="fi-kicker">Adeudado y rechazado</span>
          <span class="fi-select"><span class="k">Período</span><b>Todas</b>${icon('chevron-down', 'icon-sm')}</span>
        </div>
        <div class="fi-debt-row"><span>Adeudado<small>vencidas + mes en curso</small></span><b class="is-owed">${ars(k.pending.value)}</b></div>
        <div class="fi-debt-row"><span>Monto rechazado<small>último intento</small></span><b class="is-bad">${ars(k.rejected.value)}</b></div>
        <p class="fi-scope" data-doc>Período: todas (vencidas + mes en curso), mes en curso, mes pasado o último trimestre.</p>
      </div>
    </div>`;
  }

  function dueCol(block, tone, title) {
    const rows = block.items.map((i) => `<div class="fi-due-row">
      <div class="fi-row-main"><b>${i.payer}</b><small>${i.team} · cuota ${i.installment}</small></div>
      <div class="fi-row-end"><b>${ars(i.amount)}</b><small>${tone === 'overdue' ? 'venció' : 'vence'} ${i.due}</small></div>
    </div>`).join('');
    return `<div class="fi-due-col" data-tone="${tone}">
      <div class="fi-due-head"><span>${title}</span><span class="fi-count">${block.count} ${block.count === 1 ? 'cuota' : 'cuotas'}</span><b>${ars(block.total)}</b></div>
      ${rows}
    </div>`;
  }

  function due() {
    return `<div class="fi-pista-due">
      <div class="fi-due-title"><h2 class="card-title">Por cobrar este mes</h2><span class="fi-note">Sin pagar · neto</span></div>
      <div class="fi-due-cols">${dueCol(F.due.overdue, 'overdue', 'Vencidos')}${dueCol(F.due.soon, 'soon', 'A vencer')}</div>
    </div>`;
  }

  function chartCard() {
    return `<div class="card fi-chart-card">
      <div class="fi-panel-head"><h2>Ingresos por mes</h2>${F.windowNav()}</div>
      <div class="fi-chart-wrap">${F.chartBody()}${F.tooltipHtml()}</div>
      <div class="fi-legend"><span><i class="is-coll"></i>Cobrado</span><span><i class="is-pend"></i>Adeudado (cuotas sin pagar que vencen en el mes)</span></div>
      <p class="fi-netnote" data-doc>Neto = lo cobrado menos la comisión de Paceron. El detalle del mes acompaña al gráfico.</p>
    </div>`;
  }

  function teamsCard() {
    const max = Math.max(...F.teams.map((t) => t.net));
    return `<aside class="card fi-teams-card">
      <div class="fi-panel-head"><h2>Cobros por equipo</h2><span class="fi-note">${F.range}</span></div>
      ${F.teams.map((t) => `<div class="fi-team">
        <div class="fi-team-head"><span>${t.name}</span><b>${ars(t.net)}</b></div>
        <div class="bar"><span style="width:${Math.round((t.net / max) * 100)}%"></span></div>
        <div class="fi-team-meta">${t.approved} cobros${t.pending ? ` · ${t.pending} sin pagar` : ''}${t.rejected ? ` · ${t.rejected} rechazado` : ''}</div>
      </div>`).join('')}
    </aside>`;
  }

  function filterField(label, value, ic) {
    return `<div class="cal-select"><span class="k">${label}</span><b>${value}</b>${icon(ic || 'chevron-down', 'icon-sm')}</div>`;
  }

  function receivedFilters() {
    return window.PACERON.fold(0, 'Sin filtros aplicados', `<div class="fi-filters">
      ${filterField('Equipo', 'Todos')}
      ${filterField('Corredor', 'Todos')}
      ${filterField('Estado', 'Todos')}
      ${filterField('Desde', 'DD/MM/AAAA', 'calendar')}
      ${filterField('Hasta', 'DD/MM/AAAA', 'calendar')}
    </div>`);
  }

  function historyFilters(role) {
    return window.PACERON.fold(0, 'Sin filtros aplicados', `<div class="fi-filters fi-filters-2">
      ${filterField('Tipo', role === 'trainer' ? 'Todos los tipos' : 'Pagos a entrenadores')}
      ${filterField('Estado', 'Todos los estados')}
    </div>`);
  }

  function laneHead(cells) {
    return `<div class="fi-lane fi-lane-head">${cells.map((c) => `<span${c.align ? ` class="right"` : ''}>${c.label}</span>`).join('')}</div>`;
  }

  function receivedList() {
    const rows = F.received.map((r) => `<div class="fi-lane">
      <span class="fi-date"><span class="fi-d-full">${r.date}</span><span class="fi-d-short">${r.date.slice(0, 5)}</span></span>
      <div class="fi-who"><b>${r.payer}</b><small>${r.team} · ${r.concept.replace(/^Membresía de [^,]+, /, '')}</small></div>
      <div class="fi-money"><b>${ars(r.net)}</b></div>
      <span class="fi-state">${statusPill(r.status, r.tone)}</span>
    </div>`).join('');
    return `<div class="card flush fi-lanes">
      ${laneHead([{ label: 'Fecha' }, { label: 'Corredor' }, { label: 'Monto neto', align: true }, { label: 'Estado' }])}
      ${rows}
    </div>`;
  }

  function historyList(role) {
    const rows = F.payments[role].map((p) => `<div class="fi-lane">
      <span class="fi-date"><span class="fi-d-full">${p.date}</span><span class="fi-d-short">${p.date.slice(0, 5)}</span></span>
      <div class="fi-who"><b>${p.concept}</b><small>${p.type} · ${p.method}</small></div>
      <div class="fi-money"><b>${ars(p.amount)}</b>${p.receipt ? `<button class="fi-receipt" data-noop>${icon('download', 'icon-sm')} PDF</button>` : '<small>sin comprobante</small>'}</div>
      <span class="fi-state">${statusPill(p.status, p.tone)}</span>
    </div>`).join('');
    return `<div class="card flush fi-lanes">
      ${laneHead([{ label: 'Fecha' }, { label: 'Detalle' }, { label: 'Monto', align: true }, { label: 'Estado' }])}
      ${rows}
    </div>`;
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

  function upcoming(role) {
    const rows = F.upcoming[role].map((u) => `<div class="fi-upcoming-row" data-tone="${u.tone}">
      <span class="fi-ic">${icon(u.type === 'subscription' ? 'card' : 'users', 'icon-sm')}</span>
      <div class="fi-row-main">
        <b>${u.title}</b>
        <small>${u.subtitle} · cuota ${u.installment}</small>
        <span class="due">${u.toneText} ${u.due}</span>
      </div>
      <div class="fi-row-end"><b>${ars(u.amount)}</b><button class="btn btn-on-warn btn-sm" data-noop>Pagar</button></div>
    </div>`).join('');
    return `<div class="card fi-upcoming">
      <div class="fi-panel-head"><h2>Próximos vencimientos</h2><span class="fi-note">Cuotas por vencer o vencidas</span></div>
      ${rows}
    </div>`;
  }

  function historyPage(role) {
    return `<section class="page fi fi-pista">
      ${head(role === 'trainer' ? 'Finanzas' : 'Historial de pagos', role === 'trainer' ? 'Tus pagos' : 'Atletas del Río')}
      ${bar('history', role)}
      <p class="fi-intro">${F.intro[role]}</p>
      <div class="split">
        <div class="stack">
          ${historyFilters(role)}
          ${role === 'runner' ? '<p class="fi-scope" data-doc>El corredor no tiene suscripciones de tier: el filtro de tipo solo ofrece pagos a entrenadores.</p>' : ''}
          ${historyList(role)}
          ${foot(4, F.paymentsTotal[role], 'pagos', 'history')}
        </div>
        <aside class="stack">${upcoming(role)}</aside>
      </div>
    </section>`;
  }

  S.pista = Object.assign(S.pista || {}, {
    finances(ctx) {
      const role = ctx.role;
      const view = role === 'trainer' ? (ctx.view || 'received') : 'history';
      if (view === 'history') return historyPage(role);
      return `<section class="page fi fi-pista">
        ${head('Finanzas', `${window.PACERON.data.trainer.team.name} · ${F.month} · lo que entró y lo que falta`)}
        ${bar(view, role)}
        ${top()}
        ${due()}
        <div class="split-wide">
          <div class="stack">${receivedFilters()}${receivedList()}${foot(F.receivedShown, F.receivedTotal, 'cobros', 'received')}</div>
          ${teamsCard()}
        </div>
        ${chartCard()}
      </section>`;
    },
  });
})();
