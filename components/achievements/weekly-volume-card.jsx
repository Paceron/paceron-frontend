import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useThemeColors } from '../../theme/colors.js';
import { VOLUME_METRICS, dayMonth, weeklyVolume } from '../../utils/runner-progress.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { SectionCard } from '../forms/section-card.jsx';
import { SegmentedControl } from '../shared/segmented-control.jsx';

const ID = 'weekly-volume';
const HEIGHT = 130;

function Bar({ id, share, active, index }) {
  const colors = useThemeColors();
  const reducedMotion = useReducedMotion();
  const grow = useSharedValue(reducedMotion ? share : 0);
  useEffect(() => {
    grow.value = reducedMotion ? share : withDelay(index * 25, withTiming(share, { duration: 420, easing: Easing.out(Easing.cubic) }));
  }, [grow, index, reducedMotion, share]);
  const style = useAnimatedStyle(() => ({ height: Math.max(share > 0 ? 6 : 3, grow.value * HEIGHT) }));
  return <Animated.View nativeID={id} style={[{ backgroundColor: share > 0 ? colors.accent : colors.outlineVariant, borderRadius: 6, opacity: active || share === 0 ? 1 : 0.55, width: '100%' }, style]} testID={id} />;
}

// Cuánto entrenó cada una de las últimas doce semanas. Arranca marcando la última con
// datos; tocar o pasar por otra la lee arriba.
export function WeeklyVolumeCard({ weeks }) {
  const [metric, setMetric] = useState('distance');
  const wide = useContentIsWide();
  const [picked, setPicked] = useState(null);
  const bars = weeklyVolume(weeks, metric);
  const lastWithData = bars.reduce((last, bar, index) => (bar.value > 0 ? index : last), bars.length - 1);
  const active = picked ?? lastWithData;
  const bar = bars[active];
  const picker = <SegmentedControl idPrefix={`${ID}-metric`} onChange={setMetric} options={Object.entries(VOLUME_METRICS).map(([id, { label }]) => ({ id, label }))} value={metric} />;
  return (
    <SectionCard action={wide ? picker : null} scope={ID} title="Por semana">
      {wide ? null : <View className="mb-3" nativeID={`${ID}-picker`} testID={`${ID}-picker`}>{picker}</View>}
      <Text className="text-2xl font-extrabold text-on-light dark:text-white" nativeID={`${ID}-value`} style={{ fontVariant: ['tabular-nums'] }} testID={`${ID}-value`}>{bar?.text}</Text>
      <Text className="mb-3 text-[13px] text-muted-light dark:text-slate-400" nativeID={`${ID}-when`} testID={`${ID}-when`}>{active === bars.length - 1 ? 'Esta semana' : `Semana del ${dayMonth(bar.week)}`}</Text>
      <View className="flex-row items-end gap-1.5" nativeID={`${ID}-bars`} style={{ height: HEIGHT }} testID={`${ID}-bars`}>
        {bars.map((item, index) => (
          <Pressable accessibilityLabel={`Semana del ${dayMonth(item.week)}: ${item.text}`} accessibilityRole="button" className="h-full min-w-0 flex-1 justify-end" key={item.week} nativeID={`${ID}-bar-${item.week}`} onHoverIn={() => setPicked(index)} onHoverOut={() => setPicked(null)} onPress={() => setPicked(index)} testID={`${ID}-bar-${item.week}`}>
            <Bar active={index === active} id={`${ID}-bar-${item.week}-fill`} index={index} share={item.share} />
          </Pressable>
        ))}
      </View>
      <View className="mt-1.5 flex-row justify-between" nativeID={`${ID}-axis`} testID={`${ID}-axis`}>
        <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${ID}-axis-from`} testID={`${ID}-axis-from`}>{dayMonth(bars[0].week)}</Text>
        <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${ID}-axis-to`} testID={`${ID}-axis-to`}>Esta semana</Text>
      </View>
    </SectionCard>
  );
}
