// Asistencia — dirección Base: selector en cascada, tarjeta de la sesión con
// el botón del QR y la grilla real (asistió / no confirmó, con su origen).
// El QR vive en un modal: acá se representa el botón, no el código suelto.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('attendance', v);
  const A = window.ATT;

  const team = () => A.team(A.selected.team);
  const group = () => A.group(A.selected.team, A.selected.group);
  const sel = () => A.current();
  const statusLabel = (state) => (state === 'Presente' ? 'asistió' : 'no confirmó');
  const sourceLabel = (source) => (source === 'QR' ? 'por QR' : source === 'Manual' ? 'cargada por el entrenador' : '');

  function head(sub, actions) {
    return `<div class="page-head">
      <div><h1>Asistencia</h1><p class="sub">${sub}</p></div>
      <div class="page-actions">${actions}</div>
    </div>`;
  }

  function field(label, value, placeholder) {
    return `<label class="b-field"><span class="k">${label}</span><span class="box ${value ? '' : 'is-empty'}">${value || placeholder}${icon('chevron-down', 'icon-sm')}</span></label>`;
  }

  function selector(withSession) {
    const t = team();
    const g = group();
    const sessions = A.sessionsFor(t.id).filter((x) => x.group === g.id);
    return `<div class="card b-panel at-selector">
      <div class="b-panel-head">
        <span class="b-panel-icon">${icon('filter', 'icon-sm')}</span>
        <b>Selección</b>
        <span class="b-panel-sub">Elegí equipo, grupo y sesión para cargar asistencia.</span>
      </div>
      <div class="b-panel-body">
        <div class="b-filters is-3">
          ${field('Equipo', t.name)}
          ${field('Grupo', g.name)}
          ${field('Sesión', withSession ? sel().name : '', 'Elegí una sesión')}
        </div>
        ${withSession ? `<p class="b-selector-note">${icon('info', 'icon-sm')} La sesión ya trae su fecha y su grupo. El QR sigue disponible aunque haya cambios sin guardar.</p>` : ''}
      </div>
    </div>`;
  }

  function summary() {
    const done = A.rows.filter((r) => r.state === 'Presente').length;
    const pending = A.rows.length - done;
    const rate = Math.round((done / A.rows.length) * 100);
    const r = (56 - 12) / 2;
    const c = 2 * Math.PI * r;
    return `<div class="at-metrics is-card">
      <div class="at-metric"><span class="at-metric-icon">${icon('check-circle', 'icon-sm')}</span><div><div class="k">Asistentes</div><div class="v num">${done}</div></div></div>
      <div class="at-metric"><span class="at-metric-icon">${icon('clock', 'icon-sm')}</span><div><div class="k">Sin confirmar</div><div class="v num">${pending}</div></div></div>
      <div class="at-metric is-rate">
        <div class="progress-ring" style="width:56px;height:56px">
          <svg viewBox="0 0 56 56" aria-hidden="true">
            <circle cx="28" cy="28" r="${r}" fill="none" stroke="var(--surface-3)" stroke-width="6"/>
            <circle cx="28" cy="28" r="${r}" fill="none" stroke="var(--chart-line)" stroke-width="6"
              stroke-linecap="round" stroke-dasharray="${(c * rate) / 100} ${c}"/>
          </svg>
          <span class="center"><b>${rate}%</b></span>
        </div>
        <div><div class="k">Asistencia</div><div class="s">${done} de ${A.rows.length}</div></div>
      </div>
    </div>`;
  }

  function sessionCard() {
    const s = sel();
    const t = team();
    const g = group();
    return `<div class="card at-session-card">
      <div class="at-session-copy">
        <span class="b-kicker">${t.name} · ${g.name}</span>
        <b class="at-session-name">${s.name}</b>
        <span class="at-session-date">${A.date}</span>
      </div>
      <button class="btn btn-primary btn-sm">${icon('qr', 'icon-sm')} Código QR</button>
    </div>`;
  }

  function rows() {
    return `<div class="at-rows">
      ${A.rows.map((r) => {
        const ok = r.state === 'Presente';
        return `<div class="at-row">
          <span class="at-check${r.marked ? ' is-marked' : ''}">${icon(r.marked ? 'check' : 'circle', 'icon-sm')}</span>
          <span class="avatar">${r.initials}</span>
          <div class="at-row-main">
            <b>${r.name}</b>
            <small>${ok ? sourceLabel(r.source) : r.marked ? 'Cambio sin guardar' : 'Sin asistencia registrada'}</small>
          </div>
          <span class="at-status" data-ok="${ok ? 'true' : 'false'}">${icon(ok ? 'check-circle' : 'clock', 'icon-sm')}${statusLabel(r.state)}</span>
          ${ok ? `<button class="icon-btn at-delete" data-noop aria-label="Eliminar la asistencia de ${r.name}">${icon('trash', 'icon-sm')}</button>` : ''}
        </div>`;
      }).join('')}
    </div>`;
  }

  function register() {
    return `${head(`${team().name} · ${group().name}`, '')}
      ${selector(true)}
      ${sessionCard()}
      ${summary()}
      <div class="card b-panel at-grid">
        <div class="b-panel-head">
          <span class="b-panel-icon">${icon('users', 'icon-sm')}</span>
          <b>Corredores</b>
          <label class="at-search">${icon('search', 'icon-sm')}<input type="search" placeholder="Buscar corredor" aria-label="Buscar corredor"></label>
          <button class="btn btn-ghost btn-sm" data-noop>${icon('sort', 'icon-sm')} A–Z</button>
        </div>
        <div class="b-panel-body">
          ${rows()}
          <div class="at-grid-foot">
            <span class="small muted">${A.dirty} marcas sin guardar · los cambios se guardan juntos.</span>
            <a class="btn btn-primary btn-sm" href="${href('registro')}">${icon('check', 'icon-sm')} Guardar</a>
          </div>
        </div>
      </div>
      <p class="at-note">${icon('qr', 'icon-sm')} «Código QR» abre el modal con el QR, «Descargar PDF», «Compartir» y WhatsApp. El PDF no se adjunta por WhatsApp: sale por «Compartir».</p>`;
  }

  function selection() {
    return `${head('Elegí equipo, grupo y sesión para ver la asistencia.', '')}
      ${selector(false)}
      <div class="empty">${icon('qr', 'icon-lg')}Con la sesión elegida aparecen sus métricas, la grilla y el botón del QR.</div>`;
  }

  function fallback() {
    return `<section class="page at at-base">
      <div class="page-head"><div><h1>Asistencia</h1></div></div>
      <div class="card at-fallback">
        <span class="at-fallback-icon">${icon('whistle', 'icon-lg')}</span>
        <div class="at-fallback-body">
          <span class="at-eyebrow">Solo entrenador</span>
          <h2>La gestión de asistencia es exclusiva del entrenador</h2>
          <p>Estás viendo la app como corredor. Cambiá al perfil de entrenador para gestionar la asistencia de tus grupos.</p>
          <a class="btn btn-primary btn-sm" href="${window.PACERON.href('home')}">${icon('users', 'icon-sm')} Cambiar de perfil</a>
        </div>
      </div>
    </section>`;
  }

  S.base = Object.assign(S.base || {}, {
    attendance(ctx) {
      if (ctx.role !== 'trainer') return fallback();
      const view = ctx.view || 'registro';
      const body = view === 'seleccion' ? selection() : register();
      return `<section class="page at at-base">${body}</section>`;
    },
  });
})();
