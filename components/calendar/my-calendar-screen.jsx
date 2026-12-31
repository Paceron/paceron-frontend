import { useEffect, useMemo, useRef, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useThemeColors } from '../../theme/colors.js';
import { isMobile } from '../../utils/platform.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useCalendarTabStore } from '../../store/calendar-tab-store.js';
import { useMemberCalendar, usePrefetchAdjacentCalendars } from '../../hooks/use-aggregated-calendar.js';
import { useCalendarPeriod } from '../../hooks/use-calendar-period.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { useToday } from '../../hooks/use-today.js';
import { normalizeCalendarDateParam } from '../../utils/calendar-date-param.js';
import { upcomingTrainingsRange, selectUpcomingTrainings } from '../../utils/upcoming-trainings.js';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { SectionTabBar } from '../shared/section-tab-bar.jsx';
import { FilterPanel } from '../shared/filter-panel.jsx';
import { TrainingsCalendar } from './trainings-calendar.jsx';
import { TabPanel } from '../shared/tab-panel.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { TrainingsHistoryTab } from './trainings-history-tab.jsx';
import { RequireAuth } from '../guards/require-auth.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';

const TRAININGS_TABS = [
  { id: 'calendario', label: 'Calendario', icon: 'calendar-month-outline' },
  { id: 'historial', label: 'Historial', icon: 'history' },
];

function MyCalendarScreenContent() {
  const { date: deepLinkDate } = useLocalSearchParams();
  const colors = useThemeColors();
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.userId);

  const todayIso = useToday();
  const period = useCalendarPeriod(todayIso);
  const { view, changeView, setAnchorDate, visibleYear, visibleMonth, from, to } = period;
  const [filterTeamId, setFilterTeamId] = useState('');
  const activeTab = useCalendarTabStore((s) => s.activeTab);
  const setActiveTab = useCalendarTabStore((s) => s.setActiveTab);
  const appliedDeepLinkRef = useRef(false);
  const normalizedDeepLinkDate = normalizeCalendarDateParam(deepLinkDate);

  useEffect(() => {
    if (!normalizedDeepLinkDate || appliedDeepLinkRef.current) return;
    appliedDeepLinkRef.current = true;
    changeView('month');
    setAnchorDate(normalizedDeepLinkDate);
    setActiveTab('calendario');
  }, [changeView, normalizedDeepLinkDate, setActiveTab, setAnchorDate]);

  const { days, loading, error, refetch } = useMemberCalendar(userId, from, to);
  usePrefetchAdjacentCalendars('member', userId, visibleYear, visibleMonth, { enabled: view === 'month' });

  const { from: upcomingFrom, to: upcomingTo } = useMemo(() => upcomingTrainingsRange(), []);
  const { days: upcomingDaysRaw, loading: upcomingLoading, isFetching: upcomingIsFetching } = useMemberCalendar(userId, upcomingFrom, upcomingTo);
  const upcomingTrainings = useMemo(() => selectUpcomingTrainings(upcomingDaysRaw), [upcomingDaysRaw]);

  // Un usuario está en un único grupo por equipo a la vez — el primer día
  // visto de cada equipo alcanza para resolver su grupo correspondiente.
  // Se deriva del mes visible (no de calendar-summary, que no trae
  // team_id/team_name) — un equipo sin ningún día asignado este mes no
  // aparece en el filtro hasta que tenga contenido en algún mes.
  const teamOptions = useMemo(() => {
    const map = new Map();
    for (const day of days) {
      if (!map.has(day.teamId)) map.set(day.teamId, { teamId: day.teamId, teamName: day.teamName, groupName: day.groupName });
    }
    return Array.from(map.values());
  }, [days]);
  const filteredDays = useMemo(
    () => (filterTeamId ? days.filter((d) => d.teamId === filterTeamId) : days),
    [days, filterTeamId],
  );

  const filteredUpcomingTrainings = useMemo(
    () => (filterTeamId ? upcomingTrainings.filter((t) => t.teamId === filterTeamId) : upcomingTrainings),
    [upcomingTrainings, filterTeamId],
  );

  const { refreshing, onRefresh } = usePullToRefresh(() => (
    queryClient.invalidateQueries({ queryKey: ['member-calendar', userId] })
  ));

  return (
    <View className="flex-1" nativeID="my-calendar-screen-root" testID="my-calendar-screen-root">
      <PageReveal idPrefix="my-calendar-screen-page-reveal">
      <ScrollView
        className="flex-1 bg-paper dark:bg-ink"
        contentContainerClassName="px-4 py-6"
        nativeID="my-calendar-screen-scroll"
        refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.accent} /> : undefined}
        showsVerticalScrollIndicator={false}
        testID="my-calendar-screen-scroll"
      >
      <ScreenCard maxWidthClassName="max-w-[1280px]" nativeID="my-calendar-screen-container" testID="my-calendar-screen-container">
        <ScreenHeader
          className="mb-2"
          idPrefix="my-calendar-screen"
          title="Entrenamientos"
        />

        <SectionTabBar active={activeTab} idPrefix="my-calendar-screen" onChange={setActiveTab} tabs={TRAININGS_TABS} />

        <TabPanel idPrefix="trainings-screen-panel" panelKey={activeTab}>
        {activeTab === 'calendario' && (
          <TrainingsCalendar
            days={filteredDays}
            error={days.length === 0 ? error : null}
            onRetry={refetch}
            filters={teamOptions.length > 1 || filterTeamId ? (
              <FilterPanel count={filterTeamId ? 1 : 0} idPrefix="my-calendar-screen-filter" onClear={() => setFilterTeamId('')}>
                <View className="min-w-[200px] flex-1" nativeID="my-calendar-screen-filter-team-wrapper" testID="my-calendar-screen-filter-team-wrapper">
                  <ResponsiveSelectField className="mb-0" hideErrorRow label="Equipo" onChange={setFilterTeamId} options={teamOptions.map((t) => ({ id: t.teamId, name: `${t.teamName}, grupo ${t.groupName}` }))} placeholder="Todos los equipos" value={filterTeamId} />
                </View>
              </FilterPanel>
            ) : null}
            focusDate={normalizedDeepLinkDate}
            loading={loading}
            period={period}
            role="runner"
            todayIso={todayIso}
            upcoming={filteredUpcomingTrainings}
            upcomingFetching={upcomingIsFetching}
            upcomingLoading={upcomingLoading}
            userId={userId}
          />
        )}

        {activeTab === 'historial' && <TrainingsHistoryTab role="runner" />}
        </TabPanel>
      </ScreenCard>
      </ScrollView>
      </PageReveal>
    </View>
  );
}

export function MyCalendarScreen() {
  return (
    <RequireAuth>
      <MyCalendarScreenContent />
    </RequireAuth>
  );
}
