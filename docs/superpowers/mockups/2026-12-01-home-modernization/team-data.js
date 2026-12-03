// Equipo — datos compartidos por las tres direcciones.
window.TEAM = {
  meta: {
    team: 'Runners Mendoza', city: 'Mendoza', location: 'Mendoza, Argentina', groups: 2, members: 17,
    since: 'marzo 2024', status: 'Activo',
    description: 'Entrenamientos de running en grupo, con planificación semanal y seguimiento individual.',
  },
  // El corredor pertenece a su propio equipo (coincide con Finanzas e Historial).
  runnerMeta: {
    team: 'Atletas del Río', city: 'Mendoza', location: 'Mendoza, Argentina', groups: 1, members: 6,
    group: 'General', status: 'Activo',
  },
  trainer: {
    summary: { members: 17, active: 14, adherence: 86, injuries: 2, sessions: 21 },
    requests: [
      { name: 'Julián Acosta', initials: 'JA', email: 'julian@correo.com', group: 'General', when: 'hace 2 h' },
    ],
    roster: [
      { name: 'Lucía Fernández', initials: 'LF', group: 'General', status: 'Activo', last: 'Hoy 06:40', adherence: 92, week: [1, 1, 0, 1, 1, 0, 1] },
      { name: 'Martín Gómez', initials: 'MG', group: 'Avanzado', status: 'Activo', last: 'Ayer 18:20', adherence: 88, week: [1, 0, 1, 1, 0, 1, 0] },
      { name: 'Sofía Rodríguez', initials: 'SR', group: 'General', status: 'Activo', last: 'Ayer 07:05', adherence: 81, week: [1, 1, 1, 0, 0, 1, 0] },
      { name: 'Nicolás López', initials: 'NL', group: 'Avanzado', status: 'Inactivo', last: 'hace 9 días', adherence: 34, week: [0, 0, 0, 0, 0, 0, 0] },
      { name: 'Valentina Díaz', initials: 'VD', group: 'General', status: 'Activo', last: 'Hoy 06:55', adherence: 95, week: [1, 1, 1, 1, 0, 1, 1] },
      { name: 'Tomás Martínez', initials: 'TM', group: 'General', status: 'Activo', last: 'Lun 18:10', adherence: 76, week: [0, 1, 0, 1, 1, 0, 1] },
      { name: 'Camila Ruiz', initials: 'CR', group: 'Avanzado', status: 'Activo', last: 'Hoy 06:58', adherence: 90, week: [1, 1, 0, 1, 1, 1, 0] },
      { name: 'Bruno Salas', initials: 'BS', group: 'General', status: 'Lesionado', last: 'hace 4 días', adherence: 52, week: [0, 0, 1, 0, 0, 0, 0] },
    ],
    groups: [
      { name: 'General', level: 'Inicial', members: 11, plan: 'Base 5K', next: 'Fondo suave · Hoy 07:00', adherence: 84, load: [3, 2, 3, 2, 3, 1, 2], default: true },
      { name: 'Avanzado', level: 'Intermedio', members: 6, plan: 'Series y velocidad', next: 'Series de velocidad · Hoy 18:00', adherence: 89, load: [2, 3, 2, 3, 2, 1, 3], default: false },
    ],
    competitions: [
      { name: 'Desafío 10K', state: 'Activa', dates: '1 – 20 dic', participants: 12, total: 17, metric: '10 km', goal: 'Sub 50 min', progress: 71, attempts: 34, joined: true },
      { name: 'Ruta del Parque', state: 'Pendiente', dates: '6 – 18 dic', participants: 8, total: 17, metric: '8 km', goal: 'Sumar 3 intentos', progress: 47, attempts: 0, joined: false },
    ],
    leaderboard: [
      { pos: 1, name: 'Valentina Díaz', initials: 'VD', group: 'General', time: '48:12', attempts: 3, pct: 100, trend: '+1' },
      { pos: 2, name: 'Martín Gómez', initials: 'MG', group: 'Avanzado', time: '49:04', attempts: 2, pct: 96, trend: '+2' },
      { pos: 3, name: 'Lucía Fernández', initials: 'LF', group: 'General', time: '50:31', attempts: 3, pct: 92, trend: '=' },
      { pos: 4, name: 'Camila Ruiz', initials: 'CR', group: 'Avanzado', time: '52:18', attempts: 2, pct: 88, trend: '−2' },
      { pos: 5, name: 'Sofía Rodríguez', initials: 'SR', group: 'General', time: '54:02', attempts: 1, pct: 84, trend: 'Nuevo' },
      { pos: 6, name: 'Tomás Martínez', initials: 'TM', group: 'General', time: '56:40', attempts: 2, pct: 80, trend: '+1' },
    ],
  },
  runner: {
    summary: { members: 6, active: 5, adherence: 88, streak: 7 },
    subscription: { state: 'Al día', fee: '$ 15.000', next: '1 ene', detail: 'Cuota mensual · Atletas del Río' },
    roster: [
      { name: 'Lucía Fernández', initials: 'LF', group: 'General', status: 'Activo', last: 'Hoy 06:40', adherence: 92, week: [1, 1, 0, 1, 1, 0, 1], you: true },
      { name: 'Martín Gómez', initials: 'MG', group: 'General', status: 'Activo', last: 'Ayer 18:20', adherence: 88, week: [1, 0, 1, 1, 0, 1, 0] },
      { name: 'Sofía Rodríguez', initials: 'SR', group: 'General', status: 'Activo', last: 'Ayer 07:05', adherence: 81, week: [1, 1, 1, 0, 0, 1, 0] },
      { name: 'Tomás Martínez', initials: 'TM', group: 'General', status: 'Activo', last: 'Lun 18:10', adherence: 76, week: [0, 1, 0, 1, 1, 0, 1] },
      { name: 'Valentina Díaz', initials: 'VD', group: 'General', status: 'Activo', last: 'Hoy 06:55', adherence: 95, week: [1, 1, 1, 1, 0, 1, 1] },
      { name: 'Bruno Salas', initials: 'BS', group: 'General', status: 'Lesionado', last: 'hace 4 días', adherence: 52, week: [0, 0, 1, 0, 0, 0, 0] },
    ],
    competitions: [
      { name: 'Desafío 10K', state: 'Activa', dates: '1 – 20 dic', participants: 5, total: 6, metric: '10 km', goal: 'Sub 50 min', progress: 83, attempts: 11, joined: true },
      { name: 'Ruta del Parque', state: 'Pendiente', dates: '6 – 18 dic', participants: 4, total: 6, metric: '8 km', goal: 'Sumar 3 intentos', progress: 67, attempts: 0, joined: false },
    ],
    leaderboard: [
      { pos: 1, name: 'Valentina Díaz', initials: 'VD', group: 'General', time: '48:12', attempts: 3, pct: 100, trend: '+1' },
      { pos: 2, name: 'Martín Gómez', initials: 'MG', group: 'General', time: '49:04', attempts: 2, pct: 96, trend: '+2' },
      { pos: 3, name: 'Lucía Fernández', initials: 'LF', group: 'General', time: '50:31', attempts: 3, pct: 92, trend: '=', you: true },
      { pos: 4, name: 'Sofía Rodríguez', initials: 'SR', group: 'General', time: '54:02', attempts: 1, pct: 84, trend: 'Nuevo' },
      { pos: 5, name: 'Tomás Martínez', initials: 'TM', group: 'General', time: '56:40', attempts: 2, pct: 80, trend: '+1' },
      { pos: 6, name: 'Bruno Salas', initials: 'BS', group: 'General', time: '—', attempts: 0, pct: 0, trend: '—' },
    ],
  },
};
