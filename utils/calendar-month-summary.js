import { KIND_ORDER } from './calendar-kind-colors.js';

// summarizeMonthAssignments reemplaza a summarizeMonthDays (change
// multi-assignment-per-day, 2026-11-21): cuenta ASIGNACIONES por `kind`,
// en el orden fijo de KIND_ORDER -- usado por la franja de resumen del
// calendario de grupo (group-calendar-screen.jsx). Un día con 2
// entrenamientos suma 2 a `training`, no 1 -- antes "un conteo por día"
// era lo mismo que "un conteo por asignación" porque solo podía haber una
// asignación por día; con N por día dejan de coincidir. `assignments` ya
// viene recortado al mes visible (useGroupCalendar(groupId, from, to)) y
// solo trae las que tienen algo asignado -- sin fila no es "sin dato", es
// que nunca se tocó, así que no entra en ningún conteo.
export function summarizeMonthAssignments(assignments) {
  const counts = Object.fromEntries(KIND_ORDER.map((kind) => [kind, 0]));
  for (const assignment of assignments ?? []) {
    if (counts[assignment.kind] !== undefined) counts[assignment.kind] += 1;
  }
  return counts;
}
