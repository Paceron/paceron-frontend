import { syncRun } from '../services/session-sync.js';
import * as db from '../services/session-db.js';
import * as runner from '../services/runnerSession.js';
import * as feedback from '../services/workoutFeedback.js';

jest.mock('expo-sqlite', () => ({}));
jest.mock('../services/session-db.js');
jest.mock('../services/runnerSession.js', () => ({ createRunnerSession: jest.fn(), finishRunnerSession: jest.fn(), getSessionFeedback: jest.fn(), interruptRunnerSession: jest.fn(), recordRunnerSession: jest.fn() }));
jest.mock('../services/workoutFeedback.js', () => ({ createWorkoutFeedback: jest.fn(), createWorkoutFeedbackPoints: jest.fn() }));

const httpError = (status) => Object.assign(new Error(`HTTP ${status}`), { status });
const set = (id, extra) => ({ id, exercise_instance_id: 3, set_number: id - 1, status: 'finished', distance_meters: 1000, duration_ms: 1000, ...extra });

function given(status, sets) {
  db.getRun.mockResolvedValue({ id: 1, session_instance_id: 42, session_date: '2026-12-31', athlete_user_id: 9, status, started_at: '2026-12-31T10:00:00Z', runner_session_created: 0, runner_session_finished: 0 });
  db.getSetsForSync.mockResolvedValue(sets);
  db.getGpsPoints.mockResolvedValue([{ point_order: 0, latitude: 1, longitude: 2, recorded_at_ms: 0 }]);
}

beforeEach(() => {
  jest.resetAllMocks();
  feedback.createWorkoutFeedback.mockResolvedValue({ data: { id: 7 } });
});

describe('syncRun', () => {
  test('una sesión terminada sube en un solo pedido', async () => {
    given('completed', [set(1), set(2, { status: 'skipped' })]);
    runner.recordRunnerSession.mockResolvedValue({ data: { sets_skipped: 0 } });

    expect(await syncRun(1)).toEqual({ synced: 2, conflicts: 0, errors: [] });
    expect(runner.recordRunnerSession).toHaveBeenCalledTimes(1);
    expect(runner.recordRunnerSession.mock.calls[0][1].sets.map((s) => s.points.length)).toEqual([1, 0]);
    expect(feedback.createWorkoutFeedback).not.toHaveBeenCalled();
    expect(runner.createRunnerSession).not.toHaveBeenCalled();
    expect(db.markSetSynced.mock.calls.flat()).toEqual([1, 2]);
    expect(db.markRunnerSessionCreated).toHaveBeenCalledWith(1);
    expect(db.markRunnerSessionFinished).toHaveBeenCalledWith(1);
  });

  test('en curso (presencial) cada serie sube por separado, para que se vea en vivo', async () => {
    given('in_progress', [set(1)]);
    expect(await syncRun(1)).toEqual({ synced: 1, conflicts: 0, errors: [] });
    expect(runner.recordRunnerSession).not.toHaveBeenCalled();
    expect(feedback.createWorkoutFeedback).toHaveBeenCalledTimes(1);
    expect(feedback.createWorkoutFeedbackPoints).toHaveBeenCalledTimes(1);
    expect(runner.finishRunnerSession).not.toHaveBeenCalled();
  });

  test('presencial ya subida: al terminar solo queda cerrarla', async () => {
    given('completed', []);
    await syncRun(1);
    expect(runner.recordRunnerSession).not.toHaveBeenCalled();
    expect(runner.finishRunnerSession).toHaveBeenCalledTimes(1);
  });

  test.each([undefined, 500, 429])('sin conexión o con el servidor caído (%s) no marca nada y se puede reintentar', async (status) => {
    given('completed', [set(1)]);
    runner.recordRunnerSession.mockRejectedValue(status ? httpError(status) : new Error('sin red'));
    const result = await syncRun(1);
    expect(result.errors).toHaveLength(1);
    expect(db.markSetSynced).not.toHaveBeenCalled();
    expect(db.markRunnerSessionFinished).not.toHaveBeenCalled();
    expect(feedback.createWorkoutFeedback).not.toHaveBeenCalled();
  });

  test.each([400, 404, 409])('si el servidor rechaza el pedido entero (%s), va serie por serie', async (status) => {
    given('completed', [set(1), set(2)]);
    runner.recordRunnerSession.mockRejectedValue(httpError(status));
    expect(await syncRun(1)).toEqual({ synced: 2, conflicts: 0, errors: [] });
    expect(feedback.createWorkoutFeedback).toHaveBeenCalledTimes(2);
    expect(runner.finishRunnerSession).toHaveBeenCalledTimes(1);
  });
});
