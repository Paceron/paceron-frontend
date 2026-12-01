// Perfil — dirección Base: ficha y ajustes en dos columnas.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);

  function identity(role, d) {
    return `<div class="card">
      <div class="pr-head">
        <span class="pr-avatar lg">${d.user.initials}</span>
        <div><b>${d.user.name}</b><small>${role === 'trainer' ? 'Entrenador' : 'Corredor'} · ${d.team.name}</small></div>
      </div>
      <div class="pr-rows">
        <div class="pr-row"><span class="lead">${icon('user', 'icon-sm')}</span><div><div class="k">Email</div><div class="v">${d.profile.email || d.user.email}</div></div><span class="end"></span></div>
        <div class="pr-row"><span class="lead">${icon('clock', 'icon-sm')}</span><div><div class="k">Teléfono</div><div class="v">${d.profile.phone || '+54 261 555 0101'}</div></div><span class="end"></span></div>
        <div class="pr-row"><span class="lead">${icon('pin', 'icon-sm')}</span><div><div class="k">Ciudad</div><div class="v">${d.profile.city || d.team.city}</div></div><span class="end"></span></div>
        <div class="pr-row"><span class="lead">${icon('users', 'icon-sm')}</span><div><div class="k">Equipo</div><div class="v">${d.team.name}</div></div><span class="end">${d.team.members} corredores</span></div>
      </div>
    </div>`;
  }

  function trainerCard(d) {
    return `<div class="card">
      <div class="section-head"><h2 class="card-title pr-card-title">${icon('card', 'icon-sm')} Datos de entrenador</h2></div>
      <div class="pr-rows">
        <div class="pr-row plain"><div><div class="k">Alias de pagos</div><div class="v">${d.profile.alias}</div></div><span class="pill pill-accent">Verificado</span></div>
        <div class="pr-row plain"><div><div class="k">Mercado Pago</div><div class="v">${d.profile.mp}</div></div><a class="small strong" href="${window.PACERON.href('profile')}">Revisar</a></div>
        <div class="pr-row plain"><div><div class="k">Plan</div><div class="v">${d.profile.tier}</div></div><span class="pill pill-accent">Activo</span></div>
        <div class="pr-row plain"><div><div class="k">Entrenador desde</div><div class="v">${d.profile.since}</div></div><span class="end"></span></div>
      </div>
    </div>`;
  }

  function settings() {
    const rows = [
      ['bell', 'Notificaciones', 'Sesiones y pagos', 'Activas'],
      ['card', 'Suscripción', 'Plan Premium', 'Ver'],
      ['switch', 'Cuenta y rol', 'Cambiar a corredor', ''],
      ['logout', 'Cerrar sesión', '', ''],
    ];
    return `<div class="card">
      <div class="section-head"><h2 class="card-title">Ajustes</h2></div>
      <div class="pr-rows">${rows.map(([i, k, v, e]) => `<div class="pr-row"><span class="lead">${icon(i, 'icon-sm')}</span><div><div class="k">${k}</div>${v ? `<div class="v">${v}</div>` : ''}</div><span class="end">${e}</span></div>`).join('')}</div>
    </div>`;
  }

  S.base = Object.assign(S.base || {}, {
    profile(ctx) {
      const role = ctx.role;
      const d = ctx.d;
      return `<section class="page pr pr-base">
        <div class="page-head">
          <div><h1>Mi perfil</h1><p class="sub">${role === 'trainer' ? 'Datos personales y de entrenador' : 'Tus datos y tu equipo'}</p></div>
          <div class="page-actions"><button class="btn btn-ghost btn-sm" data-noop>${icon('edit', 'icon-sm')} Editar</button></div>
        </div>
        <div class="split">
          <div class="stack">${identity(role, d)}${settings()}</div>
          <aside class="stack">${role === 'trainer' ? trainerCard(d) : `<div class="card"><div class="section-head"><h2 class="card-title pr-card-title">${icon('users', 'icon-sm')} Tu equipo</h2></div><div class="pr-rows"><div class="pr-row plain"><div><div class="k">Equipo</div><div class="v">${d.team.name}</div></div><span class="end">${d.team.members} corredores</span></div><div class="pr-row plain"><div><div class="k">Cuota</div><div class="v">$ 15.000 por mes</div></div><a class="small strong" href="${window.PACERON.href('finances', 'history')}">Pagar</a></div></div></div>`}</aside>
        </div>
      </section>`;
    },
  });
})();
