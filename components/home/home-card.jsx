import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';

// Tarjeta de Inicio: título, y a la derecha a dónde seguir o un control.
export function HomeCard({ idPrefix, title, actionLabel, onAction, headerRight = null, className = '', children }) {
  const colors = useThemeColors();
  return (
    <View className={`rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-800 dark:bg-surface ${className}`} nativeID={idPrefix} testID={idPrefix}>
      <View className="mb-2.5 min-h-[32px] flex-row items-center justify-between gap-3" nativeID={`${idPrefix}-header`} testID={`${idPrefix}-header`}>
        <Text accessibilityRole="header" className="shrink text-base font-bold text-on-light dark:text-white" nativeID={`${idPrefix}-title`} testID={`${idPrefix}-title`}>{title}</Text>
        {onAction ? (
          <Pressable accessibilityRole="link" className="min-h-[32px] flex-row items-center gap-0.5 rounded-lg px-1.5 hover:bg-surface-light-2 active:bg-surface-light-3 dark:hover:bg-surface-2 dark:active:bg-surface-3" hitSlop={6} nativeID={`${idPrefix}-action`} onPress={onAction} testID={`${idPrefix}-action`}>
            <Text className="text-[13px] font-bold text-accent-deep dark:text-primary" nativeID={`${idPrefix}-action-label`} testID={`${idPrefix}-action-label`}>{actionLabel}</Text>
            <MaterialCommunityIcons color={colors.accent} name="chevron-right" size={17} />
          </Pressable>
        ) : headerRight}
      </View>
      {children}
    </View>
  );
}
