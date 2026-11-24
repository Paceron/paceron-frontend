// Arma dayCount slots vacíos, numerados 1..dayCount — punto de partida
// al crear un plan nuevo o al agregar/quitar días en el form. Sin día
// de la semana: el orden es puramente secuencial.
//
// Un slot no tiene `kind` propio — el concepto de "descanso" ya no es
// un valor guardado (§7.3 de la spec): un slot con `activities: []` ES
// el descanso, y el form lo rotula "Descanso" al leerlo, nunca al
// escribirlo.
export function buildEmptyPlanDays(dayCount) {
  return Array.from({ length: dayCount }, (_, i) => ({
    sequenceNo: i + 1,
    activities: [],
  }));
}

// Una actividad nueva arranca sin tipo elegido — el form la muestra
// como un selector vacío hasta que el entrenador elige "Entrenamiento"
// u "Otra actividad" (CalendarDayFields/KindSelector no tiene una
// opción marcada todavía, y validate() sabe no exigirle nada mientras
// kind sea null).
export function buildEmptyActivity(position) {
  return {
    position,
    kind: null,
    otherName: null,
    sessionId: null,
    isPresencial: false,
    presencialTimeFrom: '',
    presencialTimeTo: '',
    presencialLocation: null,
  };
}
