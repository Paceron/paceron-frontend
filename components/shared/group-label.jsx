import { Text, View } from 'react-native';
import { useThemeMode } from '../../providers/theme-provider.jsx';
import { GROUP_COLORS } from '../../utils/group-color.js';

// El grupo, siempre con su color y su nombre juntos.
export function GroupLabel({ name, colorIndex, idPrefix, textClassName = 'text-[13px] text-on-light dark:text-slate-200' }) {
  const { colorScheme } = useThemeMode();
  const color = GROUP_COLORS[colorIndex]?.[colorScheme === 'dark' ? 'dark' : 'light'];
  return (
    <View className="min-w-0 max-w-full shrink flex-row items-center gap-1.5" nativeID={idPrefix} testID={idPrefix}>
      {color ? <View nativeID={`${idPrefix}-dot`} style={{ backgroundColor: color, borderRadius: 3, height: 9, width: 9 }} testID={`${idPrefix}-dot`} /> : null}
      <Text className={`min-w-0 shrink ${textClassName}`} nativeID={`${idPrefix}-name`} numberOfLines={1} testID={`${idPrefix}-name`}>{name}</Text>
    </View>
  );
}
