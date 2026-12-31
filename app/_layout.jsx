import '../nativewind.css';
import '../global.css';

import { useFonts } from 'expo-font';
import { Orbitron_700Bold } from '@expo-google-fonts/orbitron';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { configureReanimatedLogger, ReanimatedLogLevel } from 'react-native-reanimated';
import Toast from 'react-native-toast-message';
import { AppProviders } from '../providers/app-providers.jsx';
import { toastConfig } from '../components/feedback/paceron-toast.jsx';
import { useThemeMode } from '../providers/theme-provider.jsx';
import { darkColors, lightColors } from '../theme/colors.js';
import { PermissionPrompt } from '../components/permissions/permission-prompt.jsx';
import { RoleSwitchOverlay } from '../components/shell/role-switch-overlay.jsx';
import { usePushNotifications } from '../hooks/use-push-notifications.js';
import { isWeb } from '../utils/platform.js';
import { ErrorBoundary } from '../components/shared/error-boundary.jsx';

// `strict: false` -- el logger de Reanimated avisaba "Reading/Writing from
// `value` during component render" en cada boot, en pares, confirmado
// 2026-10-16 que NO viene de código propio (auditados todos los
// useSharedValue alcanzables desde el arranque: AppMobileShell/drawer,
// StreakBanner, SkeletonBlock, AnimatedDropdown, RoleSwitchOverlay,
// SectionCard, ThemeToggle -- los 8 escriben `.value` solo en useEffect y
// leen solo dentro de useAnimatedStyle/interpolate, patrón correcto en
// todos). Falso positivo conocido de react-native-screens leyendo su
// propio shared value de progreso de transición en el primer render de
// cada pantalla del Stack nativo, antes de que el hilo de UI esté listo --
// no hay nada de nuestro lado para parchear. Apaga solo el logger
// (diagnóstico dev-only), no cambia comportamiento de animaciones.
configureReanimatedLogger({ level: ReanimatedLogLevel.warn, strict: false });

// Handler global de errores JS no capturados (2026-10-17, diagnóstico
// temporal) -- pedido real: "sumemos todos los logs posibles... mensajes
// en caso de error, warnings". Esto SOLO atrapa excepciones del lado JS
// (ej. algo que tira dentro de un callback de evento, fuera del árbol de
// render que ya cubre ErrorBoundary) -- un crash NATIVO real como el de
// MapLibre (NullPointerException en Java) no pasa por acá, ese solo se ve
// en logcat. Encadena al handler previo (no lo reemplaza) para no romper
// el comportamiento normal de redbox/crash-reporting en dev.
if (__DEV__) {
  const previousErrorHandler = global.ErrorUtils.getGlobalHandler();
  global.ErrorUtils.setGlobalHandler((error, isFatal) => {
    console.error('[GLOBAL-ERROR]', { isFatal, message: error?.message, stack: error?.stack, t: Date.now() });
    previousErrorHandler(error, isFatal);
  });
}

// Fondo del Stack navigator en sí (no del contenido de cada screen). Sin
// esto, el navigator usa su fondo por defecto (claro) durante la animación
// de transición entre pantallas — se ve como un flash/borde blanco en dark
// mode mientras la pantalla entra/sale deslizando.
function StackNavigator() {
  const { colorScheme } = useThemeMode();
  const backgroundColor = (colorScheme === 'dark' ? darkColors : lightColors).background;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="forgot-password" />
      <Stack.Screen name="reset-password" />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Orbitron_700Bold });
  usePushNotifications();
  // En web el texto se ve enseguida y la fuente del título llega después.
  if (!fontsLoaded && !isWeb) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ErrorBoundary>
        <SafeAreaProvider>
          <AppProviders>
            <StackNavigator />
            <RoleSwitchOverlay />
            <PermissionPrompt />
            <Toast config={toastConfig} topOffset={56} />
          </AppProviders>
        </SafeAreaProvider>
      </ErrorBoundary>
    </GestureHandlerRootView>
  );
}
