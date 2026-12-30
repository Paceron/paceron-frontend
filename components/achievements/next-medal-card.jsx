import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { withUnit } from '../../utils/achievement-tracks.js';
import { Medal } from './medal.jsx';

// La medalla que está más cerca, con lo que falta para ganarla.
export function NextMedalCard({ track, onPress, id = 'next-medal' }) {
  const colors = useThemeColors();
  const { next } = track;
  return (
    <Pressable accessibilityHint="Abre tus medallas" accessibilityRole="button" className="mb-5 flex-row items-center gap-4 rounded-2xl border border-line-light bg-surface-light p-4 hover:bg-surface-light-2 active:bg-surface-light-3 dark:border-slate-800 dark:bg-surface dark:hover:bg-surface-2 dark:active:bg-surface-3" nativeID={id} onPress={onPress} testID={id}>
      <Medal icon={next.iconName} id={`${id}-medal`} locked percent={track.percent} size={60} />
      <View className="min-w-0 flex-1" nativeID={`${id}-text`} testID={`${id}-text`}>
        <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-label`} testID={`${id}-label`}>Tu próxima medalla</Text>
        <Text className="text-base font-bold text-on-light dark:text-white" nativeID={`${id}-name`} testID={`${id}-name`}>{next.name}</Text>
        <Text className="mt-0.5 text-[13px] text-on-light dark:text-slate-300" nativeID={`${id}-missing`} testID={`${id}-missing`}>{track.missing ? `Te ${track.missing}` : `La meta es ${withUnit(next.threshold, next.unit)}`}</Text>
      </View>
      <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-right" size={22} />
    </Pressable>
  );
}
