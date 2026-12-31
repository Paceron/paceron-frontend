// Qué se le dice a la persona en cada permiso. `where` es el nombre con el que
// aparece en los ajustes de Android.
export const PERMISSION_COPY = {
  camera: {
    title: 'Escaneá y listo',
    text: 'La cámara lee el código que muestra tu entrenador y tu asistencia queda registrada.',
    note: 'Solo lee el código. No saca fotos ni graba.',
    accept: 'Permitir cámara',
    where: 'Cámara',
    blocked: 'La cámara está bloqueada para Paceron y sin ella no se puede leer el código. Se activa así:',
  },
  location: {
    title: 'Medí tu recorrido',
    text: 'Con tu ubicación calculamos distancia y ritmo, y dibujamos por dónde corriste.',
    note: 'Se usa solo durante el entrenamiento. Tu entrenador puede ver el recorrido.',
    accept: 'Permitir ubicación',
    skip: 'Seguir sin ubicación',
    where: 'Ubicación',
    blocked: 'La ubicación está bloqueada para Paceron. Se activa así:',
  },
  notifications: {
    title: 'Enterate a tiempo',
    text: 'Te avisamos si se cancela o cambia un entrenamiento, y cuando responden una solicitud.',
    note: 'Los avisos también quedan guardados en la app.',
    accept: 'Activar avisos',
    skip: 'Ahora no',
    where: 'Notificaciones',
    blocked: 'Los avisos están bloqueados para Paceron. Se activan así:',
  },
};

// Cuánto se espera para volver a ofrecer los avisos después de un "Ahora no".
export const NOTIFICATIONS_SNOOZE_MS = 21 * 24 * 60 * 60 * 1000;
export const isSnoozed = (savedAt, now = Date.now()) => {
  const time = Number(savedAt);
  return Number.isFinite(time) && time > 0 && now - time < NOTIFICATIONS_SNOOZE_MS;
};
