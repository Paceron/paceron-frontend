import { buildTrainerCalendarSummary } from '../utils/calendar-trainer-summary.js';

const assignment = (overrides = {}) => ({
  date: '2026-12-01',
  teamId: '4',
  groupId: '4',
  kind: 'training',
  presencialCollision: null,
  ...overrides,
});

describe('buildTrainerCalendarSummary', () => {
  test('cuenta hoy, próximos siete días, equipos y conflictos', () => {
    const summary = buildTrainerCalendarSummary({
      days: [
        assignment(),
        assignment({ date: '2026-12-02', teamId: '5', groupId: '5' }),
        assignment({ date: '2026-12-10', teamId: '4', presencialCollision: { type: 'same_team' } }),
      ],
      upcomingTrainings: [
        assignment(),
        assignment({ date: '2026-12-02', teamId: '5', groupId: '5' }),
        assignment({ date: '2026-12-08', teamId: '5', groupId: '5' }),
        assignment({ date: '2026-12-20', teamId: '4', groupId: '4' }),
      ],
      todayIso: '2026-12-01',
    });

    expect(summary).toEqual({
      todayCount: 1,
      nextSevenDaysCount: 3,
      activeTeamCount: 2,
      activeGroupCount: 2,
      conflictCount: 1,
    });
  });

  test('tolera listas vacías', () => {
    expect(buildTrainerCalendarSummary({})).toEqual({
      todayCount: 0,
      nextSevenDaysCount: 0,
      activeTeamCount: 0,
      activeGroupCount: 0,
      conflictCount: 0,
    });
  });
});
