import { useEffect, useState } from 'react';
import Animated, { Easing, interpolateColor, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useRouter, usePathname } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/auth-store.js';

// admin no es un rol del toggle runner/trainer (ver store/auth-store.js,
// enterAdminMode/exitAdminMode) — es un tercer destino que esta misma
// animación reusa tal cual, índigo para distinguirlo de los dos colores de
// negocio sin competir con ninguno.
const COLOR_BY_ROLE = { runner: '#8cc63e', trainer: '#286447', admin: '#4f46e5' };
const ICON_BY_ROLE = { runner: 'run-fast', trainer: 'whistle', admin: 'shield-crown-outline' };
// Sobre la lima el blanco no contrasta.
const ICON_COLOR_BY_ROLE = { runner: '#111518', trainer: '#ffffff', admin: '#ffffff' };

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

const FADE_MS = 150;
const TOTAL_MS = 1000;
const REDUCED_MS = 300;

// Fullscreen breve al alternar entre corredor/entrenador (switchRole). El
// fondo pasa del color del rol actual al del rol destino, con los íconos de
// ambos roles en cross-fade sobre la misma ventana. Sin texto — solo color
// + ícono, ~1s en total. Montado a nivel global (app/_layout.jsx). No navega
// si el usuario ya está en una de SHARED_ROLE_SCREENS.
export function RoleSwitchOverlay() {
  const router = useRouter();
  const pathname = usePathname();
  const animating = useAuthStore((s) => s.roleSwitchAnimating);
  const clearRoleSwitchAnimation = useAuthStore((s) => s.clearRoleSwitchAnimation);
  const [content, setContent] = useState(null);

  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(0);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!animating) return;

    setContent(animating);
    // targetRoute: '/' para switchRole (no lo manda, el default cubre el
    // comportamiento de siempre) y '/admin'/'/' para entrar/salir del modo
    // admin (ver enterAdminMode/exitAdminMode en auth-store.js). Un destino
    // explícito igual respeta SHARED_ROLE_SCREENS solo cuando ES '/' — el
    // modo admin siempre navega, nunca "se adapta" a la pantalla actual.
    const targetRoute = animating.targetRoute ?? '/';
    if (targetRoute !== '/' || !SHARED_ROLE_SCREENS.includes(pathname)) router.replace(targetRoute);

    if (reducedMotion) {
      progress.value = 1;
      opacity.value = 1;
      const timer = setTimeout(() => {
        opacity.value = 0;
        clearRoleSwitchAnimation();
      }, REDUCED_MS);
      return () => clearTimeout(timer);
    }

    progress.value = 0;
    opacity.value = withTiming(1, { duration: FADE_MS, easing: Easing.out(Easing.cubic) });
    progress.value = withTiming(1, { duration: TOTAL_MS - FADE_MS * 2, easing: Easing.inOut(Easing.cubic) });

    const hideTimer = setTimeout(() => {
      opacity.value = withTiming(0, { duration: FADE_MS, easing: Easing.in(Easing.cubic) }, (finished) => {
        if (finished) runOnJS(clearRoleSwitchAnimation)();
      });
    }, TOTAL_MS - FADE_MS);

    return () => clearTimeout(hideTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animating]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    backgroundColor: content
      ? interpolateColor(progress.value, [0, 1], [COLOR_BY_ROLE[content.from], COLOR_BY_ROLE[content.to]])
      : 'transparent',
  }));

  const fromIconStyle = useAnimatedStyle(() => ({ opacity: 1 - progress.value }));
  const toIconStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  if (!content) return null;

  return (
    <Animated.View
      nativeID="role-switch-overlay"
      style={[
        { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 100, alignItems: 'center', justifyContent: 'center', pointerEvents: animating ? 'auto' : 'none' },
        containerStyle,
      ]}
      testID="role-switch-overlay"
    >
      <Animated.View nativeID="role-switch-overlay-from-icon" style={[{ position: 'absolute' }, fromIconStyle]} testID="role-switch-overlay-from-icon">
        <MaterialCommunityIcons color={ICON_COLOR_BY_ROLE[content.from]} name={ICON_BY_ROLE[content.from]} size={72} />
      </Animated.View>
      <Animated.View nativeID="role-switch-overlay-to-icon" style={toIconStyle} testID="role-switch-overlay-to-icon">
        <MaterialCommunityIcons color={ICON_COLOR_BY_ROLE[content.to]} name={ICON_BY_ROLE[content.to]} size={72} />
      </Animated.View>
    </Animated.View>
  );
}
