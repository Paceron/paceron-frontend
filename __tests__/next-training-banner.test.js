import {
  selectCancelledBefore,
  selectNextPendingTraining,
  selectNextPendingTrainings,
  selectNextTraining,
  selectNextTrainingCandidates,
  selectNextTrainingGroup,
} from '../utils/next-training-banner.js';

describe('selectNextTraining', () => {
  const now = new Date(2026, 8, 25); // 2026-09-25

  it('picks the earliest future training', () => {
    const days = [
      { id: '1', date: '2026-10-05', kind: 'training', isPresencial: false },
      { id: '2', date: '2026-09-26', kind: 'training', isPresencial: false },
      { id: '3', date: '2026-09-24', kind: 'training', isPresencial: false },
    ];
    expect(selectNextTraining(days, {}, now)?.id).toBe('2');
  });

  it('excludes other and cancelled kinds', () => {
    const days = [
      { id: '2', date: '2026-09-27', kind: 'other' },
      { id: '3', date: '2026-09-28', kind: 'cancelled' },
    ];
    expect(selectNextTraining(days, {}, now)).toBeNull();
  });

  it('filters by presencialOnly when set', () => {
    const days = [
      { id: '1', date: '2026-09-26', kind: 'training', isPresencial: false },
      { id: '2', date: '2026-09-27', kind: 'training', isPresencial: true },
    ];
    expect(selectNextTraining(days, { presencialOnly: true }, now)?.id).toBe('2');
  });

  it('does not filter by presencial when presencialOnly is false', () => {
    const days = [{ id: '1', date: '2026-09-26', kind: 'training', isPresencial: false }];
    expect(selectNextTraining(days, { presencialOnly: false }, now)?.id).toBe('1');
  });

  it('returns null when no candidates', () => {
    expect(selectNextTraining([], {}, now)).toBeNull();
  });

  it('excludes a training today whose timeTo already passed (presencial)', () => {
    const nowEvening = new Date(2026, 8, 25, 20, 0); // Fri 2026-09-25, 20:00
    const days = [
      { id: '1', date: '2026-09-25', kind: 'training', isPresencial: true, timeFrom: '12:00', timeTo: '14:00' },
      { id: '2', date: '2026-09-27', kind: 'training', isPresencial: true, timeFrom: '10:00', timeTo: '11:00' },
    ];
    expect(selectNextTraining(days, {}, nowEvening)?.id).toBe('2');
  });

  // E18.1 -- antes esta rama solo miraba isPresencial + presencialTimeTo
  // (campo que ya no existe en una asignación), así que una asíncrona con
  // ventana vencida quedaba "próxima" toda la tarde. timeTo vale para
  // cualquier kind/isPresencial (§7.2 de la spec).
  it('excludes a training today whose timeTo already passed (NOT presencial)', () => {
    const nowEvening = new Date(2026, 8, 25, 20, 0);
    const days = [
      { id: '1', date: '2026-09-25', kind: 'training', isPresencial: false, timeFrom: '08:00', timeTo: '09:00' },
      { id: '2', date: '2026-09-27', kind: 'training', isPresencial: false, timeFrom: '10:00', timeTo: '11:00' },
    ];
    expect(selectNextTraining(days, {}, nowEvening)?.id).toBe('2');
  });

  it('includes a presencial training today whose timeTo has not passed yet', () => {
    const nowMorning = new Date(2026, 8, 25, 10, 0);
    const days = [{ id: '1', date: '2026-09-25', kind: 'training', isPresencial: true, timeFrom: '12:00', timeTo: '14:00' }];
    expect(selectNextTraining(days, {}, nowMorning)?.id).toBe('1');
  });

  it('does not time-gate a training today without a time window', () => {
    const nowNight = new Date(2026, 8, 25, 23, 0);
    const days = [{ id: '1', date: '2026-09-25', kind: 'training', isPresencial: false }];
    expect(selectNextTraining(days, {}, nowNight)?.id).toBe('1');
  });
});

describe('selectNextTrainingCandidates order', () => {
  const now = new Date(2026, 8, 25); // 2026-09-25

  // Mismo criterio que next-session/next-presencial-session del backend
  // (Tarea 16, §8.5 de la spec): ORDER BY date, time_from NULLS FIRST.
  it('orders by (date, timeFrom), untimed first within the same date', () => {
    const days = [
      { id: 'timed-late', date: '2026-09-26', kind: 'training', timeFrom: '18:00' },
      { id: 'untimed', date: '2026-09-26', kind: 'training', timeFrom: null },
      { id: 'timed-early', date: '2026-09-26', kind: 'training', timeFrom: '08:00' },
      { id: 'earlier-date', date: '2026-09-25', kind: 'training', timeFrom: '23:00' },
    ];
    expect(selectNextTrainingCandidates(days, {}, now).map((d) => d.id)).toEqual([
      'earlier-date',
      'untimed',
      'timed-early',
      'timed-late',
    ]);
  });

  it('keeps a stable order between two untimed assignments on the same date', () => {
    const days = [
      { id: 'a', date: '2026-09-26', kind: 'training', timeFrom: null },
      { id: 'b', date: '2026-09-26', kind: 'training', timeFrom: null },
    ];
    expect(selectNextTrainingCandidates(days, {}, now).map((d) => d.id)).toEqual(['a', 'b']);
  });
});

