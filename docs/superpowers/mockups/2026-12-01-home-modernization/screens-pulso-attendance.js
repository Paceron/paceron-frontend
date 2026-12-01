// Asistencia — dirección Pulso: porcentaje de la sesión y filas con origen.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const A = window.ATT;
  const pct = Math.round((A.summary.present / A.summary.total) * 100);

  function metrics() {
    const items = [[`${pct}%`, 'Asistencia', `${A.summary.present} de ${A.summary.total}`], [`${A.summary.qr}`, 'Por QR', 'Automático'], [`${A.summary.pending}`, 'Sin registrar', 'Requiere acción']];
    return `<div class="at-metrics">
      ${items.map(([v, k, s]) => `<div class="at-metric"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`).join('')}
    </div>`;
  }

  function lanes() {
    return A.rows.map((r) => `<div class="at-lane">
      <span class="avatar">${r.initials}</span>
      <div class="at-who"><b>${r.name}</b><small>${r.source === '—' ? 'Sin origen' : r.source}${r.at !== '—' ? ' · ' + r.at : ''}</small></div>
      <span class="at-src" style="text-align:right">${r.state}</span>
    </div>`).join('');
  }

  S.pulso = Object.assign(S.pulso || {}, {
    attendance(ctx) {
      if (ctx.role !== 'trainer') {
        return `<section class="page at at-pulso">
          <div class="page-head"><div><h1>Asistencia</h1></div></div>
          <div class="card empty"><b>La asistencia se registra desde la app</b><span class="small muted">El QR de la sesión lo emite el entrenador.</span></div>
        </section>`;
      }
      return `<section class="page at at-pulso">
        <div class="page-head">
          <div><h1>Asistencia</h1><p class="sub">${A.session} · ${A.group}</p></div>
          <div class="page-actions">
            <button class="btn btn-ghost btn-sm" data-noop>${icon('download', 'icon-sm')} PDF</button>
            <button class="btn btn-primary btn-sm" data-noop>${icon('qr', 'icon-sm')} Mostrar QR</button>
          </div>
        </div>
        ${metrics()}
        <div class="split">
          <div class="card">
            <div class="section-head"><h2 class="card-title">Registro de la sesión</h2><span class="small muted">${A.date}</span></div>
            ${lanes()}
          </div>
          <aside class="stack">
            <div class="card">
              <div class="at-qr">
                <div class="code">${window.PACERON.qr()}</div>
                <p class="hint">Los corredores escanean el QR desde la app.</p>
              </div>
            </div>
            <div class="card">
              <div class="section-head"><h2 class="card-title">Semanas anteriores</h2></div>
              ${A.recent.map((s) => `<div class="at-side-stat"><span class="k">${s.date} · ${s.title}</span><span class="v">${s.present}/${s.total}</span></div>`).join('')}
            </div>
          </aside>
        </div>
      </section>`;
    },
  });
})();
