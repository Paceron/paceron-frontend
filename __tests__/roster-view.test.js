import { formatKm, formatPct, sortByCompliance, sortRoster, summarizeGroup } from '../utils/roster-view.js';

const members = [
  { userId: '1', name: 'Bruno', subscriptionStatus: 'activo' },
  { userId: '2', name: 'Ana', subscriptionStatus: 'en_prueba' },
  { userId: '3', name: 'Carla', subscriptionStatus: 'vencido' },
];
const activity = new Map([
  ['1', { compliance: 90, distanceKm: 40, sessions: 5 }],
  ['3', { compliance: 60, distanceKm: null, sessions: 2 }],
]);

test('la cuota vencida va primero y el resto por nombre', () => {
  expect(sortRoster(members).map((m) => m.name)).toEqual(['Carla', 'Ana', 'Bruno']);
});

test('el resumen promedia solo a quienes tienen dato', () => {
  expect(summarizeGroup(members, activity)).toEqual({ compliance: 75, low: 1, distanceKm: 40 });
  expect(summarizeGroup(members, new Map())).toEqual({ compliance: null, low: 0, distanceKm: null });
});

test('en el grupo, el que menos cumple primero y sin datos al final', () => {
  expect(sortByCompliance(members, activity).map((m) => m.name)).toEqual(['Carla', 'Bruno', 'Ana']);
});

test('formatos: coma decimal y null cuando no hay dato', () => {
  expect(formatKm(12.34)).toBe('12,3 km');
  expect(formatKm(null)).toBeNull();
  expect(formatPct(82.6)).toBe('83 %');
});
