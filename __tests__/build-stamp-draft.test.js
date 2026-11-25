import { addDaysISO, buildStampDraft, findClosedDraftDates } from '../utils/build-stamp-draft.js';

// Shape anidado (toPlanDayModel, §8.6 de la spec de
// multi-assignment-per-day): cada PlanDay es `{ sequenceNo, activities }`,
// no un día plano con kind/sessionId propios. El sequenceNo 2 lleva DOS
// actividades para probar que buildStampDraft preserva las N, no solo la
// primera.
const PLAN = {
  days: [
    {
      sequenceNo: 1,
      activities: [
        { position: 1, kind: 'training', otherName: null, sessionId: '9', isPresencial: true, presencialTimeFrom: '08:00', presencialTimeTo: '09:30', presencialLocation: { lat: -34.6, lng: -58.4, label: 'Plaza' } },
      ],
    },
    {
      sequenceNo: 2,
      activities: [
        { position: 1, kind: 'other', otherName: 'Pausa', sessionId: null, isPresencial: false, presencialTimeFrom: '08:00', presencialTimeTo: '09:00', presencialLocation: null },
        { position: 2, kind: 'other', otherName: 'Elongación', sessionId: null, isPresencial: false, presencialTimeFrom: null, presencialTimeTo: null, presencialLocation: null },
      ],
    },
    {
      sequenceNo: 3,
      activities: [],
    },
  ],
};

describe('addDaysISO', () => {
  test('suma días dentro del mismo mes', () => {
    expect(addDaysISO('2026-03-10', 3)).toBe('2026-03-13');
  });

  test('cruza de mes correctamente', () => {
    expect(addDaysISO('2026-01-30', 2)).toBe('2026-02-01');
  });

  test('cruza de año correctamente (fin de diciembre)', () => {
    expect(addDaysISO('2026-12-30', 2)).toBe('2027-01-01');
  });

  test('con 0 días devuelve la misma fecha', () => {
    expect(addDaysISO('2026-03-10', 0)).toBe('2026-03-10');
  });
});

describe('buildStampDraft', () => {
  test('arma un draftDay por PlanDay del plan, con fecha calculada desde sequenceNo', () => {
    const draft = buildStampDraft(PLAN, '2026-03-10');
    expect(draft).toHaveLength(3);
    expect(draft.map((d) => d.date)).toEqual(['2026-03-10', '2026-03-11', '2026-03-12']);
  });

  test('copia TODAS las activities del PlanDay (E18.2/E18.4), no solo la primera', () => {
    const draft = buildStampDraft(PLAN, '2026-03-10');
    expect(draft[1].activities).toHaveLength(2);
    expect(draft[1].activities.map((a) => a.otherName)).toEqual(['Pausa', 'Elongación']);
  });

  test('copia kind/otherName/sessionId/presencial+horario+ubicación de cada activity', () => {
    const [first] = buildStampDraft(PLAN, '2026-03-10');
    expect(first.activities).toEqual([
      {
        position: 1,
        kind: 'training',
        otherName: null,
        sessionId: '9',
        isPresencial: true,
        presencialTimeFrom: '08:00',
        presencialTimeTo: '09:30',
        presencialLocation: { lat: -34.6, lng: -58.4, label: 'Plaza' },
        touched: false,
      },
    ]);
  });

  test('una activity no presencial arranca con presencialLocation null, y touched siempre arranca false', () => {
    const draft = buildStampDraft(PLAN, '2026-03-10');
    expect(draft[1].activities[0].presencialLocation).toBeNull();
    expect(draft.flatMap((d) => d.activities).every((a) => a.touched === false)).toBe(true);
  });

  // §7.3/§8.4: un sequence_no sin activities es un día de descanso del
  // plan. El draftDay existe (para que el preview lo muestre como
  // "Descanso") pero con activities: [], sin fallback inventado -- y
  // force/stamp no lo cuenta como conflicto ni lo vacía (eso es un
  // comportamiento del backend, no de este archivo, pero el shape tiene
  // que dejarlo expresable).
  test('un sequenceNo sin activities arma un draftDay con activities vacío', () => {
    const draft = buildStampDraft(PLAN, '2026-03-10');
    expect(draft[2].activities).toEqual([]);
  });

  test('un plan que empieza cerca de fin de mes calcula bien el cruce', () => {
    const draft = buildStampDraft(PLAN, '2026-01-30');
    expect(draft.map((d) => d.date)).toEqual(['2026-01-30', '2026-01-31', '2026-02-01']);
  });
});

describe('findClosedDraftDates', () => {
  const NOW = new Date(2026, 2, 15, 10, 0, 0); // 2026-03-15 10:00, hora local

  test('fechas pasadas están cerradas', () => {
    const draft = buildStampDraft(PLAN, '2026-03-10');
    expect(findClosedDraftDates(draft, NOW)).toEqual(['2026-03-10', '2026-03-11', '2026-03-12']);
  });

  test('fechas futuras no están cerradas', () => {
    const draft = buildStampDraft(PLAN, '2026-04-01');
    expect(findClosedDraftDates(draft, NOW)).toEqual([]);
  });

  test('un día de HOY con una activity presencial de horario aún no arrancado no está cerrado', () => {
    const draft = [{ date: '2026-03-15', sequenceNo: 1, activities: [{ position: 1, kind: 'training', otherName: null, sessionId: '9', isPresencial: true, presencialTimeFrom: '18:00', presencialTimeTo: '19:00', presencialLocation: null, touched: false }] }];
    expect(findClosedDraftDates(draft, NOW)).toEqual([]);
  });

  test('un día de HOY con una activity presencial de horario ya arrancado sigue abierto hasta medianoche argentina', () => {
    const draft = [{ date: '2026-03-15', sequenceNo: 1, activities: [{ position: 1, kind: 'training', otherName: null, sessionId: '9', isPresencial: true, presencialTimeFrom: '08:00', presencialTimeTo: '09:00', presencialLocation: null, touched: false }] }];
    expect(findClosedDraftDates(draft, NOW)).toEqual([]);
  });

  test('un día de HOY sin activities (descanso del plan) no está cerrado (Gap 39)', () => {
    const draft = [{ date: '2026-03-15', sequenceNo: 1, activities: [] }];
    expect(findClosedDraftDates(draft, NOW)).toEqual([]);
  });
});
