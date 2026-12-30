import { Pressable, View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withTiming, Easing, useReducedMotion } from 'react-native-reanimated';
import { useEffect } from 'react';
import { useStreaks } from '../../hooks/use-streaks.js';
import { useThemeMode } from '../../providers/theme-provider.jsx';
import { streakDayVisual } from '../../utils/streak-day-status.js';
import { useAchievementsTabStore } from '../../store/achievements-tab-store.js';
import { useThemeColors } from '../../theme/colors.js';
import { isWeb } from '../../utils/platform.js';
import { HomeReveal } from './home-reveal.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { SkeletonBlock, SkeletonPulse } from '../shared/skeleton.jsx';

// Ícono de racha con pulso sutil -- solo mobile (ver CLAUDE.md "Theming" y
// la spec: en web no aporta y evita trabajo de animación donde no hace
// falta). Mismo mecanismo de useSharedValue/withRepeat que
// components/shared/skeleton.jsx.
function useFirePulse() {
  const scale = useSharedValue(1);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (isWeb || reducedMotion) {
      scale.value = 1;
      return;
    }
    scale.value = withRepeat(withTiming(1.12, { duration: 900, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, [reducedMotion, scale]);

  return useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
}

// `daysCount` (Home, 2026-11-09): 7 cuando se empareja con el logro
// destacado (fila 50/50, menos ancho por card), 14 cuando Rachas queda
// sola y usa el ancho completo (ver authenticated-home-screen.jsx, que
// decide cuál de los dos casos aplica ANTES de montar esta card, con
// `pickAchievementHighlight`). `paired` agrega `flex-1` para igualar la
// altura visible con AchievementHighlightCard -- mismo criterio de
// seguridad que esa card (ver su comentario): solo se aplica cuando hay un
// hermano en la misma fila que fija la altura del slot.
export function StreakBanner({ daysCount = 7, paired = false }) {
  const router = useRouter();
  const colors = useThemeColors();
  const { colorScheme } = useThemeMode();
  const { streaks, loading, error, refetch } = useStreaks();
  const pulseStyle = useFirePulse();
  const setActiveTab = useAchievementsTabStore((s) => s.setActiveTab);

  // Tocar la card va directo a la pestaña Rachas del hub -- pedido
  // 2026-10-15, mismo criterio que el logro destacado (abajo).
  const goToStreaksTab = () => {
    setActiveTab('streaks');
    router.push('/achievements');
  };

  if (loading) {
    return (
      <View className={`min-h-[96px] justify-center rounded-2xl border border-line-light bg-surface-light px-4 dark:border-slate-800 dark:bg-surface ${paired ? 'flex-1' : ''}`} nativeID="streak-banner-loading" testID="streak-banner-loading">
        <SkeletonPulse idPrefix="streak-banner-loading-skeleton" nativeID="streak-banner-loading-skeleton" testID="streak-banner-loading-skeleton">
          <View className="gap-2" nativeID="streak-banner-loading-body" testID="streak-banner-loading-body">
            <SkeletonBlock height={10} nativeID="streak-banner-loading-kicker" testID="streak-banner-loading-kicker" width="40%" />
            <SkeletonBlock height={28} nativeID="streak-banner-loading-value" testID="streak-banner-loading-value" width="60%" />
            <SkeletonBlock height={14} nativeID="streak-banner-loading-days" testID="streak-banner-loading-days" width="80%" />
          </View>
        </SkeletonPulse>
      </View>
    );
  }

  if (error || !streaks) {
    return (
      <HomeReveal delay={60} fill={paired} idPrefix="streak-banner-reveal">
        <View className={`mb-3 ${paired ? 'flex-1' : ''}`} nativeID="streak-banner-error" testID="streak-banner-error">
          <ErrorState
            idPrefix="streak-banner-error-state"
            message="No pudimos cargar tu racha."
            onRetry={refetch}
          />
        </View>
      </HomeReveal>
    );
  }

  const lastDays = streaks.days.slice(-daysCount);

  return (
    <HomeReveal delay={60} fill={paired} idPrefix="streak-banner-reveal">
      <Pressable className={`rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-800 transition-colors duration-150 hover:bg-surface-light-3 active:bg-surface-light-3 dark:bg-surface dark:hover:bg-surface-2 dark:active:bg-surface-3 ${paired ? 'flex-1' : ''}`} nativeID="streak-banner-root" onPress={goToStreaksTab} testID="streak-banner-root">
      {/* Kicker con el nombre de la racha -- antes la card solo mostraba
          "X días" sin aclarar cuál de las dos rachas es (estricta/flexible,
          ver streaks-tab.jsx), mismo patrón de kicker que el resto de las
          cards del Home (recent-trainings-card.jsx, next-training-banner.jsx).
          Principal pasó de `strict` a `flexible` (pedido real 2026-11-10):
          "días consecutivos entrenando" importa más como primer vistazo que
          la racha que corta si un día programado se saltea -- esa sigue
          disponible en la pestaña Rachas (streaks-tab.jsx, con las dos
          tarjetas). El label es el mismo que usa esa pestaña para `flexible`
          ("Días entrenando"), no uno inventado nuevo. Los puntos del día
          abajo pasan a `flexibleStatus` para no mezclar: mostrar el número
          de una racha y los puntos de la otra confundía más que ayudaba. */}
      <Text className="mb-2.5 text-base font-bold text-on-light dark:text-white" nativeID="streak-banner-kicker" testID="streak-banner-kicker">
        Estado de racha
      </Text>
      <View className="flex-row items-center gap-2" nativeID="streak-banner-current-row" testID="streak-banner-current-row">
        <Animated.View nativeID="streak-banner-fire-icon" style={pulseStyle} testID="streak-banner-fire-icon">
          <MaterialCommunityIcons color={colors.accent} name="fire" size={20} />
        </Animated.View>
        <View className="flex-1 min-w-0" nativeID="streak-banner-current-text" testID="streak-banner-current-text">
          <Text className="text-sm font-semibold text-on-light dark:text-white" nativeID="streak-banner-current-value" testID="streak-banner-current-value">
            {streaks.flexible.current === 1 ? '1 día consecutivo' : `${streaks.flexible.current} días consecutivos`} entrenando
          </Text>
          <Text className="text-xs text-muted-light dark:text-slate-400" nativeID="streak-banner-best-value" testID="streak-banner-best-value">
            Mejor racha: {streaks.flexible.best === 1 ? '1 día' : `${streaks.flexible.best} días`}
          </Text>
        </View>
      </View>
      <View className="mt-3 flex-row gap-1" nativeID="streak-banner-days-row" testID="streak-banner-days-row">
        {lastDays.map((day) => {
          const visual = streakDayVisual(day.flexibleStatus, colorScheme === 'dark');
          return (
            <View
              accessibilityLabel={visual.label}
              className="h-2.5 w-2.5 flex-1 rounded-full"
              key={day.date}
              nativeID={`streak-banner-day-${day.date}`}
              style={{ backgroundColor: visual.color }}
              testID={`streak-banner-day-${day.date}`}
            />
          );
        })}
      </View>
      </Pressable>
    </HomeReveal>
  );
}
