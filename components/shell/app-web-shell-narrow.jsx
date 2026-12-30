import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useShellContext } from '../../hooks/use-shell-context.js';
import { isWeb } from '../../utils/platform.js';
import { AdminTotpGateModal } from './admin-totp-gate-modal.jsx';
import { AppTopBar } from './app-top-bar.jsx';
import { NavigationDrawer } from './navigation-drawer.jsx';

// Web de menos de 700 px. Desde ahí, la barra lateral (app-web-shell.jsx).
export function AppWebShellNarrow({ children, pathname }) {
  const shell = useShellContext();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const contentRef = useRef(null);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  useEffect(() => {
    if (!isWeb) return;
    const node = contentRef.current;
    if (!node) return;
    if (drawerOpen) node.setAttribute('inert', '');
    else node.removeAttribute('inert');
  }, [drawerOpen]);

  return (
    <SafeAreaView className="flex-1 bg-paper dark:bg-ink" edges={['top', 'left', 'right']} nativeID="app-web-shell-narrow" testID="app-web-shell-narrow">
      <View aria-hidden={drawerOpen} className="flex-1" nativeID="app-web-shell-narrow-content" ref={contentRef} testID="app-web-shell-narrow-content">
        <AppTopBar {...shell} idPrefix="web-narrow" menuOpen={drawerOpen} onMenuPress={() => setDrawerOpen(true)} />
        <View className="flex-1" nativeID="app-web-shell-narrow-page" testID="app-web-shell-narrow-page">{children}</View>
      </View>
      <NavigationDrawer {...shell} idPrefix="web-narrow" onClose={closeDrawer} open={drawerOpen} pathname={pathname} />
      {shell.showAdmin ? <AdminTotpGateModal {...shell.totpGate} userId={shell.userId} /> : null}
    </SafeAreaView>
  );
}
