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

  // Competencias (GET /teams/{id}/competitions y GET /competitions/{id}).
  // - No tienen nombre: el título se arma con la métrica o el largo del trazado.
  // - Por métrica: ventana fija. Por trayectoria: sin fecha de fin, la cierra el
  //   entrenador; gana el mayor % de trazado cumplido y desempata el tiempo.
  // - Las que propone un corredor esperan la aprobación del entrenador.
  const first = (n) => n.split(' ').map((w) => w[0]).join('');
  const metric = (rows, unit, you) => rows.map(([name, v], i) => ({ pos: i + 1, name, initials: first(name), num: v, value: `${v.toFixed(1).replace('.', ',')} ${unit}`, pct: Math.round((v / rows[0][1]) * 100), you: name === you }));
  const byRoute = (rows, you) => rows.map(([name, pct, time, tries = []], i) => ({ pos: pct == null ? null : i + 1, name, initials: first(name), pct, value: pct == null ? 'Sin intentos' : `${pct} %`, time, tries, you: name === you }));
  const shapes = {
    park: [[118, 176], [150, 92], [236, 58], [330, 74], [402, 48], [486, 96], [512, 158], [440, 190], [352, 150], [262, 186]],
    river: [[84, 64], [170, 96], [226, 170], [322, 188], [392, 126], [470, 142], [580, 74]],
    short: [[190, 170], [214, 84], [338, 60], [452, 92], [470, 168]],
  };
  const park = { km: '5 km', points: 10, start: 'Parque General San Martín, portones', radius: 50, max: 3, shape: shapes.park };
  const river = { km: '8 km', points: 7, start: 'Costanera y Godoy Cruz', radius: 50, max: null, shape: shapes.river };
  const short = { km: '3 km', points: 5, start: 'Pista Mendoza', radius: 30, max: 1, shape: shapes.short };

  const competitionsFor = (you) => {
    const mine = Boolean(you);
    const list = [
      { id: 'distancia', type: 'metric', name: 'Distancia', state: 'active', kind: 'Por métrica', detail: 'Más distancia', rule: 'Gana quien suma más kilómetros.', dates: '16 nov al 20 dic', day: 16, days: 35, left: 'Cierra en 19 días', creator: mine ? 'tu entrenador' : 'vos',
        ranking: metric(mine
          ? [['Martín Gómez', 55.1], ['Valentina Díaz', 47.2], ['Lucía Fernández', 43.3], ['Sofía Rodríguez', 30.1], ['Tomás Martínez', 26.4], ['Bruno Salas', 8.3]]
          : [['Camila Ruiz', 58.4], ['Martín Gómez', 55.1], ['Florencia Ibáñez', 49.7], ['Valentina Díaz', 47.2], ['Lucía Fernández', 43.3], ['Diego Herrera', 34.9], ['Tomás Martínez', 26.4], ['Bruno Salas', 8.3]], 'km', you) },
      { id: 'trayectoria-5k', type: 'route', name: 'Trayectoria de 5 km', state: 'active', kind: 'Por trayectoria', detail: '5 km', rule: 'Gana quien mejor sigue el trazado; si empatan, el más rápido.', dates: 'Desde el 24 nov', left: 'Sin fecha de cierre', creator: mine ? 'tu entrenador' : 'vos', route: park,
        ranking: byRoute(mine
          ? [['Martín Gómez', 97, '21:48', [['29/11, 08:12', '5,02 km', '21:48', 97], ['25/11, 07:40', '4,96 km', '22:20', 93]]], ['Lucía Fernández', 92, '25:10', [['28/11, 19:05', '4,98 km', '25:10', 92], ['26/11, 18:50', '4,71 km', '25:36', 84]]], ['Valentina Díaz', 90, '24:02', [['27/11, 07:15', '4,94 km', '24:02', 90]]], ['Sofía Rodríguez', null]]
          : [['Martín Gómez', 97, '21:48', [['29/11, 08:12', '5,02 km', '21:48', 97], ['25/11, 07:40', '4,96 km', '22:20', 93]]], ['Camila Ruiz', 97, '22:31', [['28/11, 07:02', '5,01 km', '22:31', 97]]], ['Ramiro Castro', 94, '24:05', [['30/11, 09:20', '4,99 km', '24:05', 94], ['27/11, 19:10', '4,90 km', '24:40', 89], ['25/11, 19:02', '4,62 km', '25:12', 78]]], ['Emiliano Funes', 88, '23:40', [['26/11, 18:32', '4,88 km', '23:40', 88]]], ['Ignacio Rivas', 71, '26:12', [['27/11, 20:01', '4,10 km', '26:12', 71]]], ['Carla Méndez', null]], you) },
      { id: 'trayectoria-8k', type: 'route', name: 'Trayectoria de 8 km', state: 'pending', kind: 'Por trayectoria', detail: '8 km', rule: 'Gana quien mejor sigue el trazado; si empatan, el más rápido.', dates: 'Desde el 6 dic', left: 'Empieza el 6 dic', by: mine ? 'La propusiste vos' : 'Propuesta por Florencia Ibáñez', creator: mine ? 'vos' : 'Florencia Ibáñez', route: river,
        ranking: byRoute((mine ? ['Lucía Fernández', 'Martín Gómez', 'Tomás Martínez', 'Valentina Díaz'] : ['Camila Ruiz', 'Florencia Ibáñez', 'Emiliano Funes', 'Martín Gómez', 'Diego Herrera']).map((n) => [n, null]), you) },
      { id: 'tiempo-octubre', type: 'metric', name: 'Tiempo de entrenamiento', state: 'finished', kind: 'Por métrica', detail: 'Más horas', rule: 'Ganaba quien sumaba más horas de entrenamiento.', dates: '1 al 31 oct', left: 'Terminó el 31 oct', winner: mine ? 'Valentina Díaz' : 'Florencia Ibáñez', creator: mine ? 'tu entrenador' : 'vos',
        ranking: metric(mine
          ? [['Valentina Díaz', 13.2], ['Lucía Fernández', 12.6], ['Martín Gómez', 11.9], ['Bruno Salas', 4.1]]
          : [['Florencia Ibáñez', 14.8], ['Valentina Díaz', 13.2], ['Lucía Fernández', 12.6], ['Martín Gómez', 11.9], ['Joaquín Peralta', 7.5]], 'h', you) },
      { id: 'trayectoria-3k', type: 'route', name: 'Trayectoria de 3 km', state: 'rejected', kind: 'Por trayectoria', detail: '3 km', rule: 'Gana quien mejor sigue el trazado; si empatan, el más rápido.', dates: 'Desde el 10 nov', left: 'Rechazada', reason: 'La pista está cerrada por obras hasta enero.', by: mine ? 'La propusiste vos' : 'Propuesta por Diego Herrera', creator: mine ? 'vos' : 'Diego Herrera', route: short,
        ranking: byRoute((mine ? ['Lucía Fernández', 'Sofía Rodríguez'] : ['Diego Herrera', 'Nicolás López', 'Ignacio Rivas']).map((n) => [n, null]), you) },
    ];
    return list.map((c) => ({ ...c, participants: c.ranking.length, leader: c.ranking[0].pos ? `${c.ranking[0].name}, ${c.ranking[0].value}${c.ranking[0].time ? ` en ${c.ranking[0].time}` : ''}` : null }));
  };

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
      competitions: competitionsFor(),
    },
    runner: {
      subscription: { state: 'Al día', fee: '$ 15.000', next: '5 dic' },
      roster: mates,
      leaderboard: board([['Martín Gómez', 96.8], ['Valentina Díaz', 88.1], ['Lucía Fernández', 84.2], ['Sofía Rodríguez', 61.5], ['Tomás Martínez', 52.3]], 'Lucía Fernández'),
      competitions: competitionsFor('Lucía Fernández'),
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
