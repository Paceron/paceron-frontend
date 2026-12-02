// Asistencia — dirección Base: selector en tres pasos y planilla.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('attendance', v);
  const A = window.ATT;

  const team = () => A.team(A.selected.team);
  const group = () => A.group(A.selected.team, A.selected.group);
  const sel = () => A.current();
  const pill = (state) => `<span class="pill ${state === 'Presente' ? 'pill-accent' : state === 'Ausente' ? 'pill-rose' : ''}">${state}</span>`;

  function head(sub, actions) {
    return `<div class="page-head">
      <div><h1>Asistencia</h1><p class="sub">${sub}</p></div>
      <div class="page-actions">${actions}</div>
    </div>`;
  }

  function pickRow(s, active) {
    const g = A.group(s.team, s.group);
    const current = active && s.team === A.selected.team && s.id === A.selected.session;
    return `<a class="at-pick-row" href="${href('registro')}"${current ? ' aria-current="true"' : ''}>
      <span class="at-pick-date"><b>${s.time}</b><small>${s.day}</small></span>
      <span class="at-pick-main"><b>${s.name}</b><small>${g.name} · ${s.dateShort}</small></span>
      <span class="at-pick-count">${s.attended ? `${s.attended} asistentes` : 'Sin asistentes'}</span>
      <span class="at-pick-go">${icon('chevron', 'icon-sm')}</span>
    </a>`;
  }

  function selector(active = true) {
    const t = team();
    const g = group();
    const sessions = A.sessionsFor(t.id).filter((x) => x.group === g.id);
    return `<div class="card at-pick">
      <div class="at-steps">
        <div class="at-step">
          <div class="at-step-label"><span class="n">1</span><b>Equipo</b><span class="at-step-meta">${A.teams.length} equipos</span></div>
          <div class="at-choice-row">
            ${A.teams.map((x) => `<a class="at-choice" href="${href('seleccion')}"${x.id === t.id ? ' aria-current="true"' : ''}>${x.name}</a>`).join('')}
          </div>
        </div>
        <div class="at-step">
          <div class="at-step-label"><span class="n">2</span><b>Grupo</b><span class="at-step-meta">${g.members} corredores</span></div>
          <div class="at-choice-row">
            ${t.groups.map((x) => `<a class="at-choice" href="${href('seleccion')}"${x.id === g.id ? ' aria-current="true"' : ''}>${x.name}</a>`).join('')}
          </div>
        </div>
      </div>
      <div class="at-step">
        <div class="at-step-label"><span class="n">3</span><b>Sesión</b><span class="at-step-meta">Hoy y días anteriores</span></div>
        <label class="at-search">${icon('search', 'icon-sm')}<input type="search" placeholder="Buscar por nombre o fecha" aria-label="Buscar sesión"></label>
        <div class="at-pick-list">${sessions.map((s) => pickRow(s, active)).join('')}</div>
      </div>
      <p class="at-pick-foot">Al elegir una sesión se abre la grilla con sus asistentes. El equipo y el grupo ya vienen incluidos.</p>
    </div>`;
  }

  function register() {
    const s = sel();
    const t = team();
    const g = group();
    return `${head(`${t.name} · ${g.name}`, `
      <a class="btn btn-ghost btn-sm" href="${href('seleccion')}">${icon('calendar', 'icon-sm')} Cambiar sesión</a>
      <button class="btn btn-primary btn-sm" data-noop>${icon('check', 'icon-sm')} Guardar ${A.dirty} marcas</button>`)}
      <div class="card at-summary">
        <div class="at-session">
          <span class="badge">${icon('calendar', 'icon-sm')}</span>
          <div class="at-session-main"><b>${s.name}</b><small>${A.date}</small></div>
          <span class="pill pill-amber">${A.dirty} marcas sin guardar</span>
        </div>
        ${metrics()}
      </div>
      <div class="split">${roster()}${qr()}</div>`;
  }

  function metrics() {
    const items = [[`${A.summary.present}<small>de ${A.summary.total}</small>`, 'Presentes'], [`${A.summary.absent}`, 'Ausentes'], [`${A.summary.pending}`, 'Sin registrar']];
    return `<div class="at-metrics">
      ${items.map(([v, k]) => `<div class="at-metric"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('')}
    </div>`;
  }

  function roster() {
    const rows = A.rows.map((r) => `<tr>
      <td><div class="at-person"><span class="avatar">${r.initials}</span><div class="row-main"><b>${r.name}</b>${r.marked ? '<small class="at-mark">Cambio sin guardar</small>' : ''}</div></div></td>
      <td>${pill(r.state)}</td>
      <td class="muted">${r.source}</td>
      <td class="num">${r.at}</td>
    </tr>`).join('');
    return `<div class="card flush">
      <table class="table">
        <thead><tr><th>Corredor</th><th>Estado</th><th>Origen</th><th class="right">Hora</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="at-table-foot"><span class="small muted">Los cambios se guardan juntos.</span><button class="btn btn-ghost btn-sm" data-noop>${icon('edit', 'icon-sm')} Registrar manual</button></div>
    </div>`;
  }

  function qr() {
    return `<aside class="card at-qr-card">
      <div class="section-head"><h2 class="card-title">Código de la sesión</h2></div>
      <div class="at-qr">
        <div class="code">${window.PACERON.qr()}</div>
        <div class="at-qr-side">
          <p class="hint">Los corredores lo escanean desde la app. También vale el registro manual.</p>
          <div class="at-actions">
            <button class="btn btn-primary btn-sm" data-noop>${icon('qr', 'icon-sm')} Mostrar QR</button>
            <button class="btn btn-ghost btn-sm" data-noop>${icon('download', 'icon-sm')} Descargar PDF</button>
            <button class="btn btn-ghost btn-sm" data-noop>${icon('send', 'icon-sm')} Compartir</button>
          </div>
        </div>
      </div>
    </aside>`;
  }

  function fallback() {
    return `<section class="page at at-base">
      <div class="page-head"><div><h1>Asistencia</h1><p class="sub">Solo el entrenador abre la planilla.</p></div></div>
      <div class="card at-fallback">
        <span class="at-fallback-icon">${icon('qr', 'icon-lg')}</span>
        <div class="at-fallback-body">
          <span class="at-eyebrow">Registro en la app</span>
          <h2>La asistencia se registra desde la app</h2>
          <p>El entrenador abre la sesión y muestra el QR. Lo escaneás desde la app y tu marca queda en la planilla.</p>
          <div class="at-fallback-steps">
            <span><b>1</b>El entrenador abre la sesión</span>
            <span><b>2</b>Escaneás el QR desde tu teléfono</span>
          </div>
        </div>
      </div>
    </section>`;
  }

  S.base = Object.assign(S.base || {}, {
    attendance(ctx) {
      if (ctx.role !== 'trainer') return fallback();
      const view = ctx.view || 'registro';
      const body = view === 'seleccion'
        ? `${head('Elegí equipo, grupo y sesión para ver la asistencia.', '')}${selector(false)}`
        : register();
      return `<section class="page at at-base">${body}</section>`;
    },
  });
})();
