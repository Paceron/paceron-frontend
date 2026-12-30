import { buildHomeAfter, buildHomeWeek } from '../utils/home-week.js';

const NOW = new Date(2026, 11, 30, 10, 0);
const day = (id, date, over = {}) => ({ id, date, kind: 'training', timeFrom: null, timeTo: null, ...over });

test('arma siete días desde hoy, cruzando el año', () => {
  const week = buildHomeWeek([day(1, '2027-01-02')], NOW);
  expect(week).toHaveLength(7);
  expect(week[0]).toMatchObject({ date: '2026-12-30', dow: 'Mié', day: 30, isToday: true });
  expect(week[3]).toMatchObject({ date: '2027-01-02', day: 2, isToday: false });
  expect(week[3].items).toHaveLength(1);
});

test('ordena por hora y deja afuera las canceladas', () => {
  const [today] = buildHomeWeek([
    day(1, '2026-12-30', { timeFrom: '18:00' }),
    day(2, '2026-12-30', { timeFrom: '07:00' }),
    day(3, '2026-12-30', { kind: 'cancelled' }),
  ], NOW);
  expect(today.items.map((i) => i.id)).toEqual([2, 1]);
});

test('suma las otras actividades del plan después de los entrenamientos', () => {
  const [today] = buildHomeWeek([
    day(1, '2026-12-30', { kind: 'other', otherName: 'Natación' }),
    day(2, '2026-12-30', { timeFrom: '18:00' }),
  ], NOW);
  expect(today.items.map((i) => i.id)).toEqual([2, 1]);
});

test('después: sin la principal, sin lo que ya terminó y con tope', () => {
  const days = [
    day(1, '2026-12-30', { timeFrom: '07:00', timeTo: '08:00' }),
    day(2, '2026-12-30', { timeFrom: '18:00', timeTo: '19:00' }),
    day(3, '2026-12-31'), day(4, '2027-01-01'), day(5, '2027-01-02'),
  ];
  expect(buildHomeAfter(days, [2], NOW, 2).map((d) => d.id)).toEqual([3, 4]);
});
