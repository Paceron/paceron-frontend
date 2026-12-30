import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const LIME = '#8cc63e';
const PALE = '#cfe3d6';
const CORNERS = [
  { left: 0, top: 0, borderLeftWidth: 4, borderTopWidth: 4, borderTopLeftRadius: 14 },
  { right: 0, top: 0, borderRightWidth: 4, borderTopWidth: 4, borderTopRightRadius: 14 },
  { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 14 },
  { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 14 },
];

// Un ir y venir de 0 a 1. Con movimiento reducido queda quieto en `rest`.
function useLoop(duration, rest = 0.5) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(reducedMotion ? rest : 0);
  useEffect(() => {
    if (reducedMotion) return;
    progress.value = withDelay(300, withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.quad) }), -1, true));
  }, [duration, progress, reducedMotion]);
  return progress;
}

function CameraArt({ id }) {
  const scan = useLoop(1700);
  const line = useAnimatedStyle(() => ({ transform: [{ translateY: 14 + scan.value * 122 }] }));
  return (
    <View nativeID={`${id}-frame`} style={{ alignItems: 'center', height: 156, justifyContent: 'center', width: 156 }} testID={`${id}-frame`}>
      {CORNERS.map((corner, index) => <View key={index} nativeID={`${id}-corner-${index}`} style={{ borderColor: LIME, height: 34, position: 'absolute', width: 34, ...corner }} testID={`${id}-corner-${index}`} />)}
      <MaterialCommunityIcons color={PALE} name="qrcode" size={104} />
      <Animated.View nativeID={`${id}-line`} style={[{ backgroundColor: LIME, borderRadius: 2, height: 3, left: 14, position: 'absolute', right: 14, top: 0 }, line]} testID={`${id}-line`} />
    </View>
  );
}

const STEPS = [{ x: 4, y: 118 }, { x: 30, y: 98 }, { x: 62, y: 102 }, { x: 90, y: 80 }, { x: 112, y: 54 }];

function LocationArt({ id }) {
  const pulse = useLoop(1100, 0);
  const halo = useAnimatedStyle(() => ({ opacity: 0.5 - pulse.value * 0.4, transform: [{ scale: 0.8 + pulse.value * 0.7 }] }));
  return (
    <View nativeID={`${id}-map`} style={{ height: 156, width: 176 }} testID={`${id}-map`}>
      {STEPS.map((step, index) => <View key={index} nativeID={`${id}-step-${index}`} style={{ backgroundColor: LIME, borderRadius: 6, height: 11, left: step.x, opacity: 0.35 + index * 0.14, position: 'absolute', top: step.y, width: 11 }} testID={`${id}-step-${index}`} />)}
      <Animated.View nativeID={`${id}-halo`} style={[{ backgroundColor: LIME, borderRadius: 32, height: 64, left: 108, position: 'absolute', top: 0, width: 64 }, halo]} testID={`${id}-halo`} />
      <View nativeID={`${id}-pin`} style={{ left: 114, position: 'absolute', top: 4 }} testID={`${id}-pin`}><MaterialCommunityIcons color="#f3faf5" name="map-marker" size={52} /></View>
    </View>
  );
}

function NotificationsArt({ id }) {
  const lift = useLoop(1300);
  const card = useAnimatedStyle(() => ({ transform: [{ translateY: -4 * lift.value }] }));
  const row = (index, icon, width) => (
    <View className="flex-row items-center gap-3 rounded-2xl bg-hero-2 px-3.5 py-3" key={index} nativeID={`${id}-row-${index}`} testID={`${id}-row-${index}`}>
      <MaterialCommunityIcons color={LIME} name={icon} size={24} />
      <View className="gap-1.5" nativeID={`${id}-row-${index}-lines`} testID={`${id}-row-${index}-lines`}>
        <View nativeID={`${id}-row-${index}-a`} style={{ backgroundColor: PALE, borderRadius: 4, height: 8, width }} testID={`${id}-row-${index}-a`} />
        <View nativeID={`${id}-row-${index}-b`} style={{ backgroundColor: PALE, borderRadius: 4, height: 6, opacity: 0.45, width: width * 0.7 }} testID={`${id}-row-${index}-b`} />
      </View>
    </View>
  );
  return (
    <Animated.View nativeID={`${id}-cards`} style={[{ gap: 10, width: 224 }, card]} testID={`${id}-cards`}>
      {row(0, 'calendar-remove', 130)}
      {row(1, 'account-check-outline', 104)}
    </Animated.View>
  );
}

const ART = { camera: CameraArt, location: LocationArt, notifications: NotificationsArt };

export function PermissionArt({ kind, idPrefix }) {
  const Art = ART[kind];
  return (
    <View accessibilityElementsHidden aria-hidden importantForAccessibility="no-hide-descendants" nativeID={`${idPrefix}-art`} testID={`${idPrefix}-art`}>
      <Art id={`${idPrefix}-art`} />
    </View>
  );
}
