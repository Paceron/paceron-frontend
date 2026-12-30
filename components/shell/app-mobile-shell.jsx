import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useShellContext } from '../../hooks/use-shell-context.js';
import { isWeb } from '../../utils/platform.js';
import { AdminTotpGateModal } from './admin-totp-gate-modal.jsx';
import { AppTopBar } from './app-top-bar.jsx';
import { NavigationDrawer } from './navigation-drawer.jsx';

// Alto real de AppTopBar (h-[60px]) — exportado para que cualquier
// posicionamiento absoluto medido contra la ventana completa (ej. DragGhost en
// session-drag-and-drop.jsx) pueda descontarlo: el contenido de cada pantalla
// arranca este tanto más abajo del borde de la ventana, sumado al inset de la
// safe area.
export const MOBILE_TOPBAR_HEIGHT = 60;

export function AppMobileShell({ children, pathname }) {
  const shell = useShellContext();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  return (
    <SafeAreaView className="flex-1 bg-surface-light dark:bg-surface" edges={isWeb ? ['top', 'left', 'right'] : ['top', 'bottom']} nativeID="app-mobile-shell" testID="app-mobile-shell">
      <AppTopBar {...shell} idPrefix="mobile" menuOpen={drawerOpen} onMenuPress={() => setDrawerOpen(true)} />
      <View className="flex-1 bg-paper dark:bg-ink" nativeID="app-mobile-shell-content" testID="app-mobile-shell-content">{children}</View>
      <NavigationDrawer {...shell} idPrefix="mobile" onClose={closeDrawer} open={drawerOpen} pathname={pathname} />
      {shell.showAdmin ? <AdminTotpGateModal {...shell.totpGate} userId={shell.userId} /> : null}
    </SafeAreaView>
  );
}
