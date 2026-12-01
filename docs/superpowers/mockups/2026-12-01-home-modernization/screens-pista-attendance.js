// Asistencia — dirección Pista: lista viva y QR al costado, como puesto de control.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const A = window.ATT;

  function facts() {
    const f = [[`${A.summary.present} de ${A.summary.total}`, 'Presentes'], [`${A.summary.qr}`, 'Por QR'], [`${A.summary.pending}`, 'Sin registrar']];
    return `<div class="at-facts">
      ${f.map(([v, k]) => `<div class="at-fact"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('')}
    </div>`;
  }

  function lanes() {
    return A.rows.map((r) => `<div class="at-lane">
      <span class="avatar">${r.initials}</span>
      <div class="at-who"><b>${r.name}</b><small>${r.state}</small></div>
      <span class="at-src">${r.source === '—' ? 'Sin origen' : r.source}</span>
      <span class="at-time">${r.at}</span>
    </div>`).join('');
  }

  function aside() {
    return `<aside class="stack">
      <div class="card">
        <div class="section-head"><h2 class="card-title">QR de la sesión</h2></div>
        <div class="at-qr">
          <div class="code">${window.PACERON.qr()}</div>
          <p class="hint">Escanean desde la app y quedan tildados acá.</p>
          <div class="at-actions">
            <button class="btn btn-primary btn-sm" data-noop>${icon('qr', 'icon-sm')} Mostrar QR</button>
            <button class="btn btn-ghost btn-sm" data-noop>${icon('download', 'icon-sm')} PDF de la sesión</button>
            <button class="btn btn-ghost btn-sm" data-noop>${icon('send', 'icon-sm')} WhatsApp</button>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="section-head"><h2 class="card-title">Sesiones recientes</h2></div>
        ${A.recent.map((s) => `<div class="at-side-stat"><span class="k">${s.date} · ${s.title}</span><span class="v">${s.present}/${s.total}</span></div>`).join('')}
      </div>
    </aside>`;
  }

  S.pista = Object.assign(S.pista || {}, {
    attendance(ctx) {
      if (ctx.role !== 'trainer') {
        return `<section class="page at at-pista">
          <div class="page-head"><div><h1>Asistencia</h1></div></div>
          <div class="card empty"><b>La asistencia se registra desde la app</b><span class="small muted">El QR de la sesión lo emite el entrenador.</span></div>
        </section>`;
      }
      return `<section class="page at at-pista">
        <div class="page-head">
          <div><h1>Asistencia</h1><p class="sub">${A.date} · ${A.group} · ${A.session.split(' · ')[0]}</p></div>
          <div class="page-actions">
            <button class="btn btn-ghost btn-sm" data-noop>${icon('edit', 'icon-sm')} Manual</button>
            <button class="btn btn-primary btn-sm" data-noop>${icon('check', 'icon-sm')} Cerrar</button>
          </div>
        </div>
        ${facts()}
        <div class="split">
          <div class="card">
            <div class="section-head"><h2 class="card-title">Quién está</h2><span class="small muted">${A.summary.present} de ${A.summary.total}</span></div>
            ${lanes()}
          </div>
          ${aside()}
        </div>
      </section>`;
    },
  });
})();
