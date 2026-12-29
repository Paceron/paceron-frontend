(function () {
  const q = new URLSearchParams(window.location.search);
  const body = document.body;
  const dir = body.dataset.dir || 'base';
  const role = q.get('role') === 'runner' ? 'runner' : 'trainer';
  const theme = q.get('theme') === 'light' || q.get('theme') === 'dark' ? q.get('theme') : (body.dataset.defaultTheme || 'dark');
  const screen = q.get('screen') || 'home';
  // Una dirección puede fusionar dos vistas y ocultar la que sobra (`hideIn`).
  const visibleView = (v) => (!v.roles || v.roles.includes(role)) && !(v.hideIn || []).includes(dir);
  const meta = (window.SCREENS_META || []).find((m) => m.id === screen) || { id: 'home', label: 'Inicio' };
  const views = (meta.views || []).filter(visibleView);
  const view = views.some((v) => v.id === q.get('view')) ? q.get('view') : (views[0] ? views[0].id : '');

  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.role = role;
  document.documentElement.dataset.dir = dir;
  // Anotaciones de diseño (`data-doc`): ocultas salvo que se pidan.
  const notes = q.get('notes') === '1';
  if (notes) document.documentElement.dataset.notes = '1';
  if (q.get('menu') === '1') body.dataset.menu = 'open';
  document.title = `${meta.label} · Paceron ${dir}`;

  const ICONS = {
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    panel: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M9.5 4.5v15"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
    arrow: '<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'chevron-left': '<path d="m15 18-6-6 6-6"/>',
    home: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6.5 10v9h11v-9"/><path d="M10 19v-5h4v5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M16 5.5a3 3 0 0 1 0 5.8M17 14a5 5 0 0 1 3.5 5"/>',
    trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 21h8"/>',
    activity: '<path d="M3 12h4l2-6 4 12 2-6h6"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    alert: '<path d="M12 4 3 20h18L12 4Z"/><path d="M12 9v5M12 17h.01"/>',
    pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    card: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18M7 15h4"/>',
    user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
    camera: '<path d="M4 8h3l1.5-2h7L17 8h3v11H4V8Z"/><circle cx="12" cy="13" r="3.2"/>',
    whistle: '<circle cx="8" cy="14" r="5"/><path d="M12.5 11H21v4h-5.5"/><path d="M3 10h5"/>',
    mobile: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    phone: '<path d="M6 3h3l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2Z"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.6-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.6V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.6 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Z"/><path d="M5 17h14"/>',
    qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h3v3h-3zM20 14v6M17 20h3"/>',
    play: '<path d="M8 5v14l11-7L8 5Z"/>',
    pause: '<path d="M9 5v14M15 5v14"/>',
    flag: '<path d="M6 21V4"/><path d="M6 5h9l-1.5 3L15 11H6"/>',
    download: '<path d="M12 4v10"/><path d="m8 10 4 4 4-4"/><path d="M5 19h14"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m14 6 4 4"/>',
    trash: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5h10"/>',
    more: '<circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/>',
    map: '<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2V6Z"/><path d="M9 4v14M15 6v14"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>',
    logout: '<path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h9"/>',
    switch: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
    flame: '<path d="M12 3s5 4 5 9a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3 1-5.5 1-7.5Z"/>',
    medal: '<circle cx="12" cy="15" r="5"/><path d="m8 4 2 5M16 4l-2 5"/>',
    send: '<path d="M4 12 20 4l-4 16-4-7-8-1Z"/>',
    sort: '<path d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3"/>',
    'check-circle': '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    skip: '<circle cx="12" cy="12" r="8.5"/><path d="M8 12h8M16 9v6"/>',
    circle: '<circle cx="12" cy="12" r="8.5"/>',
    'circle-half': '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill="currentColor" stroke="none"/>',
    scale: '<path d="M12 4v16M6 20h12"/><path d="m12 6-5 6h10l-5-6Z"/>',
    history: '<path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 5v5h5"/><path d="M12 8v4l3 2"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-.6 4"/><path d="M20 5v6h-6"/>',
    file: '<path d="M6 3h8l4 4v14H6V3Z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/>',
    run: '<circle cx="14" cy="5" r="2"/><path d="m9 20 2.5-5-2-2 1-4 3 2 3 1"/><path d="m13.5 15 3 5"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
    stop: '<circle cx="12" cy="12" r="8.5"/><rect x="9" y="9" width="6" height="6" rx="1"/>',
    spark: '<path d="M12 3.5c.7 4.6 3.4 7.3 8 8-4.6.7-7.3 3.4-8 8-.7-4.6-3.4-7.3-8-8 4.6-.7 7.3-3.4 8-8Z"/><path d="M19 3v4M17 5h4"/>',
    shield: '<path d="M12 3 5 6v5.5c0 4.5 3 7.8 7 9.5 4-1.7 7-5 7-9.5V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>',
    walk: '<circle cx="13" cy="4.2" r="1.7"/><path d="m11 21 1.6-5.4-2.2-2.2.9-4.2 2.8 1.6 1.8 2.6"/><path d="m14.6 15.6 2.4 5.4"/><path d="M8.6 21h2.6"/>',
    yoga: '<circle cx="12" cy="4.4" r="1.7"/><path d="M12 8v4.5"/><path d="M6.5 20 12 12.5 17.5 20"/><path d="M4 11.5h16"/>',
    speedometer: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5"/><path d="M12 4v1.6M4.7 8.6l1.4.8M19.3 8.6l-1.4.8"/>',
    'speedometer-slow': '<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l2.4-5.8"/><path d="M12 4v1.6M4.7 8.6l1.4.8M19.3 8.6l-1.4.8"/>',
    'speedometer-medium': '<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l3.6-4.8"/><path d="M12 4v1.6M4.7 8.6l1.4.8M19.3 8.6l-1.4.8"/>',
  };

  const sprite = `<svg width="0" height="0" style="position:absolute;overflow:hidden" aria-hidden="true">${Object.entries(ICONS)
    .map(([id, path]) => `<symbol id="i-${id}" viewBox="0 0 24 24">${path}</symbol>`)
    .join('')}</svg>`;

  window.PACERON = window.PACERON || {};
  PACERON.icon = (name, cls) => `<svg class="icon${cls ? ' ' + cls : ''}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  // «12 de 18» con su barra: la proporción se ve sin hacer la cuenta.
  PACERON.part = (done, total) => `<span class="bar part" role="img" aria-label="${Math.round((done / total) * 100)} %"><span style="width:${(done / total) * 100}%"></span></span>`;
  PACERON.ring = (value, size = 68, stroke = 7) => {
    const r = (size - stroke - 2) / 2;
    const c = 2 * Math.PI * r;
    return `<svg viewBox="0 0 ${size} ${size}" aria-hidden="true">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="${stroke}"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--chart-line)" stroke-width="${stroke}"
        stroke-linecap="round" stroke-dasharray="${(c * value) / 100} ${c}"/>
    </svg>`;
  };
  PACERON.href = (target, nextView) => {
    const p = new URLSearchParams({ screen: target, role, theme });
    const targetMeta = (window.SCREENS_META || []).find((m) => m.id === target);
    const targetViews = (targetMeta && targetMeta.views ? targetMeta.views : []).filter(visibleView);
    if (notes) p.set('notes', '1');
    if (q.get('side')) p.set('side', q.get('side'));
    if (nextView) p.set('view', nextView);
    else if (targetViews.length) p.set('view', targetViews[0].id);
    return `?${p.toString()}`;
  };

  const d = PACERON.data[role];
  const NAV = [
    { id: 'home', label: 'Inicio', icon: 'home' },
    { id: 'team', label: 'Equipos', icon: 'users' },
    role === 'trainer' ? { id: 'catalog', label: 'Catálogo', icon: 'book' } : null,
    { id: 'calendar', label: 'Entrenamientos', icon: 'calendar' },
    role === 'trainer' ? { id: 'attendance', label: 'Asistencia', icon: 'qr' } : null,
    { id: 'finances', label: 'Finanzas', icon: 'card' },
  ].filter(Boolean);
  const NAV_ACTIVE = { history: 'calendar', performance: 'team', session: 'calendar' };
  const activeId = NAV_ACTIVE[screen] || screen;

  const navHtml = NAV.map((item) => `<a href="${PACERON.href(item.id)}"${item.id === activeId ? ' aria-current="page"' : ''}>${PACERON.icon(item.icon, 'icon-sm')}${item.label}</a>`).join('');

  // Asistente y Administración solo están en la propuesta, para el entrenador.
  const modules = dir === 'paceron' && role === 'trainer';

  const drawerHtml = `
    <div class="drawer-veil" data-drawer-close>
      <aside class="drawer" role="dialog" aria-label="Menú">
        <div class="drawer-user">
          <span class="avatar">${d.user.initials}</span>
          <div>
            <b>${d.user.name}</b>
            <small>${d.user.role} · ${d.team.name}</small>
          </div>
        </div>
        <nav>${navHtml}${modules ? `<a href="${PACERON.href('assistant')}"${screen === 'assistant' ? ' aria-current="page"' : ''}>${PACERON.icon('spark', 'icon-sm')}Asistente IA</a>` : ''}</nav>
        <div class="drawer-foot">
          <a href="${PACERON.href('home')}&role=${role === 'trainer' ? 'runner' : 'trainer'}">${PACERON.icon('switch', 'icon-sm')}Cambiar a ${role === 'trainer' ? 'corredor' : 'entrenador'}</a>
          <a href="?${new URLSearchParams({ screen, role, theme: theme === 'dark' ? 'light' : 'dark' })}">${PACERON.icon(theme === 'dark' ? 'sun' : 'moon', 'icon-sm')}Tema ${theme === 'dark' ? 'claro' : 'oscuro'}</a>
          <a href="${PACERON.href('profile')}">${PACERON.icon('user', 'icon-sm')}Ver perfil</a>
          ${modules ? `<a href="${PACERON.href('admin')}">${PACERON.icon('shield', 'icon-sm')}Administración</a>` : ''}
          <a href="#" data-noop>${PACERON.icon('logout', 'icon-sm')}Cerrar sesión</a>
        </div>
      </aside>
    </div>`;

  const headerHtml = `
    <header class="topbar">
      <button class="icon-btn hamburger" data-menu-open aria-label="Abrir menú">${PACERON.icon('menu')}</button>
      <a class="brand" href="${PACERON.href('home')}">
        <img src="assets/paceron-symbol-transparent.png" alt="">
        <span>Paceron</span>
      </a>
      <nav class="nav" aria-label="Principal">${navHtml}</nav>
      <div class="top-actions">
        ${modules ? `<a class="icon-btn" href="${PACERON.href('assistant')}" aria-label="Asistente IA"${screen === 'assistant' ? ' aria-current="page"' : ''}>${PACERON.icon('spark')}</a>` : ''}
        <button class="icon-btn" aria-label="Notificaciones">${PACERON.icon('bell')}<span class="dot"></span></button>
        <a class="user-pill" href="${PACERON.href('profile')}">
          <span class="avatar">${d.user.initials}</span>
          <span class="meta"><b>${d.user.name}</b><small>${d.user.role}</small></span>
        </a>
      </div>
    </header>`;

  // Paceron: barra lateral. Ancha o compacta desde 1200 px (se recuerda);
  // siempre compacta entre 700 y 1199, y en el teléfono, el menú desplegable.
  const sideWide = window.matchMedia('(min-width: 1200px)');
  const readSide = () => {
    if (q.get('side')) return q.get('side');
    try { return localStorage.getItem('paceron-side') || 'wide'; } catch { return 'wide'; }
  };
  let sidePref = readSide();
  const applySide = () => {
    const wide = sideWide.matches && sidePref !== 'mini';
    document.documentElement.dataset.side = wide ? 'wide' : 'mini';
    document.querySelectorAll('[data-side-toggle]').forEach((el) => {
      el.setAttribute('aria-expanded', String(wide));
      el.setAttribute('aria-label', wide ? 'Contraer el menú' : 'Expandir el menú');
      el.dataset.tip = wide ? 'Contraer' : 'Expandir';
    });
  };
  const sideLink = (item) => `<a class="side-item" href="${item.href}" aria-label="${item.label}" data-tip="${item.label}"${item.on ? ' aria-current="page"' : ''}>${PACERON.icon(item.icon, '')}<span>${item.label}</span>${item.dot ? '<i class="side-dot"></i>' : ''}</a>`;
  const otherRole = role === 'trainer' ? 'corredor' : 'entrenador';
  const sideHtml = dir === 'paceron' ? `<aside class="side" aria-label="Menú principal">
      <div class="side-top">
        <a class="brand" href="${PACERON.href('home')}" aria-label="Paceron, ir a Inicio"><img src="assets/paceron-symbol-transparent.png" alt=""><span>Paceron</span></a>
        <button class="side-item side-toggle" data-side-toggle>${PACERON.icon('panel', '')}</button>
      </div>
      <nav class="side-nav" aria-label="Principal">${NAV.map((item) => sideLink({ ...item, href: PACERON.href(item.id), on: item.id === activeId })).join('')}</nav>
      ${modules ? `<nav class="side-nav is-more" aria-label="Herramientas">${sideLink({ label: 'Asistente IA', icon: 'spark', href: PACERON.href('assistant'), on: screen === 'assistant' })}${sideLink({ label: 'Administración', icon: 'shield', href: PACERON.href('admin'), on: screen === 'admin' })}</nav>` : ''}
      <div class="side-foot">
        <button class="side-item" data-noop aria-label="Notificaciones, hay sin leer" data-tip="Notificaciones">${PACERON.icon('bell', '')}<span>Notificaciones</span><i class="side-dot"></i></button>
        ${sideLink({ label: `Tema ${theme === 'dark' ? 'claro' : 'oscuro'}`, icon: theme === 'dark' ? 'sun' : 'moon', href: `?${new URLSearchParams({ screen, view, role, theme: theme === 'dark' ? 'light' : 'dark' })}` })}
        <div class="side-user">
          <a href="${PACERON.href('profile')}" aria-label="Mi perfil" data-tip="Mi perfil"${screen === 'profile' ? ' aria-current="page"' : ''}><span class="avatar">${d.user.initials}</span><span class="meta"><b>${d.user.name}</b><small>${d.user.role}</small></span></a>
          <a class="side-role" href="?${new URLSearchParams({ screen: 'home', role: role === 'trainer' ? 'runner' : 'trainer', theme })}" aria-label="Cambiar a ${otherRole}" data-tip="Cambiar a ${otherRole}">${PACERON.icon('switch', '')}</a>
        </div>
      </div>
    </aside>` : '';

  const renderer = (window.SCREENS[dir] || {})[screen];
  const ctx = { dir, role, theme, screen, view, d, meta };
  const content = typeof renderer === 'function'
    ? renderer(ctx)
    : `<section class="page">
        <header class="page-head">
          <div><h1>${meta.label}</h1><p class="sub">Esta pantalla todavía no está maquetada en la dirección ${dir}.</p></div>
        </header>
        <div class="empty">${PACERON.icon('clock', 'icon-lg')}En construcción para la etapa en curso.</div>
      </section>`;

  const app = document.getElementById('app');
  app.innerHTML = `${sprite}${drawerHtml}${sideHtml}${headerHtml}<main class="main">${content}</main>`;

  if (sideHtml) {
    applySide();
    sideWide.addEventListener('change', applySide);
  }

  // El avatar toma el color del grupo de esa persona (vista del entrenador).
  if (role === 'trainer' && window.TEAM) {
    const byInitials = Object.fromEntries(window.TEAM.trainer.roster.map((r) => [r.initials, r.group]));
    app.querySelectorAll('main .avatar').forEach((el) => {
      const group = byInitials[el.textContent.trim()];
      if (group) el.dataset.g = { General: 1, Avanzado: 2 }[group];
    });
  }

  // Pestañas que no entran: la activa queda a la vista.
  app.querySelectorAll('main .tabs').forEach((tabs) => {
    const on = tabs.querySelector('[aria-current]');
    if (on && tabs.scrollWidth > tabs.clientWidth) tabs.scrollLeft = on.getBoundingClientRect().left - tabs.getBoundingClientRect().left - 24;
  });

  // Pista: título y pestañas viven en una banda verde continua con la barra.
  const pageEl = app.querySelector('.main > .page');
  if (dir === 'pista' && pageEl) {
    const inBand = '.cg-back, .page-head, .p-head, .tm-head, .pf-tabs, .cg-bar, .fi-bar, .tm-bar:has(> .tabs)';
    const band = document.createElement('div');
    band.className = 'band';
    while (pageEl.firstElementChild && pageEl.firstElementChild.matches(inBand)) band.append(pageEl.firstElementChild);
    if (band.children.length) pageEl.prepend(band);
  }

  app.addEventListener('click', (event) => {
    if (event.target.closest('[data-side-toggle]')) {
      // En tablet no hay lugar para la versión ancha: se abre por encima.
      if (!sideWide.matches) { body.dataset.menu = 'open'; return; }
      sidePref = document.documentElement.dataset.side === 'wide' ? 'mini' : 'wide';
      try { localStorage.setItem('paceron-side', sidePref); } catch { /* sin almacenamiento, dura lo que la página */ }
      document.documentElement.dataset.sideAnim = '1';
      applySide();
      return;
    }
    if (event.target.closest('[data-menu-open]')) {
      body.dataset.menu = 'open';
      return;
    }
    if (event.target.closest('[data-drawer-close]') && !event.target.closest('.drawer')) {
      delete body.dataset.menu;
      return;
    }
    // Panel de filtros y calidad: se abre desde la flecha o desde sus pestañas.
    const util = event.target.closest('.pf-util-toggle, .pf-utab');
    if (util) {
      const panel = util.closest('.pf-util');
      panel.classList.toggle('is-collapsed', util.matches('.pf-utab') ? false : undefined);
      const toggle = panel.querySelector('.pf-util-toggle');
      if (toggle) toggle.setAttribute('aria-expanded', String(!panel.classList.contains('is-collapsed')));
    }
    if (event.target.closest('[data-noop]')) event.preventDefault();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') delete body.dataset.menu;
  });
})();
