window.SCREENS_META = [
  { id: 'home', label: 'Inicio', group: 'Principal', icon: 'home' },
  {
    id: 'team', label: 'Equipo', group: 'Equipos', icon: 'users',
    views: [
      { id: 'roster', label: 'Corredores' },
      { id: 'groups', label: 'Grupos', roles: ['trainer'] },
      { id: 'leaderboard', label: 'Leaderboard' },
      { id: 'competitions', label: 'Competencias' },
      { id: 'new-competition', label: 'Nueva competencia', hideIn: ['base', 'pista', 'pulso'] },
    ],
  },
  {
    id: 'performance', label: 'Rendimiento', group: 'Equipos', icon: 'chart',
    views: [{ id: 'metrics', label: 'Métricas' }, { id: 'comparison', label: 'Comparación' }],
  },
  {
    id: 'calendar', label: 'Calendario', group: 'Entrenamientos', icon: 'calendar',
    views: [{ id: 'month', label: 'Mes' }, { id: 'week', label: 'Semana' }, { id: 'day', label: 'Día' }, { id: 'detail', label: 'Detalle', hideIn: ['paceron'] }],
  },
  {
    id: 'history', label: 'Historial', group: 'Entrenamientos', icon: 'activity',
    views: [
      { id: 'list', label: 'Historial' },
      { id: 'comparison', label: 'Comparación', roles: ['runner'] },
      { id: 'detail', label: 'Detalle', roles: ['runner'] },
    ],
  },
  {
    id: 'catalog', label: 'Catálogo', group: 'Entrenamientos', icon: 'book', roles: ['trainer'],
    views: [
      { id: 'plans', label: 'Planes' },
      { id: 'sessions', label: 'Sesiones' },
      { id: 'exercises', label: 'Ejercicios' },
      { id: 'new-plan', label: 'Nuevo plan' },
      { id: 'new-session', label: 'Nueva sesión' },
      { id: 'new-exercise', label: 'Nuevo ejercicio' },
    ],
  },
  {
    id: 'attendance', label: 'Asistencia', group: 'Operación', icon: 'qr',
    views: [{ id: 'registro', label: 'Registro' }, { id: 'seleccion', label: 'Selección' }],
  },
  {
    id: 'finances', label: 'Finanzas', group: 'Cuenta', icon: 'card',
    views: [
      { id: 'received', label: 'Cobros', roles: ['trainer'] },
      { id: 'history', label: 'Pagos' },
    ],
  },
  // Módulos que solo existen en la propuesta (`onlyIn`).
  {
    id: 'assistant', label: 'Asistente IA', group: 'Operación', icon: 'spark', roles: ['trainer'], onlyIn: ['paceron'],
    views: [{ id: 'chat', label: 'Conversación' }, { id: 'new', label: 'Nueva' }, { id: 'waiting', label: 'Esperando' }, { id: 'error', label: 'Error' }, { id: 'history', label: 'Listado' }],
  },
  {
    id: 'admin', label: 'Administración', group: 'Plataforma', icon: 'shield', roles: ['trainer'], onlyIn: ['paceron'],
    views: [
      { id: 'overview', label: 'Panel' }, { id: 'users', label: 'Usuarios' }, { id: 'user-status', label: 'Cambiar estado' },
      { id: 'support', label: 'Soporte' }, { id: 'ticket', label: 'Ticket' }, { id: 'plans', label: 'Planes' }, { id: 'access', label: 'Accesos' },
      { id: 'finance', label: 'Finanzas' }, { id: 'operations', label: 'Supervisión' }, { id: 'tos', label: 'Términos' },
    ],
  },
  { id: 'profile', label: 'Perfil', group: 'Cuenta', icon: 'user' },
  {
    id: 'session', label: 'Sesión', group: 'Operación', icon: 'play',
    views: [{ id: 'prestart', label: 'Previo' }, { id: 'live', label: 'En vivo' }, { id: 'review', label: 'Revisión' }],
  },
  // Referencia para revisar: botones, estados y colores de cada dirección.
  { id: 'system', label: 'Sistema visual', group: 'Referencia', icon: 'spark' },
];
