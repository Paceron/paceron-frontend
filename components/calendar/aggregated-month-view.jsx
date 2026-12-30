import { memo, useCallback, useMemo } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Calendar } from 'react-native-calendars';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import '../../config/calendarLocale.js';
import { computeTodayIso } from '../../utils/calendar-today.js';
import { useThemeColors } from '../../theme/colors.js';
import { useThemeMode } from '../../providers/theme-provider.jsx';
import { isCalendarDayClosed } from '../../utils/calendar-day-closed.js';
import { isCalendarDatePending, useCalendarActivityStore } from '../../store/calendar-activity-store.js';
import { CalendarAssignmentDots } from './calendar-assignment-dots.jsx';
import { CalendarMonthYearHeader } from './calendar-month-year-header.jsx';
import { CalendarFadeIn } from './calendar-fade-in.jsx';
import { CalendarLoadingSkeleton } from './calendar-loading-skeleton.jsx';

function collisionSeverity(assignments) {
  if (assignments.some((a) => a.presencialCollision?.type === 'cross_team')) return 'cross_team';
  if (assignments.some((a) => a.presencialCollision)) return 'same_team';
  return null;
}

const EMPTY_ASSIGNMENTS = [];

// Memoizado -- ver AggregatedMonthView más abajo para el motivo real (el
// grid entero se re-renderizaba en cada toque de un día, no solo esta
// celda).
const AggregatedDayCell = memo(function AggregatedDayCell({ date, state, isToday, assignments, onPress, showCollisions }) {
  const colors = useThemeColors();
  const activityByScope = useCalendarActivityStore((state) => state.activityByScope);
  const isOtherMonth = state === 'disabled';
  const hasAssignments = assignments.length > 0;
  const pending = assignments.some((assignment) => isCalendarDatePending(activityByScope, assignment.groupId, date.dateString));
  // Misma noción de "día cerrado" que group-calendar-screen.jsx --
  // isCalendarDayClosed ya solo mira la fecha contra "hoy" en Argentina
  // (Ruling C de la Tarea 6: el segundo argumento era vestigial), así que
  // ya no hace falta resolver cuál es "la asignación más relevante" del
  // día para evaluarlo.
  const closed = isCalendarDayClosed(date.dateString);
  const severity = showCollisions ? collisionSeverity(assignments) : null;
  // Mismo tratamiento que group-calendar-screen.jsx: hover/transition
  // fijos en las tres ramas, bg-* siempre declarado (nunca omitido).
  // `hover:animate-pulse` sacado (2026-11-10, mismo motivo que ahí): queda
  // pegado en touch sin `mouseleave`.
  const hoverFx = 'transition-all hover:border-4 hover:bg-opacity-60';
  const borderClass = isOtherMonth
    ? `${hoverFx} border-2 border-transparent bg-transparent`
    : isToday
      ? `${hoverFx} border-2 border-dashed border-accent-deep dark:border-primary bg-green-100 dark:bg-green-800 dark:hover:bg-opacity-60`
      : `${hoverFx} border-2 border-line-light bg-surface-light-2 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-opacity-60`;

  return (
    <Pressable
      className={`h-14 w-full items-center justify-start py-1.5 px-1 gap-1 rounded-xl ${borderClass}`}
      disabled={pending}
      nativeID={`aggregated-calendar-day-${date.dateString}`}
      onPress={() => { if (!isOtherMonth && !pending) onPress(date.dateString); }}
      style={{ opacity: pending ? 1 : closed ? 0.4 : 1 }}
      testID={`aggregated-calendar-day-${date.dateString}`}
    >
      <Text
        className={`text-base font-bold ${isOtherMonth ? 'text-faint-light dark:text-slate-600' : isToday ? 'font-bold text-green-900 dark:text-primary' : 'text-on-light dark:text-slate-200'}`}
        nativeID={`aggregated-calendar-day-${date.dateString}-label`}
        testID={`aggregated-calendar-day-${date.dateString}-label`}
      >
        {date.day}
      </Text>
      {pending && (
        <ActivityIndicator color={colors.accent} nativeID={`aggregated-calendar-day-${date.dateString}-pending`} size="small" testID={`aggregated-calendar-day-${date.dateString}-pending`} />
      )}
      {!pending && hasAssignments && (
        <CalendarAssignmentDots
          assignments={assignments}
          dotSize={9}
          idPrefix={`aggregated-calendar-day-${date.dateString}`}
          iconSize={12}
          presencialIconColor={colors.accent}
        />
      )}
      {!pending && severity && (
        <View
          className="absolute right-1 top-1"
          nativeID={`aggregated-calendar-day-${date.dateString}-collision-badge`}
          testID={`aggregated-calendar-day-${date.dateString}-collision-badge`}
        >
          <MaterialCommunityIcons
            color={severity === 'cross_team' ? '#ef4444' : '#d97706'}
            name="alert"
            size={11}
          />
        </View>
      )}
    </Pressable>
  );
});

