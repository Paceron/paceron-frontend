// hasAssignments reemplaza a hasCalendarDayContent (change
// multi-assignment-per-day, 2026-11-21): una fecha ya no tiene a lo sumo
// un `marking` con `kind`, tiene una lista de asignaciones. "Vacío" pasa
// a ser exactamente "cero asignaciones" -- el caso viejo de tratar un
// `kind: 'rest'` como vacío desaparece, porque `rest` ya no es un valor
// especial del lado de la lectura (sigue existiendo hasta la Tarea 11,
// ver Ruling A del brief de esta tarea, pero una asignación de descanso
// es contenido como cualquier otra).
export function hasAssignments(assignments) {
  return Boolean(assignments) && assignments.length > 0;
}
