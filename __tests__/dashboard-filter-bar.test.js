import { defaultGranularity, describeQuality, exerciseFilterOptions, exerciseFilterValue, parseExerciseFilter, periodIdFor, periodOptions, rangeText } from '../utils/dashboard-filter-bar.js';

const TODAY = new Date(2026, 11, 30);

describe('período', () => {
  test('solo ofrece rangos con datos adentro', () => {
    const ids = (range) => periodOptions(range, TODAY).map((o) => o.id);
    expect(ids({ min: '2026-01-10', max: '2026-12-28' })).toEqual(['all', '30', '90', '180']);
    expect(ids({ min: '2026-07-21', max: '2026-11-16' })).toEqual(['all', '90']);
    expect(ids(null)).toEqual([]);
  });

  test('reconoce qué opción está puesta', () => {
    const options = periodOptions({ min: '2026-01-10', max: '2026-12-28' }, TODAY);
    expect(options[1]).toMatchObject({ from: '30/11/2026', to: '30/12/2026' });
    expect(periodIdFor(options[1], options)).toBe('30');
    expect(periodIdFor({ from: '01/02/2026', to: '05/02/2026' }, options)).toBe('custom');
  });
});

test('tipo y ejercicio viajan como un solo valor, y nunca los dos', () => {
  const options = exerciseFilterOptions([{ id: 7, name: 'Pasadas', kind: 'velocidad_distancia' }]);
  expect(options.map((o) => o.id)).toEqual(['kind:velocidad_distancia', 'exercise:7']);
  expect(parseExerciseFilter('exercise:7')).toEqual({ exerciseId: '7', kind: '' });
  expect(parseExerciseFilter('kind:velocidad_distancia')).toEqual({ exerciseId: '', kind: 'velocidad_distancia' });
  expect(parseExerciseFilter('')).toEqual({ exerciseId: '', kind: '' });
  expect(exerciseFilterValue({ exerciseId: '7', kind: 'x' })).toBe('exercise:7');
});

test('textos de rango y granularidad de entrada', () => {
  expect(rangeText('5', '10', 'km')).toBe('5 a 10 km');
  expect(rangeText('', '30', 'min')).toBe('hasta 30 min');
  expect(rangeText('', '', 'km')).toBe('');
  expect(defaultGranularity({ from: '01/12/2026', to: '30/12/2026' })).toBe('session');
  expect(defaultGranularity({ from: '21/07/2026', to: '16/11/2026' })).toBe('week');
  expect(defaultGranularity({ from: '01/01/2025', to: '16/11/2026' })).toBe('month');
});

describe('calidad', () => {
  test('separa lo que quedó afuera y avisa solo si pesa', () => {
    const q = describeQuality({ invalid_series: 33, degraded_time: 1, legacy_sessions: 0 }, 1215);
    expect(q).toMatchObject({ total: 1248, counted: 1215, warn: false });
    expect(q.notes.map((n) => [n.id, Boolean(n.excluded)])).toEqual([['invalid', true], ['degraded', false]]);
    expect(describeQuality({ invalid_series: 30 }, 70).warn).toBe(true);
    expect(describeQuality({ insufficient_data: true }, 3)).toMatchObject({ warn: true });
    expect(describeQuality({}, 10).notes).toEqual([]);
  });
});
