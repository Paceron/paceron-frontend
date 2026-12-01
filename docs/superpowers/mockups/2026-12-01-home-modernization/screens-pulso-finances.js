// Finanzas — dirección Pulso: el mes como señal, con neto y deuda en primer plano.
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
      <div class="page-actions">
        <button class="btn btn-ghost btn-sm" data-noop>${icon('download', 'icon-sm')} CSV</button>
        <button class="btn btn-ghost btn-sm" data-noop>${icon('send', 'icon-sm')} Recordatorios</button>
      </div>
    </div>`;
  }

  function metrics(f) {
    const items = [[f.tiles[0].value, 'Cobrado', f.tiles[0].sub], [f.tiles[1].value, 'Neto', f.tiles[1].sub], [f.tiles[2].value, 'Adeudado', f.tiles[2].sub]];
    return `<div class="fi-metrics">${items.map(([v, k, s]) => `<div class="fi-metric"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`).join('')}</div>`;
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

  function lanes(list) {
    return list.map((r) => `<div class="fi-lane">
      <div class="fi-who"><b>${r.athlete || r.detail}</b><small>${r.team || r.date}</small></div>
      <div class="fi-amount">${r.amount}<small>${r.net ? 'neto ' + r.net : r.date}</small></div>
      <span class="fi-state">${pill(r.state)}</span>
    </div>`).join('');
  }

  S.pulso = Object.assign(S.pulso || {}, {
    finances(ctx) {
      const role = ctx.role;
      const d = ctx.d;
      const view = role === 'trainer' ? (ctx.view || 'received') : 'history';
      if (view === 'history') {
        const list = role === 'trainer' ? d.payments : d.payments.history;
        return `<section class="page fi fi-pulso">
          <div class="page-head"><div><h1>Pagos</h1><p class="sub">${role === 'trainer' ? 'Suscripción y cuotas al día' : 'Tus cuotas'}</p></div></div>
          ${bar(view, role)}
          <div class="split">
            <div class="card"><div class="section-head"><h2 class="card-title">Movimientos</h2></div>${lanes(list)}</div>
            <aside class="card">
              <div class="section-head"><h2 class="card-title">Próximo vencimiento</h2></div>
              ${role === 'trainer'
                ? `<div class="fi-side-stat"><span class="k">Suscripción Premium<small>Vence el 5 dic</small></span><span class="v">$ 12.000</span></div>`
                : `<div class="fi-side-stat"><span class="k">${d.payments.upcoming[0].team}<small>${d.payments.upcoming[0].due}</small></span><span class="v">${d.payments.upcoming[0].amount}</span></div>`}
              <div style="margin-top:14px"><button class="btn btn-primary btn-sm" data-noop>Pagar cuota</button></div>
            </aside>
          </div>
        </section>`;
      }
      const f = d.finances;
      return `<section class="page fi fi-pulso">
        <div class="page-head"><div><h1>Finanzas</h1><p class="sub">${d.team.name} · noviembre</p></div></div>
        ${bar(view, role)}
        ${metrics(f)}
        <div class="split-wide">
          <div class="card">
            <div class="section-head"><h2 class="card-title">Cobrado por mes</h2><span class="small muted">Últimos 6 meses</span></div>
            ${chart(f.months)}
            <div class="fi-legend"><span><i class="c"></i>Cobrado</span><span><i class="d"></i>Adeudado</span></div>
          </div>
          <aside class="card">
            <div class="section-head"><h2 class="card-title">Por cobrar</h2></div>
            ${f.upcoming.map((u) => `<div class="fi-side-stat"><span class="k">${u.athlete}<small>${u.due}</small></span><span class="v">${u.amount}</span></div>`).join('')}
            <div style="margin-top:14px"><button class="btn btn-ghost btn-sm" data-noop>${icon('send', 'icon-sm')} Recordar pago</button></div>
          </aside>
        </div>
        <div class="card">
          <div class="section-head"><h2 class="card-title">Cobros recientes</h2><span class="small muted">${f.received.length} movimientos</span></div>
          ${lanes(f.received)}
        </div>
      </section>`;
    },
  });
})();
