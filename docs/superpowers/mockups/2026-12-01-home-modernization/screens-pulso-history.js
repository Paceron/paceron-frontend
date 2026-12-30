// Historial — dirección Pulso: el período como señal. Métricas arriba, carriles
// medidos por series completadas y la comparación con el cumplimiento visible
// en cada fila.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('history', v);
  const H = window.HIST;

  const { badge } = H;

  function head(view) {
    const title = view === 'list' ? 'Historial' : view === 'comparison' ? 'Comparación' : 'Detalle de la sesión';
    return `<div class="page-head"><div>
        ${view === 'list' ? '' : `<a class="hs-backlink" href="${href(view === 'comparison' ? 'list' : 'comparison')}">${icon('chevron-left', 'icon-sm')} ${view === 'comparison' ? 'Historial' : 'Comparación'}</a>`}
        <h1>${title}</h1></div></div>`;
  }

  // Los filtros arrancan cerrados: el renglón dice qué se está mirando.
  function panel(role, compare) {
    const f = H.filters[role];
    const C = H.comparison.filters;
    const now = compare ? [`${C.from.slice(0, 5)} al ${C.to.slice(0, 5)}`, C.team] : [`${f.from.slice(0, 5)} al ${f.to.slice(0, 5)}`, f.team];
    return `<div class="u-filters hs-bar"><button class="u-select" data-noop aria-expanded="false">${icon('filter', 'icon-sm')}Filtros: <b class="num">${compare ? 2 : f.active}</b>${icon('chevron-down', 'icon-sm')}</button>
      <span class="u-scope">${now.join(' · ')}</span>
      ${compare ? '' : `<button class="u-select" data-noop>${icon('sort', 'icon-sm')}<span class="long">${f.order}</span></button>`}
      ${!compare && role === 'runner' ? `<a class="btn btn-primary" href="${href('comparison')}">${icon('chart', 'icon-sm')} Comparar entrenamientos</a>` : ''}</div>`;
  }

  // Un bloque por día: la fecha se dice una vez.
  function days(rows, role) {
    const groups = [];
    rows.forEach((r) => {
      const last = groups[groups.length - 1];
      if (last && last.date === r.date) last.rows.push(r); else groups.push({ date: r.date, rows: [r] });
    });
    return groups.map((g) => {
      const [d, m] = g.date.split(' ');
      return `<section class="u-day"><h2><b class="num">${d}</b> ${m}</h2><div>${g.rows.map((r) => lane(r, role)).join('')}</div></section>`;
    }).join('');
  }

  function lane(row, role) {
    const tone = H.seriesTone(row);
    const who = role === 'trainer' ? `${row.athlete} ${window.CAL.grp(row.group)}` : `${row.team}, ${row.group}`;
    return `<div class="u-log">
      <a href="${window.PACERON.href('session', 'review')}"><b class="${row.session ? '' : 'is-missing'}">${row.session ?? 'Sesión eliminada'}</b><small>${who}</small></a>
      <span class="mode">${row.mode}</span>
      <span class="num">${row.duration ?? '—'}</span>
      <span class="num">${row.distance ?? '—'}</span>
      <span class="sets"${tone === 'none' ? ' data-none="true"' : ''}><b class="num">${row.done}/${row.total}</b> series<i class="hs-meter" data-tone="${tone}"><span style="width:${Math.round((row.done / row.total) * 100)}%"></span></i></span>
      <button class="hs-icon-btn" data-noop aria-label="Más opciones">${icon('more')}</button>
    </div>`;
  }

  function selection() {
    return `<div class="hs-selection">
      <span class="count">2 seleccionadas</span>
      <div class="acts">
        <button class="hs-icon-btn is-danger" data-noop aria-label="Eliminar seleccionadas">${icon('trash')}</button>
        <button class="hs-icon-btn" data-noop aria-label="Salir de la selección">${icon('close')}</button>
      </div>
    </div>`;
  }

  function menuDemo(role) {
    const items = H.states.menu
      .filter((m) => m.label !== 'Comparar con lo planificado' || role === 'runner')
      .map((m) => `<span${m.label === 'Eliminar' ? ' class="is-danger"' : ''}>${icon(m.icon, 'icon-sm')} ${m.label}<small>${m.hint}</small></span>`)
      .join('');
    return `<div class="card hs-menu-demo">
      <span class="k">Menú de fila</span>
      <div class="hs-menu-list">${items}</div>
      <p class="hs-menu-note">${H.states.menuNote}</p>
    </div>`;
  }

  function states(role) {
    return `<div class="hs-states" data-doc>
      <span><b>Cargando</b> ${H.states.loading}</span>
      ${role === 'trainer' ? `<span><b>Sin equipo</b> «${H.states.emptyTrainerNoTeam}»</span>` : ''}
      <span><b>Sin resultados</b> «${H.states.empty}»</span>
      <span><b>Error</b> «${H.states.error}» · ${H.states.retry}</span>
      <span><b>Rango invertido</b> «${H.states.range}»</span>
      <span><b>Eliminar</b> ${H.states.bulk}</span>
      <span><b>Entrada</b> ${H.entry[role]}</span>
    </div>`;
  }

  function list(role) {
    const data = role === 'trainer' ? H.trainer : H.runner;
    return `<section class="stack">
      ${panel(role, false)}
      <div class="u-panel u-days">${days(data.rows, role)}
        <div class="hs-loadmore">
          <span class="count">${data.shown} de ${data.total} sesiones</span>
          <button class="btn btn-quiet btn-sm" data-noop>Cargar más</button>
        </div>
      </div>
      <div class="hs-demo-grid" data-doc>${selection()}${menuDemo(role)}</div>
      ${states(role)}
    </section>`;
  }

  function comparison() {
    const C = H.comparison;
    const lanes = C.sessions.map((s) => {
      const measure = s.duration && s.duration !== '—'
        ? `<span class="hs-lane-measure">${H.versus(s.duration)}${s.distance && s.distance !== '—' ? ` · ${H.versus(s.distance)}` : ''}</span>`
        : '';
      return `<a class="hs-lane" href="${href('detail')}">
      <span class="hs-date">${s.date}</span>
      <div class="hs-lane-who"><b>${s.name}</b><small>${s.sets}</small>${s.pending ? '<span class="hs-cmp-pending">Todavía no cuenta en el promedio</span>' : ''}${measure}</div>
      <div class="hs-lane-meter"><div class="hs-meter" data-tone="${s.tone}"><span style="width:${s.pct}%"></span></div></div>
      <div class="hs-lane-stat">${badge(s.pct, s.tone)}<small>${s.status}</small></div>
      <div class="hs-lane-acts">${icon('chevron')}</div>
    </a>`;
    }).join('');
    return `<section class="stack">
      ${panel('runner', true)}
      <div class="hs-hero hs-hero-band">
        <div class="big">${C.summary.avg}<small>de lo planificado</small></div>
        <p>${C.summary.avgBasis} · ${C.summary.planned} planificadas, ${C.summary.withActivity} con actividad</p>
      </div>
      <div class="card hs-chart-card">
        <div class="hs-chart-head">
          <h2>Cumplimiento por sesión</h2>
          ${H.tools()}
        </div>
        ${H.chartSVG()}
        <div class="hs-chart-legend"><span><i></i>90 % o más</span><span><i class="is-partial"></i>Menos de 90 %</span><span><i class="is-pending"></i>Hoy, sin terminar</span></div>
        ${H.how()}
      </div>
      <div class="card">
        <div class="section-head"><h2 class="card-title">Sesiones comparadas</h2><span class="hs-kicker">5 en el rango</span></div>
        <div style="margin-top:4px">${lanes}</div>
      </div>
      <div class="hs-states" data-doc>
        <span><b>Cargando</b> ${C.states.loading}</span>
        <span><b>Sin resultados</b> «${C.states.empty}»</span>
        <span><b>Error</b> «${C.states.error}» · ${C.states.retry}</span>
        <span><b>Hoy sin terminar</b> ${C.states.pending}</span>
        <span><b>Rango</b> dos fechas, ordenadas, máximo 366 días y sin pasar de hoy.</span>
        <span><b>Exportar</b> CSV y PDF salen del rango filtrado; el PDF no dibuja los gráficos. Tocar una barra o una fila abre el detalle.</span>
      </div>
    </section>`;
  }

  function detail() {
    const D = H.detail;
    return `<section class="stack">
      <div class="hs-hero hs-hero-band">
        <div class="big">${D.pct} %<small>de lo planificado</small></div>
        <h2>${D.name}</h2>
        <p>${D.meta} · ${D.date}, ${D.schedule}</p>
        ${H.tools()}
      </div>
      <div class="hs-facts-band is-detail">${H.facts('')}</div>
      <p class="hs-extra-note">${icon('activity', 'icon-sm')} ${D.extra}</p>
      ${D.exercises.map((ex) => H.exercise(ex, true)).join('')}
      <div class="hs-states" data-doc>
        <span><b>Cargando</b> ${D.states.loading}</span>
        <span><b>Sin objetivo</b> cuando falta el dato se muestra «${D.states.noTarget}», nunca 0; una serie completada sin objetivo cuenta como cumplida.</span>
        <span><b>Sesión borrada</b> «${D.states.missing}» · ${D.states.missingHint} (sin reintentar)</span>
        <span><b>Error</b> «${D.states.error}» · ${D.states.retry}</span>
        <span><b>Series</b> la extra suma volumen y no porcentaje; con una sola serie real el % de la serie repite el del ejercicio y se oculta.</span>
      </div>
    </section>`;
  }

  S.pulso = Object.assign(S.pulso || {}, {
    history(ctx) {
      const role = ctx.role;
      const view = role === 'runner' ? (ctx.view || 'list') : 'list';
      return `<section class="page hs hs-pulso">
        ${head(view)}
        ${view === 'detail' ? detail() : view === 'comparison' ? comparison() : list(role)}
      </section>`;
    },
  });
})();
