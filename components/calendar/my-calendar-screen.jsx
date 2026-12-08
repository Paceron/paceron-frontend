import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useThemeColors } from '../../theme/colors.js';
import { isMobile } from '../../utils/platform.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useCalendarTabStore } from '../../store/calendar-tab-store.js';
import { useMemberCalendar, usePrefetchAdjacentCalendars } from '../../hooks/use-aggregated-calendar.js';
import { useCalendarPeriod } from '../../hooks/use-calendar-period.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { addDays, startOfWeek } from '../../utils/calendar-view-range.js';
import { computeTodayIso } from '../../utils/calendar-today.js';
import { formatDisplayDate, formatShortDate, formatWeekdayLabel } from '../../utils/format-date-display.js';
import { normalizeCalendarDateParam } from '../../utils/calendar-date-param.js';
import { upcomingTrainingsRange, selectUpcomingTrainings } from '../../utils/upcoming-trainings.js';
import { FIELD_LABEL } from '../forms/fields.jsx';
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
import { UpcomingTrainingsGrid } from './upcoming-trainings-grid.jsx';
import { TrainingsHistoryTab } from './trainings-history-tab.jsx';
import { RequireAuth } from '../guards/require-auth.jsx';
import { ScreenBackButton } from '../shared/screen-back-button.jsx';

const TRAININGS_TABS = [
  { id: 'calendario', label: 'Calendario', icon: 'calendar-month-outline' },
  { id: 'historial', label: 'Historial', icon: 'history' },
];

