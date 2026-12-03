// Perfil — dirección Pista: la cuenta como ficha operativa.
// Identidad en una banda, cuatro hechos en columnas y los datos, la
// membresía, los accesos y la baja como carriles horizontales.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (target, view) => window.PACERON.href(target, view);
  const P = window.PROFILE;

  function facts(p) {
    const items = p.hasTrainerRole
      ? [
        ['Cobrado · noviembre', p.finance.collected, `${p.finance.collectedCount} cuotas · neto ${p.finance.net}`, ''],
        ['vs octubre', p.finance.mom, `${p.finance.momPct} · ${p.finance.momCounts}`, 'up'],
        ['Cuotas pendientes', p.finance.pendingCount, 'por cobrar', 'warn'],
        ['Rechazadas', p.finance.rejectedCount, 'del mes en curso', 'warn'],
      ]
      : [
        ['Pagos aprobados', p.payments.approved, 'en total', ''],
        ['Último pago', p.payments.last, 'aprobado', ''],
        ['Cuota del equipo', p.payments.fee, 'por mes', ''],
        ['Membresía', p.payments.membership, 'sin deuda', 'ok'],
      ];
    return `<div class="prp-facts">${items.map(([k, v, s, tone]) => `
      <div class="prp-fact"><span class="prp-k">${k}</span><b${tone ? ` data-tone="${tone}"` : ''}>${v}</b><small>${s}</small></div>`).join('')}</div>`;
  }

  function switchRole(p) {
    if (!p.hasTrainerRole) {
      return `<div class="prp-switch" role="group" aria-label="Rol">
          <span class="is-on">${icon('run', 'icon-sm')} Corredor</span>
          <button class="is-cta" data-noop>${icon('whistle', 'icon-sm')} Volverse Entrenador</button>
        </div>
        <p class="prp-hint">Activar el perfil de entrenador pide conectar Mercado Pago.</p>`;
    }
    return `<div class="prp-switch" role="group" aria-label="Rol activo">
        <button data-noop>${icon('run', 'icon-sm')} Corredor</button>
        <span class="is-on is-trainer">${icon('whistle', 'icon-sm')} Entrenador <small>· ${p.tier}</small></span>
      </div>`;
  }

  function idbar(p) {
    return `<div class="prp-id">
      <button class="prp-avatar" data-noop aria-label="Cambiar foto de perfil" title="Cambiar foto de perfil">
        ${p.initials}<span class="prp-avatar-badge">${icon('camera', 'icon-sm')}</span>
      </button>
      <div class="prp-id-main">
        <b>${p.name}</b>
        <small>${p.email}</small>
        <div class="prp-id-tags"><span class="pill pill-accent">${p.status}</span><span class="prp-id-role">${p.role}${p.tier ? ` · ${p.tier}` : ''}</span></div>
      </div>
      <div class="prp-id-actions">
        <span class="prp-k">Rol activo</span>
        ${switchRole(p)}
      </div>
    </div>`;
  }

  function block(title, link, body, accent) {
    return `<section class="prp-block${accent ? ' is-accent' : ''}">
      <div class="prp-blockhead"><h2>${title}</h2>${link || ''}</div>
      ${body}
    </section>`;
  }

  function fieldRows(fields, cols) {
    return `<div class="prp-fields${cols === 3 ? ' is-3' : ''}">${fields.map(([k, v]) => `<div class="prp-field"><span>${k}</span><b>${v}</b></div>`).join('')}</div>`;
  }

  function dataBlocks(p) {
    return [
      block('Personales', '', fieldRows(p.personal, 3)),
      block('Dirección', '', fieldRows(p.address, 3)),
      block('Contacto', '', fieldRows(p.contact, 2)),
    ].join('');
  }

  function membership(p) {
    const m = p.membership;
    return block('Membresía', `<a class="prp-link" href="${href('finances', 'received')}">Finanzas ${icon('chevron', 'icon-sm')}</a>`, `
      <div class="prp-band3">
        <div class="prp-cell">
          <span class="prp-k">Mercado Pago</span>
          <b class="is-ok">${icon('check-circle', 'icon-sm')} ${p.mp.label}</b>
          <small>${p.mp.detail}</small>
        </div>
        <div class="prp-cell">
          <span class="prp-k">Tier actual</span>
          <b>${m.tier}</b>
          <button class="btn btn-ghost btn-sm" data-noop>${m.action}</button>
        </div>
        <div class="prp-cell">
          <span class="prp-k">Próxima cuota · Nro ${m.renewal.number}</span>
          <b>${m.renewal.amount}</b>
          <small>vence ${m.renewal.due}</small>
          <button class="btn btn-primary btn-sm" data-noop>${icon('card', 'icon-sm')} Pagar cuota</button>
        </div>
      </div>`, true);
  }

  function payments() {
    return `<section class="prp-payband">
      <div class="prp-payband-copy">
        <h2>Pagos</h2>
        <p class="prp-note">Tus pagos a entrenadores, con su estado y el comprobante en PDF.</p>
      </div>
      <a class="btn btn-ghost btn-sm" href="${href('finances', 'history')}">${icon('file', 'icon-sm')} Ver historial</a>
    </section>`;
  }

  function account() {
    const items = [
      ['lock', 'Contraseña', 'Se cambia en Editar datos'],
      ['settings', 'Ajustes', 'Tema, invitaciones y términos'],
      ['logout', 'Cerrar sesión', 'De este dispositivo'],
    ];
    return block('Cuenta', '', `<div class="prp-account">${items.map(([ic, label, meta]) => `
      <button class="prp-account-item${ic === 'logout' ? ' is-exit' : ''}" data-noop>${icon(ic, 'icon-sm')}<span><b>${label}</b><small>${meta}</small></span>${icon('chevron', 'icon-sm')}</button>`).join('')}</div>`);
  }

  function baja(p) {
    return `<section class="prp-baja">
      <div class="prp-blockhead"><h2>Baja</h2><span class="prp-k">Requiere confirmación</span></div>
      <div class="prp-baja-grid">
        ${p.hasTrainerRole ? `<div class="prp-baja-col">
          <b>Perfil de entrenador</b>
          <p>Volvés a quedar solo con el perfil de corredor. Podés reactivarlo cuando quieras.</p>
          <button class="btn btn-ghost btn-sm is-danger" data-noop>Dar de baja perfil de entrenador</button>
        </div>` : ''}
        <div class="prp-baja-col">
          <b>Cuenta</b>
          <p>Desactiva tu acceso a Paceron. Podés solicitar la reactivación más adelante.</p>
          <button class="btn btn-ghost btn-sm is-danger" data-noop>Borrar cuenta</button>
        </div>
      </div>
    </section>`;
  }

  S.pista = Object.assign(S.pista || {}, {
    profile(ctx) {
      const p = P[ctx.role];
      return `<section class="page pr pr-pista">
        <header class="p-head">
          <div>
            <span class="stamp">Perfil · ${p.captured}</span>
            <h1>Mi perfil</h1>
          </div>
          <div class="page-actions">
            <button class="btn btn-ghost btn-sm" data-noop>${icon('camera', 'icon-sm')} Cambiar foto</button>
            <button class="btn btn-primary btn-sm" data-noop>${icon('edit', 'icon-sm')} Editar datos</button>
          </div>
        </header>
        ${idbar(p)}
        ${facts(p)}
        ${dataBlocks(p)}
        ${p.hasTrainerRole ? membership(p) : payments()}
        ${account()}
        ${baja(p)}
      </section>`;
    },
  });
})();
