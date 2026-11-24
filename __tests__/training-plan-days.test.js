import { buildEmptyPlanDays, densifyPlanDays } from '../utils/training-plan-days.js';

describe('buildEmptyPlanDays', () => {
  test('arma dayCount slots numerados 1..dayCount, todos con activities: [] y sin kind', () => {
    const days = buildEmptyPlanDays(10);
    expect(days).toHaveLength(10);
    expect(days.map((d) => d.sequenceNo)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(days.every((d) => Array.isArray(d.activities) && d.activities.length === 0)).toBe(true);
    expect(days.every((d) => !('kind' in d))).toBe(true);
    expect(days.every((d) => !('dayOfWeek' in d))).toBe(true);
  });

  test('con dayCount 2, arma exactamente 2 slots', () => {
    expect(buildEmptyPlanDays(2)).toHaveLength(2);
  });
});

describe('densifyPlanDays', () => {
  test('rellena los huecos de sequence_no faltantes con slots vacíos', () => {
    const sparse = [
      { sequenceNo: 1, activities: [{ position: 1, kind: 'training' }] },
      { sequenceNo: 3, activities: [{ position: 1, kind: 'other' }] },
    ];
    const dense = densifyPlanDays(5, sparse);
    expect(dense).toHaveLength(5);
    expect(dense.map((d) => d.sequenceNo)).toEqual([1, 2, 3, 4, 5]);
    expect(dense[1].activities).toEqual([]); // sequence_no 2, omitido = Descanso
    expect(dense[4].activities).toEqual([]); // sequence_no 5, omitido = Descanso
    expect(dense[0].activities).toHaveLength(1);
    expect(dense[2].activities).toHaveLength(1);
  });

  test('un slot con sequence_no presente y activities: [] explícito también queda vacío (equivalente a omitido)', () => {
    const sparse = [{ sequenceNo: 2, activities: [] }];
    const dense = densifyPlanDays(3, sparse);
    expect(dense.every((d) => d.activities.length === 0)).toBe(true);
  });

  test('sin sparseDays (undefined/null), devuelve dayCount slots todos vacíos', () => {
    expect(densifyPlanDays(4, undefined)).toHaveLength(4);
    expect(densifyPlanDays(4, null).every((d) => d.activities.length === 0)).toBe(true);
  });
});
