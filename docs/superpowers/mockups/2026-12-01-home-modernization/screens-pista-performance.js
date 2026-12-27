// Rendimiento — dirección Pista: el período en carriles y los hechos arriba.
// Mismos datos y mismas pestañas que el dashboard real; el tratamiento cambia
// las cards por bandas de hechos y filas de semana.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const P = window.PERF;
  const href = (v) => window.PACERON.href('performance', v);
  const teamHref = (v) => window.PACERON.href('team', v);

  const VIEWS = [
    { id: 'metrics', label: 'Métricas' },
    { id: 'comparison', label: 'Comparación' },
  ];

  const hint = (text) => `<i class="pf-hint" title="${text}" aria-label="${text}">i</i>`;

  function head(ctx, role, view) {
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
      <span class="pf-scope-note">${icon('filter', 'icon-sm')} ${role === 'trainer' ? 'Todo el equipo' : 'Tus series'} · ${P.granularity.toLowerCase()}</span>
    </div>`;
  }

  function facts(d) {
    const bands = d.bands;
    const targeted = window.PACERON.BANDS.reduce((total, band) => total + bands[band.id], 0);
    const compliance = window.PACERON.decimals((bands.met / targeted) * 100);
    return `<div class="pf-facts">
      <div class="pf-fact"><div class="k">Cumplimiento</div><div class="v">${compliance}<small>%</small></div><div class="s">${bands.met} de ${targeted} series con objetivo</div></div>
      <div class="pf-fact"><div class="k">Ritmo logrado</div><div class="v">${d.kpis[0].value}<small>km/h</small></div><div class="s">esperado ${d.kpis[1].value} km/h</div></div>
      <div class="pf-fact"><div class="k">Volumen</div><div class="v">${d.volume.done}<small>km</small></div><div class="s">sobre ${d.volume.target} km de objetivo</div></div>
    </div>`;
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
    return `<div class="pf-util is-collapsed">
      <div class="pf-util-head">
        <div class="pf-util-tabs">
          <button class="pf-utab">${icon('filter', 'icon-sm')} Filtros · <b>${role === 'trainer' ? a.count : a.count - 1}</b></button>
          <button class="pf-utab">${icon('alert', 'icon-sm')} Calidad · <b>5 avisos</b></button>
        </div>
        <div class="pf-util-acts"><button class="pf-util-toggle" data-noop aria-expanded="false" aria-label="Abrir filtros y calidad">${icon('chevron-down', 'pf-flip')}</button></div>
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
        <p class="pf-util-hint" data-doc>${icon('info', 'icon-sm')} Borrador: se consulta al presionar <b>Filtrar</b>. Minimizado, el conteo queda en la pestaña. El equipo lo fija la ruta.</p>
      </div>
    </div>`;
  }

  function weeks(d) {
    return `<div>${d.buckets.map((bucket) => `<div class="pf-week">
      <b>${bucket.label}</b>
      <span class="track"><span style="width:${bucket.compliance}%"></span></span>
      <span class="num">${bucket.compliance} %<small>${sum(bucket.counts)} series · ${window.PACERON.decimals(bucket.achieved)} km/h</small></span>
    </div>`).join('')}</div>`;
  }

  function sum(counts) {
    return Object.values(counts).reduce((total, value) => total + value, 0);
  }

  function profile(d, role) {
    return `<div class="card">
      <div class="pf-chart-head">
        <div class="pf-chart-heading">${icon('chart', 'icon-sm')}<span class="pf-chart-title">${role === 'trainer' ? 'Perfil del equipo' : 'Tu perfil'}</span>${hint('Cinco ejes normalizados a 0-100, cada uno con su escala. Un eje sin dato queda fuera del polígono.')}</div>
      </div>
      ${window.PACERON.radarSVG(d.radar, 230)}
      <p class="pf-radar-scale">Escala 0–100 · anillos en 33, 66 y 100</p>
      <div style="margin-top:6px">${window.PACERON.axisBars(d.radar)}</div>
    </div>`;
  }

  function kpis(d) {
    return `<div class="pf-kpis">${[d.kpis[2], d.kpis[4], d.kpis[5]].map((k) => `<div class="pf-kpi">
      <div class="k">${k.label}</div>
      <div class="v">${k.value}${k.unit ? `<small>${k.unit}</small>` : ''}</div>
      <div class="s">${k.note}</div>
    </div>`).join('')}</div>`;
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

  function evolution(d) {
    return chartCard({
      title: 'Evolución del ritmo', ic: 'activity',
      acts: `<button class="btn btn-ghost" data-noop>${P.granularity} ${icon('chevron-down', 'icon-sm')}</button>`,
      body: `<div class="pf-legend-inline" style="margin:0 0 8px"><span><i class="is-a"></i>Logrado</span><span><i class="is-ref"></i>Esperado</span><span>km/h</span></div>
        ${window.PACERON.lineSVG({ primary: d.buckets.map((b) => b.achieved), secondary: d.buckets.map((b) => b.target), labels: d.buckets.map((b) => b.label) })}
        <div class="pf-axis-row">${d.buckets.map((b) => `<span>${b.label}</span>`).join('')}</div>`,
    });
  }

  function abSide(side, data, isTrainer) {
    const rows = [['Mejor serie', data.best], ['Peor serie', data.worst], ['Velocidad media', data.speed], ['Distancia', data.distance], ['RPE medio', data.rpe]];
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
        ${isTrainer ? '<div class="cal-seg" role="group" aria-label="Qué comparar" style="margin-bottom:12px"><a href="#" data-noop aria-current="true">Mismo corredor</a><a href="#" data-noop>Dos corredores</a></div>' : ''}
        <div class="pf-filters is-pairs">
          ${field('Desde', '14/11/2026', { ic: 'calendar' })}
          ${field('Hasta', '13/12/2026', { ic: 'calendar' })}
          ${isTrainer ? field('Corredor de A y B', 'Lucía Fernández') : field('Ejercicio', 'Rodaje suave 8K')}
        </div>
        <div class="pf-actions" style="margin-top:12px">
          <button class="btn btn-primary" data-noop>${icon('switch', 'icon-sm')} Comparar sesiones</button>
        </div>
        <p class="pf-chart-sub" style="margin-top:10px">Resultado</p>
        <div class="pf-ab" style="margin-top:12px">
          ${abSide('a', d.ab.a, isTrainer)}
          <div class="pf-ab-delta"><span class="k">Velocidad, B − A</span><b class="up">${d.ab.delta.speed}</b><small>${d.ab.delta.pct}</small></div>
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
      return `<div class="pf-states" data-doc>
        <span><b>Cargando</b> ${s.loading}</span>
        <span><b>Sin sesiones</b> el selector avisa y el botón queda deshabilitado.</span>
        <span><b>Error</b> ${s.error}</span>
        <span><b>Períodos</b> ${s.role}</span>
      </div>`;
    }
    return `<div class="pf-states" data-doc>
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
    return `<div class="pf-linknote" data-doc>${icon('trophy', 'icon-sm')} El ranking del equipo está en <a href="${teamHref('leaderboard')}">Equipo › Leaderboard</a>; acá solo entra como página del PDF.</div>`;
  }

  S.pista = Object.assign(S.pista || {}, {
    performance(ctx) {
      const role = ctx.role;
      const view = ctx.view || 'metrics';
      const d = P[role];
      if (view === 'comparison') {
        return `<section class="page pf pf-pista">
          ${head(ctx, role, view)}
          ${tabs(view, role)}
          ${ab(d, role)}
          ${states(role, view)}
        </section>`;
      }
      return `<section class="page pf pf-pista">
        ${head(ctx, role, view)}
        ${tabs(view, role)}
        ${facts(d)}
        ${utilPanel(role)}
        <div class="split">
          <div class="stack">
            <div class="card">
              <div class="pf-chart-head">
                <div class="pf-chart-heading">${icon('calendar', 'icon-sm')}<span class="pf-chart-title">Semanas del período</span>${hint('Cumplimiento de cada semana sobre las series con objetivo.')}</div>
              </div>
              ${weeks(d)}
            </div>
            ${evolution(d)}
            <div>
              <div class="pf-tabs" style="margin-bottom:8px">
                <span class="pf-grid-title">${icon('chart', 'icon-sm')} Detalle</span>
                <span class="pf-scope-note">${d.meta}</span>
              </div>
              ${kpis(d)}
            </div>
          </div>
          <div class="stack">
            ${role === 'trainer' ? window.PACERON.lowestCompliance() : ''}
            ${profile(d, role)}
          </div>
        </div>
        ${notes()}
        ${states(role, view)}
      </section>`;
    },
  });
})();
