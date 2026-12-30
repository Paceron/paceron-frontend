import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';

const VIEW_OPTIONS = [
  { id: 'month', icon: 'calendar-month-outline', label: 'Mes' },
  { id: 'week', icon: 'calendar-week-outline', label: 'Semana' },
  { id: 'day', icon: 'calendar-today', label: 'Día' },
];

export function CalendarViewToggle({ onChange, value, idPrefix = 'calendar-view-toggle' }) {
  const colors = useThemeColors();

  return (
    <View
      accessibilityRole="tablist"
      className="flex-row self-start rounded-full bg-surface-light-2 p-0.5 dark:bg-slate-800"
      nativeID={idPrefix}
      role="tablist"
      testID={idPrefix}
    >
      {VIEW_OPTIONS.map((option) => {
        const isActive = value === option.id;
        return (
          <Pressable
            accessibilityLabel={`Vista ${option.label}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            aria-selected={isActive}
            className={`h-8 flex-row items-center gap-1 rounded-xl px-2.5 active:opacity-70 ${isActive ? 'bg-surface-light dark:bg-slate-700' : ''}`}
            key={option.id}
            nativeID={`${idPrefix}-${option.id}`}
            onPress={() => onChange(option.id)}
            role="tab"
            testID={`${idPrefix}-${option.id}`}
          >
            <MaterialCommunityIcons
              color={isActive ? '#3c6b12' : colors.onSurfaceVariant}
              name={option.icon}
              size={14}
            />
            <Text
              className={`text-xs font-semibold ${isActive ? 'text-accent-deep dark:text-primary' : 'text-muted-light dark:text-slate-300'}`}
              nativeID={`${idPrefix}-${option.id}-label`}
              testID={`${idPrefix}-${option.id}-label`}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
