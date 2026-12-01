// Finanzas — dirección Base: tiles, gráfico mensual y tabla de cobros.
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
        <button class="btn btn-ghost btn-sm" data-noop>${icon('download', 'icon-sm')} Exportar</button>
      </div>
    </div>`;
  }

  function chart(months) {
    const max = Math.max(...months.map((m) => m.collected + m.due));
    const cols = months.map((m) => {
      const h = Math.round(((m.collected + m.due) / max) * 96);
      const c = Math.round((m.collected / max) * 96);
      return `<div class="fi-col">
        <div class="fi-bars-stack">
          <div class="fi-due" style="height:${h - c}px"></div>
          <div class="fi-coll" style="height:${c}px"></div>
        </div>
        <div class="fi-m">${m.m}</div>
      </div>`;
    }).join('');
    return `<div class="card">
      <div class="section-head"><h2 class="card-title">Cobrado por mes</h2><span class="small muted">Últimos 6 meses</span></div>
      <div class="fi-chart">${cols}</div>
      <div class="fi-legend"><span><i class="c"></i>Cobrado</span><span><i class="d"></i>Adeudado</span></div>
    </div>`;
  }

  function receivedTable(f) {
    const rows = f.received.map((r) => `<tr>
      <td><b>${r.athlete}</b><br><span class="small muted">${r.team}</span></td>
      <td class="num">${r.amount}</td>
      <td class="num">${r.net}</td>
      <td class="num">${r.date}</td>
      <td>${pill(r.state)}</td>
      <td class="right"><a class="small strong" href="${href('received')}">Comprobante</a></td>
    </tr>`).join('');
    return `<div class="card flush"><table class="table fi-table fi-table-received">
      <thead><tr><th>Corredor</th><th>Monto</th><th>Neto</th><th>Fecha</th><th>Estado</th><th class="right"></th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
  }

  function dueCard(upcoming) {
    return `<div class="card">
      <div class="section-head"><h2 class="card-title">Por cobrar</h2></div>
      ${upcoming.map((u) => `<div class="fi-side-stat"><span class="k">${u.athlete}<small>${u.due}</small></span><span class="v">${u.amount}</span></div>`).join('')}
      <div style="margin-top:14px"><button class="btn btn-ghost btn-sm" data-noop>${icon('send', 'icon-sm')} Recordar pago</button></div>
    </div>`;
  }

  function paymentsTable(role, d) {
    const list = role === 'trainer' ? d.payments : d.payments.history;
    const rows = list.map((p) => `<tr>
      <td class="num">${p.date}</td>
      <td><b>${p.detail}</b></td>
      <td class="num">${p.amount}</td>
      <td>${pill(p.state)}</td>
      <td class="right"><a class="small strong" href="${href('history')}">Comprobante</a></td>
    </tr>`).join('');
    return `<div class="card flush"><table class="table fi-table fi-table-payments">
      <thead><tr><th>Fecha</th><th>Detalle</th><th>Monto</th><th>Estado</th><th class="right"></th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
  }

  S.base = Object.assign(S.base || {}, {
    finances(ctx) {
      const role = ctx.role;
      const d = ctx.d;
      const view = role === 'trainer' ? (ctx.view || 'received') : 'history';
      const f = d.finances;
      if (view === 'history') {
        return `<section class="page fi fi-base">
          <div class="page-head"><div><h1>Pagos</h1><p class="sub">${role === 'trainer' ? 'Tu suscripción y cuotas' : 'Tus cuotas del equipo'}</p></div></div>
          ${bar(view, role)}
          <div class="grid-2">
            ${paymentsTable(role, d)}
            <div class="card">
              <div class="section-head"><h2 class="card-title">Próximo vencimiento</h2></div>
              ${role === 'trainer'
                ? `<div class="fi-side-stat"><span class="k">Suscripción Premium<small>Vence el 5 dic</small></span><span class="v">$ 12.000</span></div>`
                : `<div class="fi-side-stat"><span class="k">${d.payments.upcoming[0].team}<small>${d.payments.upcoming[0].due}</small></span><span class="v">${d.payments.upcoming[0].amount}</span></div>`}
              <div style="margin-top:14px"><button class="btn btn-primary btn-sm" data-noop>Pagar cuota</button></div>
            </div>
          </div>
        </section>`;
      }
      return `<section class="page fi fi-base">
        <div class="page-head"><div><h1>Finanzas</h1><p class="sub">${d.team.name} · noviembre</p></div></div>
        ${bar(view, role)}
        <div class="fi-tiles">
          ${f.tiles.map((t) => `<div class="fi-tile" ${t.label === 'Adeudado' ? 'data-tone="due"' : ''}><div class="k">${t.label}</div><div class="v">${t.value}</div><div class="s">${t.sub}</div></div>`).join('')}
        </div>
        <div class="split-wide">
          ${chart(f.months)}
          ${dueCard(f.upcoming)}
        </div>
        ${receivedTable(f)}
      </section>`;
    },
  });
})();
