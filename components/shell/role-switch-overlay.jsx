import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import Animated, { Easing, interpolate, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useRouter, usePathname } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/auth-store.js';

// `place` es el andarivel de cada uno, en el mismo orden que el selector: así el
// panel entra desde el lado hacia el que se está cambiando y sale por el otro.
const ROLES = {
  runner: { background: '#8cc63e', icon: 'run-fast', ink: '#111518', lane: '#12402b', name: 'Corredor', place: 0 },
  trainer: { background: '#12402b', icon: 'whistle', ink: '#f3faf5', lane: '#8cc63e', name: 'Entrenador', place: 1 },
  admin: { background: '#312e81', icon: 'shield-crown-outline', ink: '#ffffff', lane: '#a5b4fc', name: 'Administración', place: 2 },
};

// Pantallas cuyo contenido se adapta al rol activo en vez de romperse —
// quedarse ahí al cambiar de rol en vez de mandar a home. El resto
// (equipos, planes de entrenamiento) tiene acciones/contenido exclusivos
// de un rol, así que sigue redirigiendo.
//
// `/profile/tier-upgrade` salió de esta lista (Gap 42, 2026-11-09): dejó de
// "adaptarse" al rol activo -- con corredor activo ya no hay tiers que
// mostrar (el backend purgó los suyos), así que esa pantalla ahora es
// contenido exclusivo de entrenador, igual que equipos/planes. La propia
// pantalla redirige a /profile si se la alcanza con corredor activo (ver
// tier-upgrade-screen.jsx) -- defensa real por si llega por URL directa en
// vez de este switch, mismo criterio que RequireRole.
const SHARED_ROLE_SCREENS = ['/', '/notifications', '/profile', '/profile/edit', '/settings'];

const IN_MS = 260;
const HOLD_MS = 420;
const OUT_MS = 300;
const REDUCED_MS = 450;
const RINGS = [170, 310, 460];
const FILL = { bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 };

function Ring({ size, color, progress, index }) {
  const style = useAnimatedStyle(() => {
    const p = Math.min(1, Math.max(0, progress.value * 1.5 - index * 0.2));
    return { opacity: 0.45 * p * (1 - index * 0.22), transform: [{ scale: 0.55 + p * 0.45 }] };
  });
  return <Animated.View nativeID={`role-switch-overlay-ring-${index}`} style={[{ borderColor: color, borderRadius: size / 2, borderWidth: 2, height: size, position: 'absolute', width: size }, style]} testID={`role-switch-overlay-ring-${index}`} />;
}

// Cambiar de rol es cambiar de andarivel: el color del rol nuevo entra desde su
// lado, dice quién sos ahora y sigue de largo. Navega con la pantalla ya tapada,
// así el cambio de contenido no se ve a medias. Montado en app/_layout.jsx.
export function RoleSwitchOverlay() {
  const router = useRouter();
  const pathname = usePathname();
  const animating = useAuthStore((s) => s.roleSwitchAnimating);
  const clearRoleSwitchAnimation = useAuthStore((s) => s.clearRoleSwitchAnimation);
  const [content, setContent] = useState(null);
  const reducedMotion = useReducedMotion();
  // 0 afuera, 1 cubriendo, 2 salió por el otro lado.
  const travel = useSharedValue(0);
  const edge = useSharedValue(0);
  const enter = useSharedValue(0);

  useEffect(() => {
    if (!animating) return undefined;
    setContent(animating);
    // switchRole no manda destino: vale el Inicio, salvo en las pantallas que se
    // adaptan al rol. El modo administración siempre navega.
    const target = animating.targetRoute ?? '/';
    const go = () => {
      if (target !== '/' || !SHARED_ROLE_SCREENS.includes(pathname)) router.replace(target);
    };
    const finish = () => {
      setContent(null);
      clearRoleSwitchAnimation();
    };

    if (reducedMotion) {
      travel.value = 1;
      edge.value = 1;
      enter.value = 1;
      go();
      const timer = setTimeout(finish, REDUCED_MS);
      return () => clearTimeout(timer);
    }

    travel.value = 0;
    edge.value = 0;
    enter.value = 0;
    edge.value = withTiming(1, { duration: IN_MS - 40, easing: Easing.out(Easing.cubic) });
    travel.value = withDelay(40, withTiming(1, { duration: IN_MS, easing: Easing.out(Easing.cubic) }));
    enter.value = withDelay(120, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }));
    const goTimer = setTimeout(go, IN_MS + 60);
    const outTimer = setTimeout(() => {
      edge.value = withTiming(2, { duration: OUT_MS + 50, easing: Easing.inOut(Easing.cubic) });
      travel.value = withTiming(2, { duration: OUT_MS, easing: Easing.inOut(Easing.cubic) }, (done) => {
        if (done) runOnJS(finish)();
      });
    }, IN_MS + HOLD_MS);
    return () => {
      clearTimeout(goTimer);
      clearTimeout(outTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animating]);

  const to = content ? ROLES[content.to] : null;
  const from = content ? ROLES[content.from] : null;
  const side = to && from && to.place < from.place ? -1 : 1;

  const panel = useAnimatedStyle(() => ({ transform: [{ translateX: `${interpolate(travel.value, [0, 1, 2], [101, 0, -101]) * side}%` }] }));
  const strip = useAnimatedStyle(() => ({ transform: [{ translateX: `${interpolate(edge.value, [0, 1, 2], [101, 0, -101]) * side}%` }] }));
  const oldIcon = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, enter.value * 2), transform: [{ translateX: -70 * side * enter.value }] }));
  const newIcon = useAnimatedStyle(() => ({ opacity: Math.max(0, enter.value * 2 - 0.6), transform: [{ translateX: 70 * side * (1 - enter.value) }] }));
  const label = useAnimatedStyle(() => ({ opacity: Math.max(0, enter.value * 2 - 1), transform: [{ translateY: 14 * (1 - enter.value) }] }));

  if (!to || !from) return null;

  return (
    <Animated.View accessibilityLabel={`Ahora estás como ${to.name}`} accessibilityLiveRegion="polite" nativeID="role-switch-overlay" style={{ ...FILL, overflow: 'hidden', pointerEvents: animating ? 'auto' : 'none', zIndex: 100 }} testID="role-switch-overlay">
      <Animated.View nativeID="role-switch-overlay-strip" style={[{ ...FILL, backgroundColor: to.lane }, strip]} testID="role-switch-overlay-strip" />
      <Animated.View nativeID="role-switch-overlay-panel" style={[{ ...FILL, alignItems: 'center', backgroundColor: to.background, justifyContent: 'center' }, panel]} testID="role-switch-overlay-panel">
        {RINGS.map((size, index) => <Ring color={to.lane} index={index} key={size} progress={enter} size={size} />)}
        <Animated.View nativeID="role-switch-overlay-from-icon" style={[{ position: 'absolute' }, oldIcon]} testID="role-switch-overlay-from-icon">
          <MaterialCommunityIcons color={to.ink} name={from.icon} size={64} />
        </Animated.View>
        <Animated.View nativeID="role-switch-overlay-to-icon" style={newIcon} testID="role-switch-overlay-to-icon">
          <MaterialCommunityIcons color={to.ink} name={to.icon} size={72} />
        </Animated.View>
        <Animated.View nativeID="role-switch-overlay-label-slot" style={[{ marginTop: 232, position: 'absolute' }, label]} testID="role-switch-overlay-label-slot">
          <Text className="text-2xl" nativeID="role-switch-overlay-label" style={{ color: to.ink, fontFamily: 'Orbitron_700Bold' }} testID="role-switch-overlay-label">{to.name}</Text>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}
