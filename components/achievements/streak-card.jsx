import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { DAY_NAMES_SHORT } from '../../config/calendar-names.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { useThemeMode } from '../../providers/theme-provider.jsx';
import { formatDisplayDate } from '../../utils/format-date-display.js';
import { streakWeeks } from '../../utils/runner-progress.js';
import { streakDayVisual } from '../../utils/streak-day-status.js';

const ID = 'streak-card';
const TABULAR = { fontVariant: ['tabular-nums'] };
const days = (count) => `${count} ${count === 1 ? 'día' : 'días'}`;

function Flame({ lit }) {
  const reducedMotion = useReducedMotion();
  const beat = useSharedValue(0);
  useEffect(() => {
    beat.value = lit && !reducedMotion ? withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }), -1, true) : 0;
  }, [beat, lit, reducedMotion]);
  const glow = useAnimatedStyle(() => ({ opacity: 0.25 + beat.value * 0.35, transform: [{ scale: 0.92 + beat.value * 0.14 }] }));
  const flame = useAnimatedStyle(() => ({ transform: [{ scale: 1 + beat.value * 0.05 }, { rotate: `${(beat.value - 0.5) * 3}deg` }] }));
  return (
    <View className="h-24 w-24 items-center justify-center" nativeID={`${ID}-flame`} testID={`${ID}-flame`}>
      {lit ? <Animated.View nativeID={`${ID}-flame-glow`} style={[{ backgroundColor: '#8cc63e', borderRadius: 48, height: 96, position: 'absolute', width: 96 }, glow]} testID={`${ID}-flame-glow`} /> : null}
      <View className="absolute h-[76px] w-[76px] rounded-full bg-hero-2" nativeID={`${ID}-flame-disc`} testID={`${ID}-flame-disc`} />
      <Animated.View nativeID={`${ID}-flame-icon`} style={flame} testID={`${ID}-flame-icon`}>
        <MaterialCommunityIcons color={lit ? '#fcd34d' : '#cfe3d6'} name={lit ? 'fire' : 'fire-off'} size={48} />
      </Animated.View>
    </View>
  );
}

// La racha arriba, en el verde, y abajo los últimos tres meses día por día. Tocar un
// día abre el calendario en esa fecha.
export function StreakCard({ streaks }) {
  const router = useRouter();
  const wide = useContentIsWide();
  const dark = useThemeMode().colorScheme === 'dark';
  const { current, best } = streaks.flexible;
  const lit = current > 0;
  const weeks = streakWeeks(streaks.days, 'flexibleStatus');
  const trained = streaks.days.filter((day) => day.flexibleStatus === 'completed').length;
  const planned = streaks.days.filter((day) => ['completed', 'failed'].includes(day.flexibleStatus)).length;
  const message = lit
    ? current >= best ? 'Es tu mejor racha hasta ahora.' : `Tu récord es de ${days(best)}: te ${best - current + 1 === 1 ? 'falta 1' : `faltan ${best - current + 1}`} para superarlo.`
    : best ? `Tu próximo entrenamiento arranca una nueva. Tu récord es de ${days(best)}.` : 'Tu primer entrenamiento la enciende.';

  return (
    <View className={`overflow-hidden rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface ${wide ? 'flex-row' : ''}`} nativeID={ID} testID={ID}>
      <View className="flex-row items-center gap-4 bg-hero p-5" nativeID={`${ID}-hero`} style={wide ? { flex: 5 } : undefined} testID={`${ID}-hero`}>
        <Flame lit={lit} />
        <View className="min-w-0 flex-1" nativeID={`${ID}-hero-text`} testID={`${ID}-hero-text`}>
          <Text className="text-sm text-on-hero" nativeID={`${ID}-label`} testID={`${ID}-label`}>{lit ? 'Racha' : 'Sin racha activa'}</Text>
          <Text className="text-[40px] font-extrabold leading-[48px] text-on-hero" nativeID={`${ID}-value`} style={[TABULAR, { letterSpacing: -1 }]} testID={`${ID}-value`}>{days(current)}</Text>
          <Text className="mt-1 text-[13px] leading-[18px] text-muted-hero" nativeID={`${ID}-message`} testID={`${ID}-message`}>{message}</Text>
          <Text className="mt-2 text-[13px] leading-[18px] text-on-hero" nativeID={`${ID}-strict`} testID={`${ID}-strict`}>Sin saltear ninguna serie: {days(streaks.strict.current)}, récord {days(streaks.strict.best)}.</Text>
        </View>
      </View>

      <View className="justify-center gap-3 p-5" nativeID={`${ID}-calendar`} style={wide ? { flex: 6 } : undefined} testID={`${ID}-calendar`}>
        <View className="flex-row items-baseline justify-between gap-3" nativeID={`${ID}-calendar-head`} testID={`${ID}-calendar-head`}>
          <Text className="text-[15px] font-bold text-on-light dark:text-white" nativeID={`${ID}-calendar-title`} testID={`${ID}-calendar-title`}>Últimos tres meses</Text>
          <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={`${ID}-calendar-count`} testID={`${ID}-calendar-count`}>{planned ? `${trained} de ${days(planned)} con plan` : 'Sin entrenamientos asignados'}</Text>
        </View>
        <View className="flex-row gap-1" nativeID={`${ID}-grid`} testID={`${ID}-grid`}>
          <View className="mr-1 gap-1" nativeID={`${ID}-weekdays`} testID={`${ID}-weekdays`}>
            {[1, 2, 3, 4, 5, 6, 0].map((day, row) => (
              <View className="h-[18px] justify-center" key={day} nativeID={`${ID}-weekday-${day}`} testID={`${ID}-weekday-${day}`}>
                {row % 2 ? null : <Text className="text-[11px] leading-[14px] text-muted-light dark:text-slate-400" nativeID={`${ID}-weekday-${day}-label`} testID={`${ID}-weekday-${day}-label`}>{DAY_NAMES_SHORT[day]}</Text>}
              </View>
            ))}
          </View>
          {weeks.map((week, column) => (
            <View className="min-w-0 flex-1 gap-1" key={column} nativeID={`${ID}-week-${column}`} testID={`${ID}-week-${column}`}>
              {week.map((cell, row) => {
                const id = `${ID}-day-${cell?.date ?? `${column}-${row}`}`;
                if (!cell) return <View className="h-[18px]" key={id} nativeID={id} testID={id} />;
                const visual = streakDayVisual(cell.status, dark);
                return <Pressable accessibilityLabel={`${formatDisplayDate(cell.date)}: ${visual.label}`} accessibilityRole="button" className="h-[18px] rounded hover:opacity-60 active:opacity-50" key={id} nativeID={id} onPress={() => router.push(`/calendar?date=${cell.date}`)} style={{ backgroundColor: visual.color }} testID={id} />;
              })}
            </View>
          ))}
        </View>
        <View className="flex-row flex-wrap gap-x-4 gap-y-1" nativeID={`${ID}-legend`} testID={`${ID}-legend`}>
          {['completed', 'failed', 'skipped'].map((status) => {
            const visual = streakDayVisual(status, dark);
            return (
              <View className="flex-row items-center gap-1.5" key={status} nativeID={`${ID}-legend-${status}`} testID={`${ID}-legend-${status}`}>
                <View className="h-3 w-3 rounded-[3px]" nativeID={`${ID}-legend-${status}-dot`} style={{ backgroundColor: visual.color }} testID={`${ID}-legend-${status}-dot`} />
                <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${ID}-legend-${status}-label`} testID={`${ID}-legend-${status}-label`}>{visual.label}</Text>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}
