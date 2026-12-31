import { nextLabel, sessionTotals, setDone, skipChoices } from '../utils/set-flow.js';

const session = { sessionInstance: { exercises: [
  { id: 10, minutes: 5 },
  { id: 20, distanceM: 1000, minutes: 5, restMinutes: 1.5 },
  { id: 30, distanceM: 1500 },
] } };
const set = (id, exercise, number, status = 'pending', extra = {}) => ({ id, exercise_instance_id: exercise, exercise_name: `Ejercicio ${exercise}`, set_number: number, status, ...extra });
const sets = [set(1, 10, 0, 'finished'), set(2, 20, 0, 'finished'), set(3, 20, 1), set(4, 20, 2), set(5, 30, 0)];

describe('setDone', () => {
  test('sigue otra serie del mismo ejercicio, con su descanso', () => {
    expect(setDone({ session, set: sets[1], sets })).toEqual({
      next: { id: 3, name: 'Ejercicio 20', number: 2, sameExercise: true, target: '1 km en 5 min', total: 3 },
      restMs: 90000,
    });
  });
  test('sin nada pendiente no hay siguiente ni descanso', () => {
    const only = [set(2, 20, 0, 'finished')];
    expect(setDone({ session, set: only[0], sets: only })).toEqual({ next: null, restMs: null });
  });
  test('sin plan cargado no inventa objetivo ni descanso', () => {
    const result = setDone({ session: null, set: sets[1], sets });
    expect(result.next.target).toBeNull();
    expect(result.restMs).toBeNull();
  });
});

describe('skipChoices', () => {
  test('con más series del ejercicio se puede saltear entero', () => {
    const result = skipChoices({ session, set: sets[2], sets });
    expect(result.left).toBe(2);
    expect(result.canSkipExercise).toBe(true);
    expect(nextLabel(result.afterSet)).toBe('Seguís con la serie 3 de 3.');
    expect(nextLabel(result.afterExercise)).toBe('Seguís con Ejercicio 30.');
  });
  test('en la última que queda, solo la serie', () => {
    const almost = [set(3, 20, 1, 'finished'), set(4, 20, 2, 'started'), set(5, 30, 0)];
    const result = skipChoices({ session, set: almost[1], sets: almost });
    expect(result.canSkipExercise).toBe(false);
    expect(nextLabel(result.afterSet)).toBe('Seguís con Ejercicio 30.');
  });
  test('lo último de la sesión lo dice', () => {
    expect(nextLabel(skipChoices({ session, set: sets[4], sets: [sets[4]] }).afterSet)).toBe('Es lo último de la sesión.');
  });
});

test('sessionTotals suma solo lo terminado y no inventa distancia', () => {
  const list = [set(1, 10, 0, 'finished', { distance_meters: 0, duration_ms: 1000 }), set(2, 20, 0, 'skipped', { duration_ms: 999 })];
  expect(sessionTotals(list)).toEqual({ finished: 1, meters: null, ms: 1000, runMs: 0, skipped: 1, total: 2 });
});
