import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

const ENTER_DURATION = 180;
const EXIT_DURATION = 140;

export function AssignmentDetailOverlay({ assignment, idPrefix, onClose, renderPanel }) {
  const [mounted, setMounted] = useState(Boolean(assignment));
  const [current, setCurrent] = useState(assignment ?? null);
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(8)).current;
  const scale = useRef(new Animated.Value(0.97)).current;
  const closingRef = useRef(false);
  const reducedMotion = useReducedMotion();
  const enterMs = reducedMotion ? 0 : ENTER_DURATION;
  const exitMs = reducedMotion ? 0 : EXIT_DURATION;

  useEffect(() => {
    if (assignment) {
      setCurrent(assignment);
      closingRef.current = false;
      if (!mounted) {
        opacity.setValue(0);
        translateY.setValue(8);
        scale.setValue(0.97);
        setMounted(true);
      }
      Animated.parallel([
        Animated.timing(opacity, { duration: enterMs, easing: Easing.out(Easing.cubic), toValue: 1, useNativeDriver: false }),
        Animated.timing(translateY, { duration: enterMs, easing: Easing.out(Easing.cubic), toValue: 0, useNativeDriver: false }),
        Animated.timing(scale, { duration: enterMs, easing: Easing.out(Easing.cubic), toValue: 1, useNativeDriver: false }),
      ]).start();
      return;
    }

    if (!mounted || closingRef.current) return;
    closingRef.current = true;
    Animated.parallel([
      Animated.timing(opacity, { duration: exitMs, easing: Easing.in(Easing.cubic), toValue: 0, useNativeDriver: false }),
      Animated.timing(translateY, { duration: exitMs, easing: Easing.in(Easing.cubic), toValue: 8, useNativeDriver: false }),
      Animated.timing(scale, { duration: exitMs, easing: Easing.in(Easing.cubic), toValue: 0.97, useNativeDriver: false }),
    ]).start(({ finished }) => {
      if (!finished) return;
      closingRef.current = false;
      setMounted(false);
      setCurrent(null);
    });
  }, [assignment, enterMs, exitMs, mounted, opacity, scale, translateY]);

  if (!mounted || !current) return null;

  return (
    <View
      className="absolute inset-0 items-center justify-center px-4"
      nativeID={`${idPrefix}-overlay`}
      pointerEvents={assignment ? 'auto' : 'none'}
      testID={`${idPrefix}-overlay`}
    >
      <Animated.View
        nativeID={`${idPrefix}-backdrop-surface`}
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.4)',
          opacity,
        }}
        testID={`${idPrefix}-backdrop-surface`}
      >
        <Pressable
          className="flex-1"
          nativeID={`${idPrefix}-backdrop`}
          onPress={onClose}
          testID={`${idPrefix}-backdrop`}
        />
      </Animated.View>
      <Animated.View nativeID={`${idPrefix}-card-animated`} style={{ maxWidth: 448, opacity, transform: [{ translateY }, { scale }], width: '100%' }} testID={`${idPrefix}-card-animated`}>
        <View className="relative w-full max-w-md" nativeID={`${idPrefix}-card`} testID={`${idPrefix}-card`}>
          {renderPanel(current)}
        </View>
      </Animated.View>
    </View>
  );
}
