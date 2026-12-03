// Historial — dirección Base: el flujo real en tablas y cards. Pestaña de
// Entrenamientos con filtros, filas por sesión + corredor, menú por fila,
// selección múltiple y estados; comparación como vista aparte (corredor).
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('history', v);
  const H = window.HIST;

  const toneOf = (pct) => (pct >= 90 ? 'good' : pct >= 50 ? 'partial' : 'low');
  const fmtPct = (v) => String(v).replace('.', ',');
  const badge = (pct, tone, size) => {
    const t = tone || toneOf(pct);
    const label = t === 'pending' ? '—' : `${fmtPct(pct)} %`;
    return `<span class="hs-badge${size ? ' is-lg' : ''}" data-tone="${t}">${label}</span>`;
  };
  const statusIcon = { completed: 'check-circle', skipped: 'skip', unregistered: 'circle' };

  function bar(view, role) {
    const views = [{ id: 'list', label: 'Historial' }];
    if (role === 'runner') {
      views.push({ id: 'comparison', label: 'Comparación' });
      views.push({ id: 'detail', label: 'Detalle' });
    }
    const seg = views.map((v) => `<a href="${href(v.id)}" ${v.id === view ? 'aria-current="true"' : ''}>${v.label}</a>`).join('');
    const note = view === 'list'
      ? (role === 'trainer' ? 'Una fila por sesión y corredor · orden por fecha' : 'Una fila por sesión · el registro se abre desde la fila y es editable')
      : 'Planificado vs realizado · las series de más no suman al porcentaje';
    return `<div class="hs-bar">
      <div class="cal-seg" role="group" aria-label="Vista">${seg}</div>
      <span class="hs-note">${note}</span>
    </div>`;
  }

  function head(view, role) {
    const sub = view === 'list'
      ? (role === 'trainer'
        ? `Runners Mendoza · ${H.period} · ${H.trainer.summary.sessions} sesiones registradas`
        : `Atletas del Río · ${H.period} · ${H.runner.summary.sessions} sesiones registradas`)
      : view === 'comparison'
        ? `${H.comparison.range} · ${H.comparison.summary.averaged} de ${H.comparison.summary.planned} sesiones en el promedio`
        : `${H.detail.date} · ${H.detail.status}`;
    return `<div class="page-head">
      <div>
        <p class="hs-crumb">Entrenamientos › <b>Historial</b></p>
        <h1>Historial</h1>
        <p class="sub">${sub}</p>
      </div>
    </div>`;
  }

  function field(label, value, ic, empty) {
    return `<label class="hs-field${empty ? ' is-empty' : ''}"><span class="k">${label}</span><span class="box"><span class="val">${value}</span>${icon(ic || 'chevron-down', 'icon-sm')}</span></label>`;
  }

  function panel(role, compare) {
    const f = role === 'trainer' ? H.filters.trainer : H.filters.runner;
    const fields = compare
      ? [
        field('Desde', H.comparison.filters.from, 'calendar'),
        field('Hasta', H.comparison.filters.to, 'calendar'),
        field('Tipo', H.comparison.filters.kind),
        field('Equipo', H.comparison.filters.team),
      ]
      : role === 'trainer'
        ? [
          field('Equipo', f.team),
          field('Grupo', f.group),
          field('Desde', f.from, 'calendar'),
          field('Hasta', f.to, 'calendar'),
          field('Ejercicio', f.exercise),
          field('Corredor', f.athlete),
        ]
        : [
          field('Equipo', f.team),
          field('Desde', f.from, 'calendar'),
          field('Hasta', f.to, 'calendar'),
          field('Ejercicio', f.exercise),
        ];
    const count = compare ? 1 : f.active;
    const layout = compare || role === 'runner' ? 'hs-filters hs-filters-4' : 'hs-filters';
    return `<div class="hs-panel">
      <div class="hs-panel-head">
        <span class="hs-panel-title">${icon('filter', 'icon-sm')} Filtros <span class="hs-badge-count">${count}</span></span>
        <button class="hs-clear" data-noop>${icon('close', 'icon-sm')} Limpiar</button>
        <button class="hs-panel-toggle" data-noop aria-label="Contraer filtros">${icon('chevron-down')}</button>
      </div>
      <div class="${layout}">${fields.join('')}</div>
      ${compare ? '' : `<button class="hs-order" data-noop>${icon('sort', 'icon-sm')} ${f.order}</button>`}
    </div>`;
  }

  function seriesCell(row) {
    const tone = H.seriesTone(row);
    const ic = tone === 'all' ? 'check-circle' : tone === 'partial' ? 'circle-half' : 'skip';
    return `<span class="hs-series" data-tone="${tone}">${icon(ic, 'icon-sm')} ${row.done} de ${row.total} series</span>`;
  }

  function actions() {
    return `<div class="hs-actions">
      <a class="hs-icon-btn" href="${window.PACERON.href('session', 'review')}" aria-label="Ver o editar el registro de la sesión">${icon('edit')}</a>
      <button class="hs-icon-btn" data-noop aria-label="Más opciones">${icon('more')}</button>
    </div>`;
  }

  function rowMain(row, role) {
    const name = row.session ?? 'Sesión eliminada';
    const who = role === 'trainer' ? `${row.athlete} · ${row.group}` : `${row.team} · ${row.group}`;
    return `<div class="hs-row-main">
      <b class="${row.session ? '' : 'is-missing'}">${name}</b>
      <span class="who">${who}</span>
      <div class="hs-row-meta">
        <span>${icon(row.mode === 'Presencial' ? 'pin' : 'run', 'icon-sm')} ${row.mode}</span>
        ${row.duration ? `<span>${icon('clock', 'icon-sm')} ${row.duration}</span>` : ''}
        ${row.distance ? `<span>${icon('activity', 'icon-sm')} ${row.distance}</span>` : ''}
        ${seriesCell(row)}
      </div>
    </div>`;
  }

  function table(role) {
    const rows = (role === 'trainer' ? H.trainer.rows : H.runner.rows).map((r) => {
      const cells = role === 'trainer'
        ? `<td class="num">${r.date}</td>
           <td class="cell-main"><b class="${r.session ? '' : 'is-missing'}">${r.session ?? 'Sesión eliminada'}</b><small>${icon(r.mode === 'Presencial' ? 'pin' : 'run', 'icon-sm')} ${r.mode}</small></td>
           <td>${r.athlete}<small class="hs-narrow-meta">${r.group}</small></td>
           <td class="hs-col-group">${r.group}</td>
           <td>${seriesCell(r)}</td>
           <td class="num hs-col-duration">${r.duration ?? '—'}</td>
           <td class="num">${r.distance ?? '—'}</td>
           <td class="cell-actions">${actions()}</td>`
        : `<td class="num">${r.date}</td>
           <td class="cell-main"><b class="${r.session ? '' : 'is-missing'}">${r.session ?? 'Sesión eliminada'}</b><small>${icon(r.mode === 'Presencial' ? 'pin' : 'run', 'icon-sm')} ${r.mode}</small></td>
           <td class="hs-col-team">${r.team}</td>
           <td>${seriesCell(r)}</td>
           <td class="num hs-col-duration">${r.duration ?? '—'}</td>
           <td class="num">${r.distance ?? '—'}</td>
           <td class="cell-actions">${actions()}</td>`;
      return `<tr class="${r.iso === '2026-12-01' ? 'is-today' : ''}">${cells}</tr>`;
    }).join('');
    const header = role === 'trainer'
      ? '<tr><th>Fecha</th><th>Sesión</th><th>Corredor</th><th class="hs-col-group">Grupo</th><th>Series</th><th class="hs-col-duration">Duración</th><th>Distancia</th><th></th></tr>'
      : '<tr><th>Fecha</th><th>Sesión</th><th class="hs-col-team">Equipo</th><th>Series</th><th class="hs-col-duration">Duración</th><th>Distancia</th><th></th></tr>';
    return `<div class="card flush"><table class="table hs-table">
      <thead>${header}</thead>
      <tbody>${rows}</tbody>
    </table></div>`;
  }

  function cards(role) {
    const rows = (role === 'trainer' ? H.trainer.rows : H.runner.rows).map((r) => `<div class="hs-row">
      <span class="hs-date">${r.date}</span>
      ${rowMain(r, role)}
      <div class="hs-row-end">${actions()}</div>
    </div>`).join('');
    return `<div class="hs-rows hs-narrow-only">${rows}</div>`;
  }

  function selection() {
    return `<div class="hs-selection">
      <span class="count">2 seleccionadas <small>el modo se activa desde ⋯ → Seleccionar</small></span>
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
    return `<div class="hs-menu-demo">
      <span class="k">Menú de fila</span>
      <div class="hs-menu-list">${items}</div>
      <p class="hs-menu-note">${H.states.menuNote}</p>
    </div>`;
  }

  function compareCta() {
    return `<div class="hs-compare-cta">
      <a class="btn btn-primary" href="${href('comparison')}">${icon('scale', 'icon-sm')} Comparar entrenamientos</a>
      <span class="note">Cruza cada serie con lo planificado en el rango de filtros, no solo con el último entrenamiento.</span>
    </div>`;
  }

  function foot(role) {
    const data = role === 'trainer' ? H.trainer : H.runner;
    return `<div class="hs-loadmore">
      <span class="count">Mostrando ${data.shown} de ${data.total} sesiones</span>
      <button class="btn btn-ghost btn-sm" data-noop>${icon('refresh', 'icon-sm')} Cargar más</button>
    </div>`;
  }

  function listStates(role) {
    const items = [
      `<span><b>Cargando</b> ${H.states.loading}</span>`,
      role === 'trainer' ? `<span><b>Sin equipo</b> «${H.states.emptyTrainerNoTeam}»</span>` : '',
      `<span><b>Sin resultados</b> «${H.states.empty}»</span>`,
      `<span><b>Error</b> «${H.states.error}» · ${H.states.retry}</span>`,
      `<span><b>Rango invertido</b> «${H.states.range}» debajo del panel</span>`,
      `<span><b>Eliminar</b> ${H.states.bulk}</span>`,
      `<span><b>Entrada</b> ${H.entry[role]}</span>`,
    ].filter(Boolean).join('');
    return `<div class="hs-states">${items}</div>`;
  }

  function list(role) {
    return `<section class="stack">
      ${panel(role, false)}
      ${role === 'runner' ? compareCta() : ''}
      ${table(role)}
      ${cards(role)}
      ${foot(role)}
      <div class="hs-demo-grid">${selection()}${menuDemo(role)}</div>
      ${listStates(role)}
    </section>`;
  }

  function comparison() {
    const C = H.comparison;
    const rows = C.sessions.map((s) => `<a class="hs-cmp-row" href="${href('detail')}">
      <div class="hs-cmp-date hs-date">${s.date}<small>${s.status}</small></div>
      <div class="hs-cmp-meta">
        <b>${s.name}</b>
        <small>${s.meta}</small>
        ${s.pending ? `<span class="hs-cmp-pending">Todavía no cuenta en el promedio</span>` : ''}
      </div>
      <div class="hs-cmp-totals">
        <div><b>${s.sets}</b></div>
        <div>Duración ${s.duration}</div>
        ${s.distance ? `<div>Distancia ${s.distance}</div>` : ''}
      </div>
      <div class="hs-cmp-end">${badge(s.pct, s.tone)}${icon('chevron')}</div>
    </a>`).join('');
    return `<section class="stack">
      <p class="hs-intro">${C.intro}</p>
      ${panel('runner', true)}
      <div class="hs-tiles">
        <div class="hs-tile"><span class="ic">${icon('chart', 'icon-sm')}</span><div><div class="k">Cumplimiento promedio</div><div class="v">${C.summary.avg}</div><div class="s">${C.summary.avgBasis} · la de hoy no suma</div></div></div>
        <div class="hs-tile"><span class="ic">${icon('calendar', 'icon-sm')}</span><div><div class="k">Sesiones planificadas</div><div class="v">${C.summary.planned}</div><div class="s">En el rango filtrado</div></div></div>
        <div class="hs-tile"><span class="ic">${icon('run', 'icon-sm')}</span><div><div class="k">Con actividad</div><div class="v">${C.summary.withActivity}</div><div class="s">Al menos una serie cargada</div></div></div>
      </div>
      <div class="card hs-chart-card">
        <div class="hs-chart-head">
          <h2>Cumplimiento por sesión</h2>
          <div class="hs-chart-tools">
            <button class="btn btn-ghost btn-sm" data-noop>${icon('download', 'icon-sm')} <span>CSV</span></button>
            <button class="btn btn-ghost btn-sm" data-noop>${icon('file', 'icon-sm')} <span>PDF</span></button>
          </div>
        </div>
        ${H.chartSVG()}
        <div class="hs-chart-legend"><span><i></i>Cumplimiento</span><span><i class="is-partial"></i>Parcial</span><span><i class="is-pending"></i>Hoy, sin terminar</span></div>
      </div>
      <div class="card"><div class="hs-cmp-list">${rows}</div></div>
      <div class="hs-states">
        <span><b>Cargando</b> ${C.states.loading}</span>
        <span><b>Sin resultados</b> «${C.states.empty}»</span>
        <span><b>Error</b> «${C.states.error}» · ${C.states.retry}</span>
        <span><b>Rango</b> dos fechas, ordenadas, máximo 366 días y sin pasar de hoy.</span>
        <span><b>Exportar</b> CSV y PDF salen del rango filtrado; el PDF no dibuja los gráficos. Tocar una barra o una fila abre el detalle.</span>
      </div>
    </section>`;
  }

  function setRow(set, single) {
    const dev = set.dev ? `<small>Desviación ${set.dev}</small>` : '';
    const showBadge = set.pct != null && !single && !set.extra && set.status !== 'unregistered';
    return `<div class="hs-set${set.extra ? ' is-extra' : ''}">
      <div class="hs-set-num" data-status="${set.status}">${icon(statusIcon[set.status], 'icon-sm')} <span>Serie ${set.n}${set.extra ? ' (extra)' : ''}</span></div>
      <div class="hs-set-planned">Planificado: ${set.planned}</div>
      <div class="hs-set-actual"><b>Realizado: ${set.actual}</b>${dev}</div>
      <div class="hs-set-badge">${showBadge ? badge(set.pct) : ''}</div>
    </div>`;
  }

  function detail() {
    const D = H.detail;
    const exercises = D.exercises.map((ex) => `<div class="card hs-exercise">
      <div class="hs-ex-head">
        <div class="hs-ex-title">
          <div class="hs-ex-role">${ex.role}</div>
          <div class="hs-ex-name">${ex.name}</div>
          <p class="hs-ex-plan">Plan: <b>${ex.plan}</b>${ex.extras ? ` · ${ex.extras}` : ''}</p>
        </div>
        ${badge(ex.pct)}
      </div>
      ${ex.sets.map((s) => setRow(s, ex.single)).join('')}
    </div>`).join('');
    return `<section class="stack">
      <a class="hs-backlink" href="${href('comparison')}">${icon('chevron-left', 'icon-sm')} Volver a la comparación</a>
      <div class="card hs-summary">
        <div class="hs-summary-top">
          <div class="hs-summary-info">
            <div class="hs-summary-date">${D.date} · ${D.schedule} · ${D.status}</div>
            <div class="hs-summary-name">${D.name}</div>
            <div class="hs-summary-meta">${D.meta}</div>
          </div>
          <div class="hs-summary-side">
            <div class="hs-summary-pct"><span class="k">Cumplimiento</span>${badge(D.pct, null, true)}</div>
            <div class="hs-chart-tools">
              <button class="btn btn-ghost btn-sm" data-noop>${icon('download', 'icon-sm')} <span>CSV</span></button>
              <button class="btn btn-ghost btn-sm" data-noop>${icon('file', 'icon-sm')} <span>PDF</span></button>
            </div>
          </div>
        </div>
        <div class="hs-facts">
          <div class="hs-fact"><div class="k">Duración</div><div class="v">${D.duration}</div><div class="s">planificada vs real</div></div>
          <div class="hs-fact"><div class="k">Distancia</div><div class="v">${D.distance}</div><div class="s">planificada vs real</div></div>
          <div class="hs-fact"><div class="k">Series</div><div class="v">${D.setsValue}</div><div class="s">${D.setsDetail}</div></div>
        </div>
        <p class="hs-extra-note">${icon('activity', 'icon-sm')} ${D.extra}</p>
      </div>
      ${exercises}
      <div class="hs-states">
        <span><b>Cargando</b> ${D.states.loading}</span>
        <span><b>Sin objetivo</b> cuando falta el dato se muestra «${D.states.noTarget}», nunca 0; una serie completada sin objetivo cuenta como cumplida.</span>
        <span><b>Sesión borrada</b> «${D.states.missing}» · ${D.states.missingHint} (sin reintentar)</span>
        <span><b>Error</b> «${D.states.error}» · ${D.states.retry}</span>
        <span><b>Series</b> la extra suma volumen y no porcentaje; con una sola serie real, el % de la serie repite el del ejercicio y se oculta.</span>
      </div>
    </section>`;
  }

  S.base = Object.assign(S.base || {}, {
    history(ctx) {
      const role = ctx.role;
      const view = role === 'runner' ? (ctx.view || 'list') : 'list';
      return `<section class="page hs hs-base">
        ${head(view, role)}
        ${bar(view, role)}
        ${view === 'detail' ? detail() : view === 'comparison' ? comparison() : list(role)}
      </section>`;
    },
  });
})();
