import { toRunnerProgressModel } from '../services/normalizers.js';
import { mockGetRunnerProgress } from '../services/__mocks__/runner-progress-mock.js';
import { dayMonth, isRecentRecord, recordValue, streakWeeks, weeklyVolume } from '../utils/runner-progress.js';

test('el volumen semanal se lee en la medida elegida', () => {
  const weeks = [{ weekStart: '2026-12-21', sessions: 2, distanceM: 12_500, timeMs: 5_400_000 }, { weekStart: '2026-12-28', sessions: 0, distanceM: 0, timeMs: 0 }];
  expect(weeklyVolume(weeks, 'distance').map((w) => [w.text, w.share])).toEqual([['12,5 km', 1], ['0 km', 0]]);
  expect(weeklyVolume(weeks, 'time')[0].text).toBe('1,5 h');
  expect(weeklyVolume(weeks, 'sessions')[0].text).toBe('2 sesiones');
});

test('marcas: valor con su unidad y novedad por un mes', () => {
  expect(recordValue({ metric: 'speed', value: 15.8 })).toBe('15,8 km/h');
  expect(recordValue({ metric: 'distance', value: 310 })).toBe('310 m');
  const now = new Date(2026, 11, 30);
  expect(isRecentRecord({ date: '2026-12-05' }, now)).toBe(true);
  expect(isRecentRecord({ date: '2026-10-05' }, now)).toBe(false);
  expect(dayMonth('2026-12-05')).toBe('5 dic');
});

test('la racha se acomoda en semanas de lunes a domingo', () => {
  const days = Array.from({ length: 9 }, (_, i) => ({ date: `2026-12-${String(i + 2).padStart(2, '0')}`, flexibleStatus: 'completed' })); // 2/12 es miércoles
  const weeks = streakWeeks(days, 'flexibleStatus');
  expect(weeks.map((w) => w.length)).toEqual([7, 7]);
  expect(weeks[0].slice(0, 3)).toEqual([null, null, { date: '2026-12-02', status: 'completed' }]);
  expect(streakWeeks([], 'flexibleStatus')).toEqual([]);
});

test('el modelo tolera una respuesta vacía y acepta la del mock', async () => {
  expect(toRunnerProgressModel({})).toMatchObject({ hasData: false, records: [], weeks: [], totals: { since: null } });
  const model = toRunnerProgressModel(await mockGetRunnerProgress());
  expect(model.weeks).toHaveLength(12);
  expect(model.records[2].previous).toBeNull();
});
