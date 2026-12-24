// Administración — dirección Paceron. Parte del spec
// 2026-12-19-system-admin-module-design.md. Usuarios y «Cambiar estado» usan
// los campos de la rama feature/admin-user-management; las demás secciones
// siguen el spec y sus endpoints todavía no existen. Datos de ejemplo.
(function () {
  const P = window.PACERON;
  const icon = (n, c = 'icon-sm') => P.icon(n, c);
  const href = (v) => P.href('admin', v);

  const NAV = [
    ['', [['overview', 'Panel', 'home']]],
    ['Personas', [['users', 'Usuarios', 'users'], ['support', 'Soporte', 'send']]],
    ['Negocio', [['plans', 'Planes y precios', 'card'], ['access', 'Accesos', 'lock'], ['finance', 'Finanzas', 'chart']]],
    ['Plataforma', [['operations', 'Supervisión', 'activity'], ['tos', 'Términos', 'file']]],
  ];
  const ALL = NAV.flatMap(([, items]) => items);

  const shell = (view, title, action, body) => {
    const active = { 'user-status': 'users', ticket: 'support' }[view] || view;
    const label = ALL.find(([id]) => id === active)[1];
    return `<div class="ad-bar">${icon('shield', '')}<b>Modo administración</b><a href="${P.href('home')}">Salir</a></div>
      <section class="pc ad">
        <nav class="ad-nav" aria-label="Secciones de administración">${NAV.map(([group, items]) => `<div>${group ? `<h2>${group}</h2>` : ''}${items.map(([id, l, ic]) => `<a href="${href(id)}"${id === active ? ' aria-current="page"' : ''}>${icon(ic)}${l}</a>`).join('')}</div>`).join('')}</nav>
        <button class="pc-select ad-picker" data-noop aria-haspopup="listbox"><span>Sección</span><b>${label}</b>${icon('chevron-down')}</button>
        <div class="ad-body"><header class="ad-head"><h1>${title}</h1>${action || ''}</header>${body}</div>
      </section>`;
  };

  const card = (title, body, action = '', cls = '') => `<section class="card pc-card ${cls}"><header class="pc-card-head"><h2>${title}</h2>${action}</header>${body}</section>`;
  const link = (label, to) => `<a class="pc-link" href="${to}">${label}${icon('chevron')}</a>`;
  const select = (label) => `<button class="pc-select" data-noop>${label}${icon('chevron-down')}</button>`;
  const search = (ph) => `<label class="pc-search">${icon('search')}<input type="search" placeholder="${ph}" aria-label="${ph}"></label>`;
  const pager = (label) => `<nav class="ad-pager" aria-label="Páginas"><button class="icon-btn" disabled aria-label="Página anterior">${icon('chevron-left', '')}</button><span class="num">${label}</span><button class="icon-btn" data-noop aria-label="Página siguiente">${icon('chevron', '')}</button></nav>`;
  const initials = (n) => n.split(' ').map((w) => w[0]).slice(0, 2).join('');

  // --------------------------------------------------------------- usuarios
  const STATUS = { active: ['ok', 'Activa'], inactive: ['', 'Inactiva'], pause: ['amber', 'Pausada'], blocked: ['rose', 'Bloqueada'], suspended: ['rose', 'Suspendida'] };
  const USERS = [
    ['Ana Gómez', 'ana.gomez@correo.com', 'Entrenador', 'active', '03/11/2026'],
    ['Bruno Salas', 'bruno@correo.com', 'Corredor', 'active', '01/11/2026'],
    ['Carolina Paz', 'carolina.paz@correo.com', 'Corredor', 'blocked', '28/10/2026'],
    ['Demo Paceron', 'demo@paceron.com', 'Entrenador, Administrador', 'active', '14/03/2025', true],
    ['Diego Herrera', 'diego@correo.com', 'Corredor', 'active', '22/10/2026'],
    ['Elena Quiroga', 'elena.quiroga@correo.com', 'Corredor, Entrenador', 'active', '19/10/2026'],
    ['Federico Luna', 'fede.luna@correo.com', 'Corredor', 'pause', '15/10/2026'],
    ['Gabriela Torres', 'gabi.torres@correo.com', 'Corredor', 'inactive', '09/10/2026'],
    ['Hernán Ortiz', 'hernan@correo.com', 'Entrenador', 'suspended', '02/10/2026'],
    ['Inés Maldonado', 'ines.m@correo.com', 'Corredor', 'active', '28/09/2026'],
  ];
  const statusPill = (s) => `<span class="pill ${STATUS[s][0] ? `pill-${STATUS[s][0]}` : ''}">${STATUS[s][1]}</span>`;

  const usersBody = () => `<div class="pc-tools">${search('Buscar por nombre o email')}${select('Todos los estados')}${select('Todos los roles')}</div>
    <section class="card flush pc-roster">
      <table class="table"><thead><tr><th>Usuario</th><th>Roles</th><th>Estado</th><th>Alta</th><th><span class="pc-sr">Acciones</span></th></tr></thead>
      <tbody>${USERS.map(([n, e, r, s, d, me]) => `<tr>
        <td><span class="tm-person"><span class="avatar">${initials(n)}</span><span><b>${n}${me ? ' (vos)' : ''}</b><small>${e}</small></span></span></td>
        <td>${r}</td><td>${statusPill(s)}</td><td class="num">${d}</td>
        <td class="right">${me ? '' : `<a class="icon-btn" href="${href('user-status')}" aria-label="Acciones de ${n}">${icon('more', '')}</a>`}</td></tr>`).join('')}</tbody></table>
      <div class="pc-people">${USERS.map(([n, e, r, s, , me]) => `<div class="row"><span class="avatar">${initials(n)}</span>
        <span class="row-main"><b>${n}${me ? ' (vos)' : ''}</b><small>${e}</small><small>${r}</small></span>${statusPill(s)}
        ${me ? '<span class="ad-noact"></span>' : `<a class="icon-btn" href="${href('user-status')}" aria-label="Acciones de ${n}">${icon('more', '')}</a>`}</div>`).join('')}</div>
    </section>${pager('1 a 10 de 312')}`;

  const statusDialog = () => {
    const options = [
      ['active', 'Usa la app con normalidad.'],
      ['pause', 'La cuenta queda en pausa.'],
      ['inactive', 'La cuenta queda inactiva.'],
      ['suspended', 'No puede iniciar sesión.'],
      ['blocked', 'No puede iniciar sesión.'],
    ];
    return `<div class="ad-veil"><div class="ad-dialog" role="dialog" aria-modal="true" aria-labelledby="ad-dialog-title">
      <h2 id="ad-dialog-title">Cambiar estado de la cuenta</h2>
      <p class="ad-who"><span class="avatar">BS</span><span><b>Bruno Salas</b><small>bruno@correo.com · hoy está activa</small></span></p>
      <fieldset><legend class="pc-sr">Nuevo estado</legend>${options.map(([id, d]) => `<label><input type="radio" name="st"${id === 'blocked' ? ' checked' : ''}><span><b>${STATUS[id][1]}</b><small>${d}</small></span></label>`).join('')}</fieldset>
      <p class="ad-audit">El cambio queda registrado con tu usuario.</p>
      <footer><a class="btn btn-ghost" href="${href('users')}">Cancelar</a><button class="btn is-danger" data-noop>Bloquear cuenta</button></footer>
    </div></div>`;
  };

  // ------------------------------------------------------------------ panel
  const TICKETS = [
    ['No puedo conectar Mercado Pago', 'Ana Gómez', 'hace 40 min', 'Sin asignar'],
    ['Me cobraron dos veces la cuota', 'Diego Herrera', 'hace 3 h', 'Sin asignar'],
    ['El GPS no registra la distancia', 'Inés Maldonado', 'ayer', 'Demo Paceron'],
    ['Quiero cambiar mi email', 'Elena Quiroga', 'ayer', 'Demo Paceron'],
    ['No me llega el código de recuperación', 'Federico Luna', '29 nov', 'Sin asignar'],
  ];
  const ticketRow = ([t, who, when, to], current) => `<a class="row pc-next ad-ticket" href="${href('ticket')}"${current ? ' aria-current="true"' : ''}>
    <span class="row-main"><b>${t}</b><small>${who} · ${when}</small></span><span class="pill${to === 'Sin asignar' ? ' pill-amber' : ''}">${to}</span></a>`;

  const figures = (rows) => `<dl class="pc-figures ad-figures">${rows.map(([l, v, u, to]) => `<div><dt>${l}</dt><dd class="num">${v}${u ? `<small>${u}</small>` : ''}</dd>${to ? link('Ver', href(to)) : ''}</div>`).join('')}</dl>`;

  const overview = () => `${figures([
    ['Conectados ahora', '23', '', 'operations'],
    ['Sesiones en vivo', '4', '', 'operations'],
    ['Altas esta semana', '14', '3 hoy', 'users'],
    ['Tickets abiertos', '5', '3 sin asignar', 'support'],
    ['Cobrado en noviembre', '$ 1,84 M', '+12 % vs. octubre', 'finance'],
  ])}
  <div class="pc-cols">
    ${card('Tickets abiertos', `<div class="list">${TICKETS.map((t) => ticketRow(t)).join('')}</div>`, link('Soporte', href('support')))}
    ${card('Últimos cambios', `<ol class="ad-log">${[
    ['Demo Paceron bloqueó a Carolina Paz', 'hoy, 10:20'],
    ['Demo Paceron dio el rol administrador a Elena Quiroga', 'ayer, 17:05'],
    ['Elena Quiroga cambió el precio de Premium', '28 nov, 09:12'],
    ['Demo Paceron suspendió a Hernán Ortiz', '27 nov, 15:48'],
  ].map(([t, w]) => `<li><b>${t}</b><small>${w}</small></li>`).join('')}</ol>`)}
  </div>`;

  // ---------------------------------------------------------------- soporte
  const support = (open) => `${open ? `<a class="pc-link ad-backlink" href="${href('support')}">${icon('chevron-left')}Tickets</a>` : ''}<nav class="pc-tabs" aria-label="Estado de los tickets"><a href="${href('support')}" aria-current="page">Abiertos: 5</a><a href="${href('support')}">En curso: 2</a><a href="${href('support')}">Resueltos</a></nav>
    <div class="ad-split${open ? ' is-open' : ''}">
      <section class="card ad-tickets"><div class="list">${TICKETS.map((t, i) => ticketRow(t, i === 0)).join('')}</div></section>
      <section class="card ad-detail">
        <header><div><h2>No puedo conectar Mercado Pago</h2><p>Ana Gómez · ana.gomez@correo.com</p></div>${select('Asignar')}</header>
        <div class="ad-thread">
          <div><p>Hola, cuando toco Conectar se abre la ventana, inicio sesión y vuelve a decir «No conectada».</p><small>Ana Gómez, 10:02</small></div>
          <div><p>Probé en Chrome y en la app, pasa lo mismo en los dos.</p><small>Ana Gómez, 10:04</small></div>
        </div>
        <form onsubmit="return false"><textarea rows="3" placeholder="Escribí una respuesta" aria-label="Respuesta"></textarea>
          <footer><button class="btn btn-ghost" data-noop>Marcar como resuelto</button><button class="btn btn-primary" data-noop>Responder</button></footer></form>
      </section>
    </div>`;

  // -------------------------------------------------------- planes y accesos
  const plans = () => `<div class="ad-split is-plans">
      <section class="card ad-tickets">
        <h2 class="ad-sub">Entrenador</h2><div class="list">
          <a class="row ad-ticket" href="${href('plans')}"><span class="row-main"><b>Base</b><small>Orden 1</small></span><b class="num">Gratis</b></a>
          <a class="row ad-ticket" href="${href('plans')}" aria-current="true"><span class="row-main"><b>Premium</b><small>Orden 2</small></span><b class="num">$ 12.000</b></a></div>
        <h2 class="ad-sub">Corredor</h2><div class="list">
          <a class="row ad-ticket" href="${href('plans')}"><span class="row-main"><b>Base</b><small>Único plan del rol</small></span><b class="num">Gratis</b></a></div>
      </section>
      <section class="card ad-detail">
        <header><div><h2>Premium, entrenador</h2><p>Última edición: 28 nov, Elena Quiroga</p></div></header>
        <form class="ad-form" onsubmit="return false">
          <label class="ad-check"><input type="checkbox" checked><span><b>Requiere pago</b><small>Sin tildar, el plan es gratis.</small></span></label>
          <div class="ad-pair"><label><span>Precio mensual</span><input value="$ 12.000" inputmode="numeric"></label><label><span>Orden</span><input value="2" inputmode="numeric"></label></div>
          <label><span>Descripción (opcional)</span><textarea rows="3">Más de un equipo, límite de corredores ampliado y planes de entrenamiento sin restricciones.</textarea></label>
          <p class="ad-audit">El cambio queda registrado con tu usuario.</p>
          <footer><button class="btn btn-ghost" data-noop>Descartar</button><button class="btn btn-primary" data-noop>Guardar cambios</button></footer>
        </form>
      </section></div>`;

  // Solo «Crear equipos» existe en el backend; el resto son ejemplos.
  const PERMS = [
    ['Crear equipos', 1, 1], ['Más de un equipo', 0, 1], ['Límite de corredores ampliado', 0, 1],
    ['Planes de entrenamiento', 1, 1], ['Dashboard de rendimiento', 1, 1], ['Asistente de IA', 0, 1],
  ];
  const toggle = (on, label, disabled) => `<input type="checkbox" class="ad-switch" role="switch" aria-label="${label}"${on ? ' checked' : ''}${disabled ? ' disabled' : ''}>`;
  const access = () => `<section class="card flush ad-matrix"><table class="table">
      <thead><tr><th>Permiso</th><th>Corredor<br><b>Base</b></th><th>Entrenador<br><b>Base</b></th><th>Entrenador<br><b>Premium</b></th></tr></thead>
      <tbody>${PERMS.map(([l, b, p]) => `<tr><th scope="row">${l}</th><td>${toggle(0, `${l}, Corredor Base`, true)}</td><td>${toggle(b, `${l}, Entrenador Base`)}</td><td>${toggle(p, `${l}, Entrenador Premium`)}</td></tr>`).join('')}</tbody></table></section>
    <p class="pc-foot">El plan Base de corredor no admite permisos, por eso su columna está bloqueada.</p>`;

  // --------------------------------------------------------------- finanzas
  const MONTHS = [['Jun', 0.92, 0.05], ['Jul', 1.08, 0.12], ['Ago', 1.02, 0.08], ['Sep', 1.41, 0.21], ['Oct', 1.64, 0.1], ['Nov', 1.84, 0.26]];
  const finance = () => `${figures([
    ['Cobrado, bruto', '$ 1,84 M', '122 cuotas'], ['Comisión de Paceron', '$ 92.000', '5 %'], ['Adeudado', '$ 262.000', '17 cuotas'], ['Rechazado', '$ 45.000', '3 cuotas'],
  ])}
  <div class="pc-cols">
    ${card('Cobros por entrenador', `<div class="ad-trainers">
      <details open><summary>${icon('chevron')}<b>Ana Gómez</b><span class="bar" aria-hidden="true"><span style="width:100%"></span></span><b class="num">$ 412.000</b></summary>
        <p><span>Pista 10K</span><span class="num">$ 262.000</span></p><p><span>Runners del Parque</span><span class="num">$ 150.000</span></p></details>
      ${[['Elena Quiroga', 82, '$ 338.000'], ['Demo Paceron', 46, '$ 189.000'], ['Hernán Ortiz', 31, '$ 127.500']].map(([n, w, a]) => `<details><summary>${icon('chevron')}<b>${n}</b><span class="bar" aria-hidden="true"><span style="width:${w}%"></span></span><b class="num">${a}</b></summary><p><span>Un equipo</span><span class="num">${a}</span></p></details>`).join('')}
    </div>`, select('Noviembre'))}
    ${card('Últimos 6 meses', `<div class="pf-legend-inline"><span><i class="is-a"></i>Cobrado</span><span><i class="ad-due"></i>Adeudado</span><span>millones de $</span></div>
      <div class="ad-chart">${MONTHS.map(([m, c, d]) => `<div role="img" aria-label="${m}: cobrado ${P.decimals(c, 2)} millones, adeudado ${P.decimals(d, 2)}"><b class="num">${P.decimals(c, 2)}</b><span><i style="height:${(c / 1.84) * 100}%"></i><i class="ad-due" style="height:${(d / 1.84) * 100}%"></i></span><small>${m}</small></div>`).join('')}</div>`)}
  </div>`;

  // ------------------------------------------------- supervisión y términos
  const operations = () => `<div class="pc-cols">
    ${card('Conectados ahora: 23', `<div class="list">${USERS.filter((u) => u[3] === 'active').map(([n, , r], i) => `<div class="row"><span class="avatar">${initials(n)}</span><span class="row-main"><b>${n}</b><small>${r}</small></span><small class="muted">${i === 0 ? 'recién' : `hace ${Math.min(i, 4)} min`}</small></div>`).join('')}</div><p class="pc-foot">Usuarios con actividad en los últimos 5 minutos.</p>`, link('Ver todos', href('users')))}
    ${card('Sesiones en vivo: 4', `<div class="list">${[['Fondo suave', 'Runners Mendoza · General', '07:00'], ['Series 400 m', 'Pista 10K · Avanzado', '07:15'], ['Tempo run', 'Trail Norte · General', '07:30'], ['Rodaje largo', 'Runners del Parque · General', '07:30']].map(([t, s, h]) => `<div class="row"><span class="row-main"><b>${t}</b><small>${s}</small></span><span class="num muted">${h}</span></div>`).join('')}</div>`)}
  </div>`;

  const tos = () => `<div class="pc-cols">
    ${card('Versiones publicadas', `<div class="ad-versions">${[
    ['Versión 3', 'Vigente desde el 24 nov 2026', 'Aclara la comisión por cobros y el uso de ubicación.', 78, '243 de 312'],
    ['Versión 2', 'Del 10 sep al 23 nov 2026', 'Suma las condiciones de pago con Mercado Pago.', 100, '287 de 287'],
    ['Versión 1', 'Del 14 mar al 9 sep 2026', 'Primera publicación.', 100, '190 de 190'],
  ].map(([v, d, s, p, q]) => `<article><div><h3>${v}</h3><small>${d}</small><p>${s}</p></div><div><b class="num">${q}</b><small>la aceptaron</small><span class="bar" aria-hidden="true"><span style="width:${p}%"></span></span></div></article>`).join('')}</div>`)}
    ${card('Al publicar una versión', '<p class="ad-text">Todos los usuarios ven los términos nuevos al entrar y no pueden seguir hasta aceptarlos.</p><p class="ad-text">Antes de publicar vas a ver una vista previa y a cuántas personas alcanza.</p>')}
  </div>`;

  const primary = (label, ic) => `<button class="btn btn-primary" data-noop>${icon(ic)}${label}</button>`;
  const VIEWS = {
    overview: () => shell('overview', 'Panel', '', overview()),
    users: () => shell('users', 'Usuarios', '', usersBody()),
    'user-status': () => shell('user-status', 'Usuarios', '', usersBody()) + statusDialog(),
    support: () => shell('support', 'Soporte', '', support()),
    ticket: () => shell('ticket', 'Soporte', '', support(true)),
    plans: () => shell('plans', 'Planes y precios', '', plans()),
    access: () => shell('access', 'Accesos', '', access()),
    finance: () => shell('finance', 'Finanzas', '', finance()),
    operations: () => shell('operations', 'Supervisión', '', operations()),
    tos: () => shell('tos', 'Términos y condiciones', primary('Publicar versión', 'plus'), tos()),
  };
  window.SCREENS.paceron.admin = (ctx) => (VIEWS[ctx.view] || VIEWS.overview)();
})();
