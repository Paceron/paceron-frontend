// Paceron — datos propios de la cuarta dirección. Solo campos que la app ya
// recibe; el comentario de cada bloque dice de dónde sale.
window.PACERON_DATA = {
  after: {
    trainer: [
      { when: '18:00', title: 'Series de velocidad', sub: 'Avanzado · Presencial' },
      { when: 'Hoy', title: 'Movilidad y estiramientos', sub: 'General · Asíncrona, sin horario' },
      { when: 'Mié 2', title: 'Series 400 m', sub: 'General · 07:00' },
    ],
    runner: [
      { when: 'Jue 3', title: 'Series de velocidad', sub: '18:00 · Presencial' },
      { when: 'Sáb 5', title: 'Rodaje largo', sub: '08:00 · Presencial' },
    ],
  },
  // GET /payments/upcoming (useUpcomingPayments).
  due: {
    trainer: { title: 'Suscripción Premium', sub: 'Cuota 9 · vence el 05/12', amount: '$ 12.000' },
    runner: { title: 'Atletas del Río', sub: 'Cuota mensual · vence el 05/12', amount: '$ 15.000' },
  },
  // useTrainerHomeKpis: período y estructura.
  trainerKpis: [
    { label: 'Sesiones realizadas', value: '12', unit: 'de 18' },
    { label: 'Presenciales realizadas', value: '9', unit: 'de 14' },
    { label: 'Cobrado, neto', value: '$ 179.550', unit: '' },
    { label: 'Adeudado', value: '$ 49.000', unit: '3 cuotas' },
  ],
  // Identidad, grupo y antigüedad: useTeamRoster. Cuota: useTeamSubscriptions
  // (ya se pide). Sesiones, distancia y cumplimiento: GET /dashboard/leaderboard,
  // solo para el dueño; quien no tiene series en el período no viene en la lista.
  roster: [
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
  })),
  // Lo que ve un corredor de sus compañeros: nombre, antigüedad y, si el equipo
  // lo habilita, el grupo. Ni cuota ni actividad.
  mates: [
    ['Lucía Fernández', '8 meses', true], ['Martín Gómez', '2 años'], ['Sofía Rodríguez', '1 año'],
    ['Tomás Martínez', '5 meses'], ['Valentina Díaz', '2 años'], ['Bruno Salas', '7 meses'],
  ].map(([name, since, you]) => ({ name, since, you, initials: name.split(' ').map((w) => w[0]).join('') })),
  // Mismo endpoint de leaderboard, con el alcance filtrado y orden ascendente
  // por cumplimiento.
  review: [
    { name: 'Nicolás López', initials: 'NL', sessions: 2, rate: '50,0 %' },
    { name: 'Diego Herrera', initials: 'DH', sessions: 3, rate: '75,0 %' },
    { name: 'Martín Gómez', initials: 'MG', sessions: 4, rate: '80,0 %' },
  ],
};
// «Frente al período anterior» está apagado en la app
// (session-exercise-comparison.jsx): no se muestra en la vista heredada.
window.PERF.trainer.comparison = null;

// Calendario de la propuesta (useAdministeredCalendar / useMemberCalendar).
// Clave: día de diciembre; 0 es el lunes 30 de noviembre. Un día sin
// asignaciones no figura. La asignación no trae cuántos corredores van.
(function () {
  const A = (time, end, title, group, place, extra) => ({ time, end, title, group, place, inPerson: Boolean(place), ...extra });
  const park = 'Parque General San Martín';
  const track = 'Pista Mendoza';
  const G = 'General';
  const V = 'Avanzado';
  const trainer = {
    0: [A('07:00', '08:00', 'Rodaje suave', G, park)],
    1: [A('07:00', '08:00', 'Fondo suave', G, park), A('18:00', '19:40', 'Series de velocidad', V, track), A('', '', 'Movilidad y estiramientos', G)],
    2: [A('07:00', '08:00', 'Series 400 m', G, track)],
    3: [A('08:00', '09:30', 'Rodaje largo', G, park), A('08:30', '09:20', 'Series cortas', V, track)],
    4: [A('07:00', '08:00', 'Tempo run', V, track, { cancelled: 'Lluvia' })],
    5: [A('08:00', '09:30', 'Fondo largo', G, park)],
    7: [A('07:00', '08:00', 'Fondo suave', G, park), A('18:00', '19:00', 'Series de velocidad', V, track)],
    8: [A('07:00', '08:00', 'Series cortas', G, track)], 9: [A('07:00', '08:00', 'Cuestas', V, park)],
    10: [A('08:00', '09:30', 'Rodaje largo', G, park)], 11: [A('07:00', '08:00', 'Tempo run', V, track)],
    14: [A('07:00', '08:00', 'Fondo suave', G, park), A('18:00', '19:00', 'Series de velocidad', V, track), A('', '', 'Movilidad', G), A('', '', 'Movilidad', V)],
    15: [A('07:00', '08:00', 'Series 400 m', G, track)], 16: [A('', '', 'Movilidad', G)], 17: [A('08:00', '09:30', 'Rodaje largo', G, park)],
    18: [A('07:00', '08:00', 'Tempo run', V, track)], 21: [A('07:00', '08:00', 'Fondo suave', G, park)], 22: [A('07:00', '08:00', 'Series cortas', G, track)],
    23: [A('', '', 'Movilidad', G)], 26: [A('18:00', '19:00', 'Fondo suave', G, park)], 28: [A('07:00', '08:00', 'Series 400 m', G, track)],
    29: [A('07:00', '08:00', 'Fondo suave', G, park)], 30: [A('07:00', '08:00', 'Tempo run', V, track)], 31: [A('08:00', '09:30', 'Rodaje largo', G, park)],
  };
  const runner = {};
  [1, 8, 15, 22, 29].forEach((d) => { runner[d] = [A('07:00', '08:00', 'Fondo suave', G, park)]; });
  [3, 10, 17].forEach((d) => { runner[d] = [A('18:00', '19:00', 'Series de velocidad', G, track)]; });
  [5, 12, 19].forEach((d) => { runner[d] = [A('08:00', '09:20', 'Rodaje largo', G, park), A('', '', 'Movilidad', G)]; });
  // Solo dos presenciales pueden superponerse: es lo que marca el backend.
  const clash = (list) => list.some((a, i) => list.some((b, k) => k > i && [a, b].every((x) => x.inPerson && x.time && !x.cancelled) && a.time < b.end && b.time < a.end));
  const DOW = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const LONG = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  const build = (events) => Array.from({ length: 35 }, (_, d) => {
    const inMonth = d >= 1 && d <= 31;
    const items = events[d] || [];
    return { key: d, n: d === 0 ? 30 : inMonth ? d : d - 31, dow: DOW[d % 7], long: LONG[d % 7], inMonth, today: d === 1, items, clash: clash(items) };
  });
  const D = window.PACERON_DATA;
  D.calendar = { trainer: build(trainer), runner: build(runner) };
})();
