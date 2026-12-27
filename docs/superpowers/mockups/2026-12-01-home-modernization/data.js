window.PACERON = window.PACERON || {};

window.PACERON.data = {
  trainer: {
    user: { name: 'Demo', initials: 'DM', role: 'Entrenador', email: 'demo@paceron.com' },
    team: { name: 'Runners Mendoza', city: 'Mendoza', initials: 'RM', groups: 2, members: 17 },
    next: {
      day: 'Hoy',
      time: '07:00',
      end: '08:00',
      title: 'Fondo suave',
      type: 'Presencial',
      place: 'Parque General San Martín',
      group: 'General',
      count: 6,
      duration: '60 min',
    },
    today: [
      { time: '07:00', title: 'Fondo suave', group: 'General', count: 6, tag: 'Presencial' },
      { time: '18:00', title: 'Series de velocidad', group: 'Avanzado', count: 4, tag: 'Presencial' },
      { time: '19:30', title: 'Movilidad y estiramientos', group: 'General', count: 6, tag: 'Asíncrona' },
    ],
    agenda: [
      { day: 'Hoy', time: '07:00', title: 'Fondo suave', group: 'General', count: 6 },
      { day: 'Hoy', time: '18:00', title: 'Series de velocidad', group: 'Avanzado', count: 4 },
      { day: 'Mié 02', time: '07:00', title: 'Rodaje largo', group: 'General', count: 11 },
      { day: 'Jue 03', time: '18:30', title: 'Tempo run', group: 'Avanzado', count: 6 },
    ],
    week: [
      { d: 'Mié', v: 2 }, { d: 'Jue', v: 4 }, { d: 'Vie', v: 3 }, { d: 'Sáb', v: 6 },
      { d: 'Dom', v: 1 }, { d: 'Lun', v: 3 }, { d: 'Mar', v: 5 },
    ],
    stats: { upcoming: 3, teams: 2, runners: 17, conflicts: 0, sessions: 18, done: 12 },
    money: { net: 286500.5, month: 'Noviembre', due: 3, dueAmount: 49000, collected: 189000, fee: 9450 },
    teamSummary: [
      { name: 'Runners Mendoza', members: 17, groups: 2, next: 'Hoy 07:00', tone: 'accent' },
      { name: 'Trail Norte', members: 8, groups: 1, next: 'Jue 18:30', tone: 'quiet' },
    ],
    requests: [{ name: 'Julián Acosta', team: 'Runners Mendoza', when: 'hace 2 h' }],
    competition: { name: 'Desafío 10K', progress: '12 de 17', days: 4, state: 'Activa' },
    roster: [
      { name: 'Lucía Fernández', initials: 'LF', group: 'General', status: 'Activo', last: 'Hoy 06:40' },
      { name: 'Martín Gómez', initials: 'MG', group: 'Avanzado', status: 'Activo', last: 'Ayer 18:20' },
      { name: 'Sofía Rodríguez', initials: 'SR', group: 'General', status: 'Activo', last: 'Ayer 07:05' },
      { name: 'Nicolás López', initials: 'NL', group: 'Avanzado', status: 'Inactivo', last: 'hace 9 días' },
      { name: 'Valentina Díaz', initials: 'VD', group: 'General', status: 'Activo', last: 'Hoy 06:55' },
      { name: 'Tomás Martínez', initials: 'TM', group: 'General', status: 'Activo', last: 'Lun 18:10' },
    ],
    groups: [
      { name: 'General', members: 11, level: 'Inicial', next: 'Fondo suave · Hoy 07:00' },
      { name: 'Avanzado', members: 6, level: 'Intermedio', next: 'Series de velocidad · Hoy 18:00' },
    ],
    catalog: {
      plans: [
        { name: 'Base 5K', meta: '8 semanas · 24 sesiones', level: 'Inicial', uses: 2 },
        { name: 'Series y velocidad', meta: '6 semanas · 18 sesiones', level: 'Intermedio', uses: 1 },
        { name: 'Bloque 17 días', meta: '17 días · 9 sesiones', level: 'Mixto', uses: 0 },
      ],
      sessions: [
        { name: 'Fondo suave', meta: '45 min · 1 ejercicio', level: 'Inicial', uses: 3 },
        { name: 'Series de velocidad', meta: '50 min · 2 ejercicios', level: 'Intermedio', uses: 2 },
        { name: 'Rodaje largo', meta: '80 min · 1 ejercicio', level: 'Inicial', uses: 1 },
        { name: 'Tempo run', meta: '40 min · 2 ejercicios', level: 'Intermedio', uses: 0 },
      ],
      exercises: [
        { name: 'Series 400m fuertes', meta: 'Velocidad · 8 series', level: 'Intermedio', uses: 4 },
        { name: 'Trote suave', meta: 'Resistencia · 20 min', level: 'Inicial', uses: 6 },
        { name: 'Caminata regenerativa', meta: 'Recuperación · 15 min', level: 'Inicial', uses: 2 },
        { name: 'Rodaje suave 8K', meta: 'Resistencia · 8 km', level: 'Inicial', uses: 3 },
      ],
    },
    performance: {
      kpis: [
        { label: 'Distancia total', value: '184,2', unit: 'km', hint: 'Suma de series válidas en el período' },
        { label: 'Cumplimiento', value: '86', unit: '%', hint: 'Sesiones que alcanzaron el objetivo' },
        { label: 'Sesiones', value: '24', unit: 'de 28', hint: 'Sesiones con al menos una serie cargada' },
        { label: 'Ritmo medio', value: '5:42', unit: '/km', hint: 'Promedio de series de distancia' },
      ],
      radar: [
        { label: 'Volumen', value: 72 }, { label: 'Progresión', value: 61 }, { label: 'Consistencia', value: 84 },
        { label: 'Intensidad', value: 54 }, { label: 'Asistencia', value: 90 },
      ],
      bands: [{ label: 'Cumplió', value: 52 }, { label: 'Cerca', value: 23 }, { label: 'No cumplió', value: 17 }, { label: 'Sin dato', value: 8 }],
      charts: [
        { id: 'evolution', title: 'Evolución del ritmo', preview: 'Serie semanal · 9 semanas' },
        { id: 'compliance', title: 'Cumplimiento por período', preview: 'Área apilada · 4 bandas' },
        { id: 'bullet', title: 'Cumplimiento del objetivo', preview: '86 % sobre 100 %' },
        { id: 'volume', title: 'Volumen por grupo', preview: 'General 112 km · Avanzado 72 km' },
      ],
      ranking: [
        { pos: 1, name: 'Martín Gómez', value: '38,6 km' },
        { pos: 2, name: 'Lucía Fernández', value: '34,2 km' },
        { pos: 3, name: 'Sofía Rodríguez', value: '29,8 km' },
      ],
      quality: [{ label: '3 series sin distancia', detail: 'No entran en el volumen' }, { label: '1 sesión sin asistencia', detail: 'Revisar el 26 nov' }],
    },
    finances: {
      tiles: [
        { label: 'Cobrado en noviembre', value: '$ 189.000', sub: '12 cuotas' },
        { label: 'Neto', value: '$ 179.550', sub: 'Comisión 5 %' },
        { label: 'Adeudado', value: '$ 49.000', sub: '3 cuotas' },
        { label: 'Por cobrar', value: '$ 62.000', sub: '2 vencen esta semana' },
      ],
      months: [
        { m: 'Jun', collected: 96000, due: 0 }, { m: 'Jul', collected: 112000, due: 15000 },
        { m: 'Ago', collected: 104000, due: 0 }, { m: 'Sep', collected: 148000, due: 24000 },
        { m: 'Oct', collected: 176000, due: 0 }, { m: 'Nov', collected: 189000, due: 49000 },
      ],
      received: [
        { athlete: 'Lucía Gómez', team: 'Runners del Parque', amount: '$ 15.000', net: '$ 14.250', date: '28 nov', state: 'Aprobado' },
        { athlete: 'Martín Pérez', team: 'Trail Norte', amount: '$ 22.000', net: '$ 20.900', date: '27 nov', state: 'Aprobado' },
        { athlete: 'Sofía Díaz', team: 'Pista 10K', amount: '$ 12.000', net: '$ 11.400', date: '26 nov', state: 'En proceso' },
        { athlete: 'Tomás Ruiz', team: 'Runners Mendoza', amount: '$ 15.000', net: '$ 14.250', date: '24 nov', state: 'Rechazado' },
      ],
      upcoming: [
        { athlete: 'Valentina Díaz', team: 'Runners Mendoza', amount: '$ 15.000', due: 'Vence el 5 dic' },
        { athlete: 'Nicolás López', team: 'Runners Mendoza', amount: '$ 15.000', due: 'Vence el 7 dic' },
      ],
    },
    attendance: {
      session: 'Fondo suave · Hoy 07:00',
      rows: [
        { name: 'Lucía Fernández', initials: 'LF', state: 'Presente', source: 'QR' },
        { name: 'Martín Gómez', initials: 'MG', state: 'Presente', source: 'QR' },
        { name: 'Sofía Rodríguez', initials: 'SR', state: 'Presente', source: 'Manual' },
        { name: 'Nicolás López', initials: 'NL', state: 'Ausente', source: '—' },
        { name: 'Valentina Díaz', initials: 'VD', state: 'Presente', source: 'QR' },
        { name: 'Tomás Martínez', initials: 'TM', state: 'Sin registrar', source: '—' },
      ],
    },
    session: {
      title: 'Fondo suave',
      date: 'Martes 1 de diciembre',
      exercises: [
        { name: 'Trote suave', detail: '20 min · Z2', sets: [{ n: 1, plan: '20:00', done: '20:12' }] },
        { name: 'Series 400m fuertes', detail: '8 series · 1:45 rec', sets: [
          { n: 1, plan: '1:40', done: '1:38' }, { n: 2, plan: '1:40', done: '1:41' },
          { n: 3, plan: '1:40', done: '1:39' }, { n: 4, plan: '1:40', done: '—' },
        ] },
      ],
    },
    profile: {
      email: 'demo@paceron.com', phone: '+54 261 555 0101', birth: '12/04/1990', city: 'Mendoza',
      alias: 'demo.paceron', tier: 'Premium', mp: 'Conectada', since: 'marzo 2025',
    },
    payments: [
      { date: '01 nov', detail: 'Suscripción Premium', amount: '$ 12.000', state: 'Aprobado' },
      { date: '01 oct', detail: 'Suscripción Premium', amount: '$ 12.000', state: 'Aprobado' },
    ],
  },

  runner: {
    user: { name: 'Lucía', initials: 'LF', role: 'Corredor', email: 'corredor@paceron.com' },
    team: { name: 'Atletas del Río', city: 'La Plata', initials: 'AR', groups: 1, members: 6 },
    next: {
      day: 'Hoy',
      time: '07:00',
      end: '08:00',
      title: 'Fondo suave',
      type: 'Presencial',
      place: 'Parque General San Martín',
      group: 'General',
      count: 6,
      duration: '60 min',
    },
    today: [
      { time: '07:00', title: 'Fondo suave', group: 'General', count: 6, tag: 'Presencial' },
    ],
    agenda: [
      { day: 'Hoy', time: '07:00', title: 'Fondo suave', group: 'General', count: 6 },
      { day: 'Jue 03', time: '18:00', title: 'Series de velocidad', group: 'General', count: 5 },
    ],
    week: [
      { d: 'Mié', v: 1 }, { d: 'Jue', v: 0 }, { d: 'Vie', v: 2 }, { d: 'Sáb', v: 3 },
      { d: 'Dom', v: 1 }, { d: 'Lun', v: 2 }, { d: 'Mar', v: 4 },
    ],
    streak: { days: 7, label: 'Siete días seguidos' },
    achievement: { name: 'Constancia', value: 80, hint: 'Te faltan 2 sesiones para completarla' },
    kpis: [
      { label: 'Distancia', value: '84,25', unit: 'km' },
      { label: 'Mejor día', value: '12', unit: 'km' },
      { label: 'Mejor velocidad', value: '16,4', unit: 'km/h' },
      { label: 'Velocidad media', value: '10,8', unit: 'km/h' },
    ],
    competitions: [
      { name: 'Desafío de diciembre', state: 'Activa', progress: 'Más distancia', days: 19 },
      { name: 'Ruta del Parque', state: 'Pendiente', progress: 'Empieza el 6 dic', days: 5 },
    ],
    recent: [
      { date: 'Hoy 07:00', title: 'Fondo suave', meta: '8,4 km · 52 min', tone: 'done' },
      { date: 'Dom 29', title: 'Rodaje largo', meta: '12 km · 1 h 08 min', tone: 'done' },
      { date: 'Vie 27', title: 'Series 400m', meta: '6,2 km · 41 min', tone: 'done' },
    ],
    history: [
      { date: '01 dic', title: 'Fondo suave', distance: '8,4 km', time: '52:10', state: 'Completada' },
      { date: '29 nov', title: 'Rodaje largo', distance: '12 km', time: '1:08:22', state: 'Completada' },
      { date: '27 nov', title: 'Series 400m', distance: '6,2 km', time: '41:05', state: 'Completada' },
      { date: '26 nov', title: 'Tempo run', distance: '5,1 km', time: '31:40', state: 'Completada' },
    ],
    comparison: [
      { date: '27 nov', title: 'Series 400m', pct: 100, detail: '8 de 8 series' },
      { date: '26 nov', title: 'Tempo run', pct: 50, detail: '4 de 8 series' },
      { date: '24 nov', title: 'Fondo suave', pct: 100, detail: '1 de 1 series' },
    ],
    comparisonAvg: 83,
    payments: {
      history: [
        { date: '01 nov', detail: 'Atletas del Río · cuota', amount: '$ 15.000', state: 'Aprobado' },
        { date: '01 oct', detail: 'Atletas del Río · cuota', amount: '$ 15.000', state: 'Aprobado' },
      ],
      upcoming: [{ team: 'Atletas del Río', amount: '$ 15.000', due: 'Vence el 5 dic' }],
    },
    session: {
      title: 'Fondo suave',
      date: 'Martes 1 de diciembre',
      exercises: [
        { name: 'Trote suave', detail: '20 min · Z2', sets: [{ n: 1, plan: '20:00', done: '20:12' }] },
        { name: 'Series 400m fuertes', detail: '8 series · 1:45 rec', sets: [
          { n: 1, plan: '1:40', done: '1:38' }, { n: 2, plan: '1:40', done: '1:39' },
        ] },
      ],
    },
    profile: {
      email: 'corredor@paceron.com', phone: '+54 221 555 0142', birth: '22/09/1996', city: 'La Plata',
      alias: 'lucia.fernandez', tier: '—', mp: 'Conectada', since: 'junio 2025',
    },
  },
};
