// Asistencia — dirección Pista: carril de sesiones a la izquierda y dos
// columnas de trabajo. Se confirma pasando gente de una a la otra.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c = 'icon-sm') => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('attendance', v);
  const A = window.ATT;

  const rail = (active) => `<aside class="card at-rail" aria-label="Sesiones presenciales">
    <div class="at-rail-filters"><button class="cal-select" data-noop><b>${A.team}</b>${icon('chevron-down')}</button><button class="cal-select" data-noop><b>Todos los grupos</b>${icon('chevron-down')}</button></div>
    ${A.sessions.map((s) => `<a class="at-rail-item" href="${href('registro')}"${active && s.current ? ' aria-current="true"' : ''}>
      <span class="at-rail-time"><b>${s.time}</b>${s.day}</span>
      <span class="at-rail-main"><b>${s.name}</b><small>${window.CAL.grp(s.group)}</small></span>
      <span class="at-rail-count num">${s.attended}/${s.total}</span></a>`).join('')}</aside>`;

  const openLane = (r) => `<label class="at-lane"><input type="checkbox"${r.marked ? ' checked' : ''}><b>${r.name}</b>${r.marked ? '<small>Sin guardar</small>' : ''}</label>`;
  const doneLane = (r) => `<div class="at-lane"><span class="at-ok">${icon('check')}</span><b>${r.name}</b><small class="num">${r.at} ${r.source === 'QR' ? 'QR' : 'a mano'}</small>${A.remove(r)}</div>`;

  const register = () => `<div class="page-head"><div><a class="at-back" href="${href('seleccion')}">${icon('chevron-left')} Sesiones</a><h1>${A.current.name}</h1><p class="sub">${A.date}, ${A.current.time} a ${A.current.end} · ${A.current.group}</p></div>
      <button class="btn btn-tonal" data-noop>${icon('qr')} Código QR</button></div>
    <div class="at-workspace">${rail(true)}
      <div class="stack">
        <div class="at-board">
          <section class="card"><div class="at-board-head"><h2>Sin confirmar</h2><b class="num">${A.open.length}</b></div>${A.open.map(openLane).join('')}</section>
          <section class="card"><div class="at-board-head"><h2>Asistieron</h2><b class="num">${A.done.length}</b></div>${A.done.map(doneLane).join('')}</section>
        </div>${A.save()}
      </div></div>${A.docs()}`;

  const selection = () => `<div class="page-head"><div><h1>Asistencia</h1><p class="sub">Tus sesiones presenciales, la más nueva primero.</p></div></div>
    <div class="at-workspace is-picking">${rail(false)}
      <div class="empty at-pick">${icon('qr', 'icon-lg')}<b>Elegí una sesión</b><span>Se abre con su grupo, su fecha y quiénes estaban ese día.</span></div></div>`;

  S.pista = Object.assign(S.pista || {}, {
    attendance: (ctx) => (ctx.role !== 'trainer' ? A.runner('at-pista') : `<section class="page at at-pista">${ctx.view === 'seleccion' ? selection() : register()}</section>`),
  });
})();
