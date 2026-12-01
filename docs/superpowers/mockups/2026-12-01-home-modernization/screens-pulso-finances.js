// Finanzas — dirección Pulso: el mes como señal. Un número dominante, la deuda
// como banda y los movimientos con nombre propio.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('finances', v);
  const F = window.FIN;
  const ars = (n) => F.ars(n);

  const pillCls = { ok: 'pill-accent', wait: 'pill-amber', bad: 'pill-rose' };
  const statusPill = (status, tone) => `<span class="pill ${pillCls[tone] || ''}">${status}</span>`;
  const initials = (name) => name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  const shortConcept = (concept) => concept.replace(/^Membresía de [^,]+, /, '');

  function bar(view, role) {
    const views = [];
    if (role === 'trainer') views.push({ id: 'received', label: 'Cobros' });
    views.push({ id: 'history', label: 'Pagos' });
    const seg = role === 'trainer'
      ? `<div class="cal-seg" role="group" aria-label="Vista">${views.map((v) => `<a href="${href(v.id)}" ${v.id === view ? 'aria-current="true"' : ''}>${v.label}</a>`).join('')}</div>`
      : `<span class="fi-title-note">${icon('card', 'icon-sm')} Historial de pagos</span>`;
    return `<div class="fi-bar">${seg}<span class="fi-note">${view === 'received' ? 'Montos netos · comisión 5%' : 'Comprobante en PDF · pagos aprobados'}</span></div>`;
  }

  function head(title, sub) {
    return `<div class="page-head">
      <div><h1>${title}</h1><p class="sub">${sub}</p></div>
      <div class="page-actions"><span class="fi-stamp">${F.snapshot}</span></div>
    </div>`;
  }

  function hero() {
    const k = F.kpi;
    return `<div class="fi-hero">
      <div class="fi-hero-main">
        <span class="fi-kicker">${k.month.label}</span>
        <div class="fi-hero-value">${ars(k.month.value)}</div>
        <div class="fi-hero-meta">${k.month.hint} · neto de $ 189.000 · comisión $ 9.450</div>
        <div class="fi-facts-row">
          <div><b>12</b><span>cobradas</span></div>
          <div><b>3</b><span>sin pagar</span></div>
          <div><b>1</b><span>rechazada</span></div>
        </div>
      </div>
      <div class="fi-hero-delta">
        <span class="fi-trend">${icon('activity', 'icon-sm')} +${k.mom.pct}%</span>
        <b>+${ars(k.mom.delta)}</b>
        <small>vs octubre · 12 cuotas vs 11</small>
      </div>
      <div class="fi-hero-debt">
        <div class="fi-hero-debt-head">
          <span class="fi-kicker">Adeudado y rechazado</span>
          <span class="fi-select"><span class="k">Período</span><b>Todas</b>${icon('chevron-down', 'icon-sm')}</span>
        </div>
        <div class="fi-debt-row"><span>Adeudado<small>${k.pending.hint} · vencidas + mes en curso</small></span><b>${ars(k.pending.value)}</b></div>
        <div class="fi-debt-row"><span>Monto rechazado<small>${k.rejected.hint} · último intento</small></span><b>${ars(k.rejected.value)}</b></div>
        <p class="fi-scope">Período: todas (vencidas + mes en curso), mes en curso, mes pasado o último trimestre.</p>
      </div>
    </div>`;
  }

  function due() {
    const col = (block, tone, title) => `<div class="fi-due-col" data-tone="${tone}">
      <div class="fi-due-head"><span>${title}</span><span class="fi-count">${block.count} ${block.count === 1 ? 'cuota' : 'cuotas'}</span><b>${ars(block.total)}</b></div>
      ${block.items.map((i) => `<div class="fi-due-row">
        <div class="fi-row-main"><b>${i.payer}</b><small>${i.team} · cuota ${i.installment}</small></div>
        <div class="fi-row-end"><b>${ars(i.amount)}</b><small>${tone === 'overdue' ? 'venció' : 'vence'} ${i.due}</small></div>
      </div>`).join('')}
    </div>`;
    return `<div class="fi-pulso-due">
      <div class="fi-pulso-due-head"><span class="fi-kicker">Por cobrar este mes</span><span class="fi-note">3 cuotas · ${ars(F.kpi.pending.value)} neto</span></div>
      <div class="fi-due-cols">${col(F.due.overdue, 'overdue', 'Vencidos')}${col(F.due.soon, 'soon', 'A vencer')}</div>
    </div>`;
  }

  function chartCard() {
    return `<div class="card fi-chart-card">
      <div class="fi-panel-head"><h2>Ingresos por mes</h2>${F.windowNav()}</div>
      <div class="fi-chart-wrap">${F.chartBody()}${F.tooltipHtml()}</div>
      <div class="fi-legend"><span><i class="is-coll"></i>Cobrado</span><span><i class="is-pend"></i>Adeudado (cuotas sin pagar que vencen en el mes)</span></div>
      <p class="fi-netnote">Neto = lo cobrado menos la comisión de Paceron. Noviembre: 12 cuotas cobradas, 3 sin pagar.</p>
    </div>`;
  }

  function teamsCard() {
    const max = Math.max(...F.teams.map((t) => t.net));
    return `<aside class="card fi-teams-card">
      <div class="fi-panel-head"><h2>Cobros por equipo</h2><span class="fi-note">${F.range}</span></div>
      ${F.teams.map((t) => `<div class="fi-team">
        <div class="fi-team-head"><span>${t.name}</span><b>${ars(t.net)}</b></div>
        <div class="fi-meter"><span style="width:${Math.round((t.net / max) * 100)}%"></span></div>
        <div class="fi-team-meta">${t.approved} cobros${t.pending ? ` · ${t.pending} pend.` : ''}${t.rejected ? ` · ${t.rejected} rech.` : ''}</div>
      </div>`).join('')}
    </aside>`;
  }

  function field(label, value, ic) {
    return `<div class="fi-field"><span class="k">${label}</span><span class="box">${value}${icon(ic || 'chevron-down', 'icon-sm')}</span></div>`;
  }

  function receivedFilters() {
    return `<div class="fi-filters">
      ${field('Equipo', 'Todos')}
      ${field('Corredor', 'Todos')}
      ${field('Estado', 'Todos')}
      ${field('Desde', 'DD/MM/AAAA', 'calendar')}
      ${field('Hasta', 'DD/MM/AAAA', 'calendar')}
    </div>`;
  }

  function historyFilters(role) {
    return `<div class="fi-filters fi-filters-2">
      ${field('Tipo', role === 'trainer' ? 'Todos los tipos' : 'Pagos a entrenadores')}
      ${field('Estado', 'Todos los estados')}
    </div>`;
  }

  function receivedRows() {
    return F.received.map((r) => `<div class="fi-prow">
      <span class="avatar">${initials(r.payer)}</span>
      <div class="fi-pwho"><b>${r.payer}</b><small>${r.date} · ${r.team} · ${shortConcept(r.concept)}</small></div>
      <div class="fi-pmoney"><b>${r.net === null ? '—' : ars(r.net)}</b><small>${r.net === null ? 'sin neto informado' : `neto de ${ars(r.gross)}`}</small></div>
      <span class="fi-pstate">${statusPill(r.status, r.tone)}</span>
    </div>`).join('');
  }

  function historyRows(role) {
    return F.payments[role].map((p) => `<div class="fi-prow">
      <span class="fi-pmark">${icon(p.type === 'Suscripción' ? 'card' : 'users', 'icon-sm')}</span>
      <div class="fi-pwho"><b>${p.concept}</b><small>${p.date} · ${p.type} · ${p.method}</small></div>
      <div class="fi-pmoney"><b>${ars(p.amount)}</b>${p.receipt ? `<button class="fi-receipt" data-noop>${icon('download', 'icon-sm')} PDF</button>` : '<small>sin comprobante</small>'}</div>
      <span class="fi-pstate">${statusPill(p.status, p.tone)}</span>
    </div>`).join('');
  }

  function foot(shown, total, noun, variant) {
    const empty = variant === 'received' ? F.states.emptyReceived : F.states.emptyHistory;
    return `<div class="fi-list-foot">
      <span class="fi-note">${shown} de ${total} ${noun}</span>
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

  function nextCard(role) {
    const u = F.upcoming[role][0];
    return `<div class="fi-next" data-tone="${u.tone}">
      <div class="fi-next-main">
        <span class="fi-kicker">Próximo vencimiento</span>
        <b>${u.title}</b>
        <small>${u.subtitle} · cuota ${u.installment} · ${u.toneText} ${u.due}</small>
      </div>
      <div class="fi-next-end"><b>${ars(u.amount)}</b><button class="btn btn-primary btn-sm" data-noop>Pagar</button></div>
    </div>`;
  }

  function historyPage(role) {
    return `<section class="page fi fi-pulso">
      ${head(role === 'trainer' ? 'Finanzas' : 'Historial de pagos', role === 'trainer' ? `Pagos de ${F.month}` : `Atletas del Río · ${F.month}`)}
      ${bar('history', role)}
      ${nextCard(role)}
      <p class="fi-intro">${F.intro[role]}</p>
      ${historyFilters(role)}
      ${role === 'runner' ? '<p class="fi-scope">El corredor no tiene suscripciones de tier: el filtro de tipo solo ofrece pagos a entrenadores.</p>' : ''}
      <div class="card flush fi-prows">
        <div class="fi-prow fi-prow-head"><span></span><span>Detalle</span><span class="right">Monto</span><span class="right">Estado</span></div>
        ${historyRows(role)}
      </div>
      ${foot(4, F.paymentsTotal[role], 'pagos', 'history')}
    </section>`;
  }

  S.pulso = Object.assign(S.pulso || {}, {
    finances(ctx) {
      const role = ctx.role;
      const view = role === 'trainer' ? (ctx.view || 'received') : 'history';
      if (view === 'history') return historyPage(role);
      return `<section class="page fi fi-pulso">
        ${head('Finanzas', `${window.PACERON.data.trainer.team.name} · ${F.month}`)}
        ${bar(view, role)}
        ${hero()}
        <div class="split-wide">${chartCard()}${teamsCard()}</div>
        ${due()}
        ${receivedFilters()}
        <div class="card flush fi-prows">
          <div class="fi-prow fi-prow-head"><span></span><span>Corredor</span><span class="right">Monto neto</span><span class="right">Estado</span></div>
          ${receivedRows()}
        </div>
        ${foot(F.receivedShown, F.receivedTotal, 'cobros', 'received')}
      </section>`;
    },
  });
})();
