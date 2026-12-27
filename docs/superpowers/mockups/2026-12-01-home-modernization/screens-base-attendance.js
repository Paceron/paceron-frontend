// Asistencia — dirección Base: equipo, grupo y sesión arriba, y la planilla
// como tabla. Lo que falta confirmar va primero.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c = 'icon-sm') => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('attendance', v);
  const A = window.ATT;

  const field = (label, value, empty) => `<label class="b-field"><span class="k">${label}</span><span class="box${empty ? ' is-empty' : ''}">${value}${icon('chevron-down')}</span></label>`;
  const head = (sub, action = '') => `<div class="page-head"><div><h1>Asistencia</h1><p class="sub">${sub}</p></div>${action}</div>`;
  const selector = (session) => `<div class="card at-selector">
    ${field('Equipo', A.team)}${field('Grupo', A.current.group)}${session ? field('Sesión', `${A.current.day} ${A.current.time}, ${A.current.name}`) : field('Sesión', 'Elegí una sesión', true)}</div>`;

  const row = (r) => `<tr${r.ok ? '' : ' class="is-open"'}>
    <td class="at-td-mark">${r.ok ? `<span class="at-ok">${icon('check')}</span>` : `<input type="checkbox" aria-label="Marcar a ${r.name}"${r.marked ? ' checked' : ''}>`}</td>
    <td class="cell-main"><b>${r.name}</b><small class="at-only-narrow">${r.ok ? A.how(r) : r.marked ? 'Sin guardar' : 'Sin confirmar'}</small></td>
    <td class="at-td-wide">${r.ok ? '<span class="pill pill-accent">Asistió</span>' : `<span class="pill">Sin confirmar</span>`}</td>
    <td class="at-td-wide">${r.ok ? A.how(r) : r.marked ? 'Marcada, sin guardar' : ''}</td>
    <td class="at-td-end">${r.ok ? A.remove(r) : ''}</td></tr>`;

  const register = () => `${head(`${A.current.name} · ${A.date}, ${A.current.time}`, `<button class="btn btn-ghost at-narrow-qr" data-noop>${icon('qr')} Código QR</button>`)}
    ${selector(true)}
    <div class="at-cols">
      <section class="card flush at-sheet">
        <div class="at-sheet-head"><h2 class="card-title">${A.done.length} de ${A.rows.length} asistieron</h2>${A.search()}</div>
        <table class="table at-table"><thead><tr><th></th><th>Corredor</th><th class="at-td-wide">Estado</th><th class="at-td-wide">Registro</th><th></th></tr></thead>
        <tbody>${[...A.open, ...A.done].map(row).join('')}</tbody></table>
      </section>
      <aside class="at-aside">${A.qrCard()}</aside>
    </div>${A.save()}${A.docs()}`;

  const selection = () => `${head('Elegí una sesión presencial para cargar la asistencia.')}
    ${selector(false)}
    <section class="card flush at-sheet"><div class="at-sheet-head"><h2 class="card-title">Sesiones de General</h2></div>
      <table class="table at-table"><thead><tr><th>Sesión</th><th class="at-td-wide">Fecha</th><th class="at-td-wide">Horario</th><th class="right">Asistieron</th><th></th></tr></thead>
      <tbody>${A.sessions.filter((s) => s.group === 'General').map((s) => `<tr>
        <td class="cell-main"><a href="${href('registro')}"><b>${s.name}</b><small class="at-only-narrow">${s.day}, ${s.time}</small></a></td>
        <td class="at-td-wide">${s.day}</td><td class="at-td-wide num">${s.time} a ${s.end}</td>
        <td class="right num">${s.attended} de ${s.total}</td><td class="at-td-end">${icon('chevron')}</td></tr>`).join('')}</tbody></table></section>`;

  S.base = Object.assign(S.base || {}, {
    attendance: (ctx) => (ctx.role !== 'trainer' ? A.runner('at-base') : `<section class="page at at-base">${ctx.view === 'seleccion' ? selection() : register()}</section>`),
  });
})();
