// Sesión — un solo origen para las tres direcciones.
// Refleja components/session-runtime/ (pre-start, live, review) y
// components/calendar/start-session-button.jsx:
// - El previo es un embudo: sala de espera (solo presencial, el entrenador
//   abre), Play nativo, cerrada por el entrenador, o Registro de Sesión cuando
//   el runner_session ya está finished/interrupted.
// - El registro en vivo (cronómetro, series, GPS, sync) es exclusivo de la app
//   nativa: en web solo queda el aviso y la revisión.
// - La revisión es la misma pantalla para el dueño y para el entrenador: cambia
//   el atleta, el modo (review/manual) y el report_source.
window.SESSION = {
  meta: {
    title: 'Fondo suave',
    date: 'Martes 1 de diciembre',
    dateShort: 'mar 1 dic',
    time: '07:00–08:00',
    kind: 'Presencial',
    team: 'Runners Mendoza',
    group: 'General',
    place: 'Parque General San Martín',
    sessionInstance: 981,
  },
  plan: { exercises: 2, sets: 5, duration: '45 min', rest: '1:45' },
  exercises: [
    {
      id: 'trote',
      name: 'Trote suave',
      detail: '20 min · Z2',
      rest: '1 min',
      sets: [
        {
          n: 1, plan: '20:00', status: 'completed', total: '20:12', active: '18:40',
          distance: '3.180 m', start: '01/12/2026 07:02', end: '01/12/2026 07:22',
          points: 214, rpe: 4, origin: 'Corredor',
          notes: 'Salida tranquila, sensación pareja. Viento leve en la vuelta.',
        },
      ],
    },
    {
      id: 'series',
      name: 'Series 400 m fuertes',
      detail: '4 series · 400 m',
      rest: '1:45',
      sets: [
        { n: 1, plan: '1:40', status: 'completed', total: '1:38', active: '1:38', distance: '408 m', start: '01/12/2026 07:24', end: '01/12/2026 07:25', points: 41, rpe: 7, origin: 'Corredor' },
        { n: 2, plan: '1:40', status: 'completed', total: '1:41', active: '1:39', distance: '405 m', start: '01/12/2026 07:27', end: '01/12/2026 07:29', points: 39, rpe: 8, origin: 'Corredor' },
        { n: 3, plan: '1:40', status: 'skipped' },
        { n: 4, plan: '1:40', status: 'unregistered' },
      ],
    },
  ],
  // Estado vivo de la misma sesión (segunda serie de 400 en curso).
  live: {
    clock: '01:12',
    elapsed: '26:48',
    series: { exercise: 'Series 400 m fuertes', n: 3, of: 4 },
    distance: '412 m',
    counts: { completed: 3, skipped: 0, pending: 2 },
    statusOrder: ['completed', 'completed', 'completed', 'running', 'pending'],
  },
  // Estados del pie del pre-start, en el orden en que aparecen en la app.
  states: [
    {
      id: 'waiting', label: 'Sala de espera', tone: 'quiet', icon: 'clock',
      when: 'Presencial, el entrenador todavía no abrió',
      foot: 'Sala de espera — esperando que el entrenador inicie la sesión.',
      action: 'Sin acción · consulta cada 5 s',
    },
    {
      id: 'verifying', label: 'Verificando', tone: 'quiet', icon: 'refresh',
      when: 'Primera consulta del estado',
      foot: 'Verificando si la sesión ya está abierta…',
      action: 'Spinner en el botón',
    },
    {
      id: 'open', label: 'Abierta', tone: 'accent', icon: 'play',
      when: 'El entrenador tocó Play (o es asíncrona)',
      foot: 'Play — arranca el registro en vivo.',
      action: 'Play · pide permiso de GPS',
    },
    {
      id: 'closed', label: 'Cerrada', tone: 'rose', icon: 'lock',
      when: 'El entrenador cerró y este corredor no arrancó',
      foot: 'El entrenador ya cerró esta sesión.',
      action: 'Sin ingreso',
    },
    {
      id: 'review', label: 'Registro', tone: 'accent', icon: 'file',
      when: 'runner_session finished o interrupted (o fecha pasada)',
      foot: 'Revisá y editá lo registrado · o ingresá los datos a mano.',
      action: 'Registro de Sesión',
    },
  ],
  participantsLive: [
    { name: 'Lucía Fernández', initials: 'LF', status: 'finished', activity: 'Series 400 m · Serie 4 de 4' },
    { name: 'Martín Gómez', initials: 'MG', status: 'in_progress', activity: 'Series 400 m · Serie 2 de 4' },
    { name: 'Sofía Rodríguez', initials: 'SR', status: 'paused', activity: 'Trote suave · Serie 1' },
    { name: 'Valentina Díaz', initials: 'VD', status: 'connected', activity: 'Conectada, sin serie en curso' },
    { name: 'Tomás Martínez', initials: 'TM', status: 'disconnected', activity: 'Última señal hace 4 min' },
    { name: 'Nicolás López', initials: 'NL', status: 'not_joined', activity: 'Sin unirse' },
  ],
  participantsReview: [
    { name: 'Lucía Fernández', initials: 'LF', status: 'interrupted', detail: '3 de 5 series · cortó en la 4' },
    { name: 'Martín Gómez', initials: 'MG', status: 'finished', detail: '4 de 5 series · 22:38' },
    { name: 'Sofía Rodríguez', initials: 'SR', status: 'wip', detail: 'Registro sin cerrar · 3 series' },
    { name: 'Valentina Díaz', initials: 'VD', status: 'finished', detail: '5 de 5 series · 25:02' },
    { name: 'Tomás Martínez', initials: 'TM', status: 'interrupted', detail: 'Cortó en la serie 3 de 5' },
    { name: 'Nicolás López', initials: 'NL', status: 'none', detail: 'Sin unirse' },
  ],
  feed: [
    { time: '07:02', athlete: 'Lucía Fernández', text: 'Inició Trote suave · Serie 1' },
    { time: '07:22', athlete: 'Lucía Fernández', text: 'Completó Trote suave · Serie 1 · 20:12 · 3.180 m' },
    { time: '07:25', athlete: 'Martín Gómez', text: 'Completó Series 400 m · Serie 1 · 1:44' },
    { time: '07:26', athlete: 'Sofía Rodríguez', text: 'Pausó Trote suave · Serie 1' },
    { time: '07:28', athlete: 'Lucía Fernández', text: 'Completó Series 400 m · Serie 1 · 1:38' },
  ],
  // Estados de sincronización al cerrar (último paso del flujo).
  sync: {
    running: 'Sincronizando…',
    ok: '3 registradas · 1 ya existía',
    error: '1 serie sin sincronizar',
    toastError: 'No pudimos sincronizar. Reintentá o salí — los datos quedaron guardados en el dispositivo.',
  },
  // Lo que se valida al editar una serie en la revisión.
  validations: [
    { label: 'Tiempo total y activo', rule: 'Solo dígitos; el formato se arma solo (330 → 3:30). Se guarda en ms.' },
    { label: 'Inicio y fin', rule: 'Fecha y hora van juntas o ninguna; el fin no puede ser anterior al inicio.' },
    { label: 'Distancia', rule: 'Metros, número mayor o igual a cero. Vacío = sin distancia.' },
    { label: 'Salida con cambios', rule: 'Confirmar descarte antes de salir de la serie editada.' },
  ],
};

