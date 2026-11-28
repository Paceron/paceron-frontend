// pickRepresentativeAssignment -- heurística transitoria para mostrar UNA
// asignación donde la UI todavía espera un solo objeto de día
// (GroupDayContentModal#day, CalendarDayCell para elegir el color de
// fondo relleno). Con multi-assignment-per-day una fecha puede tener N
// asignaciones; mientras no exista una grilla que las muestre todas a la
// vez (la Tarea 8 la construye), se elige una "representativa": la
// primera presencial si hay alguna, si no la primera del array. Extraída
// a un solo lugar (Hallazgo 2 de la revisión de la Tarea 6, antes
// duplicada en dos puntos de group-calendar-screen.jsx) para que un
// cambio futuro de prioridad -- ej. preferir una asignación con
// contenido real sobre una `rest` -- no dependa de actualizar dos copias
// en sincronía. Dejará de hacer falta cuando la Tarea 8 reemplace a
// GroupDayContentModal por la grilla del día.
export function pickRepresentativeAssignment(assignments) {
  if (!assignments || assignments.length === 0) return null;
  return assignments.find((a) => a.isPresencial) ?? assignments[0] ?? null;
}
