// Sesión en vivo de Base, Pista y Pulso. En la app es nativa para los dos
// roles: arriba de 600 px se muestra el aviso, nunca un tablero que no existe.
// Las tres comparten datos y controles; cambia qué manda en la pantalla.
(function () {
  const P = (window.PACERON = window.PACERON || {});
  const X = window.SESSION;
  const icon = (n, c = 'icon-sm') => P.icon(n, c);

  // Panel de filtros plegable: abierto en ancho si hay algo aplicado, cerrado en el
  // teléfono, donde el resumen lo dice sin empujar la lista fuera de la vista.
  P.fold = (count, summary, body, cls = '') => `<details class="fold ${cls}" ${count && window.innerWidth > 600 ? 'open' : ''}>
    <summary>${icon('filter')}<b>Filtros</b>${count ? `<span class="fold-count">${count}</span>` : ''}<span class="fold-sum">${summary}</span>${icon('chevron-down')}</summary>
    <div class="fold-body">${body}</div>
  </details>`;

  const DOCS = {
    runner: [
      ['Listo', '«Iniciar serie» y Saltear. Al tocar Play hay una cuenta de 3 s que se puede cancelar.'],
      ['En pausa', 'Saltear, Reanudar y Finalizar. Volver a la vista general también pausa.'],
      ['Sin GPS', 'La serie sigue, sin distancia.'],
      ['Sin conexión', 'Se guarda en el teléfono y se sincroniza al cerrar, con reintento si falla.'],
      ['Al finalizar una serie', 'Resumen con tiempo total, activo y distancia; «Siguiente» pasa a la próxima.'],
      ['Si el entrenador cierra', 'La sesión se corta y queda interrumpida, con lo registrado hasta ahí.'],
    ],
    trainer: [
      ['Finalizar', 'Si quedan corredores sin terminar, los nombra y pide confirmar: se cierra para todos.'],
      ['Mensajes', 'A todo el grupo o en respuesta a uno. No se borran, solo se oculta el hilo.'],
      ['Registros', 'Cada serie llega apenas se cierra. Se filtran por corredor.'],
      ['Mapa', 'Pantalla completa, recentrar y encuadrar a todos.'],
    ],
  };

  // Documentación de diseño: solo se ve con «Anotaciones» activadas.
  P.docs = (title, rows) => `<section class="doc-panel" data-doc><h2>${title}</h2><dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></section>`;

  const slide = (label, ic, cls = '') => `<button class="lv-slide ${cls}" data-noop aria-label="Deslizar para ${label.toLowerCase()}"><span>${icon(ic, 'icon-lg')}</span>${label}${icon('chevron')}</button>`;
  const open = (label, sub, ic) => `<button class="lv-open" data-noop>${icon(ic)}<span><b>${label}</b><small>${sub}</small></span>${icon('chevron-down', 'icon-sm lv-up')}</button>`;
  const head = (title, sub) => `<header class="lv-head"><button class="icon-btn" data-noop aria-label="Volver">${icon('chevron-left', '')}</button>
      <p><b>${title}</b><span>${sub}</span></p><span class="lv-conn">${icon('activity')}En vivo</span></header>`;
  const controls = () => `<div class="lv-controls">${slide('Pausar', 'pause')}${slide('Finalizar', 'flag', 'is-main')}</div>
      <button class="lv-cancel" data-noop>Mantené para cancelar la sesión</button>`;
  const sheets = () => `<div class="lv-sheets">${open('Mapa', '412 m en esta serie', 'map')}${open('Series', '3 de 5 de la sesión', 'check-circle')}</div>`;

  const L = X.live;
  const runner = {
    // Base: todo en una card, como el resto de la app.
    base: () => `${head(L.series.exercise, `Serie ${L.series.n} de ${L.series.of}`)}
      <div class="lv-card">
        <ol class="lv-sets">${[1, 2, 3, 4].map((n) => `<li class="${n < 3 ? 'is-done' : n === 3 ? 'is-now' : ''}">${n < 3 ? icon('check') : n}</li>`).join('')}</ol>
        <div class="lv-clock"><small>Tiempo de la serie</small><b class="num">${L.clock}</b></div>
        <div class="lv-dist"><b class="num">412 m</b><small>${icon('pin')}GPS activo</small></div>
      </div>${sheets()}${controls()}`,
    // Pista: el reloj es la cancha; abajo, los carriles de lo que sigue.
    pista: () => `<div class="lv-field">${head(L.series.exercise, `Serie ${L.series.n} de ${L.series.of}`)}
        <b class="lv-mega num">${L.clock}</b>
        <p class="lv-row"><span><b class="num">412 m</b>GPS activo</span><span><b class="num">1:40</b>objetivo</span><span><b class="num">${L.elapsed}</b>de sesión</span></p></div>
      <ol class="lv-lanes"><li class="is-done"><span>Hecho</span><b>400 m, serie 2</b><em class="num">1:41</em></li><li class="is-now"><span>Ahora</span><b>400 m, serie 3</b><em class="num">1:40</em></li><li><span>Sigue</span><b>400 m, serie 4</b><em class="num">1:40</em></li></ol>
      <div class="lv-grow"></div>${sheets()}${controls()}`,
    // Pulso: el anillo son las series; el centro, lo que está pasando.
    pulso: () => {
      const r = 132;
      const c = 2 * Math.PI * r;
      const seg = c / 4;
      const arcs = [0, 1, 2, 3].map((i) => `<circle class="${i < 2 ? 'is-done' : i === 2 ? 'is-now' : ''}" cx="150" cy="150" r="${r}" stroke-dasharray="${seg - 26} ${c - seg + 26}" stroke-dashoffset="${-(i * seg + 13)}"/>`).join('');
      return `${head(L.series.exercise, `Serie ${L.series.n} de ${L.series.of}`)}
      <div class="lv-ring"><svg viewBox="0 0 300 300" role="img" aria-label="Serie 3 de 4">${arcs}</svg>
        <div><b class="num">${L.clock}</b><strong class="num">412 m</strong><small>${icon('pin')}GPS activo</small></div></div>${sheets()}${controls()}`;
    },
  };

  const PEOPLE = X.participantsLive;
  const TONE = { rose: 'pill-rose', amber: 'pill-amber', ok: 'pill-ok', live: 'pill-accent' };
  const person = (p) => {
    const s = X.status(p.status);
    return `<button class="lv-person" data-noop><span class="avatar">${p.initials}</span><span><b>${p.name}</b><small>${p.activity}</small></span><span class="pill ${TONE[s.tone] || ''}">${s.label}</span></button>`;
  };
  const by = (...ids) => PEOPLE.filter((p) => ids.includes(p.status));
  const watch = by('paused', 'disconnected', 'not_joined');
  const rest = by('in_progress', 'connected', 'finished');
  const quick = () => `<div class="lv-quick">${[['Mapa', 'map'], ['Asistencia', 'qr'], ['Mensajes', 'send'], ['Registros', 'file']].map(([l, i]) => `<button data-noop>${icon(i, '')}${l}</button>`).join('')}</div>${slide('Finalizar para todos', 'flag', 'is-end')}`;

  const trainer = {
    base: () => `${head(X.meta.title, `${X.meta.group} · ${X.meta.time}`)}<div class="lv-scroll"><div class="lv-card is-list"><h2>Corredores <span class="num">${PEOPLE.length}</span></h2>${[...watch, ...rest].map(person).join('')}</div></div>${quick()}`,
    pista: () => `<div class="lv-field is-slim">${head(X.meta.title, `${X.meta.group} · ${X.meta.time}`)}
        <p class="lv-row"><span><b class="num">${L.elapsed}</b>de sesión</span><span><b class="num">${rest.length}</b>al día</span><span><b class="num">${watch.length}</b>para mirar</span></p></div>
      <div class="lv-scroll"><h2>Para mirar</h2>${watch.map(person).join('')}<h2>Al día</h2>${rest.map(person).join('')}</div>${quick()}`,
    pulso: () => `${head(X.meta.title, `${X.meta.group} · ${X.meta.time}`)}
      <div class="lv-pulse"><div role="img" aria-label="Estado de los 6 corredores">${[...rest, ...watch].map((p) => `<i data-tone="${X.status(p.status).tone}"></i>`).join('')}</div><p><b>${rest.length} de ${PEOPLE.length}</b> siguen en la sesión</p></div>
      <div class="lv-scroll">${[...watch, ...rest].map(person).join('')}</div>${quick()}`,
  };

  const notice = (role) => `<div class="lv-notice">${icon('mobile', 'icon-lg')}<h1>La sesión en vivo se usa desde la app</h1>
      <p>${role === 'trainer' ? 'Necesita el mapa y la conexión del teléfono. Desde acá podés tomar asistencia y, cuando termine, revisar los registros.' : 'Necesita el GPS del teléfono. Desde acá podés cargar o revisar tus series cuando termines.'}</p>
      <div>${role === 'trainer' ? `<a class="btn btn-primary" href="${P.href('attendance')}">Tomar asistencia</a>` : `<a class="btn btn-primary" href="${P.href('session', 'review')}">Revisar mis series</a>`}<a class="btn btn-quiet" href="${P.href('calendar')}">Volver al calendario</a></div></div>`;

  P.live = (dir, role) => `<div class="lv lv-${dir}">${(role === 'trainer' ? trainer : runner)[dir]()}</div>${notice(role)}${P.docs('Sesión en vivo', DOCS[role])}`;
})();
