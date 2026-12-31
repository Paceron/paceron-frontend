import { useEffect } from 'react';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Rect } from 'react-native-svg';

const AnimatedRect = Animated.createAnimatedComponent(Rect);

// Barra de un gráfico que crece desde su base al aparecer, y se acomoda si cambia
// el dato. `index` las escalona de izquierda a derecha, con tope: con muchas
// barras la última no puede hacer esperar.
export function GrowRect({ x, y, width, height, index = 0, ...rest }) {
  const reducedMotion = useReducedMotion();
  const drawn = useSharedValue(reducedMotion ? height : 0);
  useEffect(() => {
    drawn.value = reducedMotion ? height : withDelay(Math.min(index * 22, 260), withTiming(height, { duration: 420, easing: Easing.out(Easing.cubic) }));
  }, [drawn, height, index, reducedMotion]);
  const bottom = y + height;
  const animatedProps = useAnimatedProps(() => ({ height: Math.max(0, drawn.value), y: bottom - Math.max(0, drawn.value) }));
  return <AnimatedRect animatedProps={animatedProps} width={width} x={x} {...rest} />;
}
