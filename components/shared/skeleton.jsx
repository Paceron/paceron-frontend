import { createContext, useContext, useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, Easing } from 'react-native-reanimated';

// Dentro de un SkeletonPulse late el grupo entero: un reloj en vez de uno por
// silueta, que en un teléfono se nota.
const InsidePulse = createContext(false);

function useShimmer(still = false) {
  const opacity = useSharedValue(0.35);
  // Con movimiento reducido queda quieta: la forma y el color ya dicen "cargando".
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (still) {
      opacity.value = 1;
      return;
    }
    if (reducedMotion) {
      opacity.value = 0.6;
      return;
    }
    opacity.value = withRepeat(withTiming(0.85, { duration: 800, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, [opacity, reducedMotion, still]);

  return useAnimatedStyle(() => ({ opacity: opacity.value }));
}

// Silueta de algo que está cargando. Las clases van en los `View` de afuera y de
// adentro, nunca en el animado: `Animated.*` las ignora, y por eso la silueta
// estuvo invisible en casi todas las pantallas.
export function SkeletonBlock({ width, height, rounded = 'rounded-lg', className = '', nativeID, style, testID }) {
  const shimmerStyle = useShimmer(useContext(InsidePulse));
  return (
    <View className={className} nativeID={nativeID} style={[{ height, width }, style]} testID={testID}>
      <Animated.View nativeID={nativeID ? `${nativeID}-pulse` : undefined} style={[{ height: '100%', width: '100%' }, shimmerStyle]} testID={testID ? `${testID}-pulse` : undefined}>
        <View className={`h-full w-full bg-line-light dark:bg-slate-700 ${rounded}`} nativeID={nativeID ? `${nativeID}-shape` : undefined} testID={testID ? `${testID}-shape` : undefined} />
      </Animated.View>
    </View>
  );
}

export function SkeletonCircle({ size, className = '', nativeID, testID }) {
  return <SkeletonBlock className={className} height={size} nativeID={nativeID} rounded="rounded-full" testID={testID} width={size} />;
}

export function SkeletonPulse({ children, className = '', nativeID, testID }) {
  const shimmerStyle = useShimmer();
  return (
    <Animated.View nativeID={`${nativeID}-animated`} style={shimmerStyle} testID={`${testID}-animated`}>
      <View className={className} nativeID={nativeID} testID={testID}>
        <InsidePulse.Provider value>{children}</InsidePulse.Provider>
      </View>
    </Animated.View>
  );
}
