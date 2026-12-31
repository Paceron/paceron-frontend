// Color y texto por estado de un día de racha. `textColor` es el número que
// streaks-tab.jsx dibuja dentro de la celda. Un día sin entrenamiento asignado
// no es bueno ni malo: va en el gris más tenue, para que resalten los otros. Uno sin
// completar va en ámbar y no en rojo: es cumplimiento, no un error.
const STREAK_DAY_VISUALS = {
  completed: { color: '#8cc63e', textColor: '#111518', label: 'Completado' },
  failed: { color: '#e3a83b', textColor: '#1d211b', label: 'Sin completar' },
  skipped: { color: '#dcdfd8', textColor: '#565b51', label: 'Sin entrenamiento' },
  pending: { color: '#a3a99c', textColor: '#1d211b', label: 'Pendiente' },
};

const DARK = {
  skipped: { color: '#27334a', textColor: '#a9b6c9' },
  pending: { color: '#64748b', textColor: '#ffffff' },
};

export function streakDayVisual(status, dark = false) {
  const key = STREAK_DAY_VISUALS[status] ? status : 'pending';
  return dark && DARK[key] ? { ...STREAK_DAY_VISUALS[key], ...DARK[key] } : STREAK_DAY_VISUALS[key];
}
