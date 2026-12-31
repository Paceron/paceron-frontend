import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Line, Rect } from 'react-native-svg';
import { trackPoint } from '../../utils/track-geometry.js';

const LANES = 7;
const LANE_COLOR = 'rgba(243, 250, 245, 0.30)';
// Ritmos distintos a propósito: se pasan entre ellos, como en una pista de verdad.
const RUNNERS = [
  { id: 'lime', lane: 1, color: '#8cc63e', size: 16, lap: 15000, start: 0.04, trail: 7 },
  { id: 'white', lane: 3, color: '#f3faf5', size: 12, lap: 18500, start: 0.3, trail: 5 },
  { id: 'soft', lane: 5, color: '#8fbfa3', size: 12, lap: 23000, start: 0.62, trail: 4 },
];
const TRAIL_STEP = 0.0075;

function Lane({ index, width, height, gap, id }) {
  const reducedMotion = useReducedMotion();
  const shown = useSharedValue(reducedMotion ? 1 : 0);
  useEffect(() => {
    if (!reducedMotion) shown.value = withDelay(index * 80, withTiming(1, { duration: 700, easing: Easing.out(Easing.exp) }));
  }, [index, reducedMotion, shown]);
  const style = useAnimatedStyle(() => ({ opacity: shown.value, transform: [{ scale: 0.94 + shown.value * 0.06 }] }));
  const inset = index * gap + 1;
  const w = width - inset * 2;
  const h = height - inset * 2;
  if (h <= 0) return null;
  return (
    <Animated.View nativeID={`${id}-lane-${index}`} style={[{ left: 0, position: 'absolute', top: 0 }, style]} testID={`${id}-lane-${index}`}>
      <Svg height={height} width={width}>
        <Rect fill="none" height={h} rx={h / 2} ry={h / 2} stroke={LANE_COLOR} strokeWidth={1.5} width={w} x={inset} y={inset} />
      </Svg>
    </Animated.View>
  );
}

// `delay` atrasa la aparición; `offset` es la distancia al que va adelante, para la estela.
function Dot({ runner, clock, offset, scale, opacity, track, id }) {
  const size = runner.size * scale;
  const style = useAnimatedStyle(() => {
    const t = (clock.value + runner.start - offset + 1) % 1;
    const p = trackPoint(t, track.width, track.height, (runner.lane + 0.5) * track.gap);
    return { transform: [{ translateX: p.x - size / 2 }, { translateY: p.y - size / 2 }] };
  });
  return <Animated.View nativeID={id} style={[{ backgroundColor: runner.color, borderRadius: size / 2, height: size, left: 0, opacity, position: 'absolute', top: 0, width: size }, style]} testID={id} />;
}

function Runner({ runner, track, id }) {
  const reducedMotion = useReducedMotion();
  const clock = useSharedValue(0);
  const shown = useSharedValue(reducedMotion ? 1 : 0);
  useEffect(() => {
    if (reducedMotion) return;
    shown.value = withDelay(650, withTiming(1, { duration: 400 }));
    clock.value = withRepeat(withTiming(1, { duration: runner.lap, easing: Easing.linear }), -1, false);
  }, [clock, reducedMotion, runner.lap, shown]);
  const style = useAnimatedStyle(() => ({ opacity: shown.value }));
  return (
    <Animated.View nativeID={id} style={[{ left: 0, position: 'absolute', top: 0 }, style]} testID={id}>
      {Array.from({ length: runner.trail }, (_, i) => runner.trail - i).map((step) => (
        <Dot clock={clock} id={`${id}-trail-${step}`} key={step} offset={step * TRAIL_STEP} opacity={0.34 * (1 - step / (runner.trail + 1))} runner={runner} scale={1 - step * 0.09} track={track} />
      ))}
      <Dot clock={clock} id={`${id}-head`} offset={0} opacity={1} runner={runner} scale={1} track={track} />
    </Animated.View>
  );
}

// Una pista vista de arriba con tres corredores a distinto ritmo. Es la firma
// de la portada y del ingreso: decorativa, no recibe toques ni se lee en voz alta.
export function TrackField({ width, height, rotate = 0, runners = true, id = 'track-field', style }) {
  const gap = Math.max(10, Math.min(26, height / 18));
  const track = { gap, height, width };
  const startX = height / 2 + (width - height) * 0.62;
  return (
    <View
      accessibilityElementsHidden
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      nativeID={id}
      pointerEvents="none"
      style={[{ height, position: 'absolute', transform: [{ rotate: `${rotate}deg` }], width }, style]}
      testID={id}
    >
      {Array.from({ length: LANES }, (_, index) => <Lane gap={gap} height={height} id={id} index={index} key={index} width={width} />)}
      <Svg height={height} style={{ left: 0, position: 'absolute', top: 0 }} width={width}>
        <Line stroke="#8cc63e" strokeWidth={3} x1={startX} x2={startX} y1={height - (LANES - 1) * gap - 1} y2={height - 1} />
      </Svg>
      {(runners ? RUNNERS : []).map((runner) => <Runner id={`${id}-${runner.id}`} key={runner.id} runner={runner} track={track} />)}
    </View>
  );
}
