// Catálogo del entrenador: planes, sesiones y ejercicios reutilizables.
// Refleja el modelo real: un plan son N días y cada día tiene 0..N actividades
// (sin actividades = descanso); una sesión es una lista libre de ejercicios con
// rol; un ejercicio se define por tipo, con la matriz de campos de
// utils/exercise-field-matrix.js. Los usos son directos: sesión → planes que la
// referencian, ejercicio → sesiones que lo referencian.
window.CATALOG = (function () {
  const ROLE_LABELS = { warmup: 'Entrada en calor', main: 'Principal', cooldown: 'Vuelta a la calma' };
  const ROLE_ORDER = ['warmup', 'main', 'cooldown'];

  const KIND_LABELS = {
    liviano: 'Liviano',
    elongacion: 'Elongación',
    ritmo_continuo: 'Ritmo continuo',
    velocidad_tiempo: 'Velocidad en tiempo',
    velocidad_distancia: 'Velocidad en distancia',
  };

  const training = (session, opts = {}) => ({ kind: 'training', session, ...opts });
  const other = (name) => ({ kind: 'other', name });
  const day = (n, activities) => ({ n, activities });

  const plans = [
    {
      id: 'base-5k',
      name: 'Base 5K',
      description: 'Ocho días para llevar a un corredor inicial de cero a 5K, alternando fondo, series cortas y descanso.',
      updated: 'hace 3 días',
      days: [
        day(1, [training('Fondo suave', { presencial: true, from: '07:00', to: '08:00', place: 'Parque General San Martín' })]),
        day(2, []),
        day(3, [training('Series de velocidad', { presencial: true, from: '18:00', to: '19:00', place: 'Pista Mendoza' })]),
        day(4, [training('Regenerativo')]),
        day(5, []),
        day(6, [training('Rodaje largo')]),
        day(7, [training('Tempo run')]),
        day(8, [training('Fondo suave', { presencial: true, from: '07:00', to: '08:00', place: 'Parque General San Martín' })]),
      ],
    },
    {
      id: 'series-velocidad',
      name: 'Series y velocidad',
      description: 'Bloque corto de seis días con dos estímulos de pista y recuperación entre ellos.',
      updated: 'hace 1 semana',
      days: [
        day(1, [training('Series de velocidad', { presencial: true, from: '18:00', to: '19:00', place: 'Pista Mendoza' })]),
        day(2, [training('Regenerativo')]),
        day(3, [training('Cuestas cortas', { presencial: true, from: '18:00', to: '18:45', place: 'Cerro de la Gloria' })]),
        day(4, [training('Tempo run')]),
        day(5, [training('Fondo suave')]),
        day(6, [training('Test 3K', { presencial: true, from: '09:00', to: '10:00', place: 'Pista Mendoza' })]),
      ],
    },
    {
      id: 'media-maraton',
      name: 'Media maratón',
      description: 'Doce días de volumen con dos descansos, un test de velocidad y una salida larga por semana.',
      updated: 'hace 1 mes',
      days: [
        day(1, [training('Fondo suave', { presencial: true, from: '07:00', to: '08:00', place: 'Parque General San Martín' })]),
        day(2, [training('Rodaje largo')]),
        day(3, [training('Tempo run')]),
        day(4, []),
        day(5, [training('Series de velocidad', { presencial: true, from: '18:00', to: '19:00', place: 'Pista Mendoza' })]),
        day(6, [training('Regenerativo')]),
        day(7, [training('Progresión final')]),
        day(8, []),
        day(9, [training('Rodaje largo')]),
        day(10, [training('Movilidad y estiramientos', { presencial: true, from: '19:30', to: '20:15', place: 'Sede Runners' })]),
        day(11, [training('Tempo run')]),
        day(12, [training('Fondo suave', { presencial: true, from: '07:00', to: '08:00', place: 'Parque General San Martín' })]),
      ],
    },
    {
      id: 'vuelta-calle',
      name: 'Vuelta a la calle',
      description: 'Cuatro días para retomar después de una pausa, con caminata, movilidad y un fondo corto.',
      updated: 'hace 5 días',
      days: [
        day(1, [other('Caminata de 30 minutos')]),
        day(2, [training('Movilidad y estiramientos')]),
        day(3, []),
        day(4, [training('Fondo suave', { presencial: true, from: '07:00', to: '08:00', place: 'Parque Central' })]),
      ],
    },
  ];

  function planStats(days) {
    const activities = days.flatMap((d) => d.activities);
    const trainingActivities = activities.filter((a) => a.kind === 'training');
    return {
      days: days.length,
      activities: activities.length,
      restDays: days.filter((d) => d.activities.length === 0).length,
      sessions: [...new Set(trainingActivities.map((a) => a.session))],
      presencial: trainingActivities.filter((a) => a.presencial).length,
      async: trainingActivities.filter((a) => !a.presencial).length,
      other: activities.filter((a) => a.kind === 'other').length,
    };
  }

  plans.forEach((plan) => { plan.stats = planStats(plan.days); });

  const sessions = [
    {
      name: 'Fondo suave',
      description: '45 min continuos en Z2, con entrada en calor y vuelta a la calma.',
      exercises: [
        { role: 'warmup', name: 'Trote suave' },
        { role: 'main', name: 'Rodaje suave 8K' },
        { role: 'cooldown', name: 'Estiramientos post' },
      ],
    },
    {
      name: 'Series de velocidad',
      description: '8 × 400 m con 1:45 de recuperación entre series.',
      exercises: [
        { role: 'warmup', name: 'Activación previa' },
        { role: 'main', name: 'Series 400m fuertes', repeat: 8 },
        { role: 'cooldown', name: 'Estiramientos post' },
      ],
    },
    {
      name: 'Rodaje largo',
      description: '80 min a ritmo cómodo, sin mirar el reloj.',
      exercises: [
        { role: 'warmup', name: 'Trote suave' },
        { role: 'main', name: 'Progresión 4K' },
        { role: 'cooldown', name: 'Estiramientos post' },
      ],
    },
    {
      name: 'Tempo run',
      description: '20 min sostenidos a umbral, con activación previa.',
      exercises: [
        { role: 'warmup', name: 'Activación previa' },
        { role: 'main', name: 'Tempo 20 min' },
        { role: 'cooldown', name: 'Estiramientos post' },
      ],
    },
    {
      name: 'Movilidad y estiramientos',
      description: 'Rutina corta de cadera y cadena posterior.',
      exercises: [
        { role: 'warmup', name: 'Movilidad de cadera' },
        { role: 'main', name: 'Estiramientos post' },
      ],
    },
    {
      name: 'Cuestas cortas',
      description: '6 × 200 m cuesta arriba, recuperando en la bajada.',
      exercises: [
        { role: 'warmup', name: 'Trote suave' },
        { role: 'main', name: 'Cuestas de 200m', repeat: 6 },
        { role: 'cooldown', name: 'Estiramientos post' },
      ],
    },
    {
      name: 'Regenerativo',
      description: 'Trote muy suave de 25 min para soltar las piernas.',
      exercises: [
        { role: 'main', name: 'Trote suave' },
        { role: 'cooldown', name: 'Estiramientos post' },
      ],
    },
    {
      name: 'Test 3K',
      description: 'Test de 3 km a fondo para actualizar ritmos.',
      exercises: [
        { role: 'warmup', name: 'Activación previa' },
        { role: 'main', name: 'Test 3K a fondo' },
        { role: 'cooldown', name: 'Estiramientos post' },
      ],
    },
    {
      name: 'Progresión final',
      description: 'Progresión de 4 km cerrando por debajo del ritmo objetivo.',
      exercises: [
        { role: 'warmup', name: 'Activación previa' },
        { role: 'main', name: 'Progresión 4K' },
        { role: 'cooldown', name: 'Estiramientos post' },
      ],
    },
    {
      name: 'Activación de carrera',
      description: 'Seis minutos de activación para el rato previo a competir.',
      exercises: [{ role: 'warmup', name: 'Activación previa' }],
    },
  ];

  const exercises = [
    { name: 'Trote suave', kind: 'liviano', detail: '10 min' },
    { name: 'Rodaje suave 8K', kind: 'ritmo_continuo', detail: '8 km · 45 min' },
    { name: 'Series 400m fuertes', kind: 'velocidad_distancia', detail: '400 m · 16 km/h' },
    { name: 'Tempo 20 min', kind: 'velocidad_tiempo', detail: '20 min · 13,5 km/h' },
    { name: 'Activación previa', kind: 'liviano', detail: '6 min' },
    { name: 'Estiramientos post', kind: 'elongacion', detail: '8 min · Isquiotibiales' },
    { name: 'Movilidad de cadera', kind: 'elongacion', detail: '10 min · Psoas / flexores de cadera' },
    { name: 'Cuestas de 200m', kind: 'velocidad_distancia', detail: '200 m · 15 km/h' },
    { name: 'Progresión 4K', kind: 'ritmo_continuo', detail: '4 km · 24 min' },
    { name: 'Test 3K a fondo', kind: 'velocidad_tiempo', detail: '3 km · 12 min' },
    { name: 'Cuestas largas', kind: 'velocidad_distancia', detail: '600 m · 15 km/h' },
    { name: 'Movilidad de tobillo', kind: 'elongacion', detail: '5 min · Gemelos (pantorrillas)' },
  ];

  sessions.forEach((session) => {
    session.usedInPlans = plans.filter((p) => p.stats.sessions.includes(session.name)).map((p) => p.name);
  });

  exercises.forEach((exercise) => {
    exercise.usedInSessions = sessions
      .filter((s) => s.exercises.some((entry) => entry.name === exercise.name))
      .map((s) => s.name);
  });

  const totals = plans.reduce((acc, p) => ({
    days: acc.days + p.stats.days,
    activities: acc.activities + p.stats.activities,
    restDays: acc.restDays + p.stats.restDays,
  }), { days: 0, activities: 0, restDays: 0 });

  return {
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    trainer: {
      owner: 'Demo',
      summary: { plans: plans.length, sessions: sessions.length, exercises: exercises.length },
      totals,
      detail: plans[0],
      plans,
      sessions,
      exercises,
      usage: {
        plansWithSessions: plans.filter((p) => p.stats.sessions.length > 0).length,
        sessionsInUse: sessions.filter((s) => s.usedInPlans.length > 0).length,
        exerciseUses: exercises.reduce((n, e) => n + e.usedInSessions.length, 0),
        sessionUses: sessions.reduce((n, s) => n + s.usedInPlans.length, 0),
      },
      roleLabels: ROLE_LABELS,
      roleOrder: ROLE_ORDER,
      kindLabels: KIND_LABELS,
    },
  };
})();
