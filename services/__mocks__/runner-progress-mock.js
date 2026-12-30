// Doce semanas hacia atrás desde hoy, con una sin entrenar.
const iso = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const daysAgo = (days) => { const date = new Date(); date.setDate(date.getDate() - days); return date; };

export async function mockGetRunnerProgress() {
  const monday = (daysAgo(0).getDay() + 6) % 7;
  const km = [14, 18.5, 22, 0, 19, 24.5, 27, 21, 30.2, 26, 32, 12.4];
  const points = (values, step) => values.map((value, index) => ({ date: iso(daysAgo((values.length - 1 - index) * step + 3)), value }));
  return {
    has_data: true,
    weeks: km.map((value, index) => ({ week_start: iso(daysAgo(monday + (11 - index) * 7)), sessions: value ? Math.ceil(value / 8) : 0, distance_m: value * 1000, time_ms: value * 5.6 * 60_000 })),
    totals: { sessions: 48, distance_m: 439_700, time_ms: 157_000_000, since: iso(daysAgo(160)) },
    records: [
      { name: 'Pasadas de 1000 m', kind: 'velocidad_distancia', metric: 'speed', value: 15.8, date: iso(daysAgo(3)), previous: 15.2, improve_pct: 3.9, sessions: 7, speed_kph: 15.8, time_ms: 227_848, distance_m: 1000 },
      { name: 'Rodaje 8 km', kind: 'ritmo_continuo', metric: 'speed', value: 11.4, date: iso(daysAgo(12)), previous: 11.1, improve_pct: 2.7, sessions: 9, speed_kph: 11.4, time_ms: 2_526_000, distance_m: 8000 },
      { name: '1 min a máxima potencia', kind: 'velocidad_tiempo', metric: 'distance', value: 310, date: iso(daysAgo(60)), previous: null, improve_pct: null, sessions: 1, speed_kph: 18.6, time_ms: 60_000, distance_m: 310 },
    ],
    exercises: [
      { name: 'Pasadas de 1000 m', kind: 'velocidad_distancia', metric: 'speed', points: points([13.9, 14.2, 14.1, 14.8, 15.2, 15, 15.8], 9) },
      { name: 'Rodaje 8 km', kind: 'ritmo_continuo', metric: 'speed', points: points([10.2, 10.5, 10.4, 10.9, 11.1, 11.4], 10) },
    ],
  };
}
