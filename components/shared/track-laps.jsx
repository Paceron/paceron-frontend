import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Line, Rect } from 'react-native-svg';
import { laneGeometry } from '../../utils/track-geometry.js';

const AnimatedRect = Animated.createAnimatedComponent(Rect);
const LANE_COLOR = 'rgba(243, 250, 245, 0.24)';
const LIME = '#8cc63e';
// Un `Rect` se traza en sentido horario desde arriba a la izquierda. Dado vuelta
// queda como en atletismo: antihorario y saliendo de la recta de abajo.
const RUN_DIRECTION = { transform: [{ scaleY: -1 }] };

function Lane({ geometry, strokeWidth, color = LANE_COLOR }) {
  return <Rect fill="none" height={geometry.height} rx={geometry.radius} ry={geometry.radius} stroke={color} strokeWidth={strokeWidth} width={geometry.width} x={geometry.x} y={geometry.y} />;
}

// Un andarivel que se pinta entero en un segundo.
function TracedLane({ geometry, strokeWidth, state, delay = 0, duration = 940 }) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(state === 'done' ? 1 : 0);
  useEffect(() => {
    if (state === 'waiting') { progress.value = 0; return; }
    if (state === 'done' || reducedMotion) { progress.value = 1; return; }
    progress.value = 0;
    progress.value = withDelay(delay, withTiming(1, { duration, easing: Easing.inOut(Easing.quad) }));
  }, [delay, duration, progress, reducedMotion, state]);
  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: geometry.perimeter * (1 - progress.value),
    strokeOpacity: progress.value === 0 ? 0 : 1,
  }));
  return (
    <AnimatedRect
      animatedProps={animatedProps}
      fill="none"
      height={geometry.height}
      rx={geometry.radius}
      ry={geometry.radius}
      stroke={LIME}
      strokeDasharray={[geometry.perimeter, geometry.perimeter]}
      strokeLinecap="round"
      strokeWidth={strokeWidth}
      width={geometry.width}
      x={geometry.x}
      y={geometry.y}
    />
  );
}

// La cuenta regresiva sobre la pista: un andarivel por segundo, de afuera hacia
// adentro. `value` es el número que falta y `total` cuántos hay.
export function TrackCountdown({ value, total = 3, width, height, children, id = 'track-countdown' }) {
  const strokeWidth = 7;
  const gap = 19;
  const lanes = Array.from({ length: total }, (_, index) => laneGeometry({ height, inset: strokeWidth / 2 + index * gap, width }));
  const current = total - value;
  return (
    <View className="items-center justify-center" nativeID={id} style={{ height, width }} testID={id}>
      <Svg height={height} style={[{ left: 0, position: 'absolute', top: 0 }, RUN_DIRECTION]} width={width}>
        {lanes.map((geometry, index) => <Lane geometry={geometry} key={`base-${index}`} strokeWidth={strokeWidth} />)}
        {lanes.map((geometry, index) => (
          <TracedLane geometry={geometry} key={`lane-${index}`} state={index < current ? 'done' : index === current ? 'tracing' : 'waiting'} strokeWidth={strokeWidth} />
        ))}
        <Line stroke="#f3faf5" strokeWidth={3} x1={height / 2} x2={height / 2} y1={0} y2={gap * (total - 1) + strokeWidth} />
      </Svg>
      {children}
    </View>
  );
}

// La vuelta completa: los andariveles se cierran uno detrás del otro, una vez.
export function TrackFinish({ width, height, lanes: count = 2, children, id = 'track-finish' }) {
  const strokeWidth = 6;
  const lanes = Array.from({ length: count }, (_, index) => laneGeometry({ height, inset: strokeWidth / 2 + index * 13, width }));
  return (
    <View className="items-center justify-center" nativeID={id} style={{ height, width }} testID={id}>
      <Svg height={height} style={[{ left: 0, position: 'absolute', top: 0 }, RUN_DIRECTION]} width={width}>
        {lanes.map((geometry, index) => <Lane geometry={geometry} key={`base-${index}`} strokeWidth={strokeWidth} />)}
        {lanes.map((geometry, index) => <TracedLane delay={120 + index * 140} duration={620} geometry={geometry} key={`lane-${index}`} state="tracing" strokeWidth={strokeWidth} />)}
      </Svg>
      {children}
    </View>
  );
}

// Espera corta: alguien da vueltas a la pista. Reemplaza al spinner donde la
// espera ocupa la pantalla.
export function TrackLoader({ width = 132, height = 72, laneColor = LANE_COLOR, color = LIME, id = 'track-loader' }) {
  const reducedMotion = useReducedMotion();
  const strokeWidth = 7;
  const geometry = laneGeometry({ height, inset: strokeWidth / 2, width });
  const run = geometry.perimeter * 0.26;
  const lap = useSharedValue(0);
  useEffect(() => {
    if (reducedMotion) return undefined;
    lap.value = withRepeat(withTiming(1, { duration: 1500, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(lap);
  }, [lap, reducedMotion]);
  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: -geometry.perimeter * lap.value }));
  return (
    <View accessibilityElementsHidden aria-hidden importantForAccessibility="no-hide-descendants" nativeID={id} style={{ height, width }} testID={id}>
      <Svg height={height} style={RUN_DIRECTION} width={width}>
        <Lane color={laneColor} geometry={geometry} strokeWidth={strokeWidth} />
        <AnimatedRect
          animatedProps={animatedProps}
          fill="none"
          height={geometry.height}
          rx={geometry.radius}
          ry={geometry.radius}
          stroke={color}
          strokeDasharray={[run, geometry.perimeter - run]}
          strokeLinecap="round"
          strokeWidth={strokeWidth}
          width={geometry.width}
          x={geometry.x}
          y={geometry.y}
        />
      </Svg>
    </View>
  );
}
