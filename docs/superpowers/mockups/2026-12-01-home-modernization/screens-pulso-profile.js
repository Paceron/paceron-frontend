// Perfil — dirección Pulso: credencial al frente, mes en banda y bloques.
// Identidad con el rol activo como acento, tres cifras del mes, membresía en
// una banda y los datos de la cuenta en grilla.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const icon = (n, c) => window.PACERON.icon(n, c);
  const href = (target, view) => window.PACERON.href(target, view);
  const P = window.PROFILE;
  const U = window.PULSO;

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
      </div>
      <div class="pru-hero-foot">
        <div class="pru-role-row"><span class="pr-k">Rol activo</span>${switchRole(p)}</div>
      </div>
    </div>`;
  }

  const line = (label, value, note = '', action = '') => `<div><p><small>${label}</small><b class="num">${value}</b>${note ? `<small>${note}</small>` : ''}</p>${action}</div>`;

  function money(p) {
    if (p.hasTrainerRole) {
      const f = p.finance;
      return U.panel('Noviembre', `<div class="u-facts">
        ${line('Cobrado, neto', f.collected, `${f.collectedCount} cuotas, ${f.mom} contra octubre`)}
        ${line('Adeudado', `<span class="is-owed">${f.owed}</span>`, `${f.owedCount} cuotas sin pagar`)}</div>`, U.link('Finanzas', href('finances', 'received')));
    }
    const n = p.next;
    return U.panel('Próxima cuota', `<div class="u-facts">${line(`${n.team}, cuota ${n.number}`, n.amount, `Vence ${n.due}`, `<button class="btn btn-primary btn-sm" data-noop>Pagar cuota</button>`)}</div>`, U.link('Pagos', href('finances', 'history')));
  }

  function membership(p) {
    const m = p.membership;
    return U.panel('Membresía', `<div class="u-facts">
        ${line(`Suscripción, cuota ${m.renewal.number}`, m.renewal.amount, `Vence ${m.renewal.due}`, '<button class="btn btn-primary btn-sm" data-noop>Pagar cuota</button>')}
        ${line('Tier actual', m.tier, '', `<button class="btn btn-quiet btn-sm" data-noop>${m.action}</button>`)}
        ${line('Mercado Pago', p.mp.label, p.mp.detail)}</div>`);
  }

  const group = (title, fields) => `<section><h3>${title}</h3><dl>${fields.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></section>`;
  const data = (p) => U.panel('Tus datos', `<div class="u-data">${group('Personales', p.personal)}${group('Contacto', p.contact)}${group('Dirección', p.address)}</div>`,
    `<button class="btn btn-quiet btn-sm" data-noop>${icon('edit', 'icon-sm')} Editar</button>`);

  // Dar de baja es raro y definitivo: al final, en renglones, sin tarjeta roja.
  const account = (p) => U.panel('Cuenta', `<div class="u-facts is-account">
      ${p.hasTrainerRole ? `<div><p><b>Perfil de entrenador</b><small>Volvés a quedar solo como corredor. Podés reactivarlo cuando quieras.</small></p><button class="btn btn-quiet is-danger btn-sm" data-noop>Dar de baja</button></div>` : ''}
      <div><p><b>Tu cuenta</b><small>Perdés el acceso a Paceron. Podés pedir la reactivación más adelante.</small></p><button class="btn btn-quiet is-danger btn-sm" data-noop>Borrar cuenta</button></div></div>`);

  S.pulso = Object.assign(S.pulso || {}, {
    profile(ctx) {
      const p = P[ctx.role];
      return `<section class="page pr pr-pulso">
        <div class="page-head"><div><h1>Mi perfil</h1></div></div>
        ${hero(p)}
        <div class="u-cols is-side-first">
          <div class="stack">${data(p)}${account(p)}</div>
          <div class="stack">${p.hasTrainerRole ? membership(p) : ''}${money(p)}</div>
        </div>
      </section>`;
    },
  });
})();