// --- Helpers compartidos por las tres direcciones ---

window.SESSION.allSets = function () {
  return this.exercises.flatMap((exercise) => exercise.sets.map((set) => ({ exercise, set })));
};

window.SESSION.counts = function () {
  const sets = this.allSets();
  const of = (status) => sets.filter(({ set }) => set.status === status).length;
  return { total: sets.length, completed: of('completed'), skipped: of('skipped'), unregistered: of('unregistered') };
};

window.SESSION.setMeta = {
  completed: { label: 'Completada', tone: 'ok', icon: 'check-circle' },
  skipped: { label: 'Salteada', tone: 'quiet', icon: 'skip' },
  unregistered: { label: 'Sin registro', tone: 'quiet', icon: 'circle' },
  running: { label: 'En curso', tone: 'live', icon: 'circle-half' },
  pending: { label: 'Pendiente', tone: 'quiet', icon: 'circle' },
  finished: { label: 'Completado', tone: 'ok', icon: 'check-circle' },
  wip: { label: 'Sin cerrar', tone: 'amber', icon: 'circle-half' },
  interrupted: { label: 'Interrumpido', tone: 'rose', icon: 'alert' },
  none: { label: 'Sin unirse', tone: 'quiet', icon: 'circle' },
  not_joined: { label: 'Sin unirse', tone: 'quiet', icon: 'circle' },
  connected: { label: 'En vivo', tone: 'live', icon: 'activity' },
  in_progress: { label: 'En curso', tone: 'live', icon: 'circle-half' },
  paused: { label: 'Pausado', tone: 'amber', icon: 'pause' },
  disconnected: { label: 'Desconectado', tone: 'quiet', icon: 'alert' },
};

window.SESSION.status = function (id) {
  return this.setMeta[id] || this.setMeta.unregistered;
};

// Serie registrada: el resultado a la derecha dice el estado; no se repite en
// una etiqueta. Solo lo que falta lleva palabra.
window.SESSION.row = function (set) {
  const meta = this.status(set.status);
  const done = set.status === 'completed';
  return `<button class="ss-row" data-tone="${meta.tone}"${set.n === 2 && done ? ' aria-current="true"' : ''} data-noop>
    ${window.PACERON.icon(meta.icon, 'icon-sm')}
    <span class="ss-row-main"><b>Serie ${set.n}</b><small>Plan ${set.plan}</small></span>
    ${done ? `<span class="ss-row-end"><b>${set.total}</b><small>${set.distance}</small></span>` : `<span class="ss-row-end is-off">${meta.label}</span>`}
  </button>`;
};

// Editor de la serie elegida: campos de verdad, listos para escribir.
window.SESSION.fields = [['Inicio', '07:27'], ['Fin', '07:29'], ['Duración', '1:41'], ['Tiempo activo', '1:39'], ['Distancia', '405 m'], ['RPE', '8']];
window.SESSION.editor = function () {
  const icon = window.PACERON.icon;
  return `<div class="card ss-editor">
    <div class="section-head"><h2 class="card-title">Serie 2 de 4</h2><span class="small muted">Series 400 m fuertes</span></div>
    <div class="ss-fields">${this.fields.map(([k, v]) => `<label class="ss-field"><span class="ss-field-k">${k}</span><span class="ss-field-v">${v}</span></label>`).join('')}
      <label class="ss-field is-wide"><span class="ss-field-k">Anotaciones (opcional)</span><span class="ss-field-v">Ritmo parejo, buena pisada.</span></label></div>
    <div class="ss-btn-row"><button class="btn btn-primary btn-sm" data-noop>${icon('check', 'icon-sm')} Guardar serie</button><button class="btn btn-quiet btn-sm" data-noop>Cancelar</button></div>
    <p class="ss-trace">${icon('map', 'icon-sm')} 39 puntos de GPS, cargada por el corredor</p>
  </div>`;
};
