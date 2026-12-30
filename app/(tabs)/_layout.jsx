import { Slot, usePathname } from 'expo-router';
import { useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppWebShell } from '../../components/shell/app-web-shell.jsx';
import { AppWebShellNarrow } from '../../components/shell/app-web-shell-narrow.jsx';
import { AppMobileShell } from '../../components/shell/app-mobile-shell.jsx';
import { AppLoadingScreen } from '../../components/shell/app-loading-screen.jsx';
import { isWeb } from '../../utils/platform.js';
import { useAuthStore } from '../../store/auth-store.js';
import { BREAKPOINTS } from '../../theme/tokens.js';

export default function TabsLayout() {
  const pathname = usePathname();
  const hydrated = useAuthStore((s) => s.hydrated);
  const userId = useAuthStore((s) => s.userId);
  const { width } = useWindowDimensions();

  if (!hydrated) return <AppLoadingScreen />;

  // Portada (sin sesión): sin navegación. Trae su propia barra, y el fondo es el
  // verde de su encabezado para que siga detrás de la barra de estado.
  if (pathname === '/' && !userId) {
    return (
      <SafeAreaView className="flex-1 bg-hero" edges={['top']} nativeID="landing-bare-shell" testID="landing-bare-shell">
        <Slot />
      </SafeAreaView>
    );
  }

  if (isWeb) {
    // La barra lateral entra desde 700 px (compacta). El corte de CONTENIDO es
    // otro (1024, useIsNarrowWeb): cada uno responde a su propio espacio.
    const WebShell = width < BREAKPOINTS.side ? AppWebShellNarrow : AppWebShell;
    return (
      <WebShell pathname={pathname}>
        <Slot />
      </WebShell>
    );
  }

  return (
    <AppMobileShell pathname={pathname}>
      <Slot />
    </AppMobileShell>
  );
}
