import { View, Text } from 'react-native';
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
import { HomeCard } from './home-card.jsx';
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

// La racha en el Inicio; el detalle está en Mi progreso. `paired` iguala la altura
// con la tarjeta de al lado.
export function StreakBanner({ daysCount = 7, paired = false }) {
  const router = useRouter();
  const colors = useThemeColors();
  const { colorScheme } = useThemeMode();
  const { streaks, loading, error, refetch } = useStreaks();
  const pulseStyle = useFirePulse();
  const setActiveTab = useAchievementsTabStore((s) => s.setActiveTab);

  const goToProgress = () => {
    setActiveTab('progress');
    router.push('/achievements');
  };

  if (loading) {
    return (
      <HomeCard className={paired ? 'flex-1' : ''} idPrefix="streak-banner-loading" title="Estado de racha">
        <SkeletonPulse idPrefix="streak-banner-loading-skeleton" nativeID="streak-banner-loading-skeleton" testID="streak-banner-loading-skeleton">
          <View className="gap-2" nativeID="streak-banner-loading-body" testID="streak-banner-loading-body">
            <SkeletonBlock height={28} nativeID="streak-banner-loading-value" testID="streak-banner-loading-value" width="60%" />
            <SkeletonBlock height={14} nativeID="streak-banner-loading-days" testID="streak-banner-loading-days" width="80%" />
          </View>
        </SkeletonPulse>
      </HomeCard>
    );
  }

  if (error || !streaks) {
    return (
      <HomeReveal delay={60} fill={paired} idPrefix="streak-banner-reveal">
        <HomeCard className={paired ? 'flex-1' : ''} idPrefix="streak-banner-error" title="Estado de racha">
          <ErrorState
            idPrefix="streak-banner-error-state"
            message="No pudimos cargar tu racha."
            onRetry={refetch}
          />
        </HomeCard>
      </HomeReveal>
    );
  }

  const lastDays = streaks.days.slice(-daysCount);

  return (
    <HomeReveal delay={60} fill={paired} idPrefix="streak-banner-reveal">
      <HomeCard className={paired ? 'flex-1' : ''} idPrefix="streak-banner-root" onPress={goToProgress} title="Estado de racha" titleId="streak-banner-kicker">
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
      </HomeCard>
    </HomeReveal>
  );
}
