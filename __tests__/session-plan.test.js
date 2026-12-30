import { intensityLabel, planSections, planTotals, targetText } from '../utils/session-plan.js';
import { toSessionInstanceModel } from '../services/normalizers.js';

test('el objetivo de una serie se lee como una frase', () => {
  expect(targetText({ distanceM: 400, minutes: 2, speedKph: 12.5 })).toBe('400 m en 2 min, a 12,5 km/h');
  expect(targetText({ distanceM: 400 })).toBe('400 m');
  expect(targetText({ distanceM: 5000, minutes: 30 })).toBe('5 km en 30 min');
  expect(targetText({ minutes: 10 })).toBe('10 min');
  expect(targetText({ speedKph: 11 })).toBe('A 11 km/h');
  expect(targetText({ minutes: null, distanceM: 0 })).toBeNull();
  expect(targetText(undefined)).toBeNull();
  expect(intensityLabel('vigorous')).toBe('Fuerte');
  expect(intensityLabel(null)).toBeNull();
});

test('las etapas respetan el orden del entrenador', () => {
  const sections = planSections([{ role: 'warmup' }, { role: 'main' }, { role: 'main' }, { role: 'cooldown' }, { role: 'main' }]);
  expect(sections.map((s) => [s.title, s.exercises.length])).toEqual([['Entrada en calor', 1], ['Parte principal', 2], ['Vuelta a la calma', 1], ['Parte principal', 1]]);
});

test('los totales no se inventan si falta un dato', () => {
  const run = { role: 'main', repeatCount: 4, minutes: 5, restMinutes: 1, distanceM: 1000 };
  expect(planTotals([run])).toEqual({ exercises: 1, series: 4, minutes: 24, distanceM: 4000 });
  expect(planTotals([run, { role: 'cooldown', minutes: null, distanceM: 500 }])).toMatchObject({ series: 5, minutes: null, distanceM: 4500 });
  expect(planTotals([run, { role: 'main', minutes: 3 }]).distanceM).toBeNull();
  expect(planTotals([])).toEqual({ exercises: 0, series: 0, minutes: null, distanceM: null });
});

test('la sesión conserva los objetivos que manda la API', () => {
  const model = toSessionInstanceModel({ id: 1, name: 'x', exercises: [{ id: 2, name: 'Pasadas', kind: 'velocidad_distancia', role: 'main', intensity: 'moderate', minutes: 2, distance_m: 400, speed_kph: 12, description: 'Fuerte', video_url: 'https://x.test/v', muscle_group: null, repeat_count: 4, rest_minutes: 1 }] });
  expect(model.exercises[0]).toMatchObject({ kind: 'velocidad_distancia', intensity: 'moderate', minutes: 2, distanceM: 400, speedKph: 12, description: 'Fuerte', videoUrl: 'https://x.test/v', muscleGroup: null });
});
