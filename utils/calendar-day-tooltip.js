import { KIND_LABELS, KIND_ORDER } from './calendar-kind-colors.js';

// Formas en minúscula, singular/plural, para el resumen de varias
// asignaciones (ej. "2 entrenamientos · 1 otra actividad") -- KIND_LABELS
// es singular y con mayúscula inicial (para el label de una sola
// asignación, y para la leyenda), no sirve tal cual para pluralizar
// "Otra actividad" -> "Otras actividades" con una regla genérica.
const KIND_COUNT_LABELS = {
  training: { singular: 'entrenamiento', plural: 'entrenamientos' },
  rest: { singular: 'descanso', plural: 'descansos' },
  other: { singular: 'otra actividad', plural: 'otras actividades' },
  cancelled: { singular: 'cancelado', plural: 'cancelados' },
};

function singleAssignmentLabel(assignment) {
  const kindLabel = KIND_LABELS[assignment.kind] ?? KIND_LABELS.other;
  if (assignment.timeFrom && assignment.timeTo) {
    return `${kindLabel} · ${assignment.timeFrom}–${assignment.timeTo}`;
  }
  return kindLabel;
}

// buildDayTooltipLabel reemplaza a buildCalendarDayTooltipLabel (change
// multi-assignment-per-day, 2026-11-21): de "el label de este marking" (a
// lo sumo uno por fecha) a "el resumen de N asignaciones". Con una sola
// asignación el label es igual que antes (kind + horario, si lo tiene);
// con varias, un resumen por `kind` en el orden fijo de KIND_ORDER,
// contando solo los kinds presentes.
export function buildDayTooltipLabel(assignments) {
  if (!assignments || assignments.length === 0) return null;
  if (assignments.length === 1) return singleAssignmentLabel(assignments[0]);

  const counts = {};
  for (const assignment of assignments) {
    const kind = KIND_COUNT_LABELS[assignment.kind] ? assignment.kind : 'other';
    counts[kind] = (counts[kind] ?? 0) + 1;
  }
  return KIND_ORDER
    .filter((kind) => counts[kind] > 0)
    .map((kind) => {
      const count = counts[kind];
      const { singular, plural } = KIND_COUNT_LABELS[kind];
      return `${count} ${count === 1 ? singular : plural}`;
    })
    .join(' · ');
}