// `memo` -- sin esto, abrir/cerrar el modal de detalle de día (estado del
// padre, `my-calendar-screen.jsx`/`administered-calendar-screen.jsx`) re-
// renderiza este componente aunque ninguna de SUS props haya cambiado, y
// con eso el `dayComponent` de abajo se recrea -- `react-native-calendars`
// trata un `dayComponent` nuevo como motivo para re-renderizar el grid
// ENTERO (~35-40 celdas) para mostrar un modal que ni siquiera es hijo de
// este árbol. Esto por sí solo no alcanza si `onDayPress`/`onMonthChange`
// siguen siendo funciones inline en el caller -- ver el fix en
// my-calendar-screen.jsx/administered-calendar-screen.jsx (useCallback).
export const AggregatedMonthView = memo(function AggregatedMonthView({ currentMonthISO, year, month, daysByDate, onMonthChange, onDayPress, showCollisions, loading }) {
  const colors = useThemeColors();
  const { colorScheme } = useThemeMode();
  // Antes se recalculaba en cada render (no memoizado) -- barato en sí,
  // pero rompía la estabilidad de referencia del `dayComponent` de abajo
  // junto con todo lo demás.
  const todayIso = useMemo(() => computeTodayIso(), []);

  const renderDay = useCallback(({ date, state }) => (
    <AggregatedDayCell
      assignments={daysByDate[date.dateString] ?? EMPTY_ASSIGNMENTS}
      date={date}
      isToday={date.dateString === todayIso}
      onPress={onDayPress}
      showCollisions={showCollisions}
      state={state}
    />
  ), [daysByDate, todayIso, onDayPress, showCollisions]);

  const handleMonthChange = useCallback((m) => onMonthChange(m.year, m.month), [onMonthChange]);

  return (
    <View
      className="relative rounded-2xl border border-line-light bg-surface-light p-2 dark:border-slate-700 dark:bg-surface"
      nativeID="aggregated-month-view"
      testID="aggregated-month-view"
    >
      <CalendarFadeIn key={`${year}-${month}-${colorScheme}`} nativeID="aggregated-month-view-fade" testID="aggregated-month-view-fade">
        <Calendar
          current={currentMonthISO}
          customHeaderTitle={<CalendarMonthYearHeader idPrefix="aggregated-calendar" month={month} onChange={onMonthChange} year={year} />}
          dayComponent={renderDay}
          firstDay={1}
          onMonthChange={handleMonthChange}
          theme={{
            backgroundColor: 'transparent',
            calendarBackground: 'transparent',
            textSectionTitleColor: colors.onSurfaceVariant,
            monthTextColor: colors.onSurface,
            arrowColor: colors.accent,
            todayTextColor: colors.accent,
            textDisabledColor: colors.onSurfaceVariant,
            textMonthFontFamily: 'Orbitron_700Bold',
          }}
        />
      </CalendarFadeIn>
      {loading && <CalendarLoadingSkeleton idPrefix="aggregated-month-view" />}
    </View>
  );
});