function MyCalendarScreenContent() {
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
  const [openDate, setOpenDate] = useState(null);
  const [focusAssignmentId, setFocusAssignmentId] = useState(null);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(null);
  const [dayModalVisible, setDayModalVisible] = useState(false);
  const activeTab = useCalendarTabStore((s) => s.activeTab);
  const setActiveTab = useCalendarTabStore((s) => s.setActiveTab);
  const appliedDeepLinkRef = useRef(false);
  const normalizedDeepLinkDate = normalizeCalendarDateParam(deepLinkDate);

  // useCallback -- AggregatedMonthView está memoizado (React.memo) para no
  // re-renderizar el grid de ~35-40 celdas al abrir/cerrar el modal de día,
  // pero eso no sirve de nada si esta función (pasada como `onDayPress`)
  // cambia de referencia en cada render: rompe la comparación shallow del
  // memo igual. Mismo motivo para handleMonthChange más abajo.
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

  const { days, loading } = useMemberCalendar(userId, from, to);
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
  const selectedTeam = teamOptions.find((t) => t.teamId === filterTeamId) ?? null;

  const filteredDays = useMemo(
    () => (filterTeamId ? days.filter((d) => d.teamId === filterTeamId) : days),
    [days, filterTeamId],
  );

  const filteredUpcomingTrainings = useMemo(
    () => (filterTeamId ? upcomingTrainings.filter((t) => t.teamId === filterTeamId) : upcomingTrainings),
    [upcomingTrainings, filterTeamId],
  );

  const daysByDate = useMemo(() => {
    const map = {};
    for (const day of filteredDays) {
      map[day.date] = [...(map[day.date] ?? []), day];
    }
    return map;
  }, [filteredDays]);

  const weekStart = startOfWeek(anchorDate);
  const weekLabel = `${formatShortDate(weekStart)} – ${formatShortDate(addDays(weekStart, 6))}`;
  const dayLabel = `${formatWeekdayLabel(anchorDate)}, ${formatDisplayDate(anchorDate)}`;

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
    queryClient.invalidateQueries({ queryKey: ['member-calendar', userId] })
  ));

  return (
    <View className="flex-1" nativeID="my-calendar-screen-root" testID="my-calendar-screen-root">
      <PageReveal idPrefix="my-calendar-screen-page-reveal">
      <ScrollView
        className="flex-1 bg-paper dark:bg-ink"
        contentContainerClassName="px-4 py-6"
        nativeID="my-calendar-screen-scroll"
        refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.primary} /> : undefined}
        showsVerticalScrollIndicator={false}
        testID="my-calendar-screen-scroll"
      >
      <ScreenCard nativeID="my-calendar-screen-container" testID="my-calendar-screen-container">
        <View className="mb-6 flex-row flex-wrap items-center gap-2" nativeID="my-calendar-screen-header" testID="my-calendar-screen-header">
          <ScreenBackButton idPrefix="my-calendar-screen-back" onPress={() => router.back()} />
          <Text className="text-xl text-slate-900 dark:text-white" nativeID="my-calendar-screen-title" style={{ fontFamily: 'Orbitron_700Bold' }} testID="my-calendar-screen-title">
            Entrenamientos
          </Text>
        </View>

        <SectionTabBar active={activeTab} idPrefix="my-calendar-screen" onChange={setActiveTab} tabs={TRAININGS_TABS} />

        {activeTab === 'calendario' && (
          <>
            <FilterPanel hasActiveFilters={Boolean(filterTeamId)} idPrefix="my-calendar-screen-filter" onClear={() => setFilterTeamId('')}>
              <View className="flex-1" nativeID="my-calendar-screen-filter-team-wrapper" testID="my-calendar-screen-filter-team-wrapper">
                <ResponsiveSelectField
                  dense
                  disabled={teamOptions.length === 0}
                  hideErrorRow
                  label="Equipo"
                  onChange={setFilterTeamId}
                  options={teamOptions.map((t) => ({ id: t.teamId, name: t.teamName }))}
                  placeholder="Todos los equipos"
                  value={filterTeamId}
                />
              </View>
              <View className="flex-1" nativeID="my-calendar-screen-filter-group-wrapper" testID="my-calendar-screen-filter-group-wrapper">
                <Text className={FIELD_LABEL} nativeID="my-calendar-screen-filter-group-field-label" testID="my-calendar-screen-filter-group-field-label">
                  Grupo
                </Text>
                <View
                  className={`min-h-12 justify-center rounded-xl border px-4 py-2 ${
                    selectedTeam ? 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900' : 'border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/40'
                  }`}
                  nativeID="my-calendar-screen-filter-group-value"
                  testID="my-calendar-screen-filter-group-value"
                >
                  <Text
                    className={`text-sm ${selectedTeam ? 'font-medium text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-600'}`}
                    nativeID="my-calendar-screen-filter-group-value-label"
                    testID="my-calendar-screen-filter-group-value-label"
                  >
                    {selectedTeam ? selectedTeam.groupName : 'Elegí un equipo'}
                  </Text>
                </View>
              </View>
            </FilterPanel>

            <View className="mb-2 flex-row flex-wrap items-center gap-2" nativeID="my-calendar-screen-calendar-header" testID="my-calendar-screen-calendar-header">
              <Text className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400" nativeID="my-calendar-screen-calendar-section-title" testID="my-calendar-screen-calendar-section-title">
                Calendario
              </Text>
              <View className="flex-1" nativeID="my-calendar-screen-calendar-header-spacer" testID="my-calendar-screen-calendar-header-spacer" />
              <CalendarViewToggle idPrefix="my-calendar-view-toggle" onChange={changeView} value={view} />
            </View>

            {view === 'month' ? (
              <AggregatedMonthView
                currentMonthISO={currentMonthISO}
                daysByDate={daysByDate}
                loading={loading}
                month={visibleMonth}
                onDayPress={openDayModal}
                onMonthChange={handleMonthChange}
                showCollisions={false}
                year={visibleYear}
              />
            ) : null}

            {view === 'week' ? (
              <>
                <CalendarPeriodNav
                  idPrefix="my-calendar-week"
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
                  idPrefix="my-calendar-day"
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

            <UpcomingTrainingsGrid aggregated isFetching={upcomingIsFetching} loading={upcomingLoading} role="runner" trainings={filteredUpcomingTrainings} userId={userId} />
          </>
        )}

        {activeTab === 'historial' && <TrainingsHistoryTab role="runner" />}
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
        role="runner"
        visible={dayModalVisible}
      />

      <AssignmentDetailModal
        aggregated
        assignment={selectedDayAssignment}
        onClose={() => setSelectedAssignmentId(null)}
        role="runner"
      />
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
