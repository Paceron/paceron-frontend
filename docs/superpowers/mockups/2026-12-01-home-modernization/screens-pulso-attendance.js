// Asistencia — dirección Pulso: próxima sesión primero y registro debajo.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('attendance', v);
  const A = window.ATT;

  const team = () => A.team(A.selected.team);
  const group = () => A.group(A.selected.team, A.selected.group);
  const sel = () => A.current();
  const pct = Math.round((A.summary.present / A.summary.total) * 100);

  function head(sub, actions) {
    return `<div class="page-head">
      <div><h1>Asistencia</h1><p class="sub">${sub}</p></div>
      <div class="page-actions">${actions}</div>
    </div>`;
  }

  function searchbar() {
    const t = team();
    return `<div class="at-searchbar">
      <div class="cal-seg">${A.teams.map((x) => `<a href="${href('seleccion')}" aria-current="${x.id === t.id}">${x.short}</a>`).join('')}</div>
      <label class="at-search">${icon('search', 'icon-sm')}<input type="search" placeholder="Buscar sesión, grupo o fecha" aria-label="Buscar sesión"></label>
    </div>`;
  }

  function hero(slim) {
    const s = sel();
    const t = team();
    const g = group();
    const share = Math.round((s.attended / s.total) * 100);
    return `<div class="at-next${slim ? ' is-slim' : ''}">
      <div class="when"><span class="d">${s.day} · ${s.dateShort}</span><span class="t">${s.time}</span><span class="e">hasta ${s.end}</span></div>
      <div class="body">
        <h2>${s.name}</h2>
        <p class="meta">${t.name} · ${g.name} · ${s.state}</p>
        <div class="meter"><span style="width:${share}%"></span></div>
        <p class="small muted">${slim ? 'Avance del registro' : `${s.attended} de ${s.total} ya registrados`}</p>
      </div>
      <div class="acts">
        ${slim
          ? `<button class="btn btn-primary btn-sm" data-noop>${icon('check', 'icon-sm')} Guardar ${A.dirty} marcas</button>
             <button class="btn btn-ghost btn-sm" data-noop>${icon('qr', 'icon-sm')} Mostrar QR</button>`
          : `<a class="btn btn-primary btn-sm" href="${href('registro')}">${icon('check', 'icon-sm')} Registrar asistencia</a>
             <button class="btn btn-ghost btn-sm" data-noop>${icon('qr', 'icon-sm')} Mostrar QR</button>`}
      </div>
    </div>`;
  }

  function sessionList(excludeId) {
    const t = team();
    const items = A.sessionsFor(t.id).filter((s) => s.id !== excludeId);
    return `<div class="card at-session-card">
      <div class="section-head"><h2 class="card-title">Otras sesiones</h2><span class="small muted">${t.name}</span></div>
      <div class="at-session-list">
        ${items.map((s) => {
          const g = A.group(s.team, s.group);
          return `<a class="at-session-row" href="${href('registro')}">
            <span class="at-pick-date"><b>${s.time}</b><small>${s.day}</small></span>
            <span class="at-pick-main"><b>${s.name}</b><small>${g.name} · ${s.dateShort}</small></span>
            <span class="at-pick-count">${s.attended}/${s.total}</span>
            <span class="at-pick-go">${icon('chevron', 'icon-sm')}</span>
          </a>`;
        }).join('')}
      </div>
    </div>`;
  }

  function metrics() {
    const items = [[`${pct}%`, 'Asistencia', `${A.summary.present} de ${A.summary.total}`], [`${A.summary.absent}`, 'Ausentes', `De ${A.summary.total} corredores`], [`${A.summary.pending}`, 'Sin registrar', 'Requiere acción']];
    return `<div class="at-metrics">
      ${items.map(([v, k, s]) => `<div class="at-metric"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`).join('')}
    </div>`;
  }

  function lanes() {
    return A.rows.map((r) => `<div class="at-lane">
      <span class="avatar">${r.initials}</span>
      <div class="at-who"><b>${r.name}</b><small>${r.source === '—' ? 'Sin origen' : r.source}${r.at !== '—' ? ' · ' + r.at : ''}${r.marked ? ' · <span class="at-mark-inline">sin guardar</span>' : ''}</small></div>
      <span class="at-state at-state-end" data-state="${r.state}">${r.state}</span>
    </div>`).join('');
  }

  function selection() {
    return `${head('La próxima sesión, primero.', '')}
      ${searchbar()}
      ${hero(false)}
      ${sessionList(A.selected.session)}`;
  }

  function register() {
    const s = sel();
    const g = group();
    const t = team();
    return `${head(`${t.name} · ${g.name}`, `<a class="btn btn-ghost btn-sm" href="${href('seleccion')}">${icon('calendar', 'icon-sm')} Cambiar sesión</a>`)}
      ${hero(true)}
      ${metrics()}
      <div class="split">
        <div class="card">
          <div class="section-head"><h2 class="card-title">Registro de la sesión</h2><span class="pill pill-amber">${A.dirty} marcas sin guardar</span></div>
          ${lanes()}
        </div>
        <aside class="stack">
          <div class="card at-qr-card">
            <div class="section-head"><h2 class="card-title">QR de la sesión</h2></div>
            <div class="at-qr at-qr-compact">
              <div class="code">${window.PACERON.qr()}</div>
              <div class="at-qr-side">
                <p class="hint">Los corredores escanean el QR desde la app.</p>
                <div class="at-actions">
                  <button class="btn btn-primary btn-sm" data-noop>${icon('qr', 'icon-sm')} Mostrar QR</button>
                  <button class="btn btn-ghost btn-sm" data-noop>${icon('download', 'icon-sm')} PDF</button>
                  <button class="btn btn-ghost btn-sm" data-noop>${icon('send', 'icon-sm')} Compartir</button>
                </div>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="section-head"><h2 class="card-title">Sesiones anteriores</h2></div>
            ${A.recent.map((r) => `<div class="at-side-stat"><span class="k">${r.date} · ${r.title}</span><span class="v">${r.present}/${r.total}</span></div>`).join('')}
          </div>
        </aside>
      </div>`;
  }

  function fallback() {
    return `<section class="page at at-pulso">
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

  S.pulso = Object.assign(S.pulso || {}, {
    attendance(ctx) {
      if (ctx.role !== 'trainer') return fallback();
      const view = ctx.view || 'registro';
      return `<section class="page at at-pulso">${view === 'seleccion' ? selection() : register()}</section>`;
    },
  });
})();
