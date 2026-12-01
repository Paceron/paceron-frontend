// Historial — dirección Base: tabla familiar con filtros y comparación como segunda pestaña.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('history', v);
  const H = window.HIST;

  function bar(view, role) {
    const views = [{ id: 'list', label: 'Historial' }];
    if (role === 'runner') views.push({ id: 'comparison', label: 'Comparación' });
    const seg = views.map((v) => `<a href="${href(v.id)}" ${v.id === view ? 'aria-current="true"' : ''}>${v.label}</a>`).join('');
    return `<div class="hs-bar">
      <div class="cal-seg" role="group" aria-label="Vista">${seg}</div>
      <div class="page-actions">
        <button class="btn btn-ghost btn-sm" data-noop>${icon('download', 'icon-sm')} Exportar</button>
        <button class="btn btn-ghost btn-sm" data-noop>${icon('filter', 'icon-sm')} Filtrar</button>
      </div>
    </div>`;
  }

  function filters() {
    const field = (k, v) => `<label class="hs-field"><span class="k">${k}</span><span class="box">${v}${icon('chevron-down', 'icon-sm')}</span></label>`;
    return `<div class="hs-filters">
      ${field('Período', H.period)}
      ${field('Equipo', 'Todos')}
      ${field('Tipo', 'Todos')}
    </div>`;
  }

  function trainerTable() {
    const rows = H.trainer.rows.map((r) => `<tr>
      <td class="num">${r.date}</td>
      <td><b>${r.title}</b><br><span class="small muted">${r.type}</span></td>
      <td>${r.group}</td>
      <td class="num">${r.n}</td>
      <td class="num">${r.attendance}</td>
      <td class="right"><span class="strong num">${r.compliance}%</span></td>
    </tr>`).join('');
    return `<div class="card flush"><table class="table hs-table hs-table-trainer">
      <thead><tr><th>Fecha</th><th>Sesión</th><th>Grupo</th><th>Corredores</th><th>Asistencia</th><th class="right">Cumplimiento</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
  }

  function runnerTable() {
    const rows = H.runner.rows.map((r) => `<tr>
      <td class="num">${r.date}</td>
      <td><b>${r.title}</b></td>
      <td class="num">${r.distance}</td>
      <td class="num">${r.time}</td>
      <td><span class="pill ${r.state === 'Completada' ? 'pill-accent' : ''}">${r.state}</span></td>
      <td class="right"><a class="strong small" href="${href('comparison')}">Ver</a></td>
    </tr>`).join('');
    return `<div class="card flush"><table class="table hs-table hs-table-runner">
      <thead><tr><th>Fecha</th><th>Sesión</th><th>Distancia</th><th>Tiempo</th><th>Estado</th><th class="right"></th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
  }

  function list(role) {
    if (role === 'trainer') {
      return `<section class="stack">
        ${filters()}
        ${trainerTable()}
      </section>`;
    }
    return `<section class="stack">
      ${filters()}
      <div class="hs-compare-cta">
        <a class="btn btn-primary btn-sm" href="${href('comparison')}">${icon('chart', 'icon-sm')} Comparar entrenamientos</a>
        <span class="note">Cruza lo planificado con lo registrado en cada serie.</span>
      </div>
      ${runnerTable()}
    </section>`;
  }

  function comparison() {
    const C = H.runner.comparison;
    const rows = C.rows.map((r) => `<div class="hs-cmp-row">
      <span class="hs-date">${r.date}</span>
      <div class="meta"><b>${r.title}</b><small>${r.detail} · ${r.state}</small></div>
      <div class="bar-line"><div class="hs-meter" ${r.pct < 80 ? 'data-low="true"' : ''}><span style="width:${r.pct}%"></span></div><b>${r.pct}%</b></div>
    </div>`).join('');
    const ex = C.exercises.map((e) => `<div class="hs-ex">
      <div><b>${e.name}</b></div>
      <span class="plan">${e.planned}</span>
      <span class="done"><b>${e.done}</b></span>
      <span class="pct">${e.pct}%</span>
    </div>`).join('');
    return `<section class="stack">
      <div class="card">
        <div class="hs-hero">
          <div>
            <div class="big">${C.avg}%<small>cumplimiento promedio</small></div>
            <p>${C.period} · ${C.sessions} sesiones comparadas · ${C.series} series. Los objetivos salen de lo planificado; las series de más suman volumen pero no al porcentaje.</p>
          </div>
          <a class="btn btn-ghost btn-sm" href="${href('list')}">Volver al historial</a>
        </div>
        ${rows}
      </div>
      <div class="card">
        <div class="section-head"><h2 class="card-title">Detalle por ejercicio</h2></div>
        ${ex}
      </div>
    </section>`;
  }

  S.base = Object.assign(S.base || {}, {
    history(ctx) {
      const role = ctx.role;
      const view = ctx.view || 'list';
      const d = ctx.d;
      const sub = role === 'trainer'
        ? `${d.team.name} · ${H.period}`
        : `${H.runner.summary.sessions} sesiones · ${H.runner.summary.km} · ${H.period}`;
      return `<section class="page hs hs-base">
        <div class="page-head">
          <div><h1>Historial</h1><p class="sub">${sub}</p></div>
        </div>
        ${bar(view, role)}
        ${view === 'comparison' && role === 'runner' ? comparison() : list(role)}
      </section>`;
    },
  });
})();
