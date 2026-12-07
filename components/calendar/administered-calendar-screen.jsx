import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { isMobile } from '../../utils/platform.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useCalendarTabStore } from '../../store/calendar-tab-store.js';
import { useAdministeredCalendar, usePrefetchAdjacentCalendars } from '../../hooks/use-aggregated-calendar.js';
import { useCalendarPeriod } from '../../hooks/use-calendar-period.js';
import { useGroups } from '../../hooks/use-groups.js';
import { useTeams } from '../../hooks/use-teams.js';
import { selectAdministeredTeams } from '../../store/team-store.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { addDays, startOfWeek } from '../../utils/calendar-view-range.js';
import { computeTodayIso } from '../../utils/calendar-today.js';
import { buildTrainerCalendarSummary } from '../../utils/calendar-trainer-summary.js';
import { resolveGroupShortcutTarget } from '../../utils/calendar-group-shortcut.js';
import { formatDisplayDate, formatShortDate, formatWeekdayLabel } from '../../utils/format-date-display.js';
import { normalizeCalendarDateParam } from '../../utils/calendar-date-param.js';
import { upcomingTrainingsRange, selectUpcomingTrainings } from '../../utils/upcoming-trainings.js';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { SectionTabBar } from '../shared/section-tab-bar.jsx';
import { FilterPanel } from '../shared/filter-panel.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { AggregatedMonthView } from './aggregated-month-view.jsx';
import { AggregatedWeekView } from './aggregated-week-view.jsx';
import { AggregatedDayView } from './aggregated-day-view.jsx';
import { CalendarPeriodNav } from './calendar-period-nav.jsx';
import { CalendarViewToggle } from './calendar-view-toggle.jsx';
import { AssignmentDetailModal, DayDetailModal } from './day-detail-modal.jsx';
import { TeamGroupPickerModal } from './team-group-picker-modal.jsx';
import { TrainerCalendarSummary } from './trainer-calendar-summary.jsx';
import { UpcomingTrainingsGrid } from './upcoming-trainings-grid.jsx';
import { TrainingsHistoryTab } from './trainings-history-tab.jsx';
import { RequireAuth } from '../guards/require-auth.jsx';
import { ScreenBackButton } from '../shared/screen-back-button.jsx';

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

  const todayIso = useMemo(() => computeTodayIso(), []);
  const {
    view,
    changeView,
    anchorDate,
    setAnchorDate,
    visibleYear,
    visibleMonth,
    currentMonthISO,
    from,
    to,
    goToMonth,
    shiftPeriod,
    goToToday,
  } = useCalendarPeriod(todayIso);
  const [filterTeamId, setFilterTeamId] = useState('');
  const [filterGroupId, setFilterGroupId] = useState('');
  const [openDate, setOpenDate] = useState(null);
  const [focusAssignmentId, setFocusAssignmentId] = useState(null);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(null);
  const [groupPickerVisible, setGroupPickerVisible] = useState(false);
  // Lista completa de equipos administrados, no derivada del rango visible
  // -- el atajo y el filtro tienen que poder apuntar a un equipo/grupo sin
  // nada asignado en la vista actual.
  const { teams: allTeams } = useTeams();
  const administeredTeamOptions = useMemo(() => selectAdministeredTeams(allTeams, userId).map((t) => ({ id: t.id, name: t.name })), [allTeams, userId]);
  const [dayModalVisible, setDayModalVisible] = useState(false);
  const activeTab = useCalendarTabStore((s) => s.activeTab);
  const setActiveTab = useCalendarTabStore((s) => s.setActiveTab);
  const appliedDeepLinkRef = useRef(false);
  const normalizedDeepLinkDate = normalizeCalendarDateParam(deepLinkDate);

  // useCallback -- mismo motivo que my-calendar-screen.jsx: AggregatedMonthView
  // está memoizado para no re-renderizar el grid entero al abrir/cerrar el
  // modal de día, pero una referencia nueva en cada render de estos
  // callbacks (pasados como onDayPress/onMonthChange) rompe esa memoización
  // igual.
  const openDayModal = useCallback((date) => {
    setOpenDate(date);
    setFocusAssignmentId(null);
    setDayModalVisible(true);
  }, []);

  const handleMonthChange = useCallback((year, month) => {
    goToMonth(year, month);
  }, [goToMonth]);

  useEffect(() => {
    if (!normalizedDeepLinkDate || appliedDeepLinkRef.current) return;
    appliedDeepLinkRef.current = true;
    changeView('month');
    setAnchorDate(normalizedDeepLinkDate);
    setActiveTab('calendario');
    openDayModal(normalizedDeepLinkDate);
  }, [changeView, normalizedDeepLinkDate, openDayModal, setActiveTab, setAnchorDate]);

  const { days, loading } = useAdministeredCalendar(userId, from, to);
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

  const daysByDate = useMemo(() => {
    const map = {};
    for (const day of filteredDays) {
      map[day.date] = [...(map[day.date] ?? []), day];
    }
    return map;
  }, [filteredDays]);

  const trainerSummary = useMemo(
    () => buildTrainerCalendarSummary({ days: filteredDays, upcomingTrainings: filteredUpcomingTrainings, todayIso }),
    [filteredDays, filteredUpcomingTrainings, todayIso],
  );
  const weekStart = startOfWeek(anchorDate);
  const weekLabel = `${formatShortDate(weekStart)} – ${formatShortDate(addDays(weekStart, 6))}`;
  const dayLabel = `${formatWeekdayLabel(anchorDate)}, ${formatDisplayDate(anchorDate)}`;

  const handleGroupShortcut = () => {
    const target = resolveGroupShortcutTarget({ teamId: filterTeamId, groupId: filterGroupId, groups: groupOptions });
    if (target.mode === 'direct') {
      router.push(`/teams/${target.teamId}/groups/${target.groupId}/calendar`);
      return;
    }
    setGroupPickerVisible(true);
  };

  const handleWeekDayPress = (date) => {
    setAnchorDate(date);
    changeView('day');
  };

  // La vista Día ya muestra la grilla del día -- tocar una box abre el
  // detalle de ESA asignación sola (AssignmentDetailModal), no el modal con
  // la grilla otra vez + el panel apilado encima.
  const handleDayViewSelect = (assignment) => {
    setSelectedAssignmentId(assignment.id);
  };

  // Al cambiar de día o de vista el detalle se cierra: sin esto, volver al
  // día de una asignación abierta antes (ej. navegar día siguiente → día
  // anterior) la reabriría sola.
  useEffect(() => {
    setSelectedAssignmentId(null);
  }, [anchorDate, view]);

  const openAssignments = openDate ? daysByDate[openDate] ?? [] : [];
  const dayViewAssignments = daysByDate[anchorDate] ?? [];
  // Se resuelve por id contra los datos del día (no se guarda el objeto) así
  // el panel sigue mostrando datos frescos tras una invalidación; y solo
  // mientras la vista Día está activa, para no dejarlo abierto al cambiar
  // de vista.
  const selectedDayAssignment = view === 'day'
    ? dayViewAssignments.find((assignment) => String(assignment.id) === String(selectedAssignmentId)) ?? null
    : null;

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
        refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.primary} /> : undefined}
        showsVerticalScrollIndicator={false}
        testID="administered-calendar-screen-scroll"
      >
      <ScreenCard nativeID="administered-calendar-screen-container" testID="administered-calendar-screen-container">
        <View className="mb-6 flex-row flex-wrap items-center gap-2" nativeID="administered-calendar-screen-header" testID="administered-calendar-screen-header">
          <ScreenBackButton idPrefix="administered-calendar-screen-back" onPress={() => router.back()} />
          <Text className="text-xl text-slate-900 dark:text-white" nativeID="administered-calendar-screen-title" style={{ fontFamily: 'Orbitron_700Bold' }} testID="administered-calendar-screen-title">
            Entrenamientos
          </Text>
          <View className="flex-1" nativeID="administered-calendar-screen-header-spacer" testID="administered-calendar-screen-header-spacer" />
        </View>

        <SectionTabBar active={activeTab} idPrefix="administered-calendar-screen" onChange={setActiveTab} tabs={TRAININGS_TABS} />

        {activeTab === 'calendario' && (
          <>
            <FilterPanel hasActiveFilters={Boolean(filterTeamId || filterGroupId)} idPrefix="administered-calendar-screen-filter" onClear={() => { setFilterTeamId(''); setFilterGroupId(''); }}>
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
                  <Text className="mt-1 text-xs text-red-600 dark:text-red-400" nativeID="administered-calendar-screen-filter-groups-error" testID="administered-calendar-screen-filter-groups-error">
                    No pudimos cargar los grupos.
                  </Text>
                ) : null}
              </View>
            </FilterPanel>

            <View className="mb-2 flex-row flex-wrap items-center gap-2" nativeID="administered-calendar-screen-calendar-header" testID="administered-calendar-screen-calendar-header">
              <Text className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400" nativeID="administered-calendar-screen-calendar-section-title" testID="administered-calendar-screen-calendar-section-title">
                Calendario
              </Text>
              <View className="flex-1" nativeID="administered-calendar-screen-calendar-header-spacer" testID="administered-calendar-screen-calendar-header-spacer" />
              <View className="flex-row flex-wrap items-center justify-end gap-2" nativeID="administered-calendar-screen-calendar-header-actions" testID="administered-calendar-screen-calendar-header-actions">
                <CalendarViewToggle idPrefix="administered-calendar-view-toggle" onChange={changeView} value={view} />
                <Pressable
                  accessibilityLabel="Abrir calendario de un grupo"
                  accessibilityRole="button"
                  className="h-8 flex-row items-center gap-1 rounded-full bg-primary-tint-subtle px-3 active:opacity-70 dark:bg-primary/15"
                  nativeID="administered-calendar-screen-group-shortcut-button"
                  onPress={handleGroupShortcut}
                  testID="administered-calendar-screen-group-shortcut-button"
                >
                  <MaterialCommunityIcons color={colors.onSurfaceVariant} name="calendar-edit" size={14} />
                  <Text className="text-xs font-semibold text-[#3c6b12] dark:text-primary" nativeID="administered-calendar-screen-group-shortcut-button-label" testID="administered-calendar-screen-group-shortcut-button-label">
                    Abrir grupo
                  </Text>
                </Pressable>
              </View>
            </View>

            {view === 'month' ? (
              <AggregatedMonthView
                currentMonthISO={currentMonthISO}
                daysByDate={daysByDate}
                loading={loading}
                month={visibleMonth}
                onDayPress={openDayModal}
                onMonthChange={handleMonthChange}
                showCollisions
                year={visibleYear}
              />
            ) : null}

            {view === 'week' ? (
              <>
                <CalendarPeriodNav
                  idPrefix="administered-calendar-week"
                  label={weekLabel}
                  onNext={() => shiftPeriod(1)}
                  onPrev={() => shiftPeriod(-1)}
                  onToday={goToToday}
                />
                <AggregatedWeekView daysByDate={daysByDate} loading={loading} onDayPress={handleWeekDayPress} weekStart={weekStart} />
              </>
            ) : null}

            {view === 'day' ? (
              <>
                <CalendarPeriodNav
                  idPrefix="administered-calendar-day"
                  label={dayLabel}
                  onNext={() => shiftPeriod(1)}
                  onPrev={() => shiftPeriod(-1)}
                  onToday={goToToday}
                />
                <AggregatedDayView
                  assignments={dayViewAssignments}
                  loading={loading}
                  onSelectAssignment={handleDayViewSelect}
                />
              </>
            ) : null}

            <TrainerCalendarSummary
              onOpenAttendance={() => router.push('/attendance')}
              onOpenHistory={() => setActiveTab('historial')}
              onOpenSessions={() => router.push('/training-plans?tab=sesiones')}
              summary={trainerSummary}
            />

            <UpcomingTrainingsGrid aggregated isFetching={upcomingIsFetching} loading={upcomingLoading} role="trainer" trainings={filteredUpcomingTrainings} />
          </>
        )}

        {activeTab === 'historial' && <TrainingsHistoryTab role="trainer" />}
      </ScreenCard>
      </ScrollView>
      </PageReveal>

      <DayDetailModal
        aggregated
        assignments={openAssignments}
        date={openDate ?? ''}
        initialAssignmentId={focusAssignmentId}
        loading={loading}
        onClose={() => {
          setDayModalVisible(false);
          setFocusAssignmentId(null);
        }}
        role="trainer"
        visible={dayModalVisible}
      />

      <AssignmentDetailModal
        aggregated
        assignment={selectedDayAssignment}
        onClose={() => setSelectedAssignmentId(null)}
        role="trainer"
      />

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
