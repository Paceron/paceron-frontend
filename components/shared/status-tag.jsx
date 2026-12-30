import { Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';

// Estado de algo. Lo normal (`ok`) va con punto y texto, sin fondo: así, en una
// lista larga, lo que se ve primero es la excepción (DESIGN.md, "Lo Normal Calla").
const TONE = {
  warn: { box: 'bg-amber-100 dark:bg-amber-500/15', text: 'text-amber-800 dark:text-amber-400', icon: 'warn' },
  danger: { box: 'bg-rose-100 dark:bg-rose-500/15', text: 'text-rose-800 dark:text-rose-300', icon: 'error' },
  neutral: { box: 'bg-surface-light-3 dark:bg-surface-3', text: 'text-on-light dark:text-slate-200', icon: 'onSurfaceVariant' },
  accent: { box: 'bg-primary-tint dark:bg-primary/15', text: 'text-on-primary-tint dark:text-primary', icon: 'accent' },
};

export function StatusTag({ label, tone = 'ok', icon, idPrefix }) {
  const colors = useThemeColors();
  if (tone === 'ok') {
    return (
      <View className="flex-row items-center gap-1.5" nativeID={idPrefix} testID={idPrefix}>
        <View className="h-[7px] w-[7px] rounded-full bg-emerald-600 dark:bg-emerald-400" nativeID={`${idPrefix}-dot`} testID={`${idPrefix}-dot`} />
        <Text className="text-[13px] text-on-light dark:text-slate-300" nativeID={`${idPrefix}-label`} numberOfLines={1} testID={`${idPrefix}-label`}>{label}</Text>
      </View>
    );
  }
  const style = TONE[tone] ?? TONE.neutral;
  return (
    <View className={`flex-row items-center gap-1 rounded-full px-2.5 py-1 ${style.box}`} nativeID={idPrefix} testID={idPrefix}>
      {icon ? <MaterialCommunityIcons color={colors[style.icon]} name={icon} size={13} /> : null}
      <Text className={`text-xs font-bold ${style.text}`} nativeID={`${idPrefix}-label`} numberOfLines={1} testID={`${idPrefix}-label`}>{label}</Text>
    </View>
  );
}
