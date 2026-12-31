import { useEffect, useRef } from 'react';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

const ENTER = { duration: 220, easing: Easing.out(Easing.cubic) };

// Lo que muestra una pestaña. Al cambiar entra desde abajo, corto: marca que
// cambió el contenido sin hacer esperar. Con `active` queda montado y se oculta
// (las pestañas que conservan su estado); sin él, el cambio lo marca `panelKey`.
export function TabPanel({ panelKey = null, active = true, idPrefix, children }) {
  const reducedMotion = useReducedMotion();
  const shown = useSharedValue(1);
  const mounted = useRef(false);
  useEffect(() => {
    // La primera vez ya entra con la pantalla (`PageReveal`).
    if (!mounted.current) { mounted.current = true; return; }
    if (!active || reducedMotion) return;
    shown.value = 0;
    shown.value = withTiming(1, ENTER);
  }, [active, panelKey, reducedMotion, shown]);
  const style = useAnimatedStyle(() => ({ opacity: shown.value, transform: [{ translateY: (1 - shown.value) * 10 }] }));
  return (
    <Animated.View nativeID={idPrefix} style={[{ display: active ? 'flex' : 'none' }, style]} testID={idPrefix}>
      {children}
    </Animated.View>
  );
}
