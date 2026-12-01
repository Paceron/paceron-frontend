// Rendimiento — dirección Pulso: telemetría, números grandes y una línea que manda.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const P = window.PERF;

  function kpis(d) {
    return `<div class="pf-kpis">${d.kpis.map((k) => `<div class="pf-kpi">
      <div class="k">${k.label}</div>
      <div class="v">${k.value}<small>${k.unit}</small></div>
      <div class="d"><b>${k.delta}</b></div>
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
    return `<div class="list pf-rank">${d.ranking.slice(0, 4).map((r, i) => `<div class="row">
      <span class="pos">${i + 1}</span>
      <span class="avatar">${r.initials}</span>
      <span class="row-main"><b>${r.name}</b><small>${r.detail}</small></span>
      <span class="row-end strong num">${r.pct}%</span>
    </div>`).join('')}</div>`;
  }

  S.pulso = Object.assign(S.pulso || {}, {
    performance(ctx) {
      const role = ctx.role;
      const d = P[role];
      return `<section class="page pf pf-pulso">
        <div class="page-head">
          <div><h1>Rendimiento</h1><p class="sub">${ctx.d.team.name} · ${P.period}</p></div>
          <div class="page-actions">
            <button class="btn btn-ghost btn-sm" data-noop>${icon('download', 'icon-sm')} Exportar</button>
            <button class="btn btn-primary btn-sm" data-noop>${icon('filter', 'icon-sm')} Filtros</button>
          </div>
        </div>
        <div class="pf-hero">
          <div>
            <h2>${role === 'trainer' ? 'El equipo viene sosteniendo el plan' : 'Venís sosteniendo el plan'}</h2>
            <p>${role === 'trainer' ? '14 de 17 corredores con actividad en los últimos 7 días.' : '11 de 12 sesiones registradas, con 4 semanas seguidas de adherencia.'}</p>
          </div>
          <div class="big">${d.kpis[1].value}%<small>cumplimiento</small></div>
        </div>
        ${kpis(d)}
        <div class="split-wide">
          <div class="card">
            <div class="card-title"><span>Evolución del ritmo</span><span class="small muted">min/km</span></div>
            ${window.PACERON.sparkSVG(d.pace, 420, 150)}
            <div class="small muted" style="display:flex;justify-content:space-between;margin-top:6px">
              <span>Arranque del período</span><span>Última sesión</span>
            </div>
          </div>
          <div class="card">
            <div class="card-title"><span>Cinco ejes</span></div>
            ${window.PACERON.radarSVG(d.radar, 240)}
          </div>
        </div>
        <div class="split">
          <div class="card">
            <div class="card-title"><span>Bandas de cumplimiento</span><span class="small muted">28 series</span></div>
            ${bands(d)}
          </div>
          ${role === 'trainer' ? `<div class="card">
            <div class="card-title"><span>Calidad de datos</span><span class="pill pill-amber">${d.quality.length}</span></div>
            <div class="pf-quality">${d.quality.map((q) => `<div><b>${q.title}</b><p>${q.detail}</p></div>`).join('')}</div>
          </div>` : `<div class="card">
            <div class="card-title"><span>A revisar</span><span class="pill pill-amber">${d.quality.length}</span></div>
            <div class="pf-quality">${d.quality.map((q) => `<div><b>${q.title}</b><p>${q.detail}</p></div>`).join('')}</div>
          </div>`}
        </div>
        ${role === 'trainer' ? `<div class="card">
          <div class="card-title"><span>Ranking</span><a class="small" href="${window.PACERON.href('team', 'roster')}">Ver equipo</a></div>
          ${ranking(d)}
        </div>` : ''}
      </section>`;
    },
  });
})();
