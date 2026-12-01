// Perfil — dirección Pulso: tarjeta de identidad y accesos en grilla.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);

  function metrics(role, d) {
    const items = role === 'trainer'
      ? [[d.team.members, 'Corredores', `${d.team.groups} grupos`], [d.profile.tier, 'Plan', 'Activo'], ['12 días', 'Sincronización', 'Mercado Pago']]
      : [[d.streak.days + ' días', 'Racha', 'Constancia'], ['83%', 'Cumplimiento', 'Últimos 30 días'], ['6', 'Compañeros', d.team.name]];
    return `<div class="pr-metrics">${items.map(([v, k, s]) => `<div class="pr-metric"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`).join('')}</div>`;
  }

  function blocks(role, d) {
    const cards = [
      ['user', 'Cuenta', [['Email', d.profile.email || d.user.email], ['Teléfono', d.profile.phone || '+54 261 555 0101']]],
      ['map', 'Ubicación', [['Ciudad', d.profile.city || d.team.city], ['País', 'Argentina']]],
    ];
    if (role === 'trainer') {
      cards.push(['card', 'Cobros', [['Alias', d.profile.alias], ['Mercado Pago', d.profile.mp]]]);
      cards.push(['chart', 'Plan', [['Tier', d.profile.tier], ['Desde', d.profile.since]]]);
    } else {
      cards.push(['users', 'Equipo', [['Nombre', d.team.name], ['Corredores', String(d.team.members)]]]);
      cards.push(['trophy', 'Competencias', [['Activa', 'Desafío 10K'], ['Próxima', 'Ruta del Parque']]]);
    }
    return `<div class="pr-grid">${cards.map(([i, title, rows]) => `<div class="card">
      <div class="section-head"><h2 class="card-title pr-card-title">${icon(i, 'icon-sm')} ${title}</h2></div>
      <div class="pr-rows">${rows.map(([k, v]) => `<div class="pr-row" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="k">${k}</div><div class="v">${v}</div></div><span class="end"></span></div>`).join('')}</div>
    </div>`).join('')}</div>`;
  }

  S.pulso = Object.assign(S.pulso || {}, {
    profile(ctx) {
      const role = ctx.role;
      const d = ctx.d;
      return `<section class="page pr pr-pulso">
        <div class="page-head">
          <div><h1>Mi perfil</h1><p class="sub">${d.user.name} · ${role === 'trainer' ? 'Entrenador' : 'Corredor'} · ${d.team.name}</p></div>
          <div class="page-actions"><button class="btn btn-primary btn-sm" data-noop>${icon('edit', 'icon-sm')} Editar</button></div>
        </div>
        ${metrics(role, d)}
        ${blocks(role, d)}
      </section>`;
    },
  });
})();
