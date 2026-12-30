import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import { useThemeColors } from '../../theme/colors.js';

// Lo que se ve mientras llega un resultado nuevo: lo anterior sigue a la vista,
// atenuado, con una línea que avanza arriba. Con esperas de uno o dos segundos,
// taparlo todo hacía parecer que la pantalla se rompía.
export function UpdatingRegion({ updating, id = 'dashboard-updating', label = 'Actualizando', children }) {
  const colors = useThemeColors();
  const reducedMotion = useReducedMotion();
  const dim = useSharedValue(0);
  const sweep = useSharedValue(0);

  useEffect(() => {
    // Un respiro antes de atenuar: una respuesta rápida no llega a parpadear.
    dim.value = updating ? withDelay(120, withTiming(1, { duration: 180 })) : withTiming(0, { duration: 220 });
    if (updating && !reducedMotion) {
      sweep.value = 0;
      sweep.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.cubic) }), -1, false);
    }
  }, [dim, reducedMotion, sweep, updating]);

  const body = useAnimatedStyle(() => ({ opacity: 1 - dim.value * 0.5 }));
  const track = useAnimatedStyle(() => ({ opacity: dim.value }));
  const bar = useAnimatedStyle(() => ({ left: reducedMotion ? '0%' : `${-40 + sweep.value * 140}%`, width: reducedMotion ? '100%' : '40%' }));

  return (
    <View nativeID={id} testID={id}>
      <Animated.View nativeID={`${id}-track`} pointerEvents="none" style={[{ borderRadius: 2, height: 3, left: 0, overflow: 'hidden', position: 'absolute', right: 0, top: -12, zIndex: 1 }, track]} testID={`${id}-track`}>
        <Animated.View nativeID={`${id}-bar`} style={[{ backgroundColor: colors.accent, borderRadius: 2, bottom: 0, position: 'absolute', top: 0 }, bar]} testID={`${id}-bar`} />
      </Animated.View>
      {updating ? <Text accessibilityLiveRegion="polite" className="absolute h-px w-px overflow-hidden opacity-0" nativeID={`${id}-label`} testID={`${id}-label`}>{label}</Text> : null}
      <Animated.View nativeID={`${id}-body`} pointerEvents={updating ? 'none' : 'auto'} style={body} testID={`${id}-body`}>{children}</Animated.View>
    </View>
  );
}
