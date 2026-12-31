import { createContext, useContext, useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

const ScrollContext = createContext(null);
const StageContext = createContext(true);
const OUT = Easing.out(Easing.exp);

export const LandingScrollProvider = ScrollContext.Provider;

// Un tramo de la portada. Entra cuando asoma y se va cuando sale de la vista,
// en las dos direcciones; lo de adentro se entera con `useStageActive`.
// Tiene que ser hijo directo del contenido del scroll: `onLayout` mide contra él.
export function Stage({ children, id, from = 36, style, background = null }) {
  const { scrollY, viewport } = useContext(ScrollContext);
  const reducedMotion = useReducedMotion();
  const top = useSharedValue(-1);
  const height = useSharedValue(0);
  const shown = useSharedValue(reducedMotion ? 1 : 0);
  const [active, setActive] = useState(reducedMotion);

  useAnimatedReaction(
    () => {
      if (top.value < 0) return false;
      const start = top.value - scrollY.value;
      // Lo que mide más que la ventana igual entra: alcanza con un tramo a la vista.
      const enter = Math.min(140, height.value * 0.3);
      return start < viewport.value - enter && start + height.value > enter * 0.6;
    },
    (visible, before) => {
      if (reducedMotion || visible === before) return;
      shown.value = withTiming(visible ? 1 : 0, { duration: visible ? 620 : 260, easing: OUT });
      runOnJS(setActive)(visible);
    },
  );

  const animated = useAnimatedStyle(() => ({ opacity: shown.value, transform: [{ translateY: (1 - shown.value) * from }] }));

  // La capa que se mide no se mueve: si llevara la animación, su posición
  // dependería de lo mismo que decide.
  return (
    <View
      className={background ?? ''}
      nativeID={id}
      onLayout={(event) => {
        top.value = event.nativeEvent.layout.y;
        height.value = event.nativeEvent.layout.height;
      }}
      testID={id}
    >
      <Animated.View nativeID={`${id}-animated`} style={[style, animated]} testID={`${id}-animated`}>
        <StageContext.Provider value={active}>{children}</StageContext.Provider>
      </Animated.View>
    </View>
  );
}

export const useStageActive = () => useContext(StageContext);

// Aparece con su tramo, con `delay` propio, y se retira rápido y sin espera.
export function Pop({ children, id, delay = 0, x = 0, y = 12, scale = 0.96, style }) {
  const active = useStageActive();
  const reducedMotion = useReducedMotion();
  const p = useSharedValue(reducedMotion ? 1 : 0);
  useEffect(() => {
    if (reducedMotion) return;
    p.value = active ? withDelay(delay, withTiming(1, { duration: 480, easing: OUT })) : withTiming(0, { duration: 160 });
  }, [active, delay, p, reducedMotion]);
  const animated = useAnimatedStyle(() => ({
    opacity: p.value,
    transform: [{ translateX: (1 - p.value) * x }, { translateY: (1 - p.value) * y }, { scale: scale + p.value * (1 - scale) }],
  }));
  return <Animated.View nativeID={id} style={[style, animated]} testID={id}>{children}</Animated.View>;
}

// Barra que se llena desde su base: `vertical` crece hacia arriba.
export function Fill({ id, delay = 0, percent, color, vertical = false, style }) {
  const active = useStageActive();
  const reducedMotion = useReducedMotion();
  const p = useSharedValue(reducedMotion ? 1 : 0);
  useEffect(() => {
    if (reducedMotion) return;
    p.value = active ? withDelay(delay, withTiming(1, { duration: 800, easing: OUT })) : withTiming(0, { duration: 160 });
  }, [active, delay, p, reducedMotion]);
  const animated = useAnimatedStyle(() => ({ transform: vertical ? [{ scaleY: p.value }] : [{ scaleX: p.value }] }));
  const box = vertical ? { bottom: 0, height: `${percent}%`, left: 0, right: 0, transformOrigin: 'center bottom' } : { bottom: 0, left: 0, top: 0, transformOrigin: 'left center', width: `${percent}%` };
  return <Animated.View nativeID={id} style={[{ backgroundColor: color, borderRadius: 6, position: 'absolute' }, box, style, animated]} testID={id} />;
}
