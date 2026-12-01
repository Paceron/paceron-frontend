// Rendimiento — dirección Base: el tablero de siempre, sin decoración extra.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const P = window.PERF;

  function bar(role) {
    return `<div class="pf-bar">
      <div class="pf-period">${icon('calendar', 'icon-sm')} ${P.period}
        <button class="btn btn-ghost btn-sm" data-noop>Cambiar</button>
      </div>
      <div class="page-actions">
        <button class="btn btn-ghost btn-sm" data-noop>${icon('download', 'icon-sm')} PDF</button>
        <button class="btn btn-ghost btn-sm" data-noop>${icon('download', 'icon-sm')} CSV</button>
        ${role === 'trainer' ? `<button class="btn btn-primary btn-sm" data-noop>${icon('filter', 'icon-sm')} Filtros</button>` : ''}
      </div>
    </div>`;
  }

  function kpis(d) {
    return `<div class="pf-kpis">${d.kpis.map((k) => `<div class="pf-kpi">
      <div class="k">${k.label}</div>
      <div class="v">${k.value}<small>${k.unit}</small></div>
      <div class="d"><b>${k.delta}</b> ${k.note}</div>
    </div>`).join('')}</div>`;
  }

  function bars(d) {
    const max = Math.max(...d.weeks.map((w) => w.km));
    return `<div class="pf-bars">${d.weeks.map((w) => `<div class="pf-bcol">
      <span class="bar-v">${w.km.toFixed(1).replace('.', ',')}</span>
      <div class="bar-wrap"><span class="bar-fill" style="height:${Math.round((w.km / max) * 100)}%"></span></div>
      <span class="bar-lab">${w.w}</span>
    </div>`).join('')}</div>`;
  }

  function bands(d) {
    return `<div class="pf-bands">${d.bands.map((b) => `<span style="width:${b.pct}%"></span>`).join('')}</div>
      <div class="pf-band-legend">${d.bands.map((b, i) => `<div>
        <i style="background:${['var(--primary)', '#b6d97a', '#e7b04b', 'var(--surface-3)'][i]}"></i>${b.name}
        <b>${b.n} · ${b.pct}%</b>
      </div>`).join('')}</div>`;
  }

  function ranking(d) {
    return `<div class="list pf-rank">${d.ranking.map((r, i) => `<div class="row">
      <span class="pos">${i + 1}</span>
      <span class="avatar">${r.initials}</span>
      <span class="row-main"><b>${r.name}</b><small>${r.detail}</small></span>
      <span class="bar"><span style="width:${r.pct}%"></span></span>
      <span class="row-end strong num">${r.pct}%</span>
    </div>`).join('')}</div>`;
  }

  function quality(d) {
    return `<div class="pf-quality">${d.quality.map((q) => `<div><b>${q.title}</b><p>${q.detail}</p></div>`).join('')}</div>`;
  }

  S.base = Object.assign(S.base || {}, {
    performance(ctx) {
      const role = ctx.role;
      const d = P[role];
      const title = role === 'trainer' ? 'Rendimiento del equipo' : 'Tu rendimiento';
      const sub = role === 'trainer' ? `${ctx.d.team.name} · 17 corredores · ${P.period}` : `${ctx.d.team.name} · ${P.period}`;
      return `<section class="page pf pf-base">
        <div class="page-head">
          <div><h1>Rendimiento</h1><p class="sub">${sub}</p></div>
        </div>
        ${bar(role)}
        ${kpis(d)}
        <div class="split-wide">
          <div class="card">
            <div class="card-title"><span>Volumen semanal</span><span class="small muted">km</span></div>
            ${bars(d)}
          </div>
          <div class="card">
            <div class="card-title"><span>Perfil de cinco ejes</span></div>
            ${window.PACERON.radarSVG(d.radar)}
          </div>
        </div>
        ${role === 'trainer' ? `
        <div class="split">
          <div class="card">
            <div class="card-title"><span>Cumplimiento del objetivo</span><span class="small muted">${d.bands.reduce((a, b) => a + b.n, 0)} series evaluadas</span></div>
            ${bands(d)}
          </div>
          <div class="card">
            <div class="card-title"><span>Calidad de datos</span><span class="pill pill-amber">${d.quality.length}</span></div>
            ${quality(d)}
          </div>
        </div>
        <div class="card">
          <div class="card-title"><span>Ranking del equipo</span><span class="small muted">por adherencia</span></div>
          ${ranking(d)}
        </div>` : `
        <div class="card">
          <div class="card-title"><span>Cumplimiento del objetivo</span><span class="small muted">${d.bands.reduce((a, b) => a + b.n, 0)} series evaluadas</span></div>
          ${bands(d)}
        </div>
        <div class="split">
          <div class="card">
            <div class="card-title"><span>Ritmo del período</span><span class="small muted">min/km</span></div>
            ${window.PACERON.sparkSVG(d.pace)}
            <div class="row small muted" style="justify-content:space-between;display:flex">
              <span>Arranque ${d.pace[0].toFixed(2).replace('.', ':')}</span><span>Hoy ${d.pace[9].toFixed(2).replace('.', ':')}</span>
            </div>
          </div>
          <div class="card">
            <div class="card-title"><span>Calidad de datos</span><span class="pill pill-amber">${d.quality.length}</span></div>
            ${quality(d)}
          </div>
        </div>`}
      </section>`;
    },
  });
})();
