// Rendimiento — dirección Base: el dashboard real, sin decoración extra.
// Pestañas Métricas / Gráficos / Comparación, panel de Filtros y Calidad
// minimizado, seis KPIs, perfil de cinco ejes y la grilla de gráficos.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const P = window.PERF;
  const href = (v) => window.PACERON.href('performance', v);
  const teamHref = (v) => window.PACERON.href('team', v);

  const VIEWS = [
    { id: 'metrics', label: 'Métricas' },
    { id: 'charts', label: 'Gráficos' },
    { id: 'comparison', label: 'Comparación' },
  ];

  const hint = (text) => `<i class="pf-hint" title="${text}" aria-label="${text}">i</i>`;

  function complianceRate(d) {
    const targeted = window.PACERON.BANDS.reduce((total, band) => total + d.bands[band.id], 0);
    return { rate: (d.bands.met / targeted) * 100, targeted };
  }

  function head(ctx, view, role) {
    const d = P[role];
    return `<div class="page-head">
      <div>
        <p class="pf-crumb">Equipos › ${ctx.d.team.name} › <b>Rendimiento</b></p>
        <h1>Rendimiento</h1>
        <p class="sub">${ctx.d.team.name} · ${P.period} · ${d.scope}</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-ghost btn-sm" data-noop>${icon('download', 'icon-sm')} CSV</button>
        <button class="btn btn-ghost btn-sm" data-noop>${icon('file', 'icon-sm')} PDF</button>
      </div>
    </div>`;
  }

  function tabs(view, role) {
    const seg = VIEWS.map((v) => `<a href="${href(v.id)}" ${v.id === view ? 'aria-current="true"' : ''}>${v.label}</a>`).join('');
    const note = role === 'trainer'
      ? 'Scope del equipo · el ranking está en Equipo › Leaderboard'
      : 'Tus series · el scope ya viene recortado';
    return `<div class="pf-tabs">
      <div class="cal-seg" role="group" aria-label="Vista">${seg}</div>
      <span class="pf-scope-note">${icon('filter-variant', 'icon-sm')} ${note}</span>
    </div>`;
  }

  function field(label, value, { empty = false, ic = 'chevron-down' } = {}) {
    return `<label class="pf-field${empty ? ' is-empty' : ''}"><span class="k">${label}</span><span class="box">${value}${icon(ic, 'icon-sm')}</span></label>`;
  }

  function rangeField(label, from, to, unit) {
    const cell = (sub, value) => `<span class="pf-mini"><span class="kl">${sub}</span><span class="kv">${value}<small>${unit}</small></span></span>`;
    return `<div class="pf-field"><span class="k">${label}</span><div class="pf-range">${cell('Desde', from)}${cell('Hasta', to)}</div></div>`;
  }

  function filters(role) {
    const a = P.applied;
    return `<div class="pf-filters">
        ${field('Grupo', a.group)}
        ${role === 'trainer' ? field('Corredor', a.athlete) : ''}
        ${field('Tipo de ejercicio', a.kind)}
        ${field('Ejercicio', a.exercise)}
      </div>
      <div class="pf-filters is-pairs" style="margin-top:10px">
        ${rangeField('Distancia', a.distanceFrom, a.distanceTo, 'km')}
        ${rangeField('Tiempo', '—', '—', 'min')}
        ${rangeField('Fecha', a.from, a.to, '')}
      </div>
      <div class="pf-actions">
        <button class="btn btn-ghost" data-noop>${icon('broom', 'icon-sm')} Limpiar</button>
        <button class="btn btn-primary" data-noop>${icon('filter', 'icon-sm')} Filtrar</button>
      </div>
      <p class="pf-util-hint">${icon('info', 'icon-sm')} El formulario es un borrador: nada se consulta hasta presionar <b>Filtrar</b>. Un rango invertido deja el error en el campo y deshabilita el botón. El equipo lo fija la ruta, por eso no hay select de equipo.</p>`;
  }

  function utilPanel(role, { collapsed = false } = {}) {
    const a = P.applied;
    if (collapsed) {
      return `<div class="pf-util is-collapsed">
        <div class="pf-util-head">
          <div class="pf-util-tabs">
            <button class="pf-utab" aria-current="true">${icon('filter-variant', 'icon-sm')} Filtros · <b>${a.count}</b></button>
            <button class="pf-utab">${icon('alert', 'icon-sm')} Calidad · <b>5 avisos</b></button>
          </div>
          <div class="pf-util-acts"><button class="pf-util-toggle" data-noop aria-label="Maximizar filtros y calidad">${icon('chevron-down')}</button></div>
        </div>
        <p class="pf-util-meta">${a.scope}</p>
      </div>`;
    }
    return `<div class="pf-util">
      <div class="pf-util-head">
        <div class="pf-util-tabs">
          <button class="pf-utab" aria-current="true">${icon('filter-variant', 'icon-sm')} Filtros · <b>${a.count}</b></button>
          <button class="pf-utab">${icon('alert', 'icon-sm')} Calidad · <b>5 avisos</b></button>
        </div>
        <div class="pf-util-acts"><button class="pf-util-toggle" data-noop aria-label="Minimizar filtros y calidad">${icon('chevron-up')}</button></div>
      </div>
      <p class="pf-util-meta">${a.scope}</p>
      <div class="pf-util-body">${filters(role)}</div>
    </div>`;
  }

  function qualityPanel() {
    const q = P.trainer.quality;
    return `<div class="pf-util">
      <div class="pf-util-head">
        <div class="pf-util-tabs">
          <button class="pf-utab">${icon('filter-variant', 'icon-sm')} Filtros · <b>${P.applied.count}</b></button>
          <button class="pf-utab" aria-current="true">${icon('alert', 'icon-sm')} Calidad · <b>5 avisos</b></button>
        </div>
        <div class="pf-util-acts"><button class="pf-util-toggle" data-noop aria-label="Minimizar filtros y calidad">${icon('chevron-up')}</button></div>
      </div>
      <div class="pf-util-body">
        <div class="pf-callout">
          <p class="pf-callout-row">${icon('alert', 'icon-sm')}<span><b>Series no calculables: ${q.invalid}</b> Les falta un dato obligatorio del tipo y quedan fuera de los promedios.</span></p>
          <p class="pf-callout-row">${icon('alert', 'icon-sm')}<span><b>Con tiempo degradado: ${q.degraded}</b> Se evaluaron con el tiempo total en vez del activo.</span></p>
          <p class="pf-callout-row">${icon('alert', 'icon-sm')}<span><b>Sesiones sin cerrar: ${q.open}</b> Sus series todavía no entran en los KPIs.</span></p>
          <p class="pf-callout-row is-quiet">${icon('info', 'icon-sm')}<span>${q.legacy} series sin registro en la sesión del corredor: se incluyen igual en los indicadores.</span></p>
        </div>
      </div>
    </div>`;
  }

  function kpis(d) {
    return `<div class="pf-kpis">${d.kpis.map((k) => `<div class="pf-kpi">
      <div class="k">${k.label}</div>
      <div class="v">${k.value}${k.unit ? `<small>${k.unit}</small>` : ''}</div>
      <div class="s">${k.note}</div>
    </div>`).join('')}</div>
    <p class="pf-meta" style="margin-top:8px">${d.meta}</p>`;
  }

  function profile(d, role) {
    return `<div class="card pf-profile">
      <div class="pf-chart-head">
        <div class="pf-chart-heading">${icon('chart', 'icon-sm')}<span class="pf-chart-title">${role === 'trainer' ? 'Perfil del equipo en cinco ejes' : 'Tu perfil en cinco ejes'}</span>${hint('El área es el equilibrio; los valores de cada eje están en las barras, cada uno con su propia escala 0-100.')}</div>
      </div>
      <div class="pf-chart-sub">El radar resume la forma; las barras dicen cuánto vale cada eje.</div>
      <div class="pf-profile-top">
        ${window.PACERON.radarSVG(d.radar)}
        ${window.PACERON.axisBars(d.radar)}
      </div>
    </div>`;
  }

  function chartCard({ title, ic, sub, body, acts = '', wide = false }) {
    return `<div class="pf-chart${wide ? ' is-wide' : ''}">
      <div class="pf-chart-head">
        <div class="pf-chart-heading">${icon(ic, 'icon-sm')}<span class="pf-chart-title">${title}</span></div>
        <div class="pf-chart-acts">${acts}</div>
      </div>
      ${sub ? `<p class="pf-chart-sub">${sub}</p>` : ''}
      <div class="pf-chart-body">${body}</div>
    </div>`;
  }

  const collapseBtn = (title) => `<button class="pf-icon-btn" data-noop aria-label="Minimizar ${title}">${icon('chevron-up')}</button>`;

  function evolutionCard(d, wide) {
    const buckets = d.buckets;
    const speed = buckets.map((b) => b.achieved);
    const target = buckets.map((b) => b.target);
    const all = speed.concat(target);
    const scale = `${window.PACERON.decimals(Math.min(...all))} a ${window.PACERON.decimals(Math.max(...all))} km/h`;
    return chartCard({
      title: 'Evolución del ritmo',
      ic: 'activity',
      wide,
      acts: `<button class="btn btn-ghost" data-noop>${P.granularity} ${icon('chevron-down', 'icon-sm')}</button>${collapseBtn('Evolución del ritmo')}`,
      sub: `Línea continua: ritmo logrado. Línea punteada: velocidad esperada del objetivo vigente. Escala ${scale}.`,
      body: `${window.PACERON.lineSVG({ primary: speed, secondary: target })}
        <div class="pf-axis-row"><span>15/11</span><span>29/11</span><span>13/12</span></div>
        <div class="pf-legend-inline"><span><i class="is-a"></i>Ritmo logrado</span><span><i class="is-b"></i>Velocidad esperada</span></div>`,
    });
  }

  function complianceCard(d) {
    const { rate } = complianceRate(d);
    return chartCard({
      title: 'Cumplimiento del objetivo',
      ic: 'check-circle',
      acts: collapseBtn('Cumplimiento del objetivo'),
      sub: `Tolerancia aplicada ${P.tolerance} · escala fija 0-100 %`,
      body: `${window.PACERON.bullet(rate)}
        <p class="pf-chart-foot">Muescas en 80 % (falta) y 95 % (cerca). La barra no se estira más allá del objetivo.</p>`,
    });
  }

  function periodsCard(d, wide) {
    const { rate, targeted } = complianceRate(d);
    return chartCard({
      title: 'Cumplimiento por período',
      ic: 'chart',
      wide,
      acts: collapseBtn('Cumplimiento por período'),
      sub: 'Eje vertical fijo 0-100 % · las bandas llegan calculadas por la API',
      body: `<div class="pf-bands-row">
        <div>${window.PACERON.complianceAreaSVG(d.buckets)}
          <div class="pf-axis-row">${d.buckets.map((b) => `<span>${b.label}</span>`).join('')}</div>
        </div>
        <div>
          <div class="pf-donut-wrap">${window.PACERON.donutSVG(d.bands)}<div class="center"><b>${window.PACERON.decimals(rate)} %</b><small>${d.bands.met} de ${targeted}</small></div></div>
          <div class="pf-legend">${window.PACERON.BANDS.map((band) => `<div class="pf-legend-row"><i data-band="${band.id}"></i>${band.label}<b>${d.bands[band.id]}</b></div>`).join('')}</div>
        </div>
      </div>`,
    });
  }

  function boxCard(d) {
    const stats = window.PACERON.boxStats(d.series.map((row) => row.speed));
    return chartCard({
      title: 'Distribución del ritmo por serie',
      ic: 'chart',
      acts: collapseBtn('Distribución del ritmo por serie'),
      sub: `${d.series.length} series medidas · misma distribución que alimenta la variación`,
      body: `${window.PACERON.boxSVG(d.series.map((row) => row.speed))}
        <div class="pf-axis-row"><span>mín ${window.PACERON.decimals(stats.min)}</span><span>mediana ${window.PACERON.decimals(stats.median)}</span><span>máx ${window.PACERON.decimals(stats.max)} km/h</span></div>`,
    });
  }

  function charts(d) {
    const box = window.PACERON.boxStats(d.series.map((row) => row.speed));
    return `<div class="pf-grid-head">
        <span class="pf-grid-title">${icon('chart', 'icon-sm')} Gráficos</span>
        <div class="pf-grid-acts">
          <button data-noop>${icon('plus', 'icon-sm')} Maximizar todos</button>
          <button data-noop>${icon('close', 'icon-sm')} Minimizar todos</button>
        </div>
      </div>
      <div class="pf-grid">
        ${complianceCard(d)}
        ${evolutionCard(d)}
        ${periodsCard(d, true)}
        <div class="pf-chart">
          <div class="pf-chart-head">
            <div class="pf-chart-heading">${icon('chart', 'icon-sm')}<span class="pf-chart-title">Distribución del ritmo por serie</span></div>
            <div class="pf-chart-acts"><button class="pf-icon-btn" data-noop aria-label="Maximizar Distribución del ritmo por serie">${icon('plus')}</button></div>
          </div>
          <p class="pf-chart-sub">Minimizada: queda el dato que resume el gráfico</p>
          <div class="pf-chart-body"><p class="pf-chart-preview">${d.series.length} series medidas · caja <b>${window.PACERON.decimals(box.q1)} a ${window.PACERON.decimals(box.q3)} km/h</b> · mediana <b>${window.PACERON.decimals(box.median)}</b></p></div>
        </div>
      </div>
      <p class="pf-footnote">Cada tarjeta se maximiza por separado; «Maximizar/Minimizar todos» opera sobre el conjunto. La pestaña Gráficos es lazy: su esqueleto y su error son propios.</p>`;
  }

  function periodCard(d) {
    if (!d.comparison) return '';
    const c = d.comparison;
    return `<div class="pf-util">
      <div class="pf-util-head">
        <div class="pf-chart-heading">${icon('switch', 'icon-sm')}<span class="pf-chart-title">Frente al período anterior</span>${hint('El período elegido contra el anterior de la misma duración. Cumplimiento va en puntos porcentuales; en Mejor tiempo el signo ya viene invertido.')}</div>
        <span class="pill pill-accent">${icon('check', 'icon-sm')} ${c.verdict}</span>
      </div>
      <p class="pf-util-meta">${c.range}</p>
      <div class="pf-util-body">
        ${c.rows.map((row) => `<div class="pf-ab-row"><span>${row.label} <small class="muted">· antes ${row.previous}</small></span><b>${row.value}</b></div>`).join('')}
        <p class="pf-chart-foot">${c.current}</p>
      </div>
    </div>`;
  }

  function abSide(side, data, isTrainer) {
    const rows = [
      ['Mejor serie', data.best],
      ['Peor serie', data.worst],
      ['Velocidad media', data.speed],
      ['Distancia total', data.distance],
      ['RPE medio', data.rpe],
    ];
    return `<div class="pf-ab-side" data-side="${side}">
      <div class="pf-ab-head"><span class="pf-ab-mark">${side.toUpperCase()}</span><span class="pf-ab-title">Sesión ${side.toUpperCase()}</span></div>
      <p class="pf-ab-context">${[data.group, isTrainer ? data.athlete : null, data.date, data.exercise].filter(Boolean).join(' · ')}</p>
      <div class="pf-filters" style="grid-template-columns:repeat(1,minmax(0,1fr));margin-top:10px">
        ${field('Sesión', data.date, { ic: 'chevron-down' })}
      </div>
      <div class="pf-ab-counts">
        <span class="pf-chip">Registradas<b>${data.registered}</b></span>
        <span class="pf-chip">Válidas<b>${data.valid}</b></span>
      </div>
      <div class="pf-ab-rows">${rows.map(([label, value]) => `<div class="pf-ab-row"><span>${label}</span><b>${value}</b></div>`).join('')}</div>
    </div>`;
  }

  function ab(d, role) {
    const isTrainer = role === 'trainer';
    return `<div class="pf-util">
      <div class="pf-util-head">
        <div class="pf-chart-heading">${icon('switch', 'icon-sm')}<span class="pf-chart-title">Comparación de sesiones A/B</span>${hint('Compara dos sesiones del mismo ejercicio, serie por serie. Las fechas son propias del comparador: no siguen los filtros del dashboard.')}</div>
        <span class="pf-scope-note">${icon('info', 'icon-sm')} Rango independiente</span>
      </div>
      <div class="pf-util-body">
        <div class="pf-filters is-pairs">
          ${field('Desde', '14/11/2026', { ic: 'calendar' })}
          ${field('Hasta', '13/12/2026', { ic: 'calendar' })}
          ${isTrainer ? field('Corredor de A y B', 'Lucía Fernández') : field('Ejercicio', 'Rodaje suave 8K')}
        </div>
        <div class="pf-actions" style="margin-top:12px">
          <button class="btn btn-primary" data-noop>${icon('switch', 'icon-sm')} Comparar sesiones</button>
        </div>
        <p class="pf-chart-sub" style="margin-top:10px">Resultado de la última comparación</p>
        <div class="pf-ab" style="margin-top:12px">
          ${abSide('a', d.ab.a, isTrainer)}
          <div class="pf-ab-delta">
            <span class="k">Velocidad · B − A</span>
            <b class="up">${d.ab.delta.speed}</b>
            <small>${d.ab.delta.pct}</small>
          </div>
          ${abSide('b', d.ab.b, isTrainer)}
        </div>
        <div class="pf-chart-body">
          ${window.PACERON.compareSVG(d.ab.a.sets, d.ab.b.sets)}
          <div class="pf-axis-row"><span>Serie 1</span><span>Serie 2</span><span>Serie 3</span><span>Serie 4</span></div>
          <div class="pf-legend-inline"><span><i class="is-a"></i>Sesión A</span><span><i class="is-b"></i>Sesión B</span><span class="muted">Misma escala para las dos</span></div>
        </div>
        <p class="pf-footnote">Sin sesiones en las fechas, el selector avisa y el botón queda deshabilitado; un 403 o 404 de una sesión borrada no ofrece reintentar.</p>
      </div>
    </div>`;
  }

  function states(role, view) {
    const s = P.states;
    if (view === 'comparison') {
      return `<div class="pf-states">
        <span><b>Cargando</b> ${s.loading}</span>
        <span><b>Sin sesiones</b> el selector muestra «Sin sesiones en estas fechas» y el botón queda deshabilitado.</span>
        <span><b>Error</b> ${s.error}</span>
        <span><b>Períodos</b> ${s.role}</span>
      </div>`;
    }
    return `<div class="pf-states">
      <span><b>Cargando</b> ${s.loading}</span>
      <span><b>Primer uso</b> ${role === 'trainer' ? s.onboarding : s.onboardingRunner}</span>
      <span><b>Vacío</b> ${s.empty}</span>
      <span><b>Error</b> ${s.error}</span>
      <span><b>Filtro inválido</b> ${s.invalid}</span>
      <span><b>Aplicando</b> ${s.applying}</span>
      <span><b>Gráficos</b> ${s.charts}</span>
      <span><b>Rangos</b> ${s.range}</span>
      <span><b>Exportar</b> ${s.export}</span>
      <span><b>PDF</b> ${P.pdf.pages.join(' · ')}. ${P.pdf.note}</span>
      <span><b>Roles</b> ${s.role}</span>
      <span><b>Paletas</b> ${s.palettes}</span>
    </div>`;
  }

  function notes() {
    return `<div class="pf-linknote">${icon('trophy', 'icon-sm')} El ranking del equipo no vive acá: se ve en <a href="${teamHref('leaderboard')}">Equipo › Leaderboard</a>. La única copia dentro de Rendimiento es la página del PDF.</div>`;
  }

  S.base = Object.assign(S.base || {}, {
    performance(ctx) {
      const role = ctx.role;
      const view = ctx.view || 'metrics';
      const d = P[role];
      if (view === 'comparison') {
        return `<section class="page pf pf-base">
          ${head(ctx, view, role)}
          ${tabs(view, role)}
          ${periodCard(d)}
          ${ab(d, role)}
          ${states(role, view)}
        </section>`;
      }
      if (view === 'charts') {
        return `<section class="page pf pf-base">
          ${head(ctx, view, role)}
          ${tabs(view, role)}
          ${charts(d)}
          ${notes()}
          ${states(role, view)}
        </section>`;
      }
      return `<section class="page pf pf-base">
        ${head(ctx, view, role)}
        ${tabs(view, role)}
        ${utilPanel(role)}
        <div class="pf-util is-collapsed">
          <div class="pf-util-head">
            <div class="pf-util-tabs">
              <button class="pf-utab" aria-current="true">${icon('filter-variant', 'icon-sm')} Filtros · <b>${P.applied.count}</b></button>
              <button class="pf-utab">${icon('alert', 'icon-sm')} Calidad · <b>5 avisos</b></button>
            </div>
            <div class="pf-util-acts"><button class="pf-util-toggle" data-noop aria-label="Maximizar filtros y calidad">${icon('chevron-down')}</button></div>
          </div>
          <p class="pf-util-meta">${P.applied.scope}</p>
        </div>
        <p class="pf-footnote">El panel arranca minimizado así; el conteo de cada pregunta vive en su pestaña.</p>
        ${kpis(d)}
        ${profile(d, role)}
        ${qualityPanel()}
        ${notes()}
        ${states(role, view)}
      </section>`;
    },
  });
})();
