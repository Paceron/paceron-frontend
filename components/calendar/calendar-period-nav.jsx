import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { IconButton } from '../shared/icon-button.jsx';

export function CalendarPeriodNav({ idPrefix, label, onNext, onPrev, onToday }) {
  const colors = useThemeColors();

  return (
    <View className="mb-2 flex-row flex-wrap items-center justify-between gap-2" nativeID={`${idPrefix}-period-nav`} testID={`${idPrefix}-period-nav`}>
      <View className="min-w-0 flex-row items-center gap-1.5" nativeID={`${idPrefix}-period-nav-label-group`} testID={`${idPrefix}-period-nav-label-group`}>
        <IconButton icon="chevron-left" idPrefix={`${idPrefix}-period-prev`} label="Período anterior" onPress={onPrev} size={30} variant="ghost" />
        <Text className="text-sm font-semibold text-on-light dark:text-white" nativeID={`${idPrefix}-period-label`} testID={`${idPrefix}-period-label`}>
          {label}
        </Text>
        <IconButton icon="chevron-right" idPrefix={`${idPrefix}-period-next`} label="Período siguiente" onPress={onNext} size={30} variant="ghost" />
      </View>
      <Pressable
        accessibilityLabel="Ir a hoy"
        accessibilityRole="button"
        className="h-8 flex-row items-center gap-1 rounded-xl bg-surface-light-2 px-3 active:opacity-70 dark:bg-slate-800"
        nativeID={`${idPrefix}-period-today`}
        onPress={onToday}
        testID={`${idPrefix}-period-today`}
      >
        <MaterialCommunityIcons color={colors.onSurfaceVariant} name="calendar-today" size={14} />
        <Text className="text-xs font-semibold text-on-light dark:text-slate-200" nativeID={`${idPrefix}-period-today-label`} testID={`${idPrefix}-period-today-label`}>
          Hoy
        </Text>
      </Pressable>
    </View>
  );
}
