import { filterUpcomingTrainingsByStatus, isClosedRunnerStatus, mayHaveStarted, upcomingTrainingsRange, selectUpcomingTrainings } from '../utils/upcoming-trainings.js';

describe('upcomingTrainingsRange', () => {
  it('returns from=today and to=today+90 days', () => {
    const now = new Date(2026, 8, 25); // 2026-09-25
    expect(upcomingTrainingsRange(now)).toEqual({ from: '2026-09-25', to: '2026-12-24' });
  });

  it('rolls over year correctly', () => {
    const now = new Date(2026, 11, 25); // 2026-12-25
    expect(upcomingTrainingsRange(now)).toEqual({ from: '2026-12-25', to: '2027-03-25' });
  });
});

describe('selectUpcomingTrainings', () => {
  const now = new Date(2026, 8, 25); // 2026-09-25

  it('excludes other and cancelled kinds', () => {
    const days = [
      { id: '1', date: '2026-09-26', kind: 'training' },
      { id: '3', date: '2026-09-28', kind: 'other' },
      { id: '4', date: '2026-09-29', kind: 'cancelled' },
    ];
    expect(selectUpcomingTrainings(days, now).map((d) => d.id)).toEqual(['1']);
  });

  it('excludes past days and includes today', () => {
    const days = [
      { id: '1', date: '2026-09-24', kind: 'training' },
      { id: '2', date: '2026-09-25', kind: 'training' },
      { id: '3', date: '2026-09-26', kind: 'training' },
    ];
    expect(selectUpcomingTrainings(days, now).map((d) => d.id)).toEqual(['2', '3']);
  });

  it('sorts ascending by date', () => {
    const days = [
      { id: '1', date: '2026-10-05', kind: 'training' },
      { id: '2', date: '2026-09-26', kind: 'training' },
      { id: '3', date: '2026-09-30', kind: 'training' },
    ];
    expect(selectUpcomingTrainings(days, now).map((d) => d.id)).toEqual(['2', '3', '1']);
  });

  // Mismo criterio que next-training-banner.js#selectNextTrainingCandidates
  // y que next-session/next-presencial-session del backend (Tarea 16, §8.5
  // de la spec): ORDER BY date, time_from NULLS FIRST.
  it('orders by (date, timeFrom), untimed first within the same date', () => {
    const days = [
      { id: 'timed-late', date: '2026-09-26', kind: 'training', timeFrom: '18:00' },
      { id: 'untimed', date: '2026-09-26', kind: 'training', timeFrom: null },
      { id: 'timed-early', date: '2026-09-26', kind: 'training', timeFrom: '08:00' },
      { id: 'earlier-date', date: '2026-09-25', kind: 'training', timeFrom: '23:00' },
    ];
    expect(selectUpcomingTrainings(days, now).map((d) => d.id)).toEqual([
      'earlier-date',
      'untimed',
      'timed-early',
      'timed-late',
    ]);
  });
});

describe('filterUpcomingTrainingsByStatus', () => {
  const trainings = [
    { id: 'a', sessionInstance: { id: 1 } },
    { id: 'b', sessionInstance: { id: 2 } },
    { id: 'c', sessionInstance: { id: 3 } },
    { id: 'd' },
  ];

  it('excluye sesiones finalizadas o interrumpidas', () => {
    const statuses = { 1: 'finished', 2: 'interrupted', 3: 'wip' };
    expect(filterUpcomingTrainingsByStatus(trainings, statuses).map((t) => t.id)).toEqual(['c', 'd']);
  });

  it('mantiene las sesiones sin estado conocido', () => {
    expect(filterUpcomingTrainingsByStatus(trainings, {}).map((t) => t.id)).toEqual(['a', 'b', 'c', 'd']);
  });
});

describe('isClosedRunnerStatus', () => {
  it('solo finished e interrupted cierran la sesión', () => {
    expect(isClosedRunnerStatus('finished')).toBe(true);
    expect(isClosedRunnerStatus('interrupted')).toBe(true);
    expect(isClosedRunnerStatus('wip')).toBe(false);
    expect(isClosedRunnerStatus(undefined)).toBe(false);
  });
});

test('solo se pregunta el estado de sesiones de hoy o anteriores', () => {
  expect(mayHaveStarted({ date: '2026-12-30' }, '2026-12-31')).toBe(true);
  expect(mayHaveStarted({ date: '2026-12-31' }, '2026-12-31')).toBe(true);
  expect(mayHaveStarted({ date: '2027-01-01' }, '2026-12-31')).toBe(false);
  expect(mayHaveStarted(null, '2026-12-31')).toBe(false);
});
