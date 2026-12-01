// Historial — dirección Pista: carriles por fecha y margen con el pulso del período.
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
        <span class="small muted">${H.period} · ${role === 'trainer' ? 'todos los grupos' : 'Atletas del Río'}</span>
        <button class="btn btn-ghost btn-sm" data-noop>${icon('download', 'icon-sm')} Exportar</button>
      </div>
    </div>`;
  }

  function facts(role) {
    const f = role === 'trainer'
      ? [[H.trainer.summary.sessions, 'Sesiones registradas'], [H.trainer.summary.compliance + '%', 'Cumplimiento del plan'], [H.trainer.summary.attendance + '%', 'Asistencia']]
      : [[H.runner.summary.sessions, 'Sesiones registradas'], [H.runner.summary.km, 'Distancia'], [H.runner.summary.avg + '%', 'Cumplimiento']];
    return `<div class="hs-facts">
      ${f.map(([v, k]) => `<div class="hs-fact"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('')}
    </div>`;
  }

  function lanes(role) {
    if (role === 'trainer') {
      return H.trainer.rows.map((r) => `<div class="hs-lane">
        <span class="hs-date">${r.date}</span>
        <div class="hs-who"><b>${r.title}</b><small>${r.group} · ${r.type} · ${r.attendance} presentes</small></div>
        <div class="hs-pct" ${r.compliance < 80 ? 'data-low="true"' : ''}><b>${r.compliance}%</b><small>plan</small></div>
        <a class="btn btn-ghost btn-sm" href="${window.PACERON.href('attendance')}">Asistencia</a>
      </div>`).join('');
    }
    return H.runner.rows.map((r) => `<div class="hs-lane">
      <span class="hs-date">${r.date}</span>
      <div class="hs-who"><b>${r.title}</b><small>${r.distance} · ${r.time} · ${r.state}</small></div>
      <div class="hs-pct" ${r.pct < 80 ? 'data-low="true"' : ''}><b>${r.pct}%</b><small>plan</small></div>
      <a class="btn btn-ghost btn-sm" href="${href('comparison')}">Comparar</a>
    </div>`).join('');
  }

  function aside(role) {
    const s = role === 'trainer' ? H.trainer.summary : H.runner.summary;
    const value = role === 'trainer' ? s.compliance : s.avg;
    const label = role === 'trainer' ? 'del plan' : 'promedio';
    return `<aside class="hs-side">
      <div class="card">
        <div class="section-head"><h2 class="card-title">Pulso del período</h2></div>
        <div class="progress-ring" style="width:150px;height:150px;margin:6px auto 10px">
          ${window.PACERON.ring(value, 150, 11)}
          <div class="center"><b>${value}%</b><small>${label}</small></div>
        </div>
        <div class="hs-side-stat"><span class="k">Sesiones</span><span class="v">${s.sessions}</span></div>
        <div class="hs-side-stat"><span class="k">${role === 'trainer' ? 'Asistencia' : 'Distancia'}</span><span class="v">${role === 'trainer' ? s.attendance + '%' : s.km}</span></div>
        <div class="hs-side-stat"><span class="k">Sin registro</span><span class="v">1</span></div>
      </div>
      <div class="card">
        <div class="section-head"><h2 class="card-title">${role === 'trainer' ? 'Análisis' : 'Comparar'}</h2></div>
        <p class="small muted" style="margin:0 0 12px">${role === 'trainer' ? 'El detalle por sesión y por corredor vive en rendimiento.' : 'Cruza cada serie con lo planificado antes de ajustar la próxima semana.'}</p>
        <a class="btn btn-primary btn-sm" href="${role === 'trainer' ? window.PACERON.href('performance') : href('comparison')}">${icon('chart', 'icon-sm')} ${role === 'trainer' ? 'Abrir rendimiento' : 'Ver comparación'}</a>
      </div>
    </aside>`;
  }

  function comparison() {
    const C = H.runner.comparison;
    const rows = C.rows.map((r) => `<div class="hs-lane">
      <span class="hs-date">${r.date}</span>
      <div class="hs-who"><b>${r.title}</b><small>${r.detail} · ${r.state}</small></div>
      <div class="hs-pct" ${r.pct < 80 ? 'data-low="true"' : ''}><b>${r.pct}%</b><small>serie</small></div>
      <span></span>
    </div>`).join('');
    return `<section class="stack">
      <div class="card">
        <div class="hs-hero">
          <div>
            <div class="big">${C.avg}%<small>cumplimiento promedio</small></div>
            <p>${C.period} · ${C.sessions} sesiones · ${C.series} series comparadas contra el plan.</p>
          </div>
          <a class="btn btn-ghost btn-sm" href="${href('list')}">Volver</a>
        </div>
        ${rows}
      </div>
      <div class="card">
        <div class="section-head"><h2 class="card-title">Detalle por ejercicio</h2></div>
        ${C.exercises.map((e) => `<div class="hs-ex">
          <div><b>${e.name}</b></div>
          <span class="plan">${e.planned}</span>
          <span class="done"><b>${e.done}</b></span>
          <span class="pct">${e.pct}%</span>
        </div>`).join('')}
      </div>
    </section>`;
  }

  S.pista = Object.assign(S.pista || {}, {
    history(ctx) {
      const role = ctx.role;
      const view = ctx.view || 'list';
      return `<section class="page hs hs-pista">
        <div class="page-head">
          <div><h1>Historial</h1><p class="sub">Lo que pasó, sesión por sesión</p></div>
          <div class="page-actions"><button class="btn btn-ghost btn-sm" data-noop>${icon('filter', 'icon-sm')} Filtrar</button></div>
        </div>
        ${bar(view, role)}
        ${view === 'comparison' && role === 'runner' ? comparison() : `<div class="split">
          <div class="card">
            <div class="section-head"><h2 class="card-title">Sesiones del período</h2><span class="small muted">${H.period}</span></div>
            ${facts(role)}
            ${lanes(role)}
          </div>
          ${aside(role)}
        </div>`}
      </section>`;
    },
  });
})();
