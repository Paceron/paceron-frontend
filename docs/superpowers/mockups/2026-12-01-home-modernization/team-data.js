// Equipo — un solo origen para las cuatro direcciones. Solo campos que la app
// recibe:
// - Identidad, grupo y antigüedad: useTeamRoster. Cuota: useTeamSubscriptions
//   (Activo, Vencido o En prueba). No existen «Lesionado», «Inactivo», el nivel
//   de un grupo ni la última actividad.
// - Sesiones, distancia y cumplimiento de los últimos 30 días:
//   GET /dashboard/leaderboard, solo para el dueño. Quien no registró series
//   no viene en la lista.
// - Un corredor ve de sus compañeros nombre, antigüedad y, si el equipo lo
//   habilita, el grupo. Ni cuota ni actividad.
(function () {
  const roster = [
    ['Nicolás López', 'nicolas@correo.com', 'Avanzado', 'vencido', 2, '11,4', 50, '1 año'],
    ['Bruno Salas', 'bruno@correo.com', 'General', 'vencido', 3, '14,0', 58, '7 meses'],
    ['Lucía Fernández', 'lucia@correo.com', 'General', 'activo', 12, '84,2', 92, '8 meses'],
    ['Martín Gómez', 'martin@correo.com', 'Avanzado', 'activo', 11, '96,8', 88, '2 años'],
    ['Sofía Rodríguez', 'sofia@correo.com', 'General', 'activo', 10, '61,5', 81, '1 año'],
    ['Valentina Díaz', 'valentina@correo.com', 'General', 'activo', 13, '88,1', 95, '2 años'],
    ['Tomás Martínez', 'tomas@correo.com', 'General', 'activo', 9, '52,3', 76, '5 meses'],
    ['Camila Ruiz', 'camila@correo.com', 'Avanzado', 'activo', 12, '102,6', 90, '1 año'],
    ['Diego Herrera', 'diego@correo.com', 'Avanzado', 'activo', 8, '67,9', 75, '10 meses'],
    ['Agustina Vega', 'agustina@correo.com', 'General', 'prueba', null, null, null, '4 días'],
    ['Joaquín Peralta', 'joaquin@correo.com', 'General', 'activo', 7, '40,2', 71, '3 meses'],
    ['Florencia Ibáñez', 'florencia@correo.com', 'Avanzado', 'activo', 11, '91,0', 93, '1 año'],
    ['Ramiro Castro', 'ramiro@correo.com', 'General', 'activo', 10, '58,7', 84, '9 meses'],
    ['Milagros Sosa', 'milagros@correo.com', 'General', 'activo', 8, '45,9', 79, '6 meses'],
    ['Emiliano Funes', 'emiliano@correo.com', 'Avanzado', 'activo', 10, '83,3', 86, '1 año'],
    ['Carla Méndez', 'carla@correo.com', 'General', 'activo', 9, '49,6', 82, '4 meses'],
    ['Ignacio Rivas', 'ignacio@correo.com', 'General', 'activo', 6, '33,1', 73, '2 meses'],
  ].map(([name, email, group, sub, sessions, km, rate, since]) => ({
    name, email, group, sub, sessions, km, rate, since,
    initials: name.split(' ').map((w) => w[0]).join(''),
  }));

  const mates = [
    ['Lucía Fernández', '8 meses', true], ['Martín Gómez', '2 años'], ['Sofía Rodríguez', '1 año'],
    ['Tomás Martínez', '5 meses'], ['Valentina Díaz', '2 años'], ['Bruno Salas', '7 meses'],
  ].map(([name, since, you]) => ({ name, since, you, initials: name.split(' ').map((w) => w[0]).join('') }));

  // Leaderboard: métrica «Distancia», este mes. Top 5 y la fila propia.
  const board = (list, you) => list.map(([name, km], i) => ({
    pos: i + 1, name, initials: name.split(' ').map((w) => w[0]).join(''), value: `${km.toFixed(1).replace('.', ',')} km`,
    pct: Math.round((km / list[0][1]) * 100), you: name === you,
  }));

  // Competencias por métrica o por ruta. Las propuestas por corredores quedan
  // pendientes hasta que el entrenador las aprueba.
  const competitions = [
    { name: 'Desafío de diciembre', state: 'active', kind: 'Por métrica', detail: 'Más distancia', dates: '1 al 20 dic', left: 'Cierra en 19 días', participants: 12, leader: 'Camila Ruiz, 102,6 km' },
    { name: 'Vuelta al parque', state: 'active', kind: 'Por ruta', detail: '5 km', dates: '1 al 10 dic', left: 'Cierra en 9 días', participants: 7, leader: 'Martín Gómez, 21:48', route: true, attempts: '1 de 3 intentos' },
    { name: 'Ruta del Parque', state: 'pending', kind: 'Por ruta', detail: '8 km', dates: '6 al 18 dic', left: 'Empieza el 6 dic', by: 'Propuesta por Florencia Ibáñez', route: true },
  ];

  window.TEAM = {
    meta: { team: 'Runners Mendoza', initials: 'RM', location: 'Mendoza, Argentina', groups: 2, members: 17, since: 'marzo 2024' },
    // El corredor pertenece a su propio equipo (coincide con Finanzas e Historial).
    runnerMeta: { team: 'Atletas del Río', initials: 'AR', location: 'Mendoza, Argentina', groups: 1, members: 6, group: 'General' },
    status: {
      activo: { label: 'Activo', tone: 'ok', icon: 'check-circle' },
      vencido: { label: 'Vencido', tone: 'amber', icon: 'alert' },
      prueba: { label: 'En prueba', tone: 'quiet', icon: 'clock' },
    },
    trainer: {
      requests: [{ name: 'Julián Acosta', initials: 'JA', email: 'julian@correo.com', when: 'hace 2 h' }],
      roster,
      groups: [
        { name: 'General', members: 11, next: 'Hoy 07:00, Fondo suave', default: true },
        { name: 'Avanzado', members: 6, next: 'Hoy 18:00, Series de velocidad', default: false },
      ],
      leaderboard: board([['Camila Ruiz', 102.6], ['Martín Gómez', 96.8], ['Florencia Ibáñez', 91], ['Valentina Díaz', 88.1], ['Lucía Fernández', 84.2]]),
      competitions,
    },
    runner: {
      subscription: { state: 'Al día', fee: '$ 15.000', next: '5 dic' },
      roster: mates,
      leaderboard: board([['Martín Gómez', 96.8], ['Valentina Díaz', 88.1], ['Lucía Fernández', 84.2], ['Sofía Rodríguez', 61.5], ['Tomás Martínez', 52.3]], 'Lucía Fernández'),
      competitions: competitions.map((c) => (c.state === 'pending' ? { ...c, by: 'La propusiste vos' } : c)),
    },
  };
  // Zonas de cumplimiento de la app (bullet del dashboard): bajo 80 % falta.
  window.TEAM.low = (rate) => (rate != null && rate < 80 ? ' class="is-low"' : '');
  window.TEAM.groupOf = (name) => { const r = roster.find((x) => x.name === name); return r ? window.CAL.grp(r.group) : ''; };
  // Lo que espera una decisión va primero y con el mismo formato: solicitudes
  // de ingreso y competencias propuestas.
  window.TEAM.pendingRows = (list, trainer) => list.filter((c) => c.state === 'pending').map((c) => `<div class="tm-request">
      <div class="grow"><b>${c.name}</b><small>${c.by} · ${c.kind}, ${c.detail} · ${c.dates}</small></div>
      <div class="page-actions">${trainer
    ? `<button class="btn btn-quiet btn-sm" data-noop>Rechazar</button><button class="btn btn-tonal btn-sm" data-noop>${window.PACERON.icon('check', 'icon-sm')} Aprobar</button>`
    : '<button class="btn btn-quiet btn-sm" data-noop>Cancelar propuesta</button>'}</div></div>`).join('');
  window.TEAM.owed = roster.filter((r) => r.sub === 'vencido').length;
  window.TEAM.pill = (id) => { const s = window.TEAM.status[id]; if (id === 'activo') return `<span class="state">${s.label}</span>`; return `<span class="pill pill-${s.tone}">${window.PACERON.icon(s.icon, 'icon-sm')}${s.label}</span>`; };
})();
