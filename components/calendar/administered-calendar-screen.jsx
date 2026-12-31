import { useEffect, useMemo, useRef, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useThemeColors } from '../../theme/colors.js';
import { isMobile } from '../../utils/platform.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useCalendarTabStore } from '../../store/calendar-tab-store.js';
import { useAdministeredCalendar, usePrefetchAdjacentCalendars } from '../../hooks/use-aggregated-calendar.js';
import { useCalendarPeriod } from '../../hooks/use-calendar-period.js';
import { useGroups } from '../../hooks/use-groups.js';
import { useAdministeredTeams } from '../../hooks/use-teams.js';
import { selectAdministeredTeams } from '../../store/team-store.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { useToday } from '../../hooks/use-today.js';
import { resolveGroupShortcutTarget } from '../../utils/calendar-group-shortcut.js';
import { normalizeCalendarDateParam } from '../../utils/calendar-date-param.js';
import { upcomingTrainingsRange, selectUpcomingTrainings } from '../../utils/upcoming-trainings.js';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { SectionTabBar } from '../shared/section-tab-bar.jsx';
import { FilterPanel } from '../shared/filter-panel.jsx';
import { Button } from '../shared/button.jsx';
import { TrainingsCalendar } from './trainings-calendar.jsx';
import { TabPanel } from '../shared/tab-panel.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { TeamGroupPickerModal } from './team-group-picker-modal.jsx';
import { TrainingsHistoryTab } from './trainings-history-tab.jsx';
import { RequireAuth } from '../guards/require-auth.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';

const TRAININGS_TABS = [
  { id: 'calendario', label: 'Calendario', icon: 'calendar-month-outline' },
  { id: 'historial', label: 'Historial', icon: 'history' },
];

