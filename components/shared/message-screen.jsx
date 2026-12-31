import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const TONE = {
  ok: { icon: '#111518', ring: '#8cc63e' },
  info: { icon: '#cdeb9c', ring: '#286447' },
  error: { icon: '#111518', ring: '#fcd34d' },
};

// Un mensaje que ocupa toda la pantalla sobre el verde: algo salió bien, algo falló o
// no hay nada acá. `children` son los botones.
export function MessageScreen({ idPrefix, icon, tone = 'info', title, text, children }) {
  const reducedMotion = useReducedMotion();
  const enter = useSharedValue(reducedMotion ? 1 : 0);
  useEffect(() => {
    if (!reducedMotion) enter.value = withDelay(60, withTiming(1, { duration: 320, easing: Easing.out(Easing.back(1.4)) }));
  }, [enter, reducedMotion]);
  const pop = useAnimatedStyle(() => ({ opacity: Math.min(1, enter.value * 1.5), transform: [{ scale: 0.7 + enter.value * 0.3 }] }));
  const color = TONE[tone];
  return (
    <View className="flex-1 items-center justify-center bg-hero px-6 py-10" nativeID={idPrefix} testID={idPrefix}>
      <Animated.View nativeID={`${idPrefix}-icon`} style={[{ alignItems: 'center', backgroundColor: color.ring, borderRadius: 48, height: 96, justifyContent: 'center', width: 96 }, pop]} testID={`${idPrefix}-icon`}>
        <MaterialCommunityIcons color={color.icon} name={icon} size={52} />
      </Animated.View>
      <Text accessibilityLiveRegion="assertive" accessibilityRole="header" className="mt-7 max-w-sm text-center text-[26px] font-extrabold leading-8 text-on-hero" nativeID={`${idPrefix}-title`} testID={`${idPrefix}-title`}>{title}</Text>
      {text ? <Text className="mt-2 max-w-sm text-center text-[15px] leading-[22px] text-muted-hero" nativeID={`${idPrefix}-text`} testID={`${idPrefix}-text`}>{text}</Text> : null}
      <View className="mt-8 w-full max-w-sm gap-2" nativeID={`${idPrefix}-actions`} testID={`${idPrefix}-actions`}>{children}</View>
    </View>
  );
}
