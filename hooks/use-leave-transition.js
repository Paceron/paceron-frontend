import { useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Easing, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

// Salida de una pantalla antes de navegar. `leave(accion)` desvanece lo que lleve
// `style` y recién ahí ejecuta la acción; al volver a la pantalla, reaparece.
export function useLeaveTransition(distance = -16) {
  const reducedMotion = useReducedMotion();
  const gone = useSharedValue(0);

  useFocusEffect(useCallback(() => {
    gone.value = 0;
  }, [gone]));

  const leave = useCallback((action) => {
    if (reducedMotion) {
      action();
      return;
    }
    gone.value = withTiming(1, { duration: 200, easing: Easing.in(Easing.cubic) }, (finished) => {
      if (finished) runOnJS(action)();
    });
  }, [gone, reducedMotion]);

  const style = useAnimatedStyle(() => ({ opacity: 1 - gone.value, transform: [{ translateY: gone.value * distance }] }));
  return { leave, style };
}
