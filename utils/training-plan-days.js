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
// Reconstruye la grilla completa de `dayCount` slots a partir de los
// slots que el backend efectivamente devolvió — que pueden traer
// huecos, porque un `sequence_no` sin actividades es equivalente a uno
// omitido (§8.6: "mandar el slot con activities: [] y omitirlo son
// equivalentes"). El form SIEMPRE trabaja con la grilla densa (un slot
// por cada 1..dayCount, nunca un hueco) — así `removeActivity`/
// `addActivity` no tienen que decidir si "crear" un slot que no vino.
export function densifyPlanDays(dayCount, sparseDays) {
  const bySequence = new Map((sparseDays ?? []).map((d) => [d.sequenceNo, d]));
  return Array.from({ length: dayCount }, (_, i) => {
    const sequenceNo = i + 1;
    const existing = bySequence.get(sequenceNo);
    return { sequenceNo, activities: existing?.activities ?? [] };
  });
}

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
