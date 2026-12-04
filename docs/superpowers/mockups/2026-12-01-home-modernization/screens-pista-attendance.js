// Asistencia — dirección Pista: carril de sesiones y puesto de control.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('attendance', v);
  const A = window.ATT;

  const team = () => A.team(A.selected.team);
  const group = () => A.group(A.selected.team, A.selected.group);
  const sel = () => A.current();

  function head(sub, actions) {
    return `<div class="page-head">
      <div><h1>Asistencia</h1><p class="sub">${sub}</p></div>
      <div class="page-actions">${actions}</div>
    </div>`;
  }

  function rail(activeId) {
    const t = team();
    const groups = [];
    A.sessionsFor(t.id).forEach((s) => {
      let bucket = groups[groups.length - 1];
      if (!bucket || bucket.day !== s.day) { bucket = { day: s.day, items: [] }; groups.push(bucket); }
      bucket.items.push(s);
    });
    const item = (s) => {
      const g = A.group(s.team, s.group);
      return `<a class="at-rail-item" href="${href('registro')}"${s.id === activeId ? ' aria-current="true"' : ''}>
        <span class="at-rail-time"><span class="at-rail-daytag">${s.day}</span>${s.time}</span>
        <span class="at-rail-main"><b>${s.name}</b><small>${g.name} · ${s.attended}/${s.total} presentes</small></span>
        <span class="at-rail-end">${s.state === 'En curso' ? 'Ahora' : s.state}</span>
      </a>`;
    };
    return `<aside class="card at-rail-card">
      <div class="at-rail-head">
        <div class="cal-seg">${A.teams.map((x) => `<a href="${href('seleccion')}" aria-current="${x.id === t.id}">${x.short}</a>`).join('')}</div>
        <label class="at-search">${icon('search', 'icon-sm')}<input type="search" placeholder="Buscar sesión" aria-label="Buscar sesión"></label>
      </div>
      <span class="at-rail-hint">${icon('chevron', 'icon-sm')} Deslizá para ver más</span>
      <div class="at-rail-scroll">
        <div class="at-rail-list">
          ${groups.map((bucket) => `<div class="at-rail-group"><div class="at-rail-day">${bucket.day}</div>${bucket.items.map(item).join('')}</div>`).join('')}
        </div>
      </div>
    </aside>`;
  }

  function facts() {
    const f = [[`${A.summary.present} de ${A.summary.total}`, 'Presentes'], [`${A.summary.absent}`, 'Ausentes'], [`${A.summary.pending}`, 'Sin registrar']];
    return `<div class="at-facts">
      ${f.map(([v, k]) => `<div class="at-fact"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('')}
    </div>`;
  }

  function lanes() {
    return A.rows.map((r) => `<div class="at-lane">
      <span class="avatar">${r.initials}</span>
      <div class="at-who"><b>${r.name}</b><small><span class="at-state" data-state="${r.state}">${r.state}</span>${r.marked ? ' · <span class="at-mark-inline">sin guardar</span>' : ''}</small></div>
      <span class="at-src">${r.source === '—' ? 'Sin origen' : r.source}</span>
      <span class="at-time">${r.at}</span>
    </div>`).join('');
  }

  function register() {
    const s = sel();
    const t = team();
    const g = group();
    return `${head(`${t.name} · ${g.name}`, `
      <button class="btn btn-ghost btn-sm" data-noop>${icon('edit', 'icon-sm')} Manual</button>
      <button class="btn btn-primary btn-sm" data-noop>${icon('check', 'icon-sm')} Guardar ${A.dirty} marcas</button>`)}
      <div class="at-workspace">
        ${rail(s.id)}
        <div class="stack">
          <div class="card at-register-head">
            <div class="at-register-top">
              <div><h2>${s.name}</h2><p class="small muted">${A.date} · ${t.name} · ${g.name}</p></div>
              <span class="pill pill-accent">En curso</span>
            </div>
            ${facts()}
            <div class="at-dirty-line"><span class="pill pill-amber">${A.dirty} marcas sin guardar</span><span class="small muted">Se guardan juntas</span></div>
          </div>
          <div class="at-register-grid">
            <div class="card">
              <div class="section-head"><h2 class="card-title">Quién está</h2><span class="small muted">${A.summary.total} corredores</span></div>
              ${lanes()}
            </div>
            <aside class="card at-qr-card">
              <div class="section-head"><h2 class="card-title">QR de la sesión</h2></div>
              <div class="at-qr at-qr-compact">
                <div class="code">${window.PACERON.qr()}</div>
                <div class="at-qr-side">
                  <p class="hint">Escanean desde la app y quedan tildados acá.</p>
                  <div class="at-actions">
                    <button class="btn btn-primary btn-sm" data-noop>${icon('qr', 'icon-sm')} Mostrar</button>
                    <button class="btn btn-ghost btn-sm" data-noop>${icon('download', 'icon-sm')} PDF</button>
                    <button class="btn btn-ghost btn-sm" data-noop>${icon('send', 'icon-sm')} Compartir</button>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>`;
  }

  function selection() {
    const counts = [
      [A.sessionsFor('rm').filter((s) => s.day === 'Hoy').length, 'Hoy', 'sesiones abiertas'],
      [A.sessionsFor('rm').filter((s) => s.day === 'Ayer').length, 'Ayer', 'cerradas, todavía editables'],
      [A.sessionsFor('tn').length, 'Trail Norte', 'sesión en el equipo'],
    ];
    return `${head('Elegí una sesión para registrar la asistencia.', '')}
      <div class="at-workspace">
        ${rail(null)}
        <div class="card at-guide">
          <div class="at-guide-main">
            <span class="at-eyebrow">Selección</span>
            <h2>Cada sesión trae su contexto</h2>
            <p>No hay que elegir tres selects: al abrir una fila, equipo, grupo, fecha y asistentes vienen incluidos.</p>
          </div>
          <div class="at-guide-counts">
            ${counts.map(([n, k, s]) => `<div class="at-guide-count"><b>${n}</b><div><span>${k}</span><small>${s}</small></div></div>`).join('')}
          </div>
        </div>
      </div>`;
  }

  function fallback() {
    return `<section class="page at at-pista">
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

  S.pista = Object.assign(S.pista || {}, {
    attendance(ctx) {
      if (ctx.role !== 'trainer') return fallback();
      const view = ctx.view || 'registro';
      return `<section class="page at at-pista">${view === 'seleccion' ? selection() : register()}</section>`;
    },
  });
})();
