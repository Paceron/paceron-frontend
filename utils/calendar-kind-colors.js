// Color por kind de día de calendario — compartido entre la pantalla de
// un grupo puntual (group-calendar-screen.jsx) y la vista agregada
// (components/calendar/aggregated-month-view.jsx). `rest` salió del
// enum (change multi-assignment-per-day, Tarea 11, §7.3 de la spec): un
// día sin asignaciones ya no se escribe como una fila, así que ningún
// consumidor de lectura puede recibir ese `kind` nunca más. El concepto
// sobrevive solo en el form del plan (slot con cero actividades → label
// "Descanso", ver training-plan-form-fields.jsx) -- no en estos mapas.
export const KIND_DOT_COLORS = { other: '#f59e0b', training: '#22c55e', cancelled: '#ef4444' };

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
  training: 'border-green-200 bg-green-50 dark:border-green-700 dark:bg-green-900/30',
  other: 'border-amber-200 bg-amber-50 dark:border-amber-700 dark:bg-amber-900/30',
  cancelled: 'border-rose-200 bg-rose-50 dark:border-rose-700 dark:bg-rose-900/30',
};
