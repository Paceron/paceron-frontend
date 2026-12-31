import { useEffect, useId } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { resolveAchievementIconName } from '../../utils/achievement-icon.js';

// [claro, medio, oscuro, ícono]. Son los únicos metales de la app: solo en medallas.
const METALS = {
  bronze: ['#eec39a', '#c98a52', '#8a5426', '#5b3413'],
  silver: ['#f4f6f8', '#b9c2cc', '#77838f', '#3d4852'],
  gold: ['#fdeaa0', '#ebbd3c', '#a8790f', '#5f4304'],
  emerald: ['#d8f0b2', '#8cc63e', '#3c6b12', '#1c3a06'],
  sapphire: ['#cfe3fb', '#5b9ae0', '#22579a', '#0d2f5c'],
  diamond: ['#f3fbff', '#9fdcf0', '#4a9ab8', '#154c60'],
};

// Una medalla ganada brilla con su metal; la que falta es su silueta, con un aro
// que muestra cuánto se lleva (`percent`).
export function Medal({ id, icon, tier = 'gold', size = 64, locked = false, percent = 0, delay = 0, ribbon = false }) {
  const colors = useThemeColors();
  const gradient = `medal${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const reducedMotion = useReducedMotion();
  const enter = useSharedValue(reducedMotion ? 1 : 0);
  useEffect(() => {
    enter.value = reducedMotion ? 1 : withDelay(delay, withTiming(1, { duration: 380, easing: Easing.out(Easing.back(1.6)) }));
  }, [delay, enter, reducedMotion]);
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, enter.value * 1.4), transform: [{ scale: 0.7 + enter.value * 0.3 }] }));

  const [light, mid, dark, ink] = METALS[tier] ?? METALS.gold;
  const height = ribbon ? size * 1.28 : size;
  const ring = 2 * Math.PI * 45;
  return (
    <Animated.View nativeID={id} style={[{ height, width: size }, style]} testID={id}>
      <Svg height={height} nativeID={`${id}-shape`} testID={`${id}-shape`} viewBox={`0 0 100 ${ribbon ? 128 : 100}`} width={size}>
        <Defs>
          <LinearGradient id={gradient} x1="0" x2="1" y1="0" y2="1">
            <Stop offset="0" stopColor={light} />
            <Stop offset="0.5" stopColor={mid} />
            <Stop offset="1" stopColor={dark} />
          </LinearGradient>
        </Defs>
        {ribbon ? (
          <>
            <Path d="M30 78 L18 126 L33 116 L44 127 L50 88 Z" fill={locked ? colors.outlineVariant : '#286447'} />
            <Path d="M70 78 L82 126 L67 116 L56 127 L50 88 Z" fill={locked ? colors.outlineVariant : '#1f5239'} />
          </>
        ) : null}
        {locked ? (
          <>
            <Circle cx={50} cy={50} fill={colors.surfaceContainerHigh ?? 'transparent'} r={42} />
            <Circle cx={50} cy={50} fill="none" r={45} stroke={colors.outlineVariant} strokeWidth={5} />
            {percent > 0 ? <Circle cx={50} cy={50} fill="none" r={45} stroke={colors.accent} strokeDasharray={[(ring * percent) / 100, ring]} strokeLinecap="round" strokeWidth={6} transform="rotate(-90 50 50)" /> : null}
          </>
        ) : (
          <>
            <Circle cx={50} cy={50} fill={dark} r={49} />
            <Circle cx={50} cy={50} fill={`url(#${gradient})`} r={46} />
            <Circle cx={50} cy={50} fill="none" r={37} stroke={light} strokeOpacity={0.75} strokeWidth={2.5} />
            <Path d="M22 34 A36 36 0 0 1 56 14" fill="none" stroke="#ffffff" strokeLinecap="round" strokeOpacity={0.7} strokeWidth={5} />
          </>
        )}
      </Svg>
      <View nativeID={`${id}-icon`} style={{ alignItems: 'center', height: size, justifyContent: 'center', left: 0, position: 'absolute', top: 0, width: size }} testID={`${id}-icon`}>
        <MaterialCommunityIcons color={locked ? colors.onSurfaceVariant : ink} name={resolveAchievementIconName(icon)} size={size * 0.42} />
      </View>
    </Animated.View>
  );
}
