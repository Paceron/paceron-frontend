import { toSessionParticipantsStatusModel } from '../services/normalizers.js';
import { mockCreateWorkoutFeedback } from '../services/__mocks__/workoutFeedback-mock.js';
import { mockGetSessionParticipantsStatus, __seedRunnerSession } from '../services/__mocks__/runner-session-mock.js';

describe('toSessionParticipantsStatusModel', () => {
  test('normaliza participantes con y sin runner_session y feedback', () => {
    const model = toSessionParticipantsStatusModel({
      session_instance_id: 9000,
      team_id: 5,
      group_id: 4,
      participants: [
        { athlete_user_id: 101, runner_session: { id: 9000, session_instance_id: 9000, athlete_user_id: 101, status: 'finished' } },
        { athlete_user_id: 102, runner_session: null },
      ],
      feedback: [{ id: 9000, assigned_session_id: 9000, assigned_exercise_id: 90000, athlete_user_id: 101, set_number: 1, completion_status: 'completed' }],
    });

    expect(model.sessionInstanceId).toBe('9000');
    expect(model.teamId).toBe('5');
    expect(model.participants).toHaveLength(2);
    expect(model.participants[0]).toMatchObject({ userId: '101', runnerStatus: 'finished' });
    expect(model.participants[1]).toMatchObject({ userId: '102', runnerStatus: null, runnerSession: null });
    expect(model.feedback[0]).toMatchObject({ id: '9000', athleteUserId: '101', setNumber: 1 });
  });

  test('tolera arrays ausentes y dto nulo', () => {
    expect(toSessionParticipantsStatusModel(null)).toBeNull();
    expect(toSessionParticipantsStatusModel({})).toMatchObject({
      sessionInstanceId: null,
      teamId: null,
      groupId: null,
      participants: [],
      feedback: [],
    });
  });
});

describe('mockGetSessionParticipantsStatus', () => {
  test('devuelve el roster y el feedback de la sesión sembrada', async () => {
    __seedRunnerSession({
      session_instance_id: 1000,
      athlete_user_id: 101,
      status: 'wip',
      start_date: '2026-11-30T10:00:00Z',
    });
    await mockCreateWorkoutFeedback({
      assigned_session_id: 1000,
      assigned_exercise_id: 10000,
      athlete_user_id: 101,
      set_number: 1,
      completion_status: 'completed',
      ended_at: '2026-11-30T10:02:00Z',
    });

    const res = await mockGetSessionParticipantsStatus(1000);
    expect(res.data.session_instance_id).toBe(1000);
    expect(res.data.participants.some((p) => p.athlete_user_id === 101 && p.runner_session?.status === 'wip')).toBe(true);
    expect(res.data.feedback.some((f) => f.assigned_session_id === 1000 && f.athlete_user_id === 101)).toBe(true);
  });

  test('rechaza una sesión inexistente con 404', async () => {
    await expect(mockGetSessionParticipantsStatus(999999)).rejects.toMatchObject({ status: 404 });
  });
});
