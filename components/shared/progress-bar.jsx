import { useEffect } from 'react';
import { View } from 'react-native';
import { useThemeColors } from '../../theme/colors.js';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

// Barra de progreso simple, sin librería -- `View` con ancho proporcional.
// Compartida por achievements-tab.jsx y achievement-highlight-card.jsx.
// `tone`: 'primary' para un avance; 'accent' o 'warn' para una medida (cumplimiento).
export function ProgressBar({ percent, nativeID, testID, tone = 'primary' }) {
  const colors = useThemeColors();
  const clamped = Math.min(100, Math.max(0, percent));
  const reducedMotion = useReducedMotion();
  // Entra desde cero: la barra se llena al aparecer, no solo cuando cambia.
  const progress = useSharedValue(reducedMotion ? clamped / 100 : 0);

  useEffect(() => {
    progress.value = reducedMotion ? clamped / 100 : withTiming(clamped / 100, { duration: 420, easing: Easing.out(Easing.cubic) });
  }, [clamped, progress, reducedMotion]);

  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: progress.value }],
  }));

  return (
    <View className="h-1.5 w-full overflow-hidden rounded-full bg-surface-light-3 dark:bg-slate-700" nativeID={nativeID} testID={testID}>
      <Animated.View
        nativeID={`${nativeID}-fill`}
        style={[{
          backgroundColor: colors[tone],
          borderRadius: 9999,
          height: 6,
          transformOrigin: 'left center',
          width: '100%',
        }, fillStyle]}
        testID={`${nativeID}-fill`}
      />
    </View>
  );
}
