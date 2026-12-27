// Perfil — dirección Pulso: credencial al frente, mes en banda y bloques.
// Identidad con el rol activo como acento, tres cifras del mes, membresía en
// una banda y los datos de la cuenta en grilla.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (target, view) => window.PACERON.href(target, view);
  const P = window.PROFILE;

  function switchRole(p) {
    if (!p.hasTrainerRole) {
      return `<div class="pru-switch" role="group" aria-label="Rol">
          <span class="is-on">${icon('run', 'icon-sm')} Corredor</span>
          <button class="is-cta" data-noop>${icon('whistle', 'icon-sm')} Volverse Entrenador</button>
        </div>
        <p class="pru-hint">Activar el perfil de entrenador pide conectar Mercado Pago.</p>`;
    }
    return `<div class="pru-switch" role="group" aria-label="Rol activo">
        <button data-noop>${icon('run', 'icon-sm')} Corredor</button>
        <span class="is-on is-trainer">${icon('whistle', 'icon-sm')} Entrenador <small>· ${p.tier}</small></span>
      </div>`;
  }

  function hero(p) {
    return `<div class="pru-hero">
      <div class="pru-hero-main">
        <button class="pru-avatar" data-noop aria-label="Cambiar foto de perfil" title="Cambiar foto de perfil">
          ${p.initials}<span class="pru-avatar-badge">${icon('camera', 'icon-sm')}</span>
        </button>
        <div class="pru-who">
          <h2>${p.name}</h2>
          <p>${p.email}</p>
        </div>
        <div class="pru-actions">
          <button class="btn btn-ghost btn-sm" data-noop>${icon('edit', 'icon-sm')} Editar datos</button>
        </div>
      </div>
      <div class="pru-hero-foot">
        <div class="pru-role-row"><span class="pr-k">Rol activo</span>${switchRole(p)}</div>
      </div>
    </div>`;
  }

  function monthBand(p) {
    if (p.hasTrainerRole) {
      const f = p.finance;
      return `<section class="pru-band">
        <div class="u-title"><h2>Tu mes</h2><a href="${href('finances', 'received')}">Ver finanzas ${icon('chevron', 'icon-sm')}</a></div>
        <div class="pru-stats">
          <div class="pru-stat"><div class="value">${f.collected}</div><div class="label">Cobrado, neto</div><div class="sub">${f.collectedCount} cuotas en noviembre</div></div>
          <div class="pru-stat"><div class="value is-up">${f.mom}</div><div class="label">Contra octubre</div><div class="sub">${f.momPct}</div></div>
          <div class="pru-stat"><div class="value is-owed">${f.owed}</div><div class="label">Adeudado</div><div class="sub">${f.owedCount} cuotas sin pagar</div></div>
        </div>
      </section>`;
    }
    const n = p.next;
    return `<section class="pru-band">
      <div class="u-title"><h2>Próxima cuota</h2><a href="${href('finances', 'history')}">Ver pagos ${icon('chevron', 'icon-sm')}</a></div>
      <div class="pru-next"><div><b>${n.amount}</b><span>vence ${n.due}</span><small>${n.team}, cuota ${n.number}</small></div>
        <button class="btn btn-primary" data-noop>${icon('card', 'icon-sm')} Pagar cuota</button></div>
    </section>`;
  }

  function membership(p) {
    const m = p.membership;
    return `<div class="card pru-member">
      <div class="section-head"><h2 class="card-title">${icon('whistle', 'icon-sm')} Configuración de Membresía</h2></div>
      <div class="pru-member-grid">
        <div class="pru-member-cell">
          <span class="pr-k">Mercado Pago</span>
          <b class="is-ok">${icon('check-circle', 'icon-sm')} ${p.mp.label}</b>
          <small>${p.mp.detail}</small>
        </div>
        <div class="pru-member-cell">
          <span class="pr-k">Tier actual</span>
          <b>${m.tier}</b>
          <button class="btn btn-ghost btn-sm" data-noop>${m.action}</button>
        </div>
        <div class="pru-member-cell">
          <span class="pr-k">Próxima cuota · Nro ${m.renewal.number}</span>
          <b>${m.renewal.amount}</b>
          <small>vence ${m.renewal.due}</small>
          <button class="btn btn-primary btn-sm" data-noop>${icon('card', 'icon-sm')} Pagar cuota</button>
        </div>
      </div>
    </div>`;
  }

  function dataCard(title, ic, fields, cols) {
    return `<div class="card">
      <div class="section-head"><h2 class="card-title">${icon(ic, 'icon-sm')} ${title}</h2></div>
      <div class="pru-fields${cols === 3 ? ' is-3' : ''}">${fields.map(([k, v]) => `<div class="pru-field"><span>${k}</span><b>${v}</b></div>`).join('')}</div>
    </div>`;
  }

  function danger(p) {
    return `<div class="card pru-danger">
      <div class="section-head"><h2 class="card-title">${icon('alert', 'icon-sm')} Zona de peligro</h2></div>
      ${p.hasTrainerRole ? `<div class="pru-danger-block">
        <b>Perfil de entrenador</b>
        <p>Volvés a quedar solo con el perfil de corredor. Podés reactivarlo cuando quieras.</p>
        <button class="btn btn-quiet is-danger btn-sm" data-noop>${icon('whistle', 'icon-sm')} Dar de baja perfil de entrenador</button>
      </div>` : ''}
      <div class="pru-danger-block">
        <b>Cuenta</b>
        <p>Desactiva tu acceso a Paceron. Podés solicitar la reactivación más adelante.</p>
        <button class="btn btn-quiet is-danger btn-sm" data-noop>${icon('trash', 'icon-sm')} Borrar cuenta</button>
      </div>
    </div>`;
  }

  S.pulso = Object.assign(S.pulso || {}, {
    profile(ctx) {
      const p = P[ctx.role];
      return `<section class="page pr pr-pulso">
        <header class="u-head">
          <div>
            <h1>Mi perfil</h1>
          </div>
        </header>
        ${hero(p)}
        ${monthBand(p)}
        ${p.hasTrainerRole ? membership(p) : ''}
        <div class="pru-grid">
          ${dataCard('Datos personales', 'user', p.personal)}
          ${dataCard('Contacto', 'phone', p.contact)}
          <div class="pru-wide">${dataCard('Dirección', 'pin', p.address, 3)}</div>
          <div class="pru-wide">${danger(p)}</div>
        </div>
      </section>`;
    },
  });
})();
