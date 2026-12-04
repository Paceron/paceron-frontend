// Rendimiento — dirección Pulso: la cifra grande, la línea que manda y el resto
// en tiras. Mismo flujo que el dashboard real: pestañas, panel minimizado,
// seis KPIs y la grilla de gráficos.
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
  const zones = '<div class="pf-bullet-zones"><span><i data-band="missed"></i>0-80 % falta</span><span><i data-band="near"></i>80-95 % cerca</span><span><i data-band="met"></i>95-100 % cumplió</span></div>';

  function rate(d) {
    const targeted = window.PACERON.BANDS.reduce((total, band) => total + d.bands[band.id], 0);
    return { value: (d.bands.met / targeted) * 100, targeted };
  }

  function head(ctx, role) {
    const d = P[role];
    return `<div class="page-head">
      <div>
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
    return `<div class="pf-tabs">
      <div class="cal-seg" role="group" aria-label="Vista">${seg}</div>
      <span class="pf-scope-note">${icon('activity', 'icon-sm')} ${role === 'trainer' ? 'Todo el equipo' : 'Tus series'} · ${P.granularity.toLowerCase()}</span>
    </div>`;
  }

  function hero(d, role) {
    const { value, targeted } = rate(d);
    return `<div class="pf-hero">
      <div>
        <h2>${role === 'trainer' ? 'El equipo viene sosteniendo el plan' : 'Venís sosteniendo el plan'}</h2>
        <p>${d.bands.met} de ${targeted} series con objetivo dentro de la tolerancia · ${d.kpis[0].value} km/h promedio sobre ${d.kpis[1].value} esperados.</p>
      </div>
      <div class="big"><b>${window.PACERON.decimals(value)} %</b><small>cumplimiento</small></div>
    </div>`;
  }

  function kpis(d) {
    return `<div class="pf-kpis">${d.kpis.map((k) => `<div class="pf-kpi">
      <div class="k">${k.label}</div>
      <div class="v">${k.value}${k.unit ? `<small>${k.unit}</small>` : ''}</div>
      <div class="s">${k.note}</div>
    </div>`).join('')}</div>`;
  }

  function field(label, value, { empty = false, ic = 'chevron-down' } = {}) {
    return `<label class="pf-field${empty ? ' is-empty' : ''}"><span class="k">${label}</span><span class="box">${value}${icon(ic, 'icon-sm')}</span></label>`;
  }

  function rangeField(label, from, to, unit) {
    const cell = (sub, value) => `<span class="pf-mini"><span class="kl">${sub}</span><span class="kv">${value}<small>${unit}</small></span></span>`;
    return `<div class="pf-field"><span class="k">${label}</span><div class="pf-range">${cell('Desde', from)}${cell('Hasta', to)}</div></div>`;
  }

  function utilPanel(role) {
    const a = P.applied;
    return `<div class="pf-util">
      <div class="pf-util-head">
        <div class="pf-util-tabs">
          <button class="pf-utab" aria-current="true">${icon('filter', 'icon-sm')} Filtros · <b>${a.count}</b></button>
          <button class="pf-utab">${icon('alert', 'icon-sm')} Calidad · <b>5 avisos</b></button>
        </div>
        <div class="pf-util-acts"><button class="pf-util-toggle" data-noop aria-label="Minimizar filtros y calidad">${icon('chevron-down', 'pf-flip')}</button></div>
      </div>
      <p class="pf-util-meta">${a.scope}</p>
      <div class="pf-util-body">
        <div class="pf-filters">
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
          <button class="btn btn-ghost" data-noop>Limpiar</button>
          <button class="btn btn-primary" data-noop>${icon('filter', 'icon-sm')} Filtrar</button>
        </div>
        <p class="pf-util-hint">${icon('info', 'icon-sm')} Los campos son un borrador: la consulta sale al presionar <b>Filtrar</b>. El equipo lo fija la ruta.</p>
      </div>
    </div>`;
  }

  function evolutionCard(d, { height = 230, title = 'Evolución del ritmo' } = {}) {
    const speed = d.buckets.map((b) => b.achieved);
    const target = d.buckets.map((b) => b.target);
    return `<div class="pf-chart">
      <div class="pf-chart-head">
        <div class="pf-chart-heading">${icon('activity', 'icon-sm')}<span class="pf-chart-title">${title}</span>${hint('Ritmo logrado período a período. Los períodos sin series válidas cortan la línea; la punteada es la velocidad esperada del objetivo.')}</div>
        <div class="pf-chart-acts">
          <button class="btn btn-ghost" data-noop>${P.granularity} ${icon('chevron-down', 'icon-sm')}</button>
          <button class="pf-icon-btn" data-noop aria-label="Minimizar ${title}">${icon('chevron-down', 'pf-flip')}</button>
        </div>
      </div>
      <p class="pf-chart-sub">Ritmo en km/h · continua: logrado. Punteada: esperado ${d.kpis[1].value} km/h.</p>
      <div class="pf-chart-body">
        ${window.PACERON.lineSVG({ primary: speed, secondary: target, height, labels: d.buckets.map((b) => b.label) })}
        <div class="pf-axis-row"><span>15/11</span><span>29/11</span><span>13/12</span></div>
        <div class="pf-legend-inline"><span><i class="is-a"></i>Ritmo logrado</span><span><i class="is-ref"></i>Velocidad esperada</span></div>
      </div>
    </div>`;
  }

  function bandsCard(d) {
    const { value, targeted } = rate(d);
    return `<div class="pf-chart">
      <div class="pf-chart-head">
        <div class="pf-chart-heading">${icon('chart', 'icon-sm')}<span class="pf-chart-title">Reparto del período</span>${hint('Las cuatro bandas llegan calculadas por la API. El centro del anillo es el total; cada fila de la leyenda trae su conteo.')}</div>
      </div>
      <p class="pf-chart-sub">Sobre las ${targeted} series con objetivo</p>
      <div class="pf-chart-body">
        <div class="pf-donut-wrap">${window.PACERON.donutSVG(d.bands)}<div class="center"><b>${window.PACERON.decimals(value)} %</b><small>${d.bands.met} de ${targeted}</small></div></div>
        <div class="pf-legend" style="margin-top:12px">${window.PACERON.BANDS.map((band) => `<div class="pf-legend-row"><i data-band="${band.id}"></i>${band.label}<b>${d.bands[band.id]}</b></div>`).join('')}</div>
      </div>
    </div>`;
  }

  function radarCard(d, role) {
    return `<div class="pf-chart">
      <div class="pf-chart-head">
        <div class="pf-chart-heading">${icon('chart', 'icon-sm')}<span class="pf-chart-title">${role === 'trainer' ? 'Perfil del equipo' : 'Tu perfil'}</span>${hint('Cinco ejes a 0-100, cada uno con su escala. Un eje sin dato queda fuera del polígono.')}</div>
      </div>
      <div class="pf-chart-body">
        ${window.PACERON.radarSVG(d.radar, 230)}
        <p class="pf-radar-scale">Escala 0–100 · anillos en 33, 66 y 100</p>
        <div style="margin-top:8px">${window.PACERON.axisBars(d.radar)}</div>
      </div>
    </div>`;
  }

  function meters(d) {
    return `<div>${d.buckets.map((bucket) => `<div class="pf-meter-row">
      <b>${bucket.label}</b>
      <span class="pf-meter"><span style="width:${bucket.compliance}%"></span></span>
      <span class="num">${bucket.compliance} %<small>${Object.values(bucket.counts).reduce((total, value) => total + value, 0)} series</small></span>
    </div>`).join('')}</div>`;
  }

  function quality() {
    const q = P.trainer.quality;
    return `<div class="pf-util">
      <div class="pf-util-head">
        <div class="pf-util-tabs">
          <button class="pf-utab">${icon('filter', 'icon-sm')} Filtros · <b>${P.applied.count}</b></button>
          <button class="pf-utab" aria-current="true">${icon('alert', 'icon-sm')} Calidad · <b>5 avisos</b></button>
        </div>
        <div class="pf-util-acts"><button class="pf-util-toggle" data-noop aria-label="Minimizar filtros y calidad">${icon('chevron-down', 'pf-flip')}</button></div>
      </div>
      <div class="pf-util-body">
        <div class="pf-callout">
          <p class="pf-callout-row">${icon('alert', 'icon-sm')}<span><b>Series no calculables: ${q.invalid}</b> Les falta un dato obligatorio del tipo.</span></p>
          <p class="pf-callout-row">${icon('alert', 'icon-sm')}<span><b>Con tiempo degradado: ${q.degraded}</b> Se usó el tiempo total en vez del activo.</span></p>
          <p class="pf-callout-row">${icon('alert', 'icon-sm')}<span><b>Sesiones sin cerrar: ${q.open}</b> Sus series no entran en los KPIs.</span></p>
          <p class="pf-callout-row is-quiet">${icon('info', 'icon-sm')}<span>${q.legacy} series sin registro en la sesión: se incluyen igual.</span></p>
        </div>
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

  const collapseBtn = (title) => `<button class="pf-icon-btn" data-noop aria-label="Minimizar ${title}">${icon('chevron-down', 'pf-flip')}</button>`;

  function charts(d) {
    const { value, targeted } = rate(d);
    const stats = window.PACERON.boxStats(d.series.map((row) => row.speed));
    return `${evolutionCard(d, { height: 240, title: 'Evolución del ritmo del período' })}
      <div class="pf-grid-head" style="margin-top:4px">
        <span class="pf-grid-title">${icon('chart', 'icon-sm')} Gráficos</span>
        <div class="pf-grid-acts">
          <button data-noop>${icon('plus', 'icon-sm')} Maximizar todos</button>
          <button data-noop>${icon('chevron-down', 'icon-sm pf-flip')} Minimizar todos</button>
        </div>
      </div>
      <div class="pf-grid">
        ${chartCard({
          title: 'Cumplimiento del objetivo', ic: 'check-circle', acts: collapseBtn('Cumplimiento'),
          sub: `Tolerancia aplicada ${P.tolerance} · escala fija 0-100 %`,
          body: `${window.PACERON.bullet(value)}${zones}`,
        })}
        ${chartCard({
          title: 'Distribución del ritmo por serie', ic: 'chart', acts: collapseBtn('Distribución'),
          sub: `${d.series.length} series medidas`,
          body: `${window.PACERON.boxSVG(d.series.map((row) => row.speed))}
            <div class="pf-axis-row"><span>mín ${window.PACERON.decimals(stats.min)}</span><span>mediana ${window.PACERON.decimals(stats.median)}</span><span>máx ${window.PACERON.decimals(stats.max)} km/h</span></div>`,
        })}
        ${chartCard({
          title: 'Cumplimiento por período', ic: 'chart', wide: true,
          acts: collapseBtn('Cumplimiento por período'),
          sub: `Eje vertical fijo 0-100 % · ${targeted} series con objetivo`,
          body: `<div class="pf-bands-row">
            <div>${window.PACERON.complianceAreaSVG(d.buckets)}
              <div class="pf-axis-row">${d.buckets.map((b) => `<span>${b.label}</span>`).join('')}</div>
            </div>
            <div>
              <div class="pf-donut-wrap">${window.PACERON.donutSVG(d.bands)}<div class="center"><b>${window.PACERON.decimals(value)} %</b><small>${d.bands.met} de ${targeted}</small></div></div>
              <div class="pf-legend">${window.PACERON.BANDS.map((band) => `<div class="pf-legend-row"><i data-band="${band.id}"></i>${band.label}<b>${d.bands[band.id]}</b></div>`).join('')}</div>
            </div>
          </div>`,
        })}
        <div class="pf-chart is-wide is-stowed">
          <div class="pf-chart-head">
            <div class="pf-chart-heading">${icon('calendar', 'icon-sm')}<span class="pf-chart-title">Semanas</span></div>
            <div class="pf-chart-acts"><button class="pf-icon-btn" data-noop aria-label="Maximizar Semanas">${icon('plus')}</button></div>
          </div>
          <p class="pf-chart-sub">Minimizada: el promedio de cada semana</p>
          <div class="pf-chart-body"><p class="pf-chart-preview">5 semanas · mejor <b>22/11</b> con <b>100 %</b> · peor <b>15/11</b> con <b>60 %</b></p></div>
        </div>
      </div>`;
  }

  function periodStrip(d) {
    if (!d.comparison) return '';
    const c = d.comparison;
    return `<div class="pf-util">
      <div class="pf-util-head">
        <div class="pf-chart-heading">${icon('switch', 'icon-sm')}<span class="pf-chart-title">Frente al período anterior</span>${hint('El período contra el anterior de la misma duración. Cumplimiento en puntos porcentuales.')}</div>
        <span class="pill pill-accent">${icon('check', 'icon-sm')} ${c.verdict}</span>
      </div>
      <p class="pf-util-meta">${c.range}</p>
      <div class="pf-util-body">${c.rows.map((row) => `<div class="pf-ab-row"><span>${row.label} <small class="muted">· antes ${row.previous}</small></span><b>${row.value}</b></div>`).join('')}</div>
    </div>`;
  }

  function abSide(side, data, isTrainer) {
    const rows = [['Mejor serie', data.best], ['Peor serie', data.worst], ['Ritmo medio', data.speed], ['Distancia', data.distance], ['RPE medio', data.rpe]];
    return `<div class="pf-ab-side" data-side="${side}">
      <div class="pf-ab-head"><span class="pf-ab-mark">${side.toUpperCase()}</span><span class="pf-ab-title">Sesión ${side.toUpperCase()}</span></div>
      <p class="pf-ab-context">${[data.group, isTrainer ? data.athlete : null, data.date, data.exercise].filter(Boolean).join(' · ')}</p>
      <div class="pf-filters" style="grid-template-columns:repeat(1,minmax(0,1fr));margin-top:10px">
        ${field('Sesión', data.date, { ic: 'calendar' })}
      </div>
      <div class="pf-ab-counts"><span class="pf-chip">Registradas<b>${data.registered}</b></span><span class="pf-chip">Válidas<b>${data.valid}</b></span></div>
      <div class="pf-ab-rows">${rows.map(([label, value]) => `<div class="pf-ab-row"><span>${label}</span><b>${value}</b></div>`).join('')}</div>
    </div>`;
  }

  function ab(d, role) {
    const isTrainer = role === 'trainer';
    return `<div class="pf-util">
      <div class="pf-util-head">
        <div class="pf-chart-heading">${icon('switch', 'icon-sm')}<span class="pf-chart-title">Comparación de sesiones A/B</span>${hint('Dos sesiones del mismo ejercicio, serie por serie. Las fechas son propias del comparador.')}</div>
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
          <div class="pf-ab-delta"><span class="k">Ritmo · B − A</span><b class="up">${d.ab.delta.speed}</b><small>${d.ab.delta.pct}</small></div>
          ${abSide('b', d.ab.b, isTrainer)}
        </div>
        <div class="pf-chart-body">
          ${window.PACERON.compareSVG(d.ab.a.sets, d.ab.b.sets)}
          <div class="pf-axis-row"><span>Serie 1</span><span>Serie 2</span><span>Serie 3</span><span>Serie 4</span></div>
          <div class="pf-legend-inline"><span><i class="is-a"></i>Sesión A</span><span><i class="is-b"></i>Sesión B</span><span class="muted">Velocidad por serie (km/h) · misma escala</span></div>
        </div>
      </div>
    </div>`;
  }

  function states(role, view) {
    const s = P.states;
    if (view === 'comparison') {
      return `<div class="pf-states">
        <span><b>Cargando</b> ${s.loading}</span>
        <span><b>Sin sesiones</b> el selector avisa y el botón queda deshabilitado.</span>
        <span><b>Error</b> ${s.error}</span>
        <span><b>Períodos</b> ${s.role}</span>
      </div>`;
    }
    return `<div class="pf-states">
      <span><b>Cargando</b> ${s.loading}</span>
      <span><b>Primer uso</b> ${role === 'trainer' ? s.onboarding : s.onboardingRunner}</span>
      <span><b>Vacío</b> ${s.empty}</span>
      <span><b>Error</b> ${s.error}</span>
      <span><b>Aplicando</b> ${s.applying}</span>
      <span><b>Gráficos</b> ${s.charts}</span>
      <span><b>Rangos</b> ${s.range}</span>
      <span><b>Exportar</b> ${s.export}</span>
      <span><b>PDF</b> ${P.pdf.pages.join(' · ')}. ${P.pdf.note}</span>
      <span><b>Roles</b> ${s.role}</span>
    </div>`;
  }

  function notes() {
    return `<div class="pf-linknote">${icon('trophy', 'icon-sm')} El ranking se sigue en <a href="${teamHref('leaderboard')}">Equipo › Leaderboard</a>; en Rendimiento solo aparece como página del PDF.</div>`;
  }

  S.pulso = Object.assign(S.pulso || {}, {
    performance(ctx) {
      const role = ctx.role;
      const view = ctx.view || 'metrics';
      const d = P[role];
      if (view === 'comparison') {
        return `<section class="page pf pf-pulso">
          ${head(ctx, role)}
          ${tabs(view, role)}
          ${periodStrip(d)}
          ${ab(d, role)}
          ${states(role, view)}
        </section>`;
      }
      if (view === 'charts') {
        return `<section class="page pf pf-pulso">
          ${head(ctx, role)}
          ${tabs(view, role)}
          ${charts(d)}
          ${notes()}
          ${states(role, view)}
        </section>`;
      }
      return `<section class="page pf pf-pulso">
        ${head(ctx, role)}
        ${tabs(view, role)}
        ${hero(d, role)}
        ${kpis(d)}
        ${utilPanel(role)}
        <div class="split-wide">
          ${evolutionCard(d)}
          ${bandsCard(d)}
        </div>
        <div class="split-wide">
          ${radarCard(d, role)}
          <div>
            <div class="pf-chart">
              <div class="pf-chart-head">
                <div class="pf-chart-heading">${icon('calendar', 'icon-sm')}<span class="pf-chart-title">Semana a semana</span></div>
              </div>
              <div class="pf-chart-body">${meters(d)}</div>
            </div>
            ${quality()}
          </div>
        </div>
        ${notes()}
        ${states(role, view)}
      </section>`;
    },
  });
})();
