// Rendimiento — dirección Pista: cumplimiento como eje y semanas en carriles.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const P = window.PERF;

  function facts(d) {
    return `<div class="pf-facts">
      <div class="pf-fact"><div class="k">Cumplimiento</div><div class="v">${d.kpis[1].value}<small>%</small></div></div>
      <div class="pf-fact"><div class="k">Distancia</div><div class="v">${d.kpis[0].value}<small>km</small></div></div>
      <div class="pf-fact"><div class="k">Sesiones</div><div class="v">${d.kpis[3].value.replace(' de ', ' / ')}</div></div>
    </div>`;
  }

  function weeks(d) {
    return `<div>${d.weeks.map((w) => `<div class="pf-week">
      <b>${w.w}</b>
      <span class="track"><span style="width:${w.pct}%"></span></span>
      <span class="num">${w.km.toFixed(1).replace('.', ',')}<small>km · ${w.pct}%</small></span>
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

  S.pista = Object.assign(S.pista || {}, {
    performance(ctx) {
      const role = ctx.role;
      const d = P[role];
      return `<section class="page pf pf-pista">
        <div class="page-head">
          <div><h1>Rendimiento</h1><p class="sub">${ctx.d.team.name} · ${P.period}</p></div>
          <div class="page-actions">
            <button class="btn btn-ghost btn-sm" data-noop>${icon('download', 'icon-sm')} Exportar</button>
            <button class="btn btn-primary btn-sm" data-noop>${icon('filter', 'icon-sm')} Filtros</button>
          </div>
        </div>
        ${facts(d)}
        <div class="split">
          <div class="card">
            <div class="card-title"><span>Semanas del período</span><span class="small muted">adherencia al plan</span></div>
            ${weeks(d)}
          </div>
          <div class="card">
            <div class="card-title"><span>Cumplimiento</span></div>
            <div class="progress-ring">${window.PACERON.ring(86, 132, 10)}
              <div class="center"><b>86%</b><small>del plan</small></div>
            </div>
            <p class="small muted" style="text-align:center;margin:10px 0 0">24 de 28 series evaluadas</p>
          </div>
        </div>
        <div class="split">
          <div class="card">
            <div class="card-title"><span>Bandas de cumplimiento</span><span class="small muted">28 series</span></div>
            ${bands(d)}
          </div>
          <div class="card">
            <div class="card-title"><span>Ritmo medio</span></div>
            <div class="strong num" style="font-size:26px">5:42 <span class="small muted">/km</span></div>
            ${window.PACERON.sparkSVG(d.pace, 260, 70)}
          </div>
        </div>
        <div class="split">
          ${role === 'trainer' ? `<div class="card">
            <div class="card-title"><span>Ranking</span><a class="small" href="${window.PACERON.href('team', 'roster')}">Ver equipo</a></div>
            ${ranking(d)}
          </div>` : `<div class="card">
            <div class="card-title"><span>A revisar</span><span class="pill pill-amber">${d.quality.length}</span></div>
            <div class="pf-quality">${d.quality.map((q) => `<div><b>${q.title}</b><p>${q.detail}</p></div>`).join('')}</div>
          </div>`}
          ${role === 'trainer' ? `<div class="card">
            <div class="card-title"><span>Calidad de datos</span><span class="pill pill-amber">${d.quality.length}</span></div>
            <div class="pf-quality">${d.quality.map((q) => `<div><b>${q.title}</b><p>${q.detail}</p></div>`).join('')}</div>
          </div>` : ''}
        </div>
      </section>`;
    },
  });
})();
