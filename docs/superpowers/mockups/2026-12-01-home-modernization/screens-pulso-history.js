// Historial — dirección Pulso: el período como señal, con cumplimiento visible en cada fila.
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
        <button class="btn btn-ghost btn-sm" data-noop>${icon('search', 'icon-sm')} Buscar</button>
        <button class="btn btn-ghost btn-sm" data-noop>${icon('download', 'icon-sm')} Excel</button>
      </div>
    </div>`;
  }

  function metrics(role) {
    const t = H.trainer.summary;
    const r = H.runner.summary;
    const items = role === 'trainer'
      ? [[t.compliance + '%', 'Cumplimiento', `${t.done} de ${t.sessions} sesiones`], [t.attendance + '%', 'Asistencia', 'Promedio del período'], ['2', 'A revisar', 'Con desvío alto']]
      : [[r.avg + '%', 'Cumplimiento', 'Sobre 3 comparadas'], [r.km, 'Distancia', `${r.sessions} sesiones`], ['1', 'A revisar', 'Tempo run · 50%']];
    return `<div class="hs-metrics">
      ${items.map(([v, k, s]) => `<div class="hs-metric"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`).join('')}
    </div>`;
  }

  function lanes(role) {
    if (role === 'trainer') {
      return H.trainer.rows.map((r) => `<a class="hs-lane" href="${window.PACERON.href('attendance')}">
        <span class="hs-date">${r.date}</span>
        <div class="hs-who"><b>${r.title}</b><small>${r.group} · ${r.attendance} presentes</small></div>
        <div class="hs-meter" ${r.compliance < 80 ? 'data-low="true"' : ''}><span style="width:${r.compliance}%"></span></div>
        <div class="hs-pct" ${r.compliance < 80 ? 'data-low="true"' : ''}><b>${r.compliance}%</b></div>
      </a>`).join('');
    }
    return H.runner.rows.map((r) => `<a class="hs-lane" href="${href('comparison')}">
      <span class="hs-date">${r.date}</span>
      <div class="hs-who"><b>${r.title}</b><small>${r.distance} · ${r.time}</small></div>
      <div class="hs-meter" ${r.pct < 80 ? 'data-low="true"' : ''}><span style="width:${r.pct}%"></span></div>
      <div class="hs-pct" ${r.pct < 80 ? 'data-low="true"' : ''}><b>${r.pct}%</b></div>
    </a>`).join('');
  }

  function aside(role) {
    if (role === 'trainer') {
      return `<aside class="card">
        <div class="section-head"><h2 class="card-title">Dónde se cae el plan</h2></div>
        <div class="hs-side-stat"><span class="k">Movilidad</span><span class="v">74%</span></div>
        <div class="hs-side-stat"><span class="k">Tempo run</span><span class="v">79%</span></div>
        <div class="hs-side-stat"><span class="k">Series 400m</span><span class="v">91%</span></div>
        <p class="small muted" style="margin:14px 0 0">Las asíncronas de movilidad son las que más se saltean.</p>
      </aside>`;
    }
    return `<aside class="card">
      <div class="section-head"><h2 class="card-title">Tu período</h2></div>
      <div class="hs-side-stat"><span class="k">Mejor sesión</span><span class="v">100%</span></div>
      <div class="hs-side-stat"><span class="k">Racha</span><span class="v">7 días</span></div>
      <div class="hs-side-stat"><span class="k">Series salteadas</span><span class="v">4</span></div>
      <p class="small muted" style="margin:14px 0 0">Tempo run quedó a mitad: 4 de 8 series.</p>
    </aside>`;
  }

  function comparison() {
    const C = H.runner.comparison;
    const rows = C.rows.map((r) => `<div class="hs-cmp-row">
      <span class="hs-date">${r.date}</span>
      <div class="meta"><b>${r.title}</b><small>${r.detail}</small></div>
      <div class="bar-line"><div class="hs-meter" ${r.pct < 80 ? 'data-low="true"' : ''}><span style="width:${r.pct}%"></span></div><b>${r.pct}%</b></div>
    </div>`).join('');
    return `<section class="stack">
      <div class="card">
        <div class="hs-hero">
          <div>
            <div class="big">${C.avg}%<small>de lo planificado</small></div>
            <p>${C.period} · ${C.series} series comparadas. El volumen extra suma kilómetros, no porcentaje.</p>
          </div>
          <a class="btn btn-ghost btn-sm" href="${href('list')}">Volver al historial</a>
        </div>
        ${rows}
      </div>
      <div class="card">
        <div class="section-head"><h2 class="card-title">Ejercicio por ejercicio</h2></div>
        ${C.exercises.map((e) => `<div class="hs-ex">
          <div><b>${e.name}</b></div>
          <span class="plan">${e.planned}</span>
          <span class="done"><b>${e.done}</b></span>
          <span class="pct">${e.pct}%</span>
        </div>`).join('')}
      </div>
    </section>`;
  }

  S.pulso = Object.assign(S.pulso || {}, {
    history(ctx) {
      const role = ctx.role;
      const view = ctx.view || 'list';
      return `<section class="page hs hs-pulso">
        <div class="page-head">
          <div><h1>Historial</h1><p class="sub">${H.period} · ${role === 'trainer' ? 'todo el equipo' : 'tus sesiones'}</p></div>
          <div class="page-actions"><button class="btn btn-ghost btn-sm" data-noop>${icon('filter', 'icon-sm')} Filtrar</button></div>
        </div>
        ${bar(view, role)}
        ${view === 'comparison' && role === 'runner' ? comparison() : `<section class="stack">
          ${metrics(role)}
          <div class="split">
            <div class="card">
              <div class="section-head"><h2 class="card-title">Sesiones</h2><span class="small muted">${H.period}</span></div>
              ${lanes(role)}
            </div>
            ${aside(role)}
          </div>
        </section>`}
      </section>`;
    },
  });
})();
