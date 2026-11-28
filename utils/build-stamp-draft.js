import { isCalendarDayClosed } from './calendar-day-closed.js';
import { densifyPlanDays } from './training-plan-days.js';

// Suma días de calendario a una fecha ISO ('YYYY-MM-DD'), manejando
// cruce de mes/año — construye un Date real a partir de los componentes
// Y-M-D (no concatenación de strings) para que el cruce lo resuelva el
// motor de fechas de JS, no lógica escrita a mano.
export function addDaysISO(isoDate, daysToAdd) {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + daysToAdd);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

// Arma el preview local de "estampar un plan a partir de tal fecha" —
// un draftDay por PlanDay del plan (toPlanDayModel, shape anidado desde
// la Tarea 5: `{ sequenceNo, activities: [...] }`, §8.6 de la spec), con
// la fecha real calculada (día 1 del plan → startDate, día 2 →
// startDate + 1, etc, ver docs/BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md §4).
// Cada draftDay lleva TODAS las actividades de su sequence_no, no una
// sola (E18.2/E18.4 de la Tarea 18 — antes este archivo leía `day.kind`/
// `day.sessionId`/`day.presencialTimeFrom` planos de un shape que ya no
// existe, así que el preview rendía siempre el fallback "Entrenamiento"
// sin sesión ni horario). `presencialLocation` de cada actividad se
// precarga desde el default del plan (el backend real exige ubicación en
// todo PlanActivity presencial, ver docs/superpowers/specs/2026-09-21-calendar-plan-stamping-design.md
// §2, nota de actualización) — el entrenador puede ajustarla igual en el
// preview antes de guardar. `touched` arranca en false POR ACTIVIDAD —
// se vuelve true cuando el entrenador edita esa actividad a mano en el
// preview (stamp-plan-modal.jsx), y decide qué actividades llevan un
// POST extra después del stamp. Un `sequenceNo` con `activities: []` es
// un día de descanso del plan (§7.3/§8.4) — produce un draftDay con
// `activities: []`, sin fallback inventado.
//
// `plan.days` puede venir CON HUECOS -- §8.6 dice explícito que mandar
// un slot con `activities: []` u omitirlo del array son equivalentes,
// así que un plan real del backend puede no traer ninguna entrada para
// un sequence_no de descanso. Sin densificar, ese día faltaría del
// preview por completo (no "Descanso": NINGUNA fila), y el rango que
// stamp-plan-modal.jsx calcula para pedir `existingDays`
// (`addDaysISO(startDate, plan.days.length - 1)`) quedaría corto si el
// plan tiene huecos antes del último día. densifyPlanDays (ya usado por
// el form del plan, utils/training-plan-days.js) reconstruye la grilla
// completa `1..dayCount` antes de mapear, mismo criterio que ahí.
export function buildStampDraft(plan, startDate) {
  const dayCount = plan.dayCount ?? plan.days.length;
  return densifyPlanDays(dayCount, plan.days).map((day) => ({
    date: addDaysISO(startDate, day.sequenceNo - 1),
    sequenceNo: day.sequenceNo,
    activities: day.activities.map((activity) => ({
      position: activity.position,
      kind: activity.kind,
      otherName: activity.otherName,
      sessionId: activity.sessionId,
      isPresencial: Boolean(activity.isPresencial),
      presencialTimeFrom: activity.presencialTimeFrom ?? null,
      presencialTimeTo: activity.presencialTimeTo ?? null,
      presencialLocation: activity.presencialLocation ?? null,
      touched: false,
    })),
  }));
}

// Qué fechas del preview quedarían cerradas (pasadas) si se estampara
// ahora mismo. isCalendarDayClosed solo evalúa la fecha contra "hoy" en
// Argentina (Ruling C de la Tarea 6 / §9.4 de la spec: el segundo
// argumento es vestigial, el guard ya no lo lee) — por eso NO hace falta
// resolver isPresencial/horario desde las N `activities` de cada
// draftDay para este chequeo; se mantiene el segundo argumento solo por
// compatibilidad de firma con isCalendarDayClosed (E18.7: no ampliar
// este chequeo, no es parte de esta tarea).
export function findClosedDraftDates(draftDays, now = new Date()) {
  return draftDays
    .filter((d) => isCalendarDayClosed(d.date, {}, now))
    .map((d) => d.date);
}
