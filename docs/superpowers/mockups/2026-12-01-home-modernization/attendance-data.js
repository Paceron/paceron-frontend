// Asistencia — un solo origen para las cuatro direcciones.
// Refleja la grilla real (GET de asistencia por sesión):
// - Solo sesiones presenciales. El roster es el del día de la sesión.
// - Dos estados: «Asistió» (con QR o cargada a mano) y «Sin confirmar». No
//   existe «Ausente», ni «En curso», ni «Cerrada»: cualquier sesión se edita.
// - Las marcas se guardan juntas. Una asistencia cargada se puede eliminar.
(function () {
  const team = 'Runners Mendoza';
  const who = (name, at, source) => ({ name, at, source, ok: Boolean(at), initials: name.split(' ').map((w) => w[0]).join('') });
  const A = (window.ATT = {
    team,
    groups: ['General', 'Avanzado'],
    // attended/total: del listado de sesiones del grupo.
    sessions: [
      { id: 's2', group: 'Avanzado', name: 'Series de velocidad', day: 'Hoy', dateShort: '01/12', time: '18:00', end: '19:40', attended: 0, total: 6 },
      { id: 's1', group: 'General', name: 'Fondo suave', day: 'Hoy', dateShort: '01/12', time: '07:00', end: '08:00', attended: 7, total: 11, current: true },
      { id: 's4', group: 'General', name: 'Rodaje suave', day: 'Ayer', dateShort: '30/11', time: '07:00', end: '08:00', attended: 9, total: 11 },
      { id: 's6', group: 'General', name: 'Rodaje largo', day: '28 nov', dateShort: '28/11', time: '08:00', end: '09:20', attended: 10, total: 11 },
      { id: 's8', group: 'Avanzado', name: 'Series 400 m', day: '27 nov', dateShort: '27/11', time: '18:00', end: '18:50', attended: 6, total: 6 },
      { id: 's9', group: 'General', name: 'Cuestas cortas', day: '25 nov', dateShort: '25/11', time: '07:00', end: '07:45', attended: 8, total: 11 },
    ],
    date: 'Martes 1 de diciembre',
    rows: [
      who('Lucía Fernández', '06:58', 'QR'), who('Joaquín Peralta', '06:59', 'QR'), who('Milagros Sosa', '07:00', 'QR'),
      who('Valentina Díaz', '07:02', 'QR'), who('Carla Méndez', '07:03', 'QR'), who('Sofía Rodríguez', '07:04', 'Manual'), who('Ramiro Castro', '07:06', 'QR'),
      { ...who('Agustina Vega'), marked: true }, { ...who('Tomás Martínez'), marked: true }, who('Bruno Salas'), who('Ignacio Rivas'),
    ],
  });
  A.current = A.sessions.find((s) => s.current);
  A.done = A.rows.filter((r) => r.ok);
  A.open = A.rows.filter((r) => !r.ok);
  A.marked = A.open.filter((r) => r.marked).length;
  A.how = (r) => `${r.source === 'QR' ? 'Con QR' : 'Cargada a mano'}, ${r.at}`;

  // Piezas que se comportan igual en todas las direcciones.
  const icon = (n, c = 'icon-sm') => window.PACERON.icon(n, c);
  A.save = () => `<div class="at-save"><p><b>${A.marked} marcados</b><span>Todavía no se guardaron</span></p><button class="btn btn-primary" data-noop>Guardar asistencia</button></div>`;
  A.search = () => `<label class="at-search">${icon('search')}<input type="search" placeholder="Buscar corredor" aria-label="Buscar corredor"></label>`;
  A.remove = (r) => `<button class="at-remove" data-noop aria-label="Eliminar la asistencia de ${r.name}">${icon('trash')}</button>`;
  A.qrCard = () => `<section class="card at-qr-card"><div class="section-head"><h2 class="card-title">Código QR</h2></div>
    <div class="at-code">${window.PACERON.qr()}</div>
    <p class="small muted">Cada corredor lo escanea desde la app.</p>
    <div class="at-qr-btns"><button class="btn btn-quiet btn-sm" data-noop>${icon('download')} PDF</button><button class="btn btn-quiet btn-sm" data-noop>${icon('send')} Compartir</button></div></section>`;
  A.docs = () => window.PACERON.docs('Asistencia', [
    ['Código QR', 'En teléfono abre un modal con el código, PDF, Compartir y WhatsApp. El PDF no se adjunta por WhatsApp: sale por Compartir.'],
    ['Sin sesiones', 'El grupo no tiene presenciales: se ofrece ir al calendario.'],
    ['Error al guardar', 'Las marcas quedan puestas y se puede reintentar.'],
    ['Eliminar', 'Pide confirmación antes de borrar una asistencia cargada.'],
  ]);
  A.runner = (cls) => `<section class="page at ${cls}"><div class="page-head"><div><h1>Asistencia</h1></div></div>
    <div class="card at-checkin"><div><span class="at-eyebrow">Hoy, 07:00 a 08:00</span><h2>Fondo suave</h2><p>Atletas del Río · General</p></div>
      <button class="btn btn-primary ss-app" data-noop>${icon('qr')} Escanear código</button>
      <p class="ss-web at-checkin-web">${icon('mobile')} Escaneá el código desde la app en tu teléfono.</p></div>
    <p class="small muted">Tu entrenador muestra el código al empezar. Si no podés escanearlo, pedile que te marque a mano.</p></section>`;
})();
