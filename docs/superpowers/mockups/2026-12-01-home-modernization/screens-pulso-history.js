// Historial — dirección Pulso: el período como señal. Métricas arriba, carriles
// medidos por series completadas y la comparación con el cumplimiento visible
// en cada fila.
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
    return `<div class="hs-bar">
      <div class="cal-seg" role="group" aria-label="Vista">${seg}</div>
      <span class="hs-note">${view === 'list' ? (role === 'trainer' ? 'Todo el equipo' : 'Tus sesiones') : 'Lo planificado contra lo hecho'}</span>
    </div>`;
  }

  function head(view, role) {
    const sub = view === 'list'
      ? (role === 'trainer' ? 'El equipo, sesión por sesión' : 'Tu período, sesión por sesión')
      : view === 'comparison'
        ? 'Tu período contra lo planificado'
        : 'Una sesión, serie por serie';
    return `<div class="page-head">
      <div>
        <p class="hs-crumb">Entrenamientos › <b>Historial</b></p>
        <h1>Historial</h1>
        <p class="sub">${view === 'detail' ? '26 nov 2026' : H.period} · ${sub}</p>
      </div>
      <div class="page-actions"><span class="hs-kicker">${role === 'trainer' ? 'Runners Mendoza' : 'Atletas del Río'}</span></div>
    </div>`;
  }

  function field(label, value, ic) {
    return `<label class="hs-field"><span class="k">${label}</span><span class="box"><span class="val">${value}</span>${icon(ic || 'chevron-down', 'icon-sm')}</span></label>`;
  }

  function panel(role, compare) {
    const f = role === 'trainer' ? H.filters.trainer : H.filters.runner;
    const fields = compare
      ? [field('Desde', H.comparison.filters.from, 'calendar'), field('Hasta', H.comparison.filters.to, 'calendar'), field('Tipo', H.comparison.filters.kind), field('Equipo', H.comparison.filters.team)]
      : role === 'trainer'
        ? [field('Equipo', f.team), field('Grupo', f.group), field('Desde', f.from, 'calendar'), field('Hasta', f.to, 'calendar'), field('Ejercicio', f.exercise), field('Corredor', f.athlete)]
        : [field('Equipo', f.team), field('Desde', f.from, 'calendar'), field('Hasta', f.to, 'calendar'), field('Ejercicio', f.exercise)];
    const layout = compare || role === 'runner' ? 'hs-filters hs-filters-4' : 'hs-filters';
    return `<div class="hs-panel">
      <div class="hs-panel-head">
        <span class="hs-panel-title">${icon('filter', 'icon-sm')} Filtros <span class="hs-badge-count">${compare ? 1 : f.active}</span></span>
        <button class="hs-clear" data-noop>${icon('close', 'icon-sm')} Limpiar</button>
        <button class="hs-panel-toggle" data-noop aria-label="Contraer filtros">${icon('chevron-down')}</button>
      </div>
      <div class="${layout}">${fields.join('')}</div>
      ${compare ? '' : `<button class="hs-order" data-noop>${icon('sort', 'icon-sm')} ${f.order}</button>`}
    </div>`;
  }

  function metrics(role) {
    const t = H.trainer.summary;
    const r = H.runner.summary;
    const noReg = H.trainer.rows.filter((x) => x.done === 0);
    const items = role === 'trainer'
      ? [[`${t.seriesDone}/${t.seriesTotal}`, 'Series completadas', `${t.sessions} sesiones · ${t.athletes} corredores`], [`${t.presencial} de ${t.sessions}`, 'Presenciales', 'El resto, asíncronas'], [`${noReg.length}`, 'Sin registro', noReg.map((x) => x.athlete).join(' · ')]]
      : [[`${r.seriesDone}/${r.seriesTotal}`, 'Series completadas', 'En 8 sesiones'], [r.distance, 'Distancia', r.time], ['2 de 3', 'Sesión de hoy', 'En curso, todavía no cuenta']];
    return `<div class="hs-metrics">
      ${items.map(([v, k, s]) => `<div class="hs-metric"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`).join('')}
    </div>`;
  }

  function meter(row) {
    const tone = H.seriesTone(row);
    const pct = Math.round((row.done / row.total) * 100);
    return `<div class="hs-lane-meter"><div class="hs-meter" data-tone="${tone}"><span style="width:${pct}%"></span></div></div>`;
  }

  function actions() {
    return `<div class="hs-lane-acts">
      <a class="hs-icon-btn" href="${window.PACERON.href('session', 'review')}" aria-label="Ver o editar el registro">${icon('edit')}</a>
      <button class="hs-icon-btn" data-noop aria-label="Más opciones">${icon('more')}</button>
    </div>`;
  }

  function lane(row, role) {
    const name = row.session ?? 'Sesión eliminada';
    const who = role === 'trainer' ? `${row.athlete} · ${row.group}` : row.group;
    const metricsText = [row.mode, row.duration, row.distance].filter(Boolean).join(' · ');
    const pct = Math.round((row.done / row.total) * 100);
    return `<div class="hs-lane">
      <span class="hs-date">${row.date}</span>
      <div class="hs-lane-who"><b class="${row.session ? '' : 'is-missing'}">${name}</b><small>${who}${metricsText ? ` · ${metricsText}` : ''}</small></div>
      ${meter(row)}
      <div class="hs-lane-stat"${H.seriesTone(row) === 'none' ? ' data-none="true"' : ''}><b>${row.done}/${row.total}</b><small>${pct}% series</small></div>
      ${actions()}
    </div>`;
  }

  function aside(role) {
    if (role === 'trainer') {
      const partial = H.trainer.rows.filter((r) => r.done > 0 && r.done < r.total).slice(0, 3);
      const missing = H.trainer.rows.filter((r) => r.done === 0);
      return `<aside class="hs-side">
        <div class="card">
          <div class="section-head"><h2 class="card-title">Sesiones a medias</h2><span class="hs-kicker">3 en esta página</span></div>
          ${partial.map((r) => `<div class="hs-side-stat"><span class="k">${r.session} · ${r.athlete}</span><span class="v">${r.done}/${r.total}</span></div>`).join('')}
          <p class="hs-scope" style="margin-top:12px">3 de las 8 sesiones de esta página quedaron incompletas.</p>
        </div>
        <div class="card">
          <div class="section-head"><h2 class="card-title">Sin registro</h2><span class="hs-kicker">${missing.length} en esta página</span></div>
          ${missing.map((r) => `<div class="hs-side-stat"><span class="k">${r.session} · ${r.athlete}</span><span class="v">${r.done}/${r.total}</span></div>`).join('')}
          <p class="hs-scope" style="margin-top:12px">Ninguna serie cargada: se completa desde el registro de cada sesión.</p>
        </div>
      </aside>`;
    }
    return `<aside class="card">
      <div class="section-head"><h2 class="card-title">Tu período</h2><span class="hs-kicker">8 sesiones</span></div>
      <div class="hs-side-stat"><span class="k">Sesiones completas</span><span class="v">3</span></div>
      <div class="hs-side-stat"><span class="k">Series salteadas</span><span class="v">3</span></div>
      <div class="hs-side-stat"><span class="k">Sin registro</span><span class="v">1 sesión</span></div>
      <p class="hs-scope" style="margin-top:12px">La de hoy va 2 de 3 series: se termina de registrar desde la fila.</p>
    </aside>`;
  }

  function selection() {
    return `<div class="hs-selection">
      <span class="count">2 seleccionadas <small>⋯ → Seleccionar</small></span>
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

  function compareCta() {
    return `<div class="hs-compare-cta">
      <a class="btn btn-primary" href="${href('comparison')}">${icon('scale', 'icon-sm')} Comparar entrenamientos</a>
      <span class="note">El promedio de la comparación excluye la sesión de hoy sin terminar.</span>
    </div>`;
  }

  function states(role) {
    return `<div class="hs-states">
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
      ${metrics(role)}
      ${panel(role, false)}
      ${role === 'runner' ? compareCta() : ''}
      <div class="hs-split">
        <div class="card">
          <div class="section-head"><h2 class="card-title">Sesiones</h2><span class="hs-kicker">${data.shown} de ${data.total} · ${H.period}</span></div>
          <div style="margin-top:10px">${data.rows.map((r) => lane(r, role)).join('')}</div>
          <div class="hs-loadmore">
            <span class="count">Mostrando ${data.shown} de ${data.total} sesiones</span>
            <button class="btn btn-ghost btn-sm" data-noop>${icon('refresh', 'icon-sm')} Cargar más</button>
          </div>
        </div>
        ${aside(role)}
      </div>
      <div class="hs-demo-grid">${selection()}${menuDemo(role)}</div>
      ${states(role)}
    </section>`;
  }

  function comparison() {
    const C = H.comparison;
    const lanes = C.sessions.map((s) => {
      const measure = s.duration && s.duration !== '—'
        ? `<span class="hs-lane-measure">Duración ${s.duration}${s.distance && s.distance !== '—' ? ` · Distancia ${s.distance}` : ''}</span>`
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
      <p class="hs-intro">${C.intro}</p>
      ${panel('runner', true)}
      <div class="hs-hero hs-hero-band">
        <div class="big">${C.summary.avg}<small>de lo planificado</small></div>
        <p>${C.summary.avgBasis} · ${C.summary.planned} planificadas, ${C.summary.withActivity} con actividad. La de hoy se lista con la barra en gris.</p>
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
      <div class="hs-split">
        <div class="card">
          <div class="section-head"><h2 class="card-title">Sesiones comparadas</h2><span class="hs-kicker">5 en el rango</span></div>
          <div style="margin-top:4px">${lanes}</div>
        </div>
        <aside class="card">
          <div class="section-head"><h2 class="card-title">Tu período</h2></div>
          <div class="hs-side-stat"><span class="k">Mejor sesión</span><span class="v">100 %</span></div>
          <div class="hs-side-stat"><span class="k">Sesiones en el promedio</span><span class="v">${C.summary.averaged} de ${C.summary.planned}</span></div>
          <div class="hs-side-stat"><span class="k">Serie extra</span><span class="v">1</span></div>
          <p class="hs-scope" style="margin-top:12px">La extra suma 400 m y 1:34 al volumen, no al porcentaje.</p>
        </aside>
      </div>
      <div class="hs-states">
        <span><b>Cargando</b> ${C.states.loading}</span>
        <span><b>Sin resultados</b> «${C.states.empty}»</span>
        <span><b>Error</b> «${C.states.error}» · ${C.states.retry}</span>
        <span><b>Hoy sin terminar</b> ${C.states.pending}</span>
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
    return `<section class="stack">
      <div class="hs-bar">
        <a class="hs-backlink" href="${href('comparison')}">${icon('chevron-left', 'icon-sm')} Volver a la comparación</a>
        <div class="hs-chart-tools">
          <button class="btn btn-ghost btn-sm" data-noop>${icon('download', 'icon-sm')} <span>CSV</span></button>
          <button class="btn btn-ghost btn-sm" data-noop>${icon('file', 'icon-sm')} <span>PDF</span></button>
        </div>
      </div>
      <div class="hs-hero">
        <div class="big">${D.pct} %<small>de lo planificado</small></div>
        <p>${D.date} · ${D.schedule} · ${D.status} — <b>${D.name}</b></p>
        <p class="hs-scope">${D.meta}</p>
      </div>
      <div class="hs-facts-band">
        <div><div class="k">Duración</div><div class="v">${D.duration}</div><div class="s">planificada vs real</div></div>
        <div><div class="k">Distancia</div><div class="v">${D.distance}</div><div class="s">planificada vs real</div></div>
        <div><div class="k">Series</div><div class="v">${D.setsValue}</div><div class="s">${D.setsDetail}</div></div>
      </div>
      <p class="hs-extra-note">${icon('activity', 'icon-sm')} ${D.extra}</p>
      ${D.exercises.map((ex) => `<div class="card hs-exercise">
        <div class="hs-ex-head">
          <div class="hs-ex-title">
            <div class="hs-ex-role">${ex.role}</div>
            <div class="hs-ex-name">${ex.name}</div>
            <p class="hs-ex-plan">Plan: <b>${ex.plan}</b>${ex.extras ? ` · ${ex.extras}` : ''}</p>
          </div>
          ${badge(ex.pct)}
        </div>
        <div class="hs-meter" data-tone="${toneOf(ex.pct)}" style="margin:8px 0 2px"><span style="width:${ex.pct}%"></span></div>
        ${ex.sets.map((s) => setRow(s, ex.single)).join('')}
      </div>`).join('')}
      <div class="hs-states">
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
        ${head(view, role)}
        ${bar(view, role)}
        ${view === 'detail' ? detail() : view === 'comparison' ? comparison() : list(role)}
      </section>`;
    },
  });
})();