describe('selectNextTrainingGroup', () => {
  // Antes solo podían llegar varias assignments de la fecha más próxima si
  // eran de GRUPOS distintos (una por grupo). Con multi-assignment-per-day
  // un mismo grupo puede tener N asignaciones el mismo día -- la función
  // sigue devolviendo TODAS las de esa fecha, sin filtrar por groupId, así
  // que el carrusel del Home ya las soporta sin cambios.
  it('returns every candidate on the nearest date even when they share the same group', () => {
    const candidates = [
      { id: '1', date: '2026-09-25', groupId: '7', kind: 'training' },
      { id: '2', date: '2026-09-25', groupId: '7', kind: 'training' },
      { id: '3', date: '2026-09-26', groupId: '7', kind: 'training' },
    ];
    expect(selectNextTrainingGroup(candidates).map((c) => c.id)).toEqual(['1', '2']);
  });
});

describe('selectNextPendingTraining', () => {
  const now = new Date(2026, 8, 25); // 2026-09-25

  it('skips trainings already finished or interrupted', () => {
    const days = [
      { id: '1', date: '2026-09-25', kind: 'training', sessionInstance: { id: 101 } },
      { id: '2', date: '2026-09-26', kind: 'training', sessionInstance: { id: '102' } },
      { id: '3', date: '2026-09-27', kind: 'training', sessionInstance: { id: 103 } },
    ];
    const statusBySessionId = { 101: 'finished', 102: 'interrupted' };
    expect(selectNextPendingTraining(days, statusBySessionId, {}, now)?.id).toBe('3');
  });

  it('keeps trainings without runner status and with pending status', () => {
    const days = [
      { id: '1', date: '2026-09-25', kind: 'training', sessionInstance: { id: 101 } },
      { id: '2', date: '2026-09-26', kind: 'training', sessionInstance: { id: 102 } },
    ];
    expect(selectNextPendingTraining(days, { 102: 'wip' }, {}, now)?.id).toBe('1');
  });

  it('returns all pending trainings on the earliest date and excludes later dates', () => {
    const days = [
      { id: 'later', date: '2026-09-26', kind: 'training', sessionInstance: { id: 104 } },
      { id: 'first-b', date: '2026-09-25', kind: 'training', sessionInstance: { id: 102 } },
      { id: 'first-a', date: '2026-09-25', kind: 'training', sessionInstance: { id: 101 } },
    ];

    expect(selectNextPendingTrainings(days, {}, {}, now).map((day) => day.id)).toEqual(['first-b', 'first-a']);
  });

  it('keeps other sessions from the same date when one is already finished', () => {
    const days = [
      { id: 'finished', date: '2026-09-25', kind: 'training', sessionInstance: { id: 101 } },
      { id: 'pending-today', date: '2026-09-25', kind: 'training', sessionInstance: { id: 102 } },
      { id: 'tomorrow', date: '2026-09-26', kind: 'training', sessionInstance: { id: 103 } },
    ];

    expect(selectNextPendingTrainings(days, { 101: 'finished' }, {}, now).map((day) => day.id)).toEqual(['pending-today']);
  });

  it('moves to the next date when every session on the nearest date is closed', () => {
    const days = [
      { id: 'finished', date: '2026-09-25', kind: 'training', sessionInstance: { id: 101 } },
      { id: 'interrupted', date: '2026-09-25', kind: 'training', sessionInstance: { id: 102 } },
      { id: 'tomorrow', date: '2026-09-26', kind: 'training', sessionInstance: { id: 103 } },
    ];

    expect(selectNextPendingTrainings(days, { 101: 'finished', 102: 'interrupted' }, {}, now).map((day) => day.id)).toEqual(['tomorrow']);
  });

  it('returns null when every candidate is already closed', () => {
    const days = [
      { id: '1', date: '2026-09-25', kind: 'training', sessionInstance: { id: 101 } },
      { id: '2', date: '2026-09-26', kind: 'training', sessionInstance: { id: 102 } },
    ];
    expect(selectNextPendingTraining(days, { 101: 'finished', 102: 'interrupted' }, {}, now)).toBeNull();
  });

  it('respects presencialOnly and the presencial end time', () => {
    const nowEvening = new Date(2026, 8, 25, 20, 0);
    const days = [
      { id: '1', date: '2026-09-25', kind: 'training', isPresencial: true, timeFrom: '12:00', timeTo: '14:00' },
      { id: '2', date: '2026-09-26', kind: 'training', isPresencial: false },
      { id: '3', date: '2026-09-27', kind: 'training', isPresencial: true, timeFrom: '10:00', timeTo: '11:00' },
    ];
    expect(selectNextPendingTraining(days, {}, { presencialOnly: true }, nowEvening)?.id).toBe('3');
  });
});

describe('selectCancelledBefore', () => {
  const now = new Date(2026, 8, 25); // 2026-09-25

  it('includes only cancelled days within [today, beforeDate)', () => {
    const days = [
      { id: '1', date: '2026-09-24', kind: 'cancelled' }, // past, excluded
      { id: '2', date: '2026-09-26', kind: 'cancelled' }, // included
      { id: '3', date: '2026-09-30', kind: 'cancelled' }, // == beforeDate boundary excluded below
      { id: '4', date: '2026-09-28', kind: 'training' }, // wrong kind, excluded
    ];
    expect(selectCancelledBefore(days, '2026-09-30', now).map((d) => d.id)).toEqual(['2']);
  });

  it('sorts ascending', () => {
    const days = [
      { id: '1', date: '2026-09-29', kind: 'cancelled' },
      { id: '2', date: '2026-09-26', kind: 'cancelled' },
    ];
    expect(selectCancelledBefore(days, '2026-10-01', now).map((d) => d.id)).toEqual(['2', '1']);
  });

  it('returns empty array when none match', () => {
    expect(selectCancelledBefore([], '2026-10-01', now)).toEqual([]);
  });
});
