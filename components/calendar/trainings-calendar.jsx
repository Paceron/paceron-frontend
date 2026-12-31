import { useCallback, useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { defaultDayFor, groupsInDays } from '../../utils/calendar-board.js';
import { pad2 } from '../../utils/calendar-month-range.js';
import { addDays, startOfWeek } from '../../utils/calendar-view-range.js';
import { formatShortDate, formatWeekdayLabel } from '../../utils/format-date-display.js';
import { Button } from '../shared/button.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { AggregatedDayView } from './aggregated-day-view.jsx';
import { MonthBoard, WeekBoard } from './calendar-boards.jsx';
import { CalendarToolbar } from './calendar-toolbar.jsx';
import { DayAgenda } from './day-agenda.jsx';
import { AssignmentDetailModal } from './day-detail-modal.jsx';
import { UpcomingTrainingsGrid } from './upcoming-trainings-grid.jsx';

// El calendario de los dos roles: mes, semana o día, con el día elegido al
// costado (abajo en el teléfono) y lo que sigue. `period` es useCalendarPeriod.
export function TrainingsCalendar({ period, days, loading, role, todayIso, focusDate = null, upcoming, upcomingLoading, upcomingFetching, userId, filters, error = null, onRetry }) {
  const wide = useContentIsWide();
  const { view, changeView, anchorDate, setAnchorDate, visibleYear, visibleMonth, goToMonth, shiftPeriod, goToToday } = period;
  const [picked, setPicked] = useState(focusDate);
  const [selectedId, setSelectedId] = useState(null);

  const daysByDate = useMemo(() => {
    const map = {};
    for (const day of days) map[day.date] = [...(map[day.date] ?? []), day];
    return map;
  }, [days]);
  // El corredor está en un grupo por equipo: para él el nombre útil es el equipo.
  const groups = useMemo(() => groupsInDays(days).map((g) => (role === 'runner' ? { ...g, name: g.teamName } : g)), [days, role]);
  const agendaDate = view === 'month'
    ? defaultDayFor({ picked, month: `${visibleYear}-${pad2(visibleMonth)}`, todayIso, daysByDate })
    : anchorDate;
  // Por id y no el objeto: así el detalle muestra el dato fresco después de un
  // cambio. Se busca en todo lo cargado, que incluye lo que sigue.
  const selected = selectedId == null ? null : [...days, ...upcoming].find((a) => String(a.id) === String(selectedId)) ?? null;

  useEffect(() => setSelectedId(null), [anchorDate, view]);

  const select = useCallback((assignment) => setSelectedId(assignment.id), []);
  const pickDay = useCallback((date) => setPicked(date), []);
  const openDay = (date) => {
    setAnchorDate(date);
    changeView('day');
  };
  const shift = (amount) => {
    if (view !== 'month') return shiftPeriod(amount);
    const next = new Date(visibleYear, visibleMonth - 1 + amount, 1);
    return goToMonth(next.getFullYear(), next.getMonth() + 1);
  };
  const today = () => {
    setPicked(todayIso);
    goToToday();
  };

  // De Mes a Semana o Día se va a la fecha elegida, no al 1 del mes.
  const showView = (next) => {
    changeView(next);
    if (view === 'month' && next !== 'month') setAnchorDate(agendaDate);
  };
  const weekStart = startOfWeek(anchorDate);
  const label = view === 'week'
    ? `${formatShortDate(weekStart)} al ${formatShortDate(addDays(weekStart, 6))}`
    : `${formatWeekdayLabel(anchorDate)} ${formatShortDate(anchorDate)}`;
  const agenda = <DayAgenda assignments={daysByDate[agendaDate] ?? []} date={agendaDate} groups={groups} loading={loading} onSelect={select} role={role} />;
  const next = <UpcomingTrainingsGrid groups={groups} isFetching={upcomingFetching} loading={upcomingLoading} onSelect={select} role={role} trainings={upcoming.filter((t) => t.date !== agendaDate)} userId={userId} />;
  const conflicts = role === 'trainer' ? days.filter((d) => d.presencialCollision).sort((a, b) => a.date.localeCompare(b.date)) : [];
  const board = view === 'month' ? <MonthBoard daysByDate={daysByDate} groups={groups} loading={loading} month={visibleMonth} onDayPress={pickDay} selectedDate={agendaDate} todayIso={todayIso} year={visibleYear} />
    : view === 'week' ? <WeekBoard daysByDate={daysByDate} groups={groups} loading={loading} onDayPress={openDay} onSelect={select} todayIso={todayIso} weekStart={weekStart} />
      : <AggregatedDayView assignments={daysByDate[anchorDate] ?? []} groups={groups} loading={loading} onSelectAssignment={select} />;

  return (
    <View nativeID="trainings-calendar" testID="trainings-calendar">
      <CalendarToolbar filters={filters} idPrefix="calendar-toolbar" label={label} month={visibleMonth} onChangeView={showView} onMonthChange={goToMonth} onShift={shift} onToday={today} view={view} year={visibleYear} />
      {conflicts.length ? (
        <View className="mb-4 flex-row items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 dark:border-[#4a3413] dark:bg-[#221a0e]" nativeID="calendar-conflicts" testID="calendar-conflicts">
          <Text className="min-w-0 flex-1 text-sm font-bold text-on-light dark:text-white" nativeID="calendar-conflicts-text" testID="calendar-conflicts-text">{conflicts.length === 1 ? 'Una sesión se superpone con otra' : `${conflicts.length} sesiones se superponen`}</Text>
          <Button idPrefix="calendar-conflicts-view" label="Ver" onPress={() => { setPicked(conflicts[0].date); if (view !== 'month') setAnchorDate(conflicts[0].date); }} size="sm" />
        </View>
      ) : null}
      {error && !loading ? (
        <ErrorState idPrefix="trainings-calendar-error" message="No pudimos cargar el calendario." onRetry={onRetry} />
      ) : wide && view !== 'week' ? (
        <View className="flex-row items-start gap-5" nativeID="trainings-calendar-columns" testID="trainings-calendar-columns">
          <View className="min-w-0 flex-1" nativeID="trainings-calendar-board" testID="trainings-calendar-board">{board}</View>
          <View className="w-[330px] gap-4" nativeID="trainings-calendar-side" testID="trainings-calendar-side">{agenda}{next}</View>
        </View>
      ) : (
        <View className="gap-4" nativeID="trainings-calendar-stack" testID="trainings-calendar-stack">
          {board}
          {view === 'week' ? null : agenda}
          {next}
        </View>
      )}
      <AssignmentDetailModal aggregated assignment={selected} onClose={() => setSelectedId(null)} role={role} />
    </View>
  );
}
