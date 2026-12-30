import { resetSessionStores } from '../store/reset-session-stores.js';
import { useCheckinStore } from '../store/checkin-store.js';
import { useSessionRuntimeStore } from '../store/session-runtime-store.js';
import { useSessionReviewStore } from '../store/session-review-store.js';
import { useLiveSessionStore } from '../store/live-session-store.js';
import { useSessionSyncStore } from '../store/session-sync-store.js';
import { useCompetitionsUiStore } from '../store/competitions-ui-store.js';
import { useTeamDetailTabStore } from '../store/team-detail-tab-store.js';
import { useCalendarActivityStore } from '../store/calendar-activity-store.js';
import { useTeamSearchStore } from '../store/team-search-store.js';
import { useTrainingsHistoryFiltersStore } from '../store/trainings-history-filters-store.js';
import { useAchievementsTabStore } from '../store/achievements-tab-store.js';
import { useCalendarTabStore } from '../store/calendar-tab-store.js';

describe('resetSessionStores', () => {
  test('limpia los stores transitorios de dominio', () => {
    useCheckinStore.getState().setPendingCheckin({ teamId: 5 });
    useSessionRuntimeStore.getState().setPendingSession({ sessionInstanceId: 1 });
    useSessionReviewStore.getState().setReviewSlot({ sessionInstanceId: 1 });
    useLiveSessionStore.getState().setSessionStarted(10, true);
    useSessionSyncStore.getState().startSync(1);
    useCompetitionsUiStore.getState().setReopenModal({ type: 'ranking', competitionId: 1 });
    useTeamDetailTabStore.getState().ensureTeam(5);
    useTeamDetailTabStore.getState().setActiveTab('grupos');
    useCalendarActivityStore.getState().startActivity('5', ['2026-11-28']);
    useTeamSearchStore.setState({ name: 'Sur', level: 'principiante', searched: true });
    useTrainingsHistoryFiltersStore.setState({ teamId: '5', groupId: '2', order: 'asc' });
    useAchievementsTabStore.setState({ activeTab: 'competitions' });
    useCalendarTabStore.setState({ activeTab: 'historial' });

    resetSessionStores();

    expect(useCheckinStore.getState().pendingCheckin).toBeNull();
    expect(useSessionRuntimeStore.getState().pendingSession).toBeNull();
    expect(useSessionReviewStore.getState().reviewSlot).toBeNull();
    expect(useLiveSessionStore.getState().runId).toBeNull();
    expect(useLiveSessionStore.getState().gpsEnabled).toBe(false);
    expect(useSessionSyncStore.getState().syncingBySessionId).toEqual({});
    expect(useCompetitionsUiStore.getState().reopenModal).toBeNull();
    expect(useTeamDetailTabStore.getState().activeTeamId).toBeNull();
    expect(useTeamDetailTabStore.getState().activeTab).toBe('corredores');
    expect(useCalendarActivityStore.getState().activityByScope).toEqual({});
    expect(useTeamSearchStore.getState()).toMatchObject({ name: '', level: '', searched: false });
    expect(useTrainingsHistoryFiltersStore.getState()).toMatchObject({ teamId: '', groupId: '', order: 'desc' });
    expect(useAchievementsTabStore.getState().activeTab).toBe('progress');
    expect(useCalendarTabStore.getState().activeTab).toBe('calendario');
  });
});
