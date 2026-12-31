import { competitionWindow, rankCompetition } from '../utils/competition-ranking.js';

const ids = (rows) => rows.map((r) => [r.userId, r.position]);

test('por métrica gana el mayor; en cero o sin dato no hay puesto', () => {
  const rows = rankCompetition({ type: 'metric', metric: 'distance' }, [
    { userId: '1', value: 10 }, { userId: '2', value: 40 }, { userId: '3', value: 0 }, { userId: '4', value: null },
  ]);
  expect(ids(rows)).toEqual([['2', 1], ['1', 2], ['3', null], ['4', null]]);
  expect(rows[1].share).toBe(25);
});

test('por ritmo gana el menor y su barra es la más larga', () => {
  const rows = rankCompetition({ type: 'metric', metric: 'pace' }, [{ userId: '1', value: 6 }, { userId: '2', value: 4.5 }]);
  expect(ids(rows)).toEqual([['2', 1], ['1', 2]]);
  expect(rows[0].share).toBe(100);
  expect(rows[1].share).toBe(75);
});

test('por trayectoria manda el cumplimiento y desempata el tiempo', () => {
  const rows = rankCompetition({ type: 'route' }, [
    { userId: '1', complianceRatio: 97, durationMs: 1400 },
    { userId: '2', complianceRatio: 97, durationMs: 1300 },
    { userId: '3', complianceRatio: 99, durationMs: 9000 },
    { userId: '4', complianceRatio: null },
  ]);
  expect(ids(rows)).toEqual([['3', 1], ['2', 2], ['1', 3], ['4', null]]);
});

describe('ventana', () => {
  const now = new Date(2026, 11, 1, 22, 0);
  test('en curso cuenta días de calendario', () => {
    expect(competitionWindow({ startAt: '2026-11-16T00:00:00Z', endAt: '2026-12-20T00:00:00Z' }, now))
      .toMatchObject({ state: 'running', day: 16, total: 35, label: 'Cierra en 19 días' });
  });
  test('último día, terminada, futura y sin cierre', () => {
    expect(competitionWindow({ startAt: '2026-11-16', endAt: '2026-12-01' }, now).label).toBe('Cierra hoy');
    expect(competitionWindow({ startAt: '2026-11-16', endAt: '2026-11-30' }, now)).toMatchObject({ state: 'over', percent: 100 });
    expect(competitionWindow({ startAt: '2026-12-02', endAt: '2026-12-30' }, now).label).toBe('Empieza en 1 día');
    expect(competitionWindow({ startAt: '2026-11-24', endAt: null }, now)).toMatchObject({ state: 'open', percent: null });
  });
});