function AdministeredCalendarScreenContent() {
  const router = useRouter();
  const { date: deepLinkDate } = useLocalSearchParams();
  const colors = useThemeColors();
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.userId);

  const todayIso = useToday();
  const period = useCalendarPeriod(todayIso);
  const { view, changeView, setAnchorDate, visibleYear, visibleMonth, from, to } = period;
  const [filterTeamId, setFilterTeamId] = useState('');
  const [filterGroupId, setFilterGroupId] = useState('');
  const [groupPickerVisible, setGroupPickerVisible] = useState(false);
  // Lista completa de equipos administrados, no derivada del rango visible
  // -- el atajo y el filtro tienen que poder apuntar a un equipo/grupo sin
  // nada asignado en la vista actual.
  const { teams: allTeams } = useAdministeredTeams();
  const administeredTeamOptions = useMemo(() => selectAdministeredTeams(allTeams, userId).map((t) => ({ id: t.id, name: t.name })), [allTeams, userId]);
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

  const { days, loading, error, refetch } = useAdministeredCalendar(userId, from, to);
  usePrefetchAdjacentCalendars('administered', userId, visibleYear, visibleMonth, { enabled: view === 'month' });

  const { from: upcomingFrom, to: upcomingTo } = useMemo(() => upcomingTrainingsRange(), []);
  const { days: upcomingDaysRaw, loading: upcomingLoading, isFetching: upcomingIsFetching } = useAdministeredCalendar(userId, upcomingFrom, upcomingTo);
  const upcomingTrainings = useMemo(() => selectUpcomingTrainings(upcomingDaysRaw), [upcomingDaysRaw]);

  // A diferencia del corredor, un entrenador puede administrar más de un
  // grupo por equipo. Los equipos salen de la lista completa (no del rango
  // visible) para que el filtro siga usable al cambiar Mes/Semana/Día;
  // los grupos se resuelven por equipo al elegirlo.
  const { groups: filterGroups, loading: filterGroupsLoading, error: filterGroupsError } = useGroups(filterTeamId || null, userId);
  const teamOptions = useMemo(
    () => administeredTeamOptions.map((team) => ({ teamId: team.id, teamName: team.name })),
    [administeredTeamOptions],
  );
  const groupOptions = useMemo(
    () => (filterTeamId ? filterGroups.map((group) => ({ groupId: String(group.id), groupName: group.name })) : []),
    [filterGroups, filterTeamId],
  );

  const handleTeamChange = (teamId) => {
    setFilterTeamId(teamId);
    setFilterGroupId('');
  };

  const filteredDays = useMemo(() => {
    let result = days;
    if (filterTeamId) result = result.filter((d) => d.teamId === filterTeamId);
    if (filterGroupId) result = result.filter((d) => d.groupId === filterGroupId);
    return result;
  }, [days, filterTeamId, filterGroupId]);

  const filteredUpcomingTrainings = useMemo(() => {
    let result = upcomingTrainings;
    if (filterTeamId) result = result.filter((t) => t.teamId === filterTeamId);
    if (filterGroupId) result = result.filter((t) => t.groupId === filterGroupId);
    return result;
  }, [upcomingTrainings, filterTeamId, filterGroupId]);

  const handleGroupShortcut = () => {
    const target = resolveGroupShortcutTarget({ teamId: filterTeamId, groupId: filterGroupId, groups: groupOptions });
    if (target.mode === 'direct') {
      router.push(`/teams/${target.teamId}/groups/${target.groupId}/calendar`);
      return;
    }
    setGroupPickerVisible(true);
  };

  const { refreshing, onRefresh } = usePullToRefresh(() => (
    queryClient.invalidateQueries({ queryKey: ['administered-calendar', userId] })
  ));

  return (
    <View className="flex-1" nativeID="administered-calendar-screen-root" testID="administered-calendar-screen-root">
      <PageReveal idPrefix="administered-calendar-screen-page-reveal">
      <ScrollView
        className="flex-1 bg-paper dark:bg-ink"
        contentContainerClassName="px-4 py-6"
        nativeID="administered-calendar-screen-scroll"
        refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.accent} /> : undefined}
        showsVerticalScrollIndicator={false}
        testID="administered-calendar-screen-scroll"
      >
      <ScreenCard maxWidthClassName="max-w-[1280px]" nativeID="administered-calendar-screen-container" testID="administered-calendar-screen-container">
        <ScreenHeader
          actions={activeTab === 'calendario' ? <Button icon="calendar-edit" idPrefix="administered-calendar-screen-group-shortcut-button" label="Abrir grupo" level="tonal" onPress={handleGroupShortcut} /> : null}
          className="mb-2"
          idPrefix="administered-calendar-screen"
          title="Entrenamientos"
        />

        <SectionTabBar active={activeTab} idPrefix="administered-calendar-screen" onChange={setActiveTab} tabs={TRAININGS_TABS} />

        <TabPanel idPrefix="trainings-screen-panel" panelKey={activeTab}>
        {activeTab === 'calendario' && (
          <TrainingsCalendar
            days={filteredDays}
            error={days.length === 0 ? error : null}
            onRetry={refetch}
            filters={(
            <FilterPanel count={[filterTeamId, filterGroupId].filter(Boolean).length} idPrefix="administered-calendar-screen-filter" onClear={() => { setFilterTeamId(''); setFilterGroupId(''); }}>
              <View className="flex-1" nativeID="administered-calendar-screen-filter-team-wrapper" testID="administered-calendar-screen-filter-team-wrapper">
                <ResponsiveSelectField
                  dense
                  disabled={teamOptions.length === 0}
                  hideErrorRow
                  label="Equipo"
                  onChange={handleTeamChange}
                  options={teamOptions.map((t) => ({ id: t.teamId, name: t.teamName }))}
                  placeholder="Todos los equipos"
                  value={filterTeamId}
                />
              </View>
              <View className="flex-1" nativeID="administered-calendar-screen-filter-group-wrapper" testID="administered-calendar-screen-filter-group-wrapper">
                <ResponsiveSelectField
                  dense
                  disabled={!filterTeamId || filterGroupsLoading || groupOptions.length === 0}
                  hideErrorRow
                  label="Grupo"
                  loading={filterGroupsLoading}
                  onChange={setFilterGroupId}
                  options={groupOptions.map((g) => ({ id: g.groupId, name: g.groupName }))}
                  placeholder={!filterTeamId ? 'Todos los grupos' : filterGroupsLoading ? 'Cargando grupos…' : 'Todos los grupos'}
                  value={filterGroupId}
                />
                {filterGroupsError ? (
                  <Text className="mt-1 text-xs text-rose-700 dark:text-rose-400" nativeID="administered-calendar-screen-filter-groups-error" testID="administered-calendar-screen-filter-groups-error">
                    No pudimos cargar los grupos.
                  </Text>
                ) : null}
              </View>
            </FilterPanel>
            )}
            focusDate={normalizedDeepLinkDate}
            loading={loading}
            period={period}
            role="trainer"
            todayIso={todayIso}
            upcoming={filteredUpcomingTrainings}
            upcomingFetching={upcomingIsFetching}
            upcomingLoading={upcomingLoading}
            userId={userId}
          />
        )}

        {activeTab === 'historial' && <TrainingsHistoryTab role="trainer" />}
        </TabPanel>
      </ScreenCard>
      </ScrollView>
      </PageReveal>

      <TeamGroupPickerModal
        initialGroupId={filterGroupId}
        initialTeamId={filterTeamId}
        onClose={() => setGroupPickerVisible(false)}
        onConfirm={(teamId, groupId) => {
          setGroupPickerVisible(false);
          router.push(`/teams/${teamId}/groups/${groupId}/calendar`);
        }}
        teamOptions={administeredTeamOptions}
        userId={userId}
        visible={groupPickerVisible}
      />
    </View>
  );
}

export function AdministeredCalendarScreen() {
  return (
    <RequireAuth>
      <AdministeredCalendarScreenContent />
    </RequireAuth>
  );
}
