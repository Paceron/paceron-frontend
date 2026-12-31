import { useEffect } from 'react';
import { Modal, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../shared/button.jsx';
import { TrackCountdown } from '../shared/track-laps.jsx';
import { tickCountdown } from '../../utils/haptics.js';

// El número entra grande y se asienta. Nunca queda invisible: si la animación
// no corriera, se ve igual.
function CountNumber({ value, idPrefix }) {
  const reducedMotion = useReducedMotion();
  const enter = useSharedValue(1);
  useEffect(() => {
    tickCountdown();
    if (reducedMotion) return;
    enter.value = 0;
    enter.value = withTiming(1, { duration: 320, easing: Easing.out(Easing.exp) });
  }, [enter, reducedMotion, value]);
  const style = useAnimatedStyle(() => ({ opacity: 0.25 + enter.value * 0.75, transform: [{ scale: 1.5 - enter.value * 0.5 }] }));
  return (
    <Animated.View nativeID={`${idPrefix}-value-wrap`} style={style} testID={`${idPrefix}-value-wrap`}>
      <Text
        accessibilityLiveRegion="assertive"
        className="text-center text-[128px] font-extrabold leading-[140px] text-on-hero"
        maxFontSizeMultiplier={1}
        nativeID={`${idPrefix}-value`}
        style={{ fontVariant: ['tabular-nums'] }}
        testID={`${idPrefix}-value`}
      >
        {value}
      </Text>
    </Animated.View>
  );
}

// Los tres segundos antes de una serie, a pantalla completa: qué se va a hacer,
// el número y la pista que se va completando.
export function CountdownOverlay({ visible, value, title, target = null, context = null, onCancel, idPrefix = 'countdown' }) {
  const { width: windowWidth } = useWindowDimensions();
  const width = Math.min(windowWidth - 40, 380);
  return (
    <Modal animationType="fade" backdropColor="#12402b" nativeID={`${idPrefix}-modal`} navigationBarTranslucent onRequestClose={onCancel} statusBarTranslucent testID={`${idPrefix}-modal`} visible={visible}>
      <SafeAreaView className="flex-1 bg-hero" edges={['top', 'bottom']} nativeID={`${idPrefix}-root`} style={{ backgroundColor: '#12402b', flex: 1 }} testID={`${idPrefix}-root`}>
        <View className="px-6 pt-8" nativeID={`${idPrefix}-heading`} testID={`${idPrefix}-heading`}>
          {context ? <Text className="text-sm font-semibold text-muted-hero" nativeID={`${idPrefix}-context`} testID={`${idPrefix}-context`}>{context}</Text> : null}
          <Text className="mt-1 text-[28px] font-extrabold leading-[34px] text-on-hero" nativeID={`${idPrefix}-title`} numberOfLines={2} testID={`${idPrefix}-title`}>{title}</Text>
          {target ? <Text className="mt-1 text-lg font-semibold text-muted-hero" nativeID={`${idPrefix}-target`} testID={`${idPrefix}-target`}>{target}</Text> : null}
        </View>
        <View className="flex-1 items-center justify-center" nativeID={`${idPrefix}-track-area`} testID={`${idPrefix}-track-area`}>
          <TrackCountdown height={Math.round(width * 0.76)} id={`${idPrefix}-track`} value={value} width={width}>
            <CountNumber idPrefix={idPrefix} value={value} />
          </TrackCountdown>
        </View>
        <View className="px-6 pb-6" nativeID={`${idPrefix}-actions`} testID={`${idPrefix}-actions`}>
          <Button idPrefix={`${idPrefix}-cancel`} label="Todavía no" level="onHero" onPress={onCancel} size="lg" />
        </View>
      </SafeAreaView>
    </Modal>
  );
}
