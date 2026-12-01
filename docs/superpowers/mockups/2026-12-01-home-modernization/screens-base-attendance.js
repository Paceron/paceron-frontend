// Asistencia — dirección Base: planilla y QR lado a lado.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const A = window.ATT;

  const pill = (state) => `<span class="pill ${state === 'Presente' ? 'pill-accent' : state === 'Ausente' ? 'pill-rose' : ''}">${state}</span>`;

  function roster() {
    const rows = A.rows.map((r) => `<tr>
      <td><div class="row" style="border:0;padding:0"><span class="avatar">${r.initials}</span><div class="row-main"><b>${r.name}</b></div></div></td>
      <td>${pill(r.state)}</td>
      <td class="muted">${r.source}</td>
      <td class="num">${r.at}</td>
    </tr>`).join('');
    return `<div class="card flush"><table class="table">
      <thead><tr><th>Corredor</th><th>Estado</th><th>Origen</th><th class="right">Hora</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
  }

  function qr() {
    return `<aside class="card">
      <div class="section-head"><h2 class="card-title">Código de la sesión</h2></div>
      <div class="at-qr">
        <div class="code">${window.PACERON.qr()}</div>
        <p class="hint">Los corredores lo escanean desde la app. También vale el registro manual.</p>
        <div class="at-actions">
          <button class="btn btn-primary btn-sm" data-noop>${icon('qr', 'icon-sm')} Mostrar QR</button>
          <button class="btn btn-ghost btn-sm" data-noop>${icon('download', 'icon-sm')} Descargar PDF</button>
          <button class="btn btn-ghost btn-sm" data-noop>${icon('send', 'icon-sm')} Compartir</button>
        </div>
      </div>
    </aside>`;
  }

  S.base = Object.assign(S.base || {}, {
    attendance(ctx) {
      if (ctx.role !== 'trainer') {
        return `<section class="page at at-base">
          <div class="page-head"><div><h1>Asistencia</h1></div></div>
          <div class="card empty">${icon('qr', 'icon-lg')}<b>La asistencia se registra desde la app</b><span class="small muted">El QR de la sesión lo emite el entrenador.</span></div>
        </section>`;
      }
      return `<section class="page at at-base">
        <div class="page-head">
          <div><h1>Asistencia</h1><p class="sub">${A.session.replace(' · ', ' · ')} · ${A.group}</p></div>
          <div class="page-actions">
            <button class="btn btn-ghost btn-sm" data-noop>${icon('edit', 'icon-sm')} Registrar manual</button>
            <button class="btn btn-primary btn-sm" data-noop>${icon('check', 'icon-sm')} Cerrar sesión</button>
          </div>
        </div>
        <div class="at-bar">
          <div class="at-session">
            <span class="badge">${icon('calendar', 'icon-sm')}</span>
            <div><b>${A.date}</b><small>${A.summary.present} de ${A.summary.total} presentes · ${A.summary.pending} sin registrar</small></div>
          </div>
        </div>
        <div class="split">
          ${roster()}
          ${qr()}
        </div>
      </section>`;
    },
  });
})();
