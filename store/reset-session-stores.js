import { useAchievementsTabStore } from './achievements-tab-store.js';
import { useCalendarActivityStore } from './calendar-activity-store.js';
import { useCalendarTabStore } from './calendar-tab-store.js';
import { useCheckinStore } from './checkin-store.js';
import { useCompetitionsUiStore } from './competitions-ui-store.js';
import { useLiveSessionStore } from './live-session-store.js';
import { useSessionReviewStore } from './session-review-store.js';
import { useSessionRuntimeStore } from './session-runtime-store.js';
import { useSessionSyncStore } from './session-sync-store.js';
import { useTeamDetailTabStore } from './team-detail-tab-store.js';
import { useTeamSearchStore } from './team-search-store.js';
import { useTrainingsHistoryFiltersStore } from './trainings-history-filters-store.js';

export function resetSessionStores() {
  useCheckinStore.getState().clearPendingCheckin();
  useSessionRuntimeStore.getState().clearPendingSession();
  useSessionReviewStore.getState().clearReviewSlot();
  useLiveSessionStore.getState().clearLiveSession();
  useSessionSyncStore.getState().clearAll();
  useCompetitionsUiStore.getState().clearReopenModal();
  useCalendarActivityStore.getState().clearAll();
  useTeamDetailTabStore.setState({ activeTeamId: null, activeTab: 'corredores' });
  useTeamSearchStore.setState({ name: '', level: '', country: '', province: '', city: '', searched: false });
  useTrainingsHistoryFiltersStore.setState({ teamId: '', groupId: '', dateFromInput: '', dateToInput: '', exerciseId: '', athleteId: '', order: 'desc' });
  useAchievementsTabStore.setState({ activeTab: 'progress' });
  useCalendarTabStore.setState({ activeTab: 'calendario' });
}
