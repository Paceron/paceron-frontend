// Perfil — dirección Pista: identidad al frente y datos en carriles.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);

  function facts(role, d) {
    const f = role === 'trainer'
      ? [[d.team.members, 'Corredores'], [d.team.groups, 'Grupos'], [d.profile.tier, 'Plan']]
      : [[d.team.members, 'Compañeros'], [d.streak.days + ' días', 'Racha'], ['$ 15.000', 'Cuota']];
    return `<div class="pr-facts">${f.map(([v, k]) => `<div class="pr-fact"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('')}</div>`;
  }

  function rows(role, d) {
    const base = [
      ['user', 'Email', d.profile.email || d.user.email, ''],
      ['clock', 'Teléfono', d.profile.phone || '+54 261 555 0101', ''],
      ['pin', 'Ciudad', d.profile.city || d.team.city, ''],
      ['users', 'Equipo', d.team.name, `${d.team.members} corredores`],
    ];
    const extra = role === 'trainer'
      ? [['card', 'Alias de pagos', d.profile.alias, 'Verificado'], ['check', 'Mercado Pago', d.profile.mp, 'Conectada']]
      : [['trophy', 'Competencias', 'Desafío 10K · Ruta del Parque', '2 activas']];
    return base.concat(extra).map(([i, k, v, e]) => `<div class="pr-row"><span class="lead">${icon(i, 'icon-sm')}</span><div><div class="k">${k}</div><div class="v">${v}</div></div><span class="end">${e}</span></div>`).join('');
  }

  function aside(role, d) {
    return `<aside class="stack">
      <div class="card">
        <div class="pr-head">
          <span class="pr-avatar">${d.user.initials}</span>
          <div><b>${d.user.name}</b><small>${role === 'trainer' ? 'Entrenador' : 'Corredor'} · ${d.team.name}</small></div>
        </div>
        <a class="btn btn-primary btn-sm" href="${window.PACERON.href('profile')}" style="width:100%;justify-content:center">${icon('edit', 'icon-sm')} Editar perfil</a>
      </div>
      <div class="card">
        <div class="section-head"><h2 class="card-title">Cuenta</h2></div>
        <div class="pr-rows">
          <div class="pr-row"><span class="lead">${icon('switch', 'icon-sm')}</span><div><div class="k">Rol</div><div class="v">Cambiar de rol</div></div><span class="end">›</span></div>
          <div class="pr-row"><span class="lead">${icon('bell', 'icon-sm')}</span><div><div class="k">Notificaciones</div><div class="v">Sesiones y pagos</div></div><span class="end">Activas</span></div>
          <div class="pr-row"><span class="lead">${icon('logout', 'icon-sm')}</span><div><div class="k">Cerrar sesión</div></div><span class="end"></span></div>
        </div>
      </div>
    </aside>`;
  }

  S.pista = Object.assign(S.pista || {}, {
    profile(ctx) {
      const role = ctx.role;
      const d = ctx.d;
      return `<section class="page pr pr-pista">
        <div class="page-head">
          <div><h1>Mi perfil</h1><p class="sub">${role === 'trainer' ? 'Tus datos de entrenador' : 'Tus datos'}</p></div>
          <div class="page-actions"><button class="btn btn-ghost btn-sm" data-noop>${icon('edit', 'icon-sm')} Editar</button></div>
        </div>
        ${facts(role, d)}
        <div class="split">
          <div class="card"><div class="section-head"><h2 class="card-title">Datos</h2></div><div class="pr-rows">${rows(role, d)}</div></div>
          ${aside(role, d)}
        </div>
      </section>`;
    },
  });
})();
