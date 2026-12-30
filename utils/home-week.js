const pad2 = (n) => String(n).padStart(2, '0');
const DOW = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export function toISODate(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

// Los próximos siete días desde hoy, con sus entrenamientos en orden de hora y
// después las otras actividades del plan (natación, caminata).
// Las canceladas no cuentan: el Inicio las avisa aparte, arriba de todo.
export function buildHomeWeek(days = [], now = new Date()) {
  return Array.from({ length: 7 }, (_, offset) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const iso = toISODate(date);
    return {
      date: iso,
      dow: DOW[date.getDay()],
      day: date.getDate(),
      isToday: offset === 0,
      items: days
        .filter((d) => d.date === iso && (d.kind === 'training' || d.kind === 'other'))
        .sort((a, b) => (a.kind === 'other') - (b.kind === 'other') || (a.timeFrom ?? '').localeCompare(b.timeFrom ?? '')),
    };
  });
}

// Lo que viene después de la sesión principal, para la lista del costado.
export function buildHomeAfter(days = [], heroIds = [], now = new Date(), limit = 4) {
  const today = toISODate(now);
  const clock = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
  const skip = new Set(heroIds.map(String));
  return days
    .filter((d) => d.kind === 'training' && !skip.has(String(d.id)))
    .filter((d) => d.date > today || (d.date === today && (!d.timeTo || d.timeTo >= clock)))
    .sort((a, b) => a.date.localeCompare(b.date) || (a.timeFrom ?? '').localeCompare(b.timeFrom ?? ''))
    .slice(0, limit);
}
