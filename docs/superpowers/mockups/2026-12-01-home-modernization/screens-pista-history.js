// Historial — dirección Pista: carriles por fecha y el período como banda de
// hechos. La comparación suma el promedio del rango y el detalle por serie,
// con la misma densidad operativa del resto de la dirección.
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
      <span class="hs-note">${view === 'list' ? `${role === 'trainer' ? 'todos los grupos' : 'Atletas del Río'} · ${(role === 'trainer' ? H.trainer : H.runner).shown} de ${(role === 'trainer' ? H.trainer : H.runner).total} sesiones` : 'Planificado vs realizado'}</span>
    </div>`;
  }

  function head(view, role) {
    const sub = view === 'list'
      ? 'Lo que pasó, sesión por sesión'
      : view === 'comparison'
        ? 'El rango contra el plan, serie por serie'
        : 'La sesión contra su plan, ejercicio por ejercicio';
    return `<div class="page-head">
      <div>
        <p class="hs-crumb">Entrenamientos › <b>Historial</b></p>
        <h1>Historial</h1>
        <p class="sub">${sub} · ${role === 'trainer' ? 'Runners Mendoza' : 'Atletas del Río'}</p>
      </div>
      <div class="page-actions"><span class="hs-kicker">${view === 'detail' ? '26 nov 2026' : H.period}</span></div>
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

  function facts(role) {
    const f = role === 'trainer'
      ? [[H.trainer.summary.sessions, 'Sesiones registradas', 'En el período filtrado'], [`${H.trainer.summary.seriesDone}/${H.trainer.summary.seriesTotal}`, 'Series completadas', `${H.trainer.summary.athletes} corredores`], [`${H.trainer.summary.presencial} / ${H.trainer.summary.async}`, 'Presencial / asíncrona', 'Cómo se registró']]
      : [[H.runner.summary.sessions, 'Sesiones registradas', 'En el período filtrado'], [H.runner.summary.distance, 'Distancia', H.runner.summary.time], [`${H.runner.summary.seriesDone}/${H.runner.summary.seriesTotal}`, 'Series completadas', 'Agrupadas por sesión']];
    return `<div class="hs-facts-band">${f.map(([v, k, s]) => `<div><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`).join('')}</div>`;
  }

  function series(row) {
    const tone = H.seriesTone(row);
    const ic = tone === 'all' ? 'check-circle' : tone === 'partial' ? 'circle-half' : 'skip';
    return `<span class="hs-series" data-tone="${tone}">${icon(ic, 'icon-sm')} ${row.done}/${row.total}</span>`;
  }

  function actions() {
    return `<div class="hs-lane-acts">
      <a class="hs-icon-btn" href="${window.PACERON.href('session', 'review')}" aria-label="Ver o editar el registro">${icon('edit')}</a>
      <button class="hs-icon-btn" data-noop aria-label="Más opciones">${icon('more')}</button>
    </div>`;
  }

  function lane(row, role) {
    const name = row.session ?? 'Sesión eliminada';
    const who = role === 'trainer' ? `${row.athlete} · ${row.group} · ${row.mode}` : `${row.team} · ${row.group} · ${row.mode}`;
    const metrics = [row.duration, row.distance].filter(Boolean).join(' · ');
    return `<div class="hs-lane">
      <span class="hs-date">${row.date}</span>
      <div class="hs-lane-who"><b class="${row.session ? '' : 'is-missing'}">${name}</b><small>${who}${metrics ? ` · ${metrics}` : ''}</small></div>
      <div class="hs-lane-stat"${H.seriesTone(row) === 'none' ? ' data-none="true"' : ''}>${series(row)}<small>series</small></div>
      ${actions()}
    </div>`;
  }

  function pulse(role, value, label, rows) {
    return `<div class="card">
      <div class="section-head"><h2 class="card-title">Pulso del período</h2><span class="hs-kicker">${role === 'trainer' ? 'equipo' : 'vos'}</span></div>
      <div class="progress-ring" style="width:150px;height:150px;margin:6px auto 12px">
        ${window.PACERON.ring(value, 150, 11)}
        <div class="center"><b>${value}%</b><small>${label}</small></div>
      </div>
      ${rows.map(([k, v]) => `<div class="hs-side-stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('')}
    </div>`;
  }

  function aside(role) {
    const s = role === 'trainer' ? H.trainer.summary : H.runner.summary;
    const value = Math.round((s.seriesDone / s.seriesTotal) * 100);
    const noReg = (role === 'trainer' ? H.trainer : H.runner).rows.filter((r) => r.done === 0).length;
    const pulseRows = role === 'trainer'
      ? [['Corredores', s.athletes], ['Sin registro', `${noReg} sesiones`], ['Presenciales', `${s.presencial} de ${s.sessions}`]]
      : [['Distancia', s.distance], ['Tiempo', s.time], ['Sin registro', `${noReg} ${noReg === 1 ? 'sesión' : 'sesiones'}`]];
    const analysis = role === 'trainer'
      ? `<div class="card">
          <div class="section-head"><h2 class="card-title">Análisis</h2></div>
          <p class="hs-scope">El historial es la evidencia; el cumplimiento por corredor vive en Rendimiento, no en esta lista.</p>
          <a class="btn btn-primary btn-sm" href="${window.PACERON.href('performance')}" style="margin-top:10px">${icon('chart', 'icon-sm')} Abrir rendimiento</a>
        </div>`
      : `<div class="card">
          <div class="section-head"><h2 class="card-title">Comparar</h2></div>
          <p class="hs-scope">Cruza cada serie con lo planificado y mirá qué sesiones se cayeron antes de ajustar la semana.</p>
          <a class="btn btn-primary btn-sm" href="${href('comparison')}" style="margin-top:10px">${icon('scale', 'icon-sm')} Ver comparación</a>
        </div>`;
    return `<aside class="hs-side">
      ${pulse(role, value, 'series', pulseRows)}
      ${analysis}
    </aside>`;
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

  function selection() {
    return `<div class="hs-selection">
      <span class="count">2 seleccionadas <small>⋯ → Seleccionar</small></span>
      <div class="acts">
        <button class="hs-icon-btn is-danger" data-noop aria-label="Eliminar seleccionadas">${icon('trash')}</button>
        <button class="hs-icon-btn" data-noop aria-label="Salir de la selección">${icon('close')}</button>
      </div>
    </div>`;
  }

  function compareCta() {
    return `<div class="hs-compare-cta">
      <a class="btn btn-primary" href="${href('comparison')}">${icon('scale', 'icon-sm')} Comparar entrenamientos</a>
      <span class="note">Mismo rango que el historial: 02 nov – 01 dic 2026.</span>
    </div>`;
  }

  function listStates(role) {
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
      ${facts(role)}
      ${panel(role, false)}
      ${role === 'runner' ? compareCta() : ''}
      <div class="hs-split">
        <div class="card">
          <div class="section-head"><h2 class="card-title">Sesiones del período</h2><span class="hs-kicker">${data.shown} de ${data.total}</span></div>
          <div style="margin-top:10px">${data.rows.map((r) => lane(r, role)).join('')}</div>
          <div class="hs-loadmore">
            <span class="count">Mostrando ${data.shown} de ${data.total} sesiones</span>
            <button class="btn btn-ghost btn-sm" data-noop>${icon('refresh', 'icon-sm')} Cargar más</button>
          </div>
        </div>
        ${aside(role)}
      </div>
      <div class="hs-demo-grid">${selection()}${menuDemo(role)}</div>
      ${listStates(role)}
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
      <div class="hs-lane-who"><b>${s.name}</b><small>${s.sets}${s.pending ? ' · todavía no cuenta en el promedio' : ''}</small>${measure}</div>
      <div class="hs-lane-stat">${badge(s.pct, s.tone)}<small>${s.status}</small></div>
      <div class="hs-lane-acts">${icon('chevron')}</div>
    </a>`;
    }).join('');
    return `<section class="stack">
      <p class="hs-intro">${C.intro}</p>
      ${panel('runner', true)}
      <div class="hs-facts-band">
        <div><div class="k">Cumplimiento promedio</div><div class="v">${C.summary.avg}</div><div class="s">${C.summary.avgBasis}</div></div>
        <div><div class="k">Sesiones planificadas</div><div class="v">${C.summary.planned}</div><div class="s">En el rango filtrado</div></div>
        <div><div class="k">Con actividad</div><div class="v">${C.summary.withActivity}</div><div class="s">La de hoy queda afuera del promedio</div></div>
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
      <div class="card">
        <div class="section-head"><h2 class="card-title">Sesiones comparadas</h2><span class="hs-kicker">5 en el rango</span></div>
        <p class="hs-scope" style="margin-bottom:6px">Tocá una sesión para abrir el detalle por ejercicio y serie.</p>
        <div style="margin-top:4px">${lanes}</div>
      </div>
      <div class="hs-states">
        <span><b>Cargando</b> ${C.states.loading}</span>
        <span><b>Sin resultados</b> «${C.states.empty}»</span>
        <span><b>Error</b> «${C.states.error}» · ${C.states.retry}</span>
        <span><b>Hoy sin terminar</b> ${C.states.pending}</span>
        <span><b>Rango</b> dos fechas, ordenadas, máximo 366 días y sin pasar de hoy.</span>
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
      <div class="hs-summary-band">
        <div class="hs-summary-main">
          <div class="hs-kicker">${D.date} · ${D.schedule} · ${D.status}</div>
          <h2>${D.name}</h2>
          <p>${D.meta}</p>
        </div>
        <div class="hs-summary-pct">${badge(D.pct, null, true)}<small>cumplimiento</small></div>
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

  S.pista = Object.assign(S.pista || {}, {
    history(ctx) {
      const role = ctx.role;
      const view = role === 'runner' ? (ctx.view || 'list') : 'list';
      return `<section class="page hs hs-pista">
        ${head(view, role)}
        ${bar(view, role)}
        ${view === 'detail' ? detail() : view === 'comparison' ? comparison() : list(role)}
      </section>`;
    },
  });
})();
