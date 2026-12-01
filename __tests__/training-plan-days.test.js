import { buildEmptyPlanDays, densifyPlanDays, groupPlanDaysForList } from '../utils/training-plan-days.js';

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

describe('groupPlanDaysForList', () => {
  const rest = (sequenceNo) => ({ sequenceNo, activities: [] });
  const active = (sequenceNo) => ({ sequenceNo, activities: [{ position: 1, kind: 'other', otherName: `Día ${sequenceNo}` }] });

  test('días con actividad quedan como filas individuales y los descansos consecutivos se agrupan', () => {
    const rows = groupPlanDaysForList([
      active(1),
      rest(2), rest(3), rest(4),
      active(5),
      rest(6), rest(7),
    ]);

    expect(rows).toHaveLength(4);
    expect(rows[0]).toMatchObject({ type: 'day', day: { sequenceNo: 1 } });
    expect(rows[1]).toMatchObject({ type: 'rest', start: 2, end: 4, count: 3 });
    expect(rows[1].days.map((day) => day.sequenceNo)).toEqual([2, 3, 4]);
    expect(rows[2]).toMatchObject({ type: 'day', day: { sequenceNo: 5 } });
    expect(rows[3]).toMatchObject({ type: 'rest', start: 6, end: 7, count: 2 });
  });

  test('un descanso aislado también se agrupa como rango de un día', () => {
    const rows = groupPlanDaysForList([active(1), rest(2), active(3)]);
    expect(rows[1]).toMatchObject({ type: 'rest', start: 2, end: 2, count: 1 });
  });

  test('lista vacía o solo descansos no rompe', () => {
    expect(groupPlanDaysForList([])).toEqual([]);
    const rows = groupPlanDaysForList([rest(1), rest(2)]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ type: 'rest', start: 1, end: 2, count: 2 });
  });
});
