// Paceron — datos propios de la cuarta dirección. Solo campos que la app ya
// recibe; el comentario de cada bloque dice de dónde sale.
window.PACERON_DATA = {
  // useAdministeredCalendar / useMemberCalendar. La asignación no trae cuántos
  // corredores van, así que ese número no se muestra.
  week: {
    trainer: [
      { d: 'Lun', n: 30, items: ['07:00 Rodaje suave'] },
      { d: 'Mar', n: 1, today: true, items: ['07:00 Fondo suave', '18:00 Series de velocidad', 'Movilidad'] },
      { d: 'Mié', n: 2, items: ['07:00 Series 400 m'] },
      { d: 'Jue', n: 3, items: ['08:00 Rodaje largo', '18:30 Tempo run'] },
      { d: 'Vie', n: 4, items: ['07:00 Tempo run'] },
      { d: 'Sáb', n: 5, items: ['08:00 Fondo largo'] },
      { d: 'Dom', n: 6, items: [] },
    ],
    runner: [
      { d: 'Lun', n: 30, items: [] },
      { d: 'Mar', n: 1, today: true, items: ['07:00 Fondo suave'] },
      { d: 'Mié', n: 2, items: [] },
      { d: 'Jue', n: 3, items: ['18:00 Series de velocidad'] },
      { d: 'Vie', n: 4, items: [] },
      { d: 'Sáb', n: 5, items: ['08:00 Rodaje largo', 'Movilidad'] },
      { d: 'Dom', n: 6, items: [] },
    ],
  },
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
