import { toCompletionStatus } from '../utils/completion-status.js';
import { completeSessionGroups } from '../utils/trainings-history-grouping.js';

test.each([['completed', 'completed'], ['completa', 'completed'], ['terminada', 'completed'], ['skipped', 'skipped'], ['partial', 'partial'], [undefined, null], [null, null]])(
  'el estado %p se lee como %p',
  (raw, expected) => expect(toCompletionStatus(raw)).toBe(expected),
);

describe('completeSessionGroups', () => {
  const groups = [{ id: 'a' }, { id: 'b' }];
  test('con más páginas la última sesión espera', () => expect(completeSessionGroups(groups, true)).toEqual([{ id: 'a' }]));
  test('en la última página van todas', () => expect(completeSessionGroups(groups, false)).toEqual(groups));
  test('una sola sesión se muestra igual: vacío sería peor', () => expect(completeSessionGroups([{ id: 'a' }], true)).toEqual([{ id: 'a' }]));
});
