// Perfil — dirección Base: la evolución del producto actual.
// Identidad y switch de rol, Configuración de membresía (solo entrenador),
// tarjeta de Finanzas o Historial de pagos, datos personales, dirección,
// contacto, accesos de cuenta y zona de peligro. Nada del perfil real queda
// afuera; lo que se fue (alias legado) no se dibuja.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (target, view) => window.PACERON.href(target, view);
  const P = window.PROFILE;

  const field = ([k, v]) => `<div class="prb-field"><span class="k">${k}</span><span class="v">${v}</span></div>`;

  function hero(p) {
    return `<div class="card prb-hero">
      <div class="prb-hero-top">
        <button class="prb-avatar" data-noop aria-label="Cambiar foto de perfil" title="Cambiar foto de perfil">
          ${p.initials}<span class="prb-avatar-badge">${icon('camera', 'icon-sm')}</span>
        </button>
        <div class="prb-who">
          <h2>${p.name}</h2>
          <p>${p.email}</p>
          <div class="prb-badges"><span class="pill pill-accent">${p.status}</span><span class="prb-role">${p.role}${p.tier ? ` · ${p.tier}` : ''}</span></div>
        </div>
        <div class="prb-hero-actions">
          <button class="btn btn-primary btn-sm" data-noop>${icon('edit', 'icon-sm')} Editar datos</button>
        </div>
      </div>
    </div>`;
  }

  function membership(p) {
    const m = p.membership;
    return `<div class="card prb-member">
      <div class="section-head"><h2 class="card-title">${icon('whistle', 'icon-sm')} Configuración de membresía</h2></div>
      <div class="prb-mp">
        <div class="prb-mp-copy">
          <span class="prb-k">Cuenta de Mercado Pago</span>
          <p class="prb-mp-detail">${p.mp.detail}</p>
        </div>
        <span class="pill pill-accent">${icon('check-circle', 'icon-sm')} ${p.mp.label}</span>
      </div>
      <div class="prb-tier">
        <div class="prb-tier-copy">
          <span class="prb-k">Tier actual</span>
          <b class="prb-tier-value">${m.tier}</b>
        </div>
        <button class="btn btn-ghost btn-sm" data-noop>${icon('arrow', 'icon-sm')} ${m.action}</button>
      </div>
      <div class="prb-renewal">
        <div class="prb-renewal-copy">
          <span class="prb-k">Próxima cuota (Nro ${m.renewal.number})</span>
          <b>${m.renewal.amount}</b>
          <span class="prb-due">vence ${m.renewal.due}</span>
        </div>
        <button class="btn btn-primary btn-sm" data-noop>${icon('card', 'icon-sm')} Pagar cuota</button>
      </div>
    </div>`;
  }

  function finance(p) {
    const f = p.finance;
    return `<div class="card prb-finance">
      <div class="section-head"><h2 class="card-title">${icon('chart', 'icon-sm')} Finanzas</h2><a class="pr-link" href="${href('finances', 'received')}">Ver todo ${icon('chevron', 'icon-sm')}</a></div>
      <div class="prb-fin">
        <div class="prb-fin-stat"><span class="prb-k">${f.collectedLabel}</span><b>${f.collected}</b><small>${f.collectedCount} cuotas · Neto ${f.net}</small></div>
        <div class="prb-fin-stat"><span class="prb-k">${f.momLabel}</span><b class="is-up">${f.mom}</b><small>${f.momPct} · ${f.momCounts}</small></div>
        <div class="prb-fin-stat"><span class="prb-k">${f.dueLabel}</span><b>${f.pendingCount} · ${f.rejectedCount}</b><small>del mes en curso</small></div>
      </div>
      <p class="prb-footnote">Los cobros se ven en neto: bruto menos la comisión de Paceron.</p>
    </div>`;
  }

  function payments(p) {
    return `<div class="card prb-payments">
      <div class="section-head"><h2 class="card-title">${icon('file', 'icon-sm')} Historial de pagos</h2><a class="pr-link" href="${href('finances', 'history')}">Ver todo ${icon('chevron', 'icon-sm')}</a></div>
      <p class="prb-copy">Tus pagos de suscripción y a entrenadores, con su estado y el comprobante en PDF.</p>
    </div>`;
  }

  function dataCard(title, ic, fields, cols) {
    return `<div class="card">
      <div class="section-head"><h2 class="card-title">${icon(ic, 'icon-sm')} ${title}</h2></div>
      <div class="prb-fields${cols === 3 ? ' is-3' : ''}">${fields.map(field).join('')}</div>
    </div>`;
  }

  function danger(p) {
    return `<div class="card prb-danger">
      <div class="section-head"><h2 class="card-title">${icon('alert', 'icon-sm')} Zona de peligro</h2></div>
      ${p.hasTrainerRole ? `<div class="prb-danger-block">
        <b>Perfil de entrenador</b>
        <p>Dar de baja tu perfil de entrenador te vuelve a dejar solo con el perfil de corredor. Podés reactivarlo cuando quieras.</p>
        <button class="btn btn-ghost btn-sm is-danger" data-noop>${icon('whistle', 'icon-sm')} Dar de baja perfil de entrenador</button>
      </div>` : ''}
      <div class="prb-danger-block">
        <b>Cuenta</b>
        <p>Dar de baja tu cuenta desactiva tu acceso a Paceron. Podrás solicitar reactivación más adelante.</p>
        <button class="btn btn-ghost btn-sm is-danger" data-noop>${icon('trash', 'icon-sm')} Borrar cuenta</button>
      </div>
    </div>`;
  }

  S.base = Object.assign(S.base || {}, {
    profile(ctx) {
      const p = P[ctx.role];
      return `<section class="page pr pr-base">
        <div class="page-head">
          <div><h1>Mi perfil</h1><p class="sub">${p.hasTrainerRole ? 'Identidad, membresía y datos de tu cuenta' : 'Tus datos, tu membresía y tus pagos'}</p></div>
        </div>
        ${hero(p)}
        ${p.hasTrainerRole
          ? `<div class="split-wide prb-trainer">${membership(p)}${finance(p)}</div>`
          : payments(p)}
        <div class="grid-2 prb-data">
          ${dataCard('Datos personales', 'user', p.personal)}
          ${dataCard('Contacto', 'phone', p.contact)}
        </div>
        ${dataCard('Dirección', 'pin', p.address, 3)}
        ${danger(p)}
      </section>`;
    },
  });
})();
