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
  // En ancho hay 7 columnas con más aire (min-h y padding), así que entran 4
  // asignaciones sin recortar a 2 y sin que "+N más" aparezca por cualquier
  // día cargado. En angosto la columna es una fila de ancho completo.
  const visible = assignments.slice(0, isNarrow ? 3 : 4);
  const hidden = assignments.length - visible.length;

  return (
    <Pressable
      accessibilityLabel={`${formatWeekdayLabel(date)}, ${formatShortDate(date)}: ${assignments.length} ${assignments.length === 1 ? 'asignación' : 'asignaciones'}`}
      accessibilityRole="button"
      className={`min-w-0 rounded-xl border active:opacity-80 ${isNarrow ? 'w-full p-2.5' : 'min-h-[200px] flex-1 p-3'} ${isToday ? 'border-accent-deep dark:border-primary bg-primary-tint-subtle dark:border-primary dark:bg-primary/10' : 'border-line-light bg-surface-light dark:border-slate-700 dark:bg-surface'}`}
      nativeID={`aggregated-week-day-${date}`}
      onPress={onPress}
      testID={`aggregated-week-day-${date}`}
    >
      <View className="flex-row items-center justify-between gap-1.5" nativeID={`aggregated-week-day-${date}-header`} testID={`aggregated-week-day-${date}-header`}>
        <Text className={`text-[11px] font-semibold ${isToday ? 'text-accent-deep dark:text-primary' : 'text-muted-light dark:text-slate-400'}`} nativeID={`aggregated-week-day-${date}-weekday`} testID={`aggregated-week-day-${date}-weekday`}>
          {formatWeekdayLabel(date, { short: true })}
        </Text>
        <Text className={`text-base font-bold ${isToday ? 'text-accent-deep dark:text-primary' : 'text-on-light dark:text-slate-100'}`} nativeID={`aggregated-week-day-${date}-number`} testID={`aggregated-week-day-${date}-number`}>
          {Number(date.slice(8, 10))}
        </Text>
      </View>

      {assignments.length === 0 ? (
        <Text className="mt-2 text-[11px] text-muted-light dark:text-slate-500" nativeID={`aggregated-week-day-${date}-empty`} testID={`aggregated-week-day-${date}-empty`}>
          Libre
        </Text>
      ) : (
        <View className="mt-2 gap-1.5" nativeID={`aggregated-week-day-${date}-assignments`} testID={`aggregated-week-day-${date}-assignments`}>
          {visible.map((assignment) => (
            <View
              className={`rounded-md border px-1.5 py-1 ${KIND_CARD_CLASS[assignment.kind] ?? KIND_CARD_CLASS.other}`}
              key={assignment.id}
              nativeID={`aggregated-week-day-${date}-assignment-${assignment.id}`}
              testID={`aggregated-week-day-${date}-assignment-${assignment.id}`}
            >
              <View className="flex-row items-center gap-1.5" nativeID={`aggregated-week-day-${date}-assignment-${assignment.id}-time-row`} testID={`aggregated-week-day-${date}-assignment-${assignment.id}-time-row`}>
                <View
                  className="h-2 w-2 rounded-full"
                  nativeID={`aggregated-week-day-${date}-assignment-${assignment.id}-dot`}
                  style={{ backgroundColor: KIND_DOT_COLORS[assignment.kind] ?? colors.onSurfaceVariant }}
                  testID={`aggregated-week-day-${date}-assignment-${assignment.id}-dot`}
                />
                <Text className="text-[11px] font-semibold text-muted-light dark:text-slate-300" nativeID={`aggregated-week-day-${date}-assignment-${assignment.id}-time`} testID={`aggregated-week-day-${date}-assignment-${assignment.id}-time`}>
                  {assignmentTime(assignment)}
                </Text>
                {assignment.isPresencial ? (
                  <MaterialCommunityIcons color={colors.onSurfaceVariant} name="map-marker-outline" size={12} />
                ) : null}
              </View>
              <Text className={`text-xs font-semibold text-on-light dark:text-slate-100 ${assignment.kind === 'cancelled' ? 'line-through' : ''}`} nativeID={`aggregated-week-day-${date}-assignment-${assignment.id}-title`} numberOfLines={2} testID={`aggregated-week-day-${date}-assignment-${assignment.id}-title`}>
                {assignmentTitle(assignment)}
              </Text>
              {isNarrow ? (
                <Text className="text-[11px] text-muted-light dark:text-slate-400" nativeID={`aggregated-week-day-${date}-assignment-${assignment.id}-scope`} numberOfLines={1} testID={`aggregated-week-day-${date}-assignment-${assignment.id}-scope`}>
                  {assignment.teamName} · {assignment.groupName}
                </Text>
              ) : null}
            </View>
          ))}
          {hidden > 0 ? (
            <Text className="text-[11px] font-semibold text-muted-light dark:text-slate-400" nativeID={`aggregated-week-day-${date}-overflow`} testID={`aggregated-week-day-${date}-overflow`}>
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
      <View className={`rounded-2xl border border-line-light bg-surface-light dark:border-slate-700 dark:bg-surface ${isNarrow ? 'p-2' : 'p-3'}`} nativeID="aggregated-week-view-loading" testID="aggregated-week-view-loading">
        <SkeletonPulse className={isNarrow ? 'gap-2' : 'flex-row gap-3'} nativeID="aggregated-week-view-loading-pulse" testID="aggregated-week-view-loading-pulse">
          {days.map((day) => (
            <SkeletonBlock
              className={isNarrow ? 'w-full' : 'flex-1'}
              height={isNarrow ? 56 : 200}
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
      className={`rounded-2xl border border-line-light bg-surface-light dark:border-slate-700 dark:bg-surface ${isNarrow ? 'gap-2 p-2' : 'flex-row gap-3 p-3'}`}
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
