import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { computeTodayIso } from '../../utils/calendar-today.js';
import { weekDays } from '../../utils/calendar-view-range.js';
import { formatShortDate, formatWeekdayLabel } from '../../utils/format-date-display.js';
import { KIND_CARD_CLASS, KIND_DOT_COLORS, KIND_LABELS } from '../../utils/calendar-kind-colors.js';
import { SkeletonBlock, SkeletonPulse } from '../shared/skeleton.jsx';
import { isWeb } from '../../utils/platform.js';
import { useIsNarrowWeb } from '../../hooks/use-is-narrow-web.js';

function assignmentTitle(assignment) {
  if (assignment.kind === 'cancelled') return 'Sesión cancelada';
  if (assignment.kind === 'other') return assignment.otherName || KIND_LABELS.other;
  return assignment.sessionInstance?.name || KIND_LABELS.training;
}

function assignmentTime(assignment) {
  return assignment.timeFrom ? assignment.timeFrom.slice(0, 5) : 'Sin hora';
}

function WeekDayCard({ assignments, date, isNarrow, isToday, onPress }) {
  const colors = useThemeColors();
  const visible = assignments.slice(0, isNarrow ? 3 : 2);
  const hidden = assignments.length - visible.length;

  return (
    <Pressable
      accessibilityLabel={`${formatWeekdayLabel(date)}, ${formatShortDate(date)}: ${assignments.length} ${assignments.length === 1 ? 'asignación' : 'asignaciones'}`}
      accessibilityRole="button"
      className={`min-w-0 rounded-xl border p-2 active:opacity-80 ${isNarrow ? 'w-full' : 'flex-1'} ${isToday ? 'border-primary bg-primary-tint-subtle dark:border-primary dark:bg-primary/10' : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-surface'}`}
      nativeID={`aggregated-week-day-${date}`}
      onPress={onPress}
      testID={`aggregated-week-day-${date}`}
    >
      <View className="flex-row items-center justify-between gap-1" nativeID={`aggregated-week-day-${date}-header`} testID={`aggregated-week-day-${date}-header`}>
        <Text className={`text-[10px] font-semibold uppercase tracking-wide ${isToday ? 'text-[#3c6b12] dark:text-primary' : 'text-slate-500 dark:text-slate-400'}`} nativeID={`aggregated-week-day-${date}-weekday`} testID={`aggregated-week-day-${date}-weekday`}>
          {formatWeekdayLabel(date, { short: true })}
        </Text>
        <Text className={`text-sm font-bold ${isToday ? 'text-[#3c6b12] dark:text-primary' : 'text-slate-800 dark:text-slate-100'}`} nativeID={`aggregated-week-day-${date}-number`} testID={`aggregated-week-day-${date}-number`}>
          {Number(date.slice(8, 10))}
        </Text>
      </View>

      {assignments.length === 0 ? (
        <Text className="mt-2 text-[10px] text-slate-400 dark:text-slate-500" nativeID={`aggregated-week-day-${date}-empty`} testID={`aggregated-week-day-${date}-empty`}>
          Libre
        </Text>
      ) : (
        <View className="mt-1 gap-1" nativeID={`aggregated-week-day-${date}-assignments`} testID={`aggregated-week-day-${date}-assignments`}>
          {visible.map((assignment) => (
            <View
              className={`rounded-md border px-1 py-0.5 ${KIND_CARD_CLASS[assignment.kind] ?? KIND_CARD_CLASS.other}`}
              key={assignment.id}
              nativeID={`aggregated-week-day-${date}-assignment-${assignment.id}`}
              testID={`aggregated-week-day-${date}-assignment-${assignment.id}`}
            >
              <View className="flex-row items-center gap-1" nativeID={`aggregated-week-day-${date}-assignment-${assignment.id}-time-row`} testID={`aggregated-week-day-${date}-assignment-${assignment.id}-time-row`}>
                <View
                  className="h-1.5 w-1.5 rounded-full"
                  nativeID={`aggregated-week-day-${date}-assignment-${assignment.id}-dot`}
                  style={{ backgroundColor: KIND_DOT_COLORS[assignment.kind] ?? colors.onSurfaceVariant }}
                  testID={`aggregated-week-day-${date}-assignment-${assignment.id}-dot`}
                />
                <Text className="text-[9px] font-semibold text-slate-600 dark:text-slate-300" nativeID={`aggregated-week-day-${date}-assignment-${assignment.id}-time`} testID={`aggregated-week-day-${date}-assignment-${assignment.id}-time`}>
                  {assignmentTime(assignment)}
                </Text>
                {assignment.isPresencial ? (
                  <MaterialCommunityIcons color={colors.onSurfaceVariant} name="map-marker-outline" size={9} />
                ) : null}
              </View>
              <Text className={`text-[10px] font-semibold text-slate-800 dark:text-slate-100 ${assignment.kind === 'cancelled' ? 'line-through' : ''}`} nativeID={`aggregated-week-day-${date}-assignment-${assignment.id}-title`} numberOfLines={isNarrow ? 2 : 1} testID={`aggregated-week-day-${date}-assignment-${assignment.id}-title`}>
                {assignmentTitle(assignment)}
              </Text>
              {isNarrow ? (
                <Text className="text-[9px] text-slate-500 dark:text-slate-400" nativeID={`aggregated-week-day-${date}-assignment-${assignment.id}-scope`} numberOfLines={1} testID={`aggregated-week-day-${date}-assignment-${assignment.id}-scope`}>
                  {assignment.teamName} · {assignment.groupName}
                </Text>
              ) : null}
            </View>
          ))}
          {hidden > 0 ? (
            <Text className="text-[9px] font-semibold text-slate-500 dark:text-slate-400" nativeID={`aggregated-week-day-${date}-overflow`} testID={`aggregated-week-day-${date}-overflow`}>
              +{hidden} más
            </Text>
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

export function AggregatedWeekView({ daysByDate, loading, onDayPress, weekStart }) {
  const isNarrowWeb = useIsNarrowWeb();
  const isNarrow = !isWeb || isNarrowWeb;
  const today = computeTodayIso();
  const days = weekDays(weekStart, daysByDate);

  if (loading) {
    return (
      <View className="rounded-2xl border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-surface" nativeID="aggregated-week-view-loading" testID="aggregated-week-view-loading">
        <SkeletonPulse className={isNarrow ? 'gap-2' : 'flex-row gap-2'} nativeID="aggregated-week-view-loading-pulse" testID="aggregated-week-view-loading-pulse">
          {days.map((day) => (
            <SkeletonBlock
              className={isNarrow ? 'w-full' : 'flex-1'}
              height={isNarrow ? 52 : 180}
              key={day.date}
              nativeID={`aggregated-week-view-loading-${day.date}`}
              testID={`aggregated-week-view-loading-${day.date}`}
              width={isNarrow ? '100%' : undefined}
            />
          ))}
        </SkeletonPulse>
      </View>
    );
  }

  return (
    <View
      className={`rounded-2xl border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-surface ${isNarrow ? 'gap-2' : 'flex-row gap-2'}`}
      nativeID="aggregated-week-view"
      testID="aggregated-week-view"
    >
      {days.map((day) => (
        <WeekDayCard
          assignments={day.assignments}
          date={day.date}
          isNarrow={isNarrow}
          isToday={day.date === today}
          key={day.date}
          onPress={() => onDayPress(day.date)}
        />
      ))}
    </View>
  );
}
