import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { PaceronBrand } from '../brand/paceron-brand.jsx';
import { ThemeToggle } from '../theme/theme-toggle.jsx';

// Shell visual compartido por las pantallas de auth (login, register, forgot
// password, reset password): fade-in con Reanimated, card centrada con
// logo+wordmark, botón "Volver" que usa el stack real de router (no estado
// propio) — cae a "/" si no hay historial. Extraído de login-screen.jsx y
// register-screen.jsx, mismas clases exactas, sin cambio visual.
// `cardClassName` cubre lo que variaba entre esas dos pantallas (ancho máximo
// y padding) — todo lo demás es fijo.
//
// NO usa `ScreenCard` (ver docs/superpowers/specs/2026-10-31-visual-design-
// refresh-design.md) a propósito -- evaluado en la Tarea 11 de ese plan.
// `cardClassName` empaqueta ancho Y padding juntos como un solo string, y dos
// call sites (register-screen.jsx, reset-password-screen.jsx) lo varían por
// plataforma (`isWeb ? 'max-w-4xl py-8 px-6' : 'max-w-md py-8 px-6'`) -- un
// padding que cambia por plataforma, no solo el ancho que `maxWidthClassName`
// de `ScreenCard` cubre. Además el botón "Volver" y el logo viven DENTRO de
// la card, antes de `children` -- `ScreenCard` no tiene slot para contenido
// no-children. Reemplazarlo habría significado enhebrar un prop más para
// imitar lo que esta card ya hace. Sí se alinearon a mano los 3 valores de
// color que se habían desviado de la paleta nueva: sin `shadow-lg` (ningún
// nivel lleva sombra), sin borde en claro (el salto slate-300->blanco ya se
// lee solo), y borde oscuro por el token `surface-2` en vez del literal
// `slate-800` (mismo valor hoy, pero el resto de la app ya referencia el
// token, no el literal, para no desincronizarse si el token vuelve a cambiar).
export function AuthCardShell({ cardClassName = 'max-w-md p-6', children }) {
  const router = useRouter();
  const colors = useThemeColors();

  const opacity = useSharedValue(0);
  const translateY = useSharedValue(16);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 350, easing: Easing.out(Easing.cubic) });
    translateY.value = withTiming(0, { duration: 350, easing: Easing.out(Easing.cubic) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-paper dark:bg-ink" edges={['top', 'bottom']} nativeID="auth-card-shell-safe-area" testID="auth-card-shell-safe-area">
      {/* Row en flujo normal, no `position: absolute` — un toggle absoluto
          colisionaba con la status bar en mobile nativo (mismo bug y mismo
          arreglo que app/(tabs)/_layout.jsx para la landing sin sesión). */}
      <View className="flex-row justify-end px-4 py-2" nativeID="auth-card-shell-theme-toggle" testID="auth-card-shell-theme-toggle">
        <ThemeToggle />
      </View>

      <KeyboardAwareScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        enableOnAndroid
        extraScrollHeight={24}
      >
        <Animated.View style={[{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 48 }, animatedStyle]} nativeID="auth-card-shell-animated-wrapper" testID="auth-card-shell-animated-wrapper">
          <View className={`w-full ${cardClassName} rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface`} nativeID="auth-card-shell-card" testID="auth-card-shell-card">
            <Pressable
              className="-ml-2 mb-4 flex-row items-center gap-1.5 self-start rounded-lg px-2 py-1.5 hover:bg-surface-light-3 active:opacity-70 dark:hover:bg-slate-800"
              onPress={handleBack}
              nativeID="auth-card-shell-back-button"
              testID="auth-card-shell-back-button"
            >
              <MaterialCommunityIcons color={colors.onSurfaceVariant} name="arrow-left" size={16} />
              <Text className="text-sm text-muted-light dark:text-slate-300" nativeID="auth-card-shell-back-button-label" testID="auth-card-shell-back-button-label">Volver</Text>
            </Pressable>

            <View className="mb-6 items-start" nativeID="auth-card-shell-logo-wrapper" testID="auth-card-shell-logo-wrapper">
              <PaceronBrand size={24} />
            </View>

            {children}
          </View>
        </Animated.View>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}
