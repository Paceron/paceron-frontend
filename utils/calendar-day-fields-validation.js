// Validación del horario/ubicación de una actividad de calendario (campos
// de CalendarDayFields), extraída para reusar en consumidores nuevos de
// ese formulario sin copiar el bloque a mano. Mismos tres chequeos y
// mismos mensajes que bulk-edit-days-modal.jsx#handleSubmit (Tarea 15,
// §7.2 de la spec de multi-assignment-per-day) — horario desacoplado de
// `kind`/presencialidad: el par desde/hasta se valida SIEMPRE que se
// cargue, sin importar si la actividad es presencial, y solo si
// `isPresencial` es true el horario y la ubicación pasan a ser
// obligatorios.
//
// Devuelve el primer mensaje de error aplicable, o null si está todo
// bien. No valida `kind`/`otherName`/`sessionId` -- eso sigue siendo
// específico de cada call site (bulk pide sessionId siempre que
// kind==='training'; stamp no, porque cada actividad ya viene con su
// kind fijo del plan).
export function validateCalendarDayFieldsTimeWindow({ isPresencial, timeFrom, timeTo, location }) {
  if ((timeFrom && !timeTo) || (!timeFrom && timeTo)) {
    return 'Cargá el horario de inicio y fin, o dejá los dos vacíos.';
  }
  if (timeFrom && timeTo && timeTo <= timeFrom) {
    return 'El horario de fin debe ser posterior al de inicio.';
  }
  if (isPresencial) {
    if (!timeFrom || !timeTo) {
      return 'Cargá el horario de inicio y fin.';
    }
    if (!location) {
      return 'Elegí la ubicación del encuentro.';
    }
  }
  return null;
}
