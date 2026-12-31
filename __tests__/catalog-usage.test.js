import { chunkWeeks, groupExercisesByKind, planDayTone, plansUsingSession } from '../utils/catalog-usage.js';

test('una sesión en uso se encuentra dentro de las actividades del día', () => {
  const plans = [
    { id: 1, days: [{ activities: [] }, { activities: [{ sessionId: 7 }, { sessionId: null }] }] },
    { id: 2, days: [{ activities: [{ sessionId: 8 }] }] },
    { id: 3, days: [{ activities: [{ sessionId: '7' }, { sessionId: 7 }] }] },
  ];
  expect(plansUsingSession(7, plans).map((p) => p.id)).toEqual([1, 3]);
  expect(plansUsingSession(9, plans)).toEqual([]);
});

test('agrupa por tipo en orden y saltea los vacíos', () => {
  const list = [{ kind: 'b', name: 'Zeta' }, { kind: 'b', name: 'Alfa' }, { kind: 'a', name: 'Uno' }];
  expect(groupExercisesByKind(list, ['a', 'c', 'b']).map((g) => [g.kind, g.items.map((i) => i.name)])).toEqual([['a', ['Uno']], ['b', ['Alfa', 'Zeta']]]);
});

test('semanas de siete y tono del día', () => {
  expect(chunkWeeks([...Array(9).keys()]).map((w) => w.length)).toEqual([7, 2]);
  expect(planDayTone({ activities: [] })).toBe('rest');
  expect(planDayTone({ activities: [{ isPresencial: false }] })).toBe('async');
  expect(planDayTone({ activities: [{ isPresencial: false }, { isPresencial: true }] })).toBe('presencial');
});
