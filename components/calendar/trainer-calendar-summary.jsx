import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { StatTile } from '../shared/stat-tile.jsx';

function SummaryAction({ icon, idPrefix, label, onPress }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      className="h-8 flex-row items-center gap-1.5 rounded-xl bg-surface-light-2 px-3 active:opacity-70 dark:bg-slate-800"
      nativeID={idPrefix}
      onPress={onPress}
      testID={idPrefix}
    >
      <MaterialCommunityIcons color={colors.onSurfaceVariant} name={icon} size={14} />
      <Text className="text-xs font-semibold text-on-light dark:text-slate-200" nativeID={`${idPrefix}-label`} testID={`${idPrefix}-label`}>
        {label}
      </Text>
    </Pressable>
  );
}

export function TrainerCalendarSummary({ idPrefix = 'trainer-calendar-summary', onOpenAttendance, onOpenHistory, onOpenSessions, summary }) {
  const colors = useThemeColors();

  return (
    <View className="mt-6 rounded-2xl border border-line-light bg-surface-light p-3 dark:border-slate-700 dark:bg-surface" nativeID={idPrefix} testID={idPrefix}>
      <View className="mb-3 flex-row flex-wrap items-center justify-between gap-2" nativeID={`${idPrefix}-header`} testID={`${idPrefix}-header`}>
        <View className="flex-row items-center gap-1.5" nativeID={`${idPrefix}-title-group`} testID={`${idPrefix}-title-group`}>
          <MaterialCommunityIcons color={colors.accent} name="chart-box-outline" size={16} />
          <Text className="text-sm font-semibold text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-title`} testID={`${idPrefix}-title`}>
            Resumen
          </Text>
        </View>
        <View className="flex-row flex-wrap gap-1.5" nativeID={`${idPrefix}-actions`} testID={`${idPrefix}-actions`}>
          <SummaryAction icon="history" idPrefix={`${idPrefix}-history`} label="Historial" onPress={onOpenHistory} />
          <SummaryAction icon="clipboard-check-outline" idPrefix={`${idPrefix}-attendance`} label="Asistencia" onPress={onOpenAttendance} />
          <SummaryAction icon="clipboard-list-outline" idPrefix={`${idPrefix}-sessions`} label="Sesiones" onPress={onOpenSessions} />
        </View>
      </View>

      <View className="flex-row flex-wrap gap-2" nativeID={`${idPrefix}-tiles`} testID={`${idPrefix}-tiles`}>
        <View className="min-w-[132px] flex-1" nativeID={`${idPrefix}-tile-today`} testID={`${idPrefix}-tile-today`}>
          <StatTile icon="calendar-today" idPrefix={`${idPrefix}-today`} label="Hoy" layout="horizontal" surface="bg-surface-light-2 dark:bg-slate-900" value={summary.todayCount} />
        </View>
        <View className="min-w-[132px] flex-1" nativeID={`${idPrefix}-tile-week`} testID={`${idPrefix}-tile-week`}>
          <StatTile icon="calendar-week-outline" idPrefix={`${idPrefix}-week`} label="Próximos 7 días" layout="horizontal" surface="bg-surface-light-2 dark:bg-slate-900" value={summary.nextSevenDaysCount} />
        </View>
        <View className="min-w-[132px] flex-1" nativeID={`${idPrefix}-tile-teams`} testID={`${idPrefix}-tile-teams`}>
          <StatTile icon="account-group-outline" idPrefix={`${idPrefix}-teams`} label="Equipos con agenda" layout="horizontal" surface="bg-surface-light-2 dark:bg-slate-900" value={summary.activeTeamCount} />
        </View>
        <View className="min-w-[132px] flex-1" nativeID={`${idPrefix}-tile-conflicts`} testID={`${idPrefix}-tile-conflicts`}>
          <StatTile hint="Del período visible" icon="alert-outline" idPrefix={`${idPrefix}-conflicts`} label="Conflictos" layout="horizontal" surface="bg-surface-light-2 dark:bg-slate-900" value={summary.conflictCount} />
        </View>
      </View>
    </View>
  );
}
