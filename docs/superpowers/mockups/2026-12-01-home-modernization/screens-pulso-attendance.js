// Asistencia — dirección Pulso: cuántos llegaron, en grande, y una ficha por
// persona para marcar de un toque con el grupo delante.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c = 'icon-sm') => window.PACERON.icon(n, c);
  const href = (v) => window.PACERON.href('attendance', v);
  const A = window.ATT;

  const count = (s) => `<div class="at-count"><b class="num">${s.attended}<small>de ${s.total}</small></b><span>asistieron</span>
    <div class="at-dots" aria-hidden="true">${Array.from({ length: s.total }, (_, i) => `<i${i < s.attended ? ' class="is-on"' : ''}></i>`).join('')}</div></div>`;
  const hero = (action) => `<section class="card at-hero">${count(A.current)}
    <div class="at-hero-copy"><span class="at-eyebrow">${A.current.day}, ${A.current.time} a ${A.current.end}</span><h2>${A.current.name}</h2><p>${A.team} · ${A.current.group}</p></div>${action}</section>`;

  const tile = (r) => (r.ok
    ? `<div class="at-tile is-ok"><span class="avatar">${r.initials}</span><b>${r.name}</b><small>${A.how(r)}</small>${A.remove(r)}</div>`
    : `<label class="at-tile"><input type="checkbox"${r.marked ? ' checked' : ''}><span class="avatar">${r.initials}</span><b>${r.name}</b><small>${r.marked ? 'Sin guardar' : 'Tocá para marcar'}</small></label>`);

  const register = () => `<div class="page-head"><div><h1>Asistencia</h1></div><a class="btn btn-quiet" href="${href('seleccion')}">Cambiar sesión</a></div>
    ${hero(`<button class="btn btn-tonal" data-noop>${icon('qr')} Código QR</button>`)}
    <section><div class="section-head"><h2 class="card-title">Sin confirmar, ${A.open.length}</h2></div><div class="at-tiles">${A.open.map(tile).join('')}</div></section>
    <section><div class="section-head"><h2 class="card-title">Asistieron, ${A.done.length}</h2></div><div class="at-tiles">${A.done.map(tile).join('')}</div></section>
    ${A.save()}${A.docs()}`;

  const selection = () => `<div class="page-head"><div><h1>Asistencia</h1></div></div>
    ${hero(`<a class="btn btn-primary" href="${href('registro')}">Tomar asistencia</a>`)}
    <section class="card"><div class="section-head"><h2 class="card-title">Otras sesiones</h2><button class="cal-select" data-noop><b>Todos los grupos</b>${icon('chevron-down')}</button></div>
      <div class="at-sessions">${A.sessions.filter((s) => !s.current).map((s) => `<a href="${href('registro')}"><span class="at-when">${s.day}<small>${s.time}</small></span><span class="at-what"><b>${s.name}</b><small>${window.CAL.grp(s.group)}</small></span>
        <span class="at-meter" aria-hidden="true"><i style="width:${Math.round((s.attended / s.total) * 100)}%"></i></span><span class="num">${s.attended} de ${s.total}</span>${icon('chevron')}</a>`).join('')}</div></section>`;

  S.pulso = Object.assign(S.pulso || {}, {
    attendance: (ctx) => (ctx.role !== 'trainer' ? A.runner('at-pulso') : `<section class="page at at-pulso">${ctx.view === 'seleccion' ? selection() : register()}</section>`),
  });
})();
