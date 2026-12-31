import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useThemeColors } from '../../theme/colors.js';
import { PaceronBrand } from '../brand/paceron-brand.jsx';

// Se muestra mientras la sesión persistida todavía está hidratando (breve,
// pero real en web: localStorage se lee async). Evita un content vacío/blanco
// entre el primer pintado y que el store resuelva user/hydrated.
export function AppLoadingScreen() {
  const colors = useThemeColors();
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(reducedMotion ? 1 : 0);

  useEffect(() => {
    progress.value = reducedMotion ? 1 : withTiming(1, { duration: 320 });
  }, [progress, reducedMotion]);

  const fadeStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  return (
    <View className="flex-1 items-center justify-center bg-paper dark:bg-ink" nativeID="app-loading-screen" testID="app-loading-screen">
      <Animated.View nativeID="app-loading-screen-brand" style={[{ alignItems: 'center', gap: 20 }, fadeStyle]} testID="app-loading-screen-brand">
        <PaceronBrand size={18} />
        <ActivityIndicator color={colors.accent} size="small" />
      </Animated.View>
    </View>
  );
}
