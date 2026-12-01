import { buildTrainingPlanSummary, formatSessionDaysLabel } from '../utils/training-plan-summary.js';

const PLAN = {
  dayCount: 5,
  days: [
    {
      sequenceNo: 1,
      activities: [
        { position: 1, kind: 'training', sessionId: 's1', isPresencial: false },
        { position: 2, kind: 'training', sessionId: 's1', isPresencial: true },
      ],
    },
    { sequenceNo: 3, activities: [{ position: 1, kind: 'other', otherName: 'Movilidad', isPresencial: false }] },
    { sequenceNo: 4, activities: [{ position: 1, kind: 'training', sessionId: 's2', isPresencial: false }] },
  ],
};

const SESSIONS = [
  { id: 's1', name: 'Fondo suave' },
  { id: 's2', name: 'Series cortas' },
];

describe('buildTrainingPlanSummary', () => {
  test('cuenta días, actividades, descansos y tipos', () => {
    const summary = buildTrainingPlanSummary(PLAN, SESSIONS);

    expect(summary.dayCount).toBe(5);
    expect(summary.restDays).toBe(2);
    expect(summary.activityCount).toBe(4);
    expect(summary.trainingActivityCount).toBe(3);
    expect(summary.otherActivityCount).toBe(1);
    expect(summary.trainingPresencialCount).toBe(1);
    expect(summary.trainingAsyncCount).toBe(2);
  });

  test('agrupa sesiones por id con días y conteo', () => {
    const summary = buildTrainingPlanSummary(PLAN, SESSIONS);

    expect(summary.uniqueSessionCount).toBe(2);
    expect(summary.sessions).toEqual([
      { sessionId: 's1', name: 'Fondo suave', days: [1], activityCount: 2, presencialCount: 1 },
      { sessionId: 's2', name: 'Series cortas', days: [4], activityCount: 1, presencialCount: 0 },
    ]);
  });

  test('tolera días faltantes y planes vacíos', () => {
    const summary = buildTrainingPlanSummary({ dayCount: 3, days: [] }, []);

    expect(summary.restDays).toBe(3);
    expect(summary.activityCount).toBe(0);
    expect(summary.uniqueSessionCount).toBe(0);
    expect(summary.sessions).toEqual([]);
  });

  test('completa el nombre cuando la sesión no está en el catálogo', () => {
    const summary = buildTrainingPlanSummary(PLAN, []);

    expect(summary.sessions.map((session) => session.name)).toEqual(['Sesión no encontrada', 'Sesión no encontrada']);
  });

  test('usa singular para una sola fecha y plural para varias', () => {
    expect(formatSessionDaysLabel([1])).toBe('Día 1');
    expect(formatSessionDaysLabel([1, 4])).toBe('Días 1, 4');
    expect(formatSessionDaysLabel([])).toBe('Días');
  });
});
