import { findFeedbackIdForSet } from '../utils/session-sync-feedback.js';

describe('findFeedbackIdForSet', () => {
  test('encuentra el feedback por ejercicio y set', () => {
    const groups = [
      { exerciseId: '9', sets: [{ setNumber: 1, id: 'a' }] },
      { exerciseId: '5', sets: [{ setNumber: 1, id: '10' }, { setNumber: 2, id: '11' }] },
    ];
    expect(findFeedbackIdForSet(groups, 5, 2)).toBe('11');
    expect(findFeedbackIdForSet(groups, '9', 1)).toBe('a');
  });

  test('devuelve null si no hay coincidencia', () => {
    expect(findFeedbackIdForSet([], 5, 1)).toBeNull();
    expect(findFeedbackIdForSet([{ exerciseId: '5', sets: [] }], 5, 1)).toBeNull();
  });
});
