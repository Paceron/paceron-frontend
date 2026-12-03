// Finanzas — dirección Base: la estructura real de la pantalla, en cards y
// tablas. Cobros (entrenador) y Pagos (ambos roles) con su jerarquía original.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('finances', v);
  const F = window.FIN;
  const ars = (n) => F.ars(n);

  const pillCls = { ok: 'pill-accent', wait: 'pill-amber', bad: 'pill-rose' };
  const statusPill = (status, tone) => `<span class="pill ${pillCls[tone] || ''}">${status}</span>`;

  function bar(view, role) {
    const views = [];
    if (role === 'trainer') views.push({ id: 'received', label: 'Cobros' });
    views.push({ id: 'history', label: 'Pagos' });
    const seg = role === 'trainer'
      ? `<div class="cal-seg" role="group" aria-label="Vista">${views.map((v) => `<a href="${href(v.id)}" ${v.id === view ? 'aria-current="true"' : ''}>${v.label}</a>`).join('')}</div>`
      : `<span class="fi-title-note">${icon('card', 'icon-sm')} Solo historial de pagos</span>`;
    const note = view === 'received'
      ? 'Montos en neto · comisión de Paceron 5%'
      : 'Comprobante en PDF de los pagos aprobados';
    return `<div class="fi-bar">${seg}<span class="fi-note">${note}</span></div>`;
  }

  function head(title, sub) {
    return `<div class="page-head">
      <div><h1>${title}</h1><p class="sub">${sub}</p></div>
      <div class="page-actions"><span class="fi-stamp">${F.snapshot}</span></div>
    </div>`;
  }

  function tile({ label, value, hint, ic }) {
    return `<div class="fi-tile">
      <span class="fi-ic">${icon(ic, 'icon-sm')}</span>
      <div class="fi-tile-body">
        <div class="k">${label}</div>
        <div class="v">${value}</div>
        <div class="s">${hint}</div>
      </div>
    </div>`;
  }

  function periodSelect() {
    return `<span class="fi-select"><span class="k">Período</span><b>Todas</b>${icon('chevron-down', 'icon-sm')}</span>`;
  }

  function kpis() {
    const k = F.kpi;
    return `<div class="grid-2 fi-kpis">
      <div class="card fi-kpi-card">
        <div class="section-head"><h2 class="card-title">${icon('chart', 'icon-sm')} Números mensuales</h2><span class="small muted">${F.month}</span></div>
        <div class="fi-kpi-main">
          <span class="fi-tile-k">${k.month.label}</span>
          <div class="fi-kpi-value">${ars(k.month.value)}</div>
          <div class="fi-kpi-meta">${k.month.count} cuotas · neto después de la comisión de Paceron</div>
          <div class="fi-kpi-delta">${icon('activity', 'icon-sm')}<b>+${ars(k.mom.delta)}</b><span>+${k.mom.pct}% ${k.mom.label} · ${k.mom.prevCount} cuotas</span></div>
        </div>
        <p class="fi-scope">Estos números son siempre el mes en curso: correr la ventana del gráfico no los cambia.</p>
      </div>
      <div class="card fi-kpi-card">
        <div class="section-head"><h2 class="card-title">${icon('clock', 'icon-sm')} Adeudado y rechazado</h2>${periodSelect()}</div>
        <div class="fi-tile-row">
          ${tile({ label: 'Adeudado', value: ars(k.pending.value), hint: `${k.pending.hint} · Todas`, ic: 'clock' })}
          ${tile({ label: 'Monto rechazado', value: ars(k.rejected.value), hint: `${k.rejected.hint} · último intento`, ic: 'alert' })}
        </div>
        <p class="fi-scope">El período aplica solo a estas dos cifras: vencidas más el mes en curso, mes pasado o último trimestre.</p>
      </div>
    </div>`;
  }

  function dueList(block, tone, title) {
    const rows = block.items.map((i) => `<div class="fi-due-row">
      <div class="fi-row-main"><b>${i.payer}</b><small>${i.team} · cuota ${i.installment}</small></div>
      <div class="fi-row-end"><b>${ars(i.amount)}</b><small>${tone === 'overdue' ? 'venció' : 'vence'} ${i.due}</small></div>
    </div>`).join('');
    return `<div class="fi-due-col" data-tone="${tone}">
      <div class="fi-due-head"><span>${title} · ${block.count} ${block.count === 1 ? 'cuota' : 'cuotas'}</span><b>${ars(block.total)}</b></div>
      ${rows}
    </div>`;
  }

  function dueCard() {
    return `<div class="card fi-due-card">
      <div class="section-head"><h2 class="card-title">${icon('calendar', 'icon-sm')} Por cobrar este mes</h2><span class="small muted">Obligaciones sin pagar · neto</span></div>
      <div class="fi-due-cols">${dueList(F.due.overdue, 'overdue', 'Vencidos')}${dueList(F.due.soon, 'soon', 'A vencer')}</div>
    </div>`;
  }

  function chartCard() {
    return `<div class="card fi-chart-card">
      <div class="section-head"><h2 class="card-title">${icon('chart', 'icon-sm')} Ingresos por mes</h2></div>
      ${F.windowNav()}
      <div class="fi-chart-wrap">${F.chartBody()}${F.tooltipHtml()}</div>
      <div class="fi-legend"><span><i class="is-coll"></i>Cobrado</span><span><i class="is-pend"></i>Adeudado (cuotas sin pagar que vencen en el mes)</span></div>
      <p class="fi-netnote">Neto = lo cobrado menos la comisión de Paceron. Tocá un mes para ver cobrado, comisión, neto y adeudado.</p>
    </div>`;
  }

  function teamsCard() {
    const max = Math.max(...F.teams.map((t) => t.net));
    const rows = F.teams.map((t) => `<div class="fi-team">
      <div class="fi-team-head"><span>${t.name}</span><b>${ars(t.net)}</b></div>
      <div class="bar"><span style="width:${Math.round((t.net / max) * 100)}%"></span></div>
      <div class="fi-team-meta">${t.approved} cobros${t.pending ? ` · ${t.pending} pend.` : ''}${t.rejected ? ` · ${t.rejected} rech.` : ''}</div>
    </div>`).join('');
    return `<aside class="card fi-teams-card">
      <div class="section-head"><h2 class="card-title">${icon('users', 'icon-sm')} Cobros por equipo</h2><span class="small muted">${F.range}</span></div>
      ${rows}
      <p class="fi-netnote">El monto es lo que queda después de la comisión de Paceron.</p>
    </aside>`;
  }

  function field(label, value, ic) {
    return `<label class="fi-field"><span class="k">${label}</span><span class="box">${value}${icon(ic || 'chevron-down', 'icon-sm')}</span></label>`;
  }

  function receivedFilters() {
    return `<div class="fi-filters fi-filters-base">
      ${field('Equipo', 'Todos')}
      ${field('Corredor', 'Todos')}
      ${field('Estado', 'Todos')}
      ${field('Desde', 'DD/MM/AAAA', 'calendar')}
      ${field('Hasta', 'DD/MM/AAAA', 'calendar')}
    </div>`;
  }

  function historyFilters(role) {
    const type = role === 'trainer' ? 'Todos los tipos' : 'Pagos a entrenadores';
    return `<div class="fi-filters fi-filters-2 fi-filters-base">
      ${field('Tipo', type)}
      ${field('Estado del pago', 'Todos los estados')}
    </div>`;
  }

  function receivedTable() {
    const rows = F.received.map((r) => `<tr>
      <td class="num fi-col-date">${r.date}</td>
      <td><b>${r.payer}</b><small class="fi-only-narrow"><span class="fi-tiny-date">${r.date} · </span>${r.concept}</small></td>
      <td class="fi-col-team">${r.team}</td>
      <td class="fi-col-concept">${r.concept}</td>
      <td>${statusPill(r.status, r.tone)}</td>
      <td class="right num"><b>${r.net === null ? '—' : ars(r.net)}</b>${r.net === null ? '<small>sin neto</small>' : ''}</td>
    </tr>`).join('');
    return `<div class="card flush fi-list">
      <table class="table fi-table">
        <thead><tr>
          <th class="fi-col-date">Fecha</th><th>Corredor</th><th class="fi-col-team">Equipo</th><th class="fi-col-concept">Detalle</th><th>Estado</th>
          <th class="right">Monto <span class="fi-hint" title="Monto neto = monto bruto − comisión de Paceron (5% del bruto).">i</span></th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
  }

  function historyTable(role) {
    const rows = F.payments[role].map((p) => `<tr>
      <td class="num fi-col-date">${p.date}</td>
      <td class="fi-col-type">${p.type}</td>
      <td><b>${p.concept}</b><small class="fi-only-narrow"><span class="fi-tiny-date">${p.date} · </span>${p.type} · ${p.method}</small></td>
      <td class="fi-col-method">${p.method}</td>
      <td>${statusPill(p.status, p.tone)}</td>
      <td class="right num"><b>${ars(p.amount)}</b>${p.receipt ? `<button class="fi-receipt fi-receipt-narrow" data-noop>${icon('download', 'icon-sm')} PDF</button>` : ''}</td>
      <td class="right fi-col-receipt">${p.receipt ? `<button class="fi-receipt" data-noop>${icon('download', 'icon-sm')} PDF</button>` : ''}</td>
    </tr>`).join('');
    return `<div class="card flush fi-list">
      <table class="table fi-table fi-table-history">
        <thead><tr>
          <th class="fi-col-date">Fecha</th><th class="fi-col-type">Tipo</th><th>Detalle</th><th class="fi-col-method">Método</th><th>Estado</th><th class="right">Monto</th><th class="right fi-col-receipt"></th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
  }

  function listFoot(shown, total, noun, variant) {
    const empty = variant === 'received' ? F.states.emptyReceived : F.states.emptyHistory;
    return `<div class="fi-list-foot">
      <span class="small muted">${shown} de ${total} ${noun}</span>
      <button class="btn btn-ghost btn-sm" data-noop>Cargar más</button>
    </div>
    <div class="fi-states">
      <span><b>Cargando</b> esqueleto de 4 filas</span>
      <span><b>Sin resultados</b> «${empty}»</span>
      <span><b>Error</b> «${F.states.error}» · ${F.states.retry}</span>
      <span><b>Filtro rechazados</b> ${F.states.rejectedNote}</span>
      <span><b>Pago en curso</b> «Confirmando…» hasta que el webhook acredita la cuota</span>
    </div>`;
  }

  function upcomingCard(role) {
    const rows = F.upcoming[role].map((u) => `<div class="fi-upcoming-row" data-tone="${u.tone}">
      <span class="fi-ic">${icon(u.type === 'subscription' ? 'card' : 'users', 'icon-sm')}</span>
      <div class="fi-row-main">
        <b>${u.title}</b>
        <small>${u.subtitle} · cuota ${u.installment}</small>
        <span class="due">${u.toneText} ${u.due}</span>
      </div>
      <div class="fi-row-end"><b>${ars(u.amount)}</b><button class="btn btn-primary btn-sm" data-noop>Pagar</button></div>
    </div>`).join('');
    return `<div class="card fi-upcoming">
      <div class="section-head"><h2 class="card-title">${icon('calendar', 'icon-sm')} Próximos vencimientos</h2><span class="small muted">Cuotas por vencer o vencidas</span></div>
      ${rows}
    </div>`;
  }

  function historyPage(role) {
    const title = role === 'trainer' ? 'Finanzas' : 'Historial de pagos';
    const sub = role === 'trainer' ? `Pagos de ${F.month}` : `Atletas del Río · ${F.month}`;
    return `<section class="page fi fi-base">
      ${head(title, sub)}
      ${bar('history', role)}
      <p class="fi-intro">${F.intro[role]}</p>
      ${upcomingCard(role)}
      ${historyFilters(role)}
      ${role === 'runner' ? '<p class="fi-scope">El corredor no tiene suscripciones de tier: el filtro de tipo solo ofrece pagos a entrenadores.</p>' : ''}
      ${historyTable(role)}
      ${listFoot(4, F.paymentsTotal[role], 'pagos', 'history')}
    </section>`;
  }

  S.base = Object.assign(S.base || {}, {
    finances(ctx) {
      const role = ctx.role;
      const view = role === 'trainer' ? (ctx.view || 'received') : 'history';
      if (view === 'history') return historyPage(role);
      return `<section class="page fi fi-base">
        ${head('Finanzas', `${window.PACERON.data.trainer.team.name} · ${F.month}`)}
        ${bar(view, role)}
        ${kpis()}
        ${dueCard()}
        <div class="split-wide">${chartCard()}${teamsCard()}</div>
        ${receivedFilters()}
        ${receivedTable()}
        ${listFoot(F.receivedShown, F.receivedTotal, 'cobros', 'received')}
      </section>`;
    },
  });
})();
