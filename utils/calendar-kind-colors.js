
// Mismas labels que ya usa el resto de las pantallas de calendario
// (calendar-day-fields.jsx, day-detail-modal.jsx) -- no se inventa
// vocabulario nuevo. Orden fijo: es el orden en que se muestran en la
// leyenda (components/calendar/calendar-kind-legend.jsx).
export const KIND_LABELS = { training: 'Entrenamiento', other: 'Otra actividad', cancelled: 'Cancelado' };
export const KIND_ORDER = ['training', 'other', 'cancelled'];

// Fondo de tarjeta suave por kind -- distinto de KIND_FILLED_CLASS de
// group-calendar-screen.jsx (sólido/alto contraste, para una celda de
// 56px): acá hay texto largo encima (GroupDayContentModal,
// day-detail-modal.jsx).
export const KIND_CARD_CLASS = {
  training: 'border-transparent bg-tonal dark:bg-tonal-dark',
  other: 'border-line-strong-light bg-surface-light-2 dark:border-slate-600 dark:bg-surface-2',
  cancelled: 'border-line-light bg-surface-light-3 dark:border-slate-700 dark:bg-surface-3',
};
