// Rendimiento — dirección Pulso: la cifra grande, la línea que manda y el resto
// en tiras. Mismo flujo que el dashboard real: pestañas, panel minimizado,
// seis KPIs y la grilla de gráficos.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const P = window.PERF;
  const href = (v) => window.PACERON.href('performance', v);
  const teamHref = (v) => window.PACERON.href('team', v);

  const U = window.PULSO;
  const hint = (text) => `<i class="pf-hint" title="${text}" aria-label="${text}">i</i>`;

  function rate(d) {
    const targeted = window.PACERON.BANDS.reduce((total, band) => total + d.bands[band.id], 0);
    return { value: (d.bands.met / targeted) * 100, targeted };
  }

  const head = (ctx) => `<div class="page-head"><div><h1>Rendimiento</h1><p class="sub">${ctx.d.team.name} · ${P.period}</p></div>
      <div class="page-actions"><button class="btn btn-quiet btn-sm" data-noop>${icon('download', 'icon-sm')} CSV</button><button class="btn btn-quiet btn-sm" data-noop>${icon('file', 'icon-sm')} PDF</button></div></div>`;

  // Los filtros arrancan cerrados: el botón dice cuántos hay y el renglón de
  // abajo, cuáles.
  function tabs(view, role) {
    const trainer = role === 'trainer';
    const on = view === 'comparison' ? 'comparison' : 'metrics';
    const tools = on === 'metrics' ? `<div class="u-selects">
        <button class="u-select" data-noop aria-expanded="false">${icon('filter', 'icon-sm')}Filtros: <b class="num">${trainer ? P.applied.count : P.applied.count - 1}</b>${icon('chevron-down', 'icon-sm')}</button>
        <button class="u-select" data-noop aria-expanded="false">${icon('alert', 'icon-sm')}Calidad: <b class="num">5</b> avisos${icon('chevron-down', 'icon-sm')}</button></div>` : '';
    return `<div class="pf-tabs"><nav class="tabs" aria-label="Vista">${[['metrics', 'Métricas'], ['comparison', 'Comparación']].map(([v, l]) => `<a href="${href(v)}"${v === on ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>${tools}</div>
      ${on === 'metrics' ? `<p class="u-scope">${trainer ? 'Avanzado' : 'Tus series'} · Rodaje suave 8K · 5 a 8 km</p>` : ''}`;
  }

  // La que responde «¿vamos bien?» abre y es la única en lima.
  const kpis = (d) => `<div class="pf-kpis">${[3, 0, 1, 2, 4, 5].map((i) => d.kpis[i]).map((k) => `<div class="pf-kpi"><div class="k">${k.label}</div><div class="v">${k.value}${k.unit ? `<small>${k.unit}</small>` : ''}</div><div class="s">${k.note}</div></div>`).join('')}</div>`;

  function field(label, value, { empty = false, ic = 'chevron-down' } = {}) {
    return `<label class="pf-field${empty ? ' is-empty' : ''}"><span class="k">${label}</span><span class="box">${value}${icon(ic, 'icon-sm')}</span></label>`;
  }

  function charts(d, role) {
    const { value, targeted } = rate(d);
    const axis = `<div class="pf-axis-row">${d.buckets.map((b) => `<span>${b.label}</span>`).join('')}</div>`;
    const pace = U.panel('Evolución del ritmo', `<div class="pf-legend-inline"><span><i class="is-a"></i>Logrado</span><span><i class="is-ref"></i>Esperado por el plan</span><span>km/h</span></div>
      ${window.PACERON.lineSVG({ primary: d.buckets.map((b) => b.achieved), secondary: d.buckets.map((b) => b.target), labels: d.buckets.map((b) => b.label) })}${axis}`, U.select('Por semana'));
    const lowest = role === 'trainer' ? U.panel('Menor cumplimiento', `<div class="u-rows">${d.lowest.map((r) => `<a href="${teamHref('roster')}"><span class="avatar">${r.initials}</span><p><b>${r.name}</b><small>${r.sessions} sesiones</small></p><b class="num${parseFloat(r.rate) < 80 ? ' is-owed' : ''}">${r.rate}</b></a>`).join('')}</div>`, U.link('Todos', teamHref('roster'))) : '';
    const done = U.panel('Cumplimiento por período', `<div class="u-done"><p><b class="num">${window.PACERON.decimals(value)} %</b><span>${d.bands.met} de ${targeted} series cumplidas</span></p>
      <div class="pf-legend">${window.PACERON.BANDS.map((band) => `<div class="pf-legend-row"><i data-band="${band.id}"></i>${band.label}<b>${d.bands[band.id]}</b></div>`).join('')}</div></div>
      ${window.PACERON.complianceAreaSVG(d.buckets)}${axis}`);
    const profile = U.panel(role === 'trainer' ? 'Perfil del equipo' : 'Tu perfil', `<div class="u-radar"><div>${window.PACERON.radarSVG(d.radar, 230)}</div><div>${window.PACERON.axisBars(d.radar)}</div></div>`);
    return `${lowest ? `<div class="u-cols is-even-h">${pace}${lowest}</div>` : pace}
      <div class="u-pair">${done}${profile}</div>`;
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
        <div class="pf-filters is-pairs has-go">
          ${field('Desde', '31/10/2026', { ic: 'calendar' })}
          ${field('Hasta', '29/11/2026', { ic: 'calendar' })}
          ${isTrainer ? field('Corredor de A y B', 'Lucía Fernández') : field('Ejercicio', 'Rodaje suave 8K')}
          <button class="btn btn-primary" data-noop>${icon('switch', 'icon-sm')} Comparar sesiones</button>
        </div>
        ${window.PACERON.abTable(d.ab, isTrainer)}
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
    return `<div class="pf-linknote" data-doc>${icon('trophy', 'icon-sm')} El ranking se sigue en <a href="${teamHref('leaderboard')}">Equipo › Leaderboard</a>; en Rendimiento solo aparece como página del PDF.</div>`;
  }

  S.pulso = Object.assign(S.pulso || {}, {
    performance(ctx) {
      const role = ctx.role;
      const view = ctx.view || 'metrics';
      const d = P[role];
      if (view === 'comparison') {
        return `<section class="page pf pf-pulso">
          ${head(ctx)}
          ${tabs(view, role)}
          ${ab(d, role)}
          ${states(role, view)}
        </section>`;
      }
      return `<section class="page pf pf-pulso">
        ${head(ctx)}
        ${tabs(view, role)}
        ${kpis(d)}
        ${charts(d, role)}
        ${notes()}
        ${states(role, view)}
      </section>`;
    },
  });
})();
