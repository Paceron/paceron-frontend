// Geometría pura de la grilla del día (estilo Google Calendar). Sin React:
// el componente (components/calendar/day-grid.jsx, Tarea 8) solo pega lo que
// sale de acá. Ver design.md §10.1/§10.2.
//
// Entrada: lista de asignaciones de UNA fecha. Salida:
//   { untimed, timed, hourFrom, hourTo }
// - `untimed`: asignaciones sin ventana horaria completa (sin timeFrom o sin
//   timeTo), ordenadas por `position` — van en la franja superior, repartiendo
//   ancho, no alto.
// - `timed`: `{ assignment, topPx, heightPx, column, columnCount }` por cada
//   asignación con ventana completa, para dibujar en el carril absoluto.
// - `hourFrom`/`hourTo`: la ventana de horas a mostrar (una hora antes de la
//   primera con horario, una después de la última, clampeada a [0, 24]), o
//   `null` cuando no hay ninguna con horario — ahí no hay grilla, solo la
//   franja superior.

import { groupOverlapping } from './assignment-overlap.js';

export const HOUR_PX = 38;
// Piso de alto de caja: una ventana de 20 minutos no puede renderizar un
// título. Equivale a ~45 minutos de grilla (45/60 * HOUR_PX ≈ 28.5, redondeado
// a 28) — la caja se puede pasar de su fin real, toda la aritmética vive acá.
export const MIN_BOX_PX = 28;

const hasFullWindow = (a) => typeof a?.timeFrom === 'string' && typeof a?.timeTo === 'string';

// 'HH:MM' → minutos desde medianoche. Solo se usa para la aritmética real
// (posición/alto en px) — las comparaciones de orden/solapamiento siguen
// comparando los strings directo (ver assignment-overlap.js).
const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

const clampHour = (hour) => Math.min(24, Math.max(0, hour));

export function buildDayGridLayout(assignments) {
  const list = Array.isArray(assignments) ? assignments : [];

  const timedSource = [];
  const untimed = [];
  for (const a of list) {
    if (hasFullWindow(a)) timedSource.push(a);
    else untimed.push(a);
  }

  untimed.sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

  if (timedSource.length === 0) {
    return { untimed, timed: [], hourFrom: null, hourTo: null };
  }

  // Ventana de horas: una antes de la primera, una después de la última,
  // clampeada a un día real — un 00:30 no puede dar hourFrom: -1, ni un
  // 23:30-23:59 un hourTo: 25.
  let earliestStart = Infinity;
  let latestEnd = -Infinity;
  for (const a of timedSource) {
    const start = toMinutes(a.timeFrom);
    const end = toMinutes(a.timeTo);
    if (start < earliestStart) earliestStart = start;
    if (end > latestEnd) latestEnd = end;
  }
  // "Una hora antes de la primera": un hueco completo antes del bloque más
  // temprano, por eso resta 1 al PISO de su hora (18:00 → 17; 18:30 → 17
  // igual, porque la hora de las 17 a las 18 es el hueco completo).
  // "Una después de la última": el TECHO de su hora de fin ya es el próximo
  // borde horario (19:30 → techo 20) — restarle o sumarle más se pasaría de
  // una hora completa de margen. Así 17:00–18:00 queda simétrico.
  const hourFrom = clampHour(Math.floor(earliestStart / 60) - 1);
  const hourTo = clampHour(Math.ceil(latestEnd / 60));
  const gridStartPx = hourFrom * HOUR_PX;

  // Columnas: se agrupa por cadena de solapamiento (misma regla que
  // assignment-overlap.js — cancelled y half-open incluidos) y, dentro de
  // cada cadena, se ordena por timeFrom y luego por position para un orden
  // estable y predecible. Cada miembro de una cadena de N recibe
  // columnCount: N y un column distinto en [0, N) — es la versión SIMPLE
  // de column-packing: no reutiliza una columna aunque dos cajas de la
  // misma cadena no se solapen entre sí (ej. la primera y la tercera de una
  // cadena de tres transitiva). Es deliberadamente más angosto de lo
  // estrictamente necesario en ese caso, no un bug.
  const groups = groupOverlapping(timedSource);

  const columnByAssignment = new Map();
  for (const group of groups) {
    const ordered = [...group].sort((a, b) => {
      if (a.timeFrom !== b.timeFrom) return a.timeFrom < b.timeFrom ? -1 : 1;
      return (a.position ?? 0) - (b.position ?? 0);
    });
    ordered.forEach((a, index) => {
      columnByAssignment.set(a, { column: index, columnCount: ordered.length });
    });
  }

  const timed = timedSource.map((assignment) => {
    const startMin = toMinutes(assignment.timeFrom);
    const endMin = toMinutes(assignment.timeTo);
    const topPx = (startMin / 60) * HOUR_PX - gridStartPx;
    const realHeightPx = ((endMin - startMin) / 60) * HOUR_PX;
    const heightPx = Math.max(MIN_BOX_PX, realHeightPx);
    const { column, columnCount } = columnByAssignment.get(assignment);
    return { assignment, topPx, heightPx, column, columnCount };
  });

  return { untimed, timed, hourFrom, hourTo };
}
