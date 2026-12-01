// Finanzas — dirección Pista: cobros como carriles y el mes en números grandes.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('finances', v);

  const pill = (state) => {
    const cls = state === 'Aprobado' ? 'pill-accent' : state === 'Rechazado' ? 'pill-rose' : 'pill-amber';
    return `<span class="pill ${cls}">${state}</span>`;
  };

  function bar(view, role) {
    const views = [];
    if (role === 'trainer') views.push({ id: 'received', label: 'Cobros' });
    views.push({ id: 'history', label: 'Pagos' });
    const seg = views.map((v) => `<a href="${href(v.id)}" ${v.id === view ? 'aria-current="true"' : ''}>${v.label}</a>`).join('');
    return `<div class="fi-bar">
      <div class="cal-seg" role="group" aria-label="Vista">${seg}</div>
      <div class="page-actions"><span class="fi-note">Noviembre 2026</span></div>
    </div>`;
  }

  function facts(f) {
    const items = [[f.tiles[0].value, 'Cobrado'], [f.tiles[1].value, 'Neto'], [f.tiles[2].value, 'Adeudado']];
    return `<div class="fi-facts">${items.map(([v, k]) => `<div class="fi-fact"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('')}</div>`;
  }

  function chart(months) {
    const max = Math.max(...months.map((m) => m.collected + m.due));
    return `<div class="fi-chart">${months.map((m) => {
      const h = Math.round(((m.collected + m.due) / max) * 96);
      const c = Math.round((m.collected / max) * 96);
      return `<div class="fi-col"><div class="fi-bars-stack">
        <div class="fi-due" style="height:${h - c}px"></div>
        <div class="fi-coll" style="height:${c}px"></div>
      </div><div class="fi-m">${m.m}</div></div>`;
    }).join('')}</div>`;
  }

  function lanes(f) {
    return f.received.map((r) => `<div class="fi-lane">
      <div class="fi-who"><b>${r.athlete}</b><small>${r.team}</small></div>
      <div class="fi-amount">${r.amount}<small>neto ${r.net}</small></div>
      <span class="fi-state">${pill(r.state)}</span>
    </div>`).join('');
  }

  function payments(role, d) {
    const list = role === 'trainer' ? d.payments : d.payments.history;
    const rows = list.map((p) => `<div class="fi-lane">
      <div class="fi-who"><b>${p.detail}</b><small>${p.date}</small></div>
      <div class="fi-amount">${p.amount}</div>
      <span class="fi-state">${pill(p.state)}</span>
    </div>`).join('');
    const due = role === 'trainer'
      ? { label: 'Suscripción Premium', amount: '$ 12.000', date: 'Vence el 5 dic' }
      : { label: d.payments.upcoming[0].team, amount: d.payments.upcoming[0].amount, date: d.payments.upcoming[0].due };
    return `<div class="split">
      <div class="card"><div class="section-head"><h2 class="card-title">Pagos</h2></div>${rows}</div>
      <aside class="card">
        <div class="section-head"><h2 class="card-title">Próximo</h2></div>
        <div class="fi-side-stat"><span class="k">${due.label}<small>${due.date}</small></span><span class="v">${due.amount}</span></div>
        <div style="margin-top:14px"><button class="btn btn-primary btn-sm" data-noop>Pagar cuota</button></div>
      </aside>
    </div>`;
  }

  S.pista = Object.assign(S.pista || {}, {
    finances(ctx) {
      const role = ctx.role;
      const d = ctx.d;
      const view = role === 'trainer' ? (ctx.view || 'received') : 'history';
      if (view === 'history') {
        return `<section class="page fi fi-pista">
          <div class="page-head"><div><h1>Pagos</h1><p class="sub">${role === 'trainer' ? 'Suscripción y cuotas' : 'Cuotas del equipo'}</p></div></div>
          ${bar(view, role)}
          ${payments(role, d)}
        </section>`;
      }
      const f = d.finances;
      return `<section class="page fi fi-pista">
        <div class="page-head"><div><h1>Finanzas</h1><p class="sub">${d.team.name} · lo que entró y lo que falta</p></div></div>
        ${bar(view, role)}
        ${facts(f)}
        <div class="split">
          <div class="card">
            <div class="section-head"><h2 class="card-title">Cobros recientes</h2><span class="small muted">4 movimientos</span></div>
            ${lanes(f)}
          </div>
          <aside class="stack">
            <div class="card">
              <div class="section-head"><h2 class="card-title">Por cobrar</h2></div>
              ${f.upcoming.map((u) => `<div class="fi-side-stat"><span class="k">${u.athlete}<small>${u.due}</small></span><span class="v">${u.amount}</span></div>`).join('')}
              <div style="margin-top:14px"><button class="btn btn-ghost btn-sm" data-noop>${icon('send', 'icon-sm')} Recordar</button></div>
            </div>
            <div class="card">
              <div class="section-head"><h2 class="card-title">Cobrado por mes</h2></div>
              ${chart(f.months)}
              <div class="fi-legend"><span><i class="c"></i>Cobrado</span><span><i class="d"></i>Adeudado</span></div>
            </div>
          </aside>
        </div>
      </section>`;
    },
  });
})();
