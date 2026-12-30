import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { PaceronBrand } from '../brand/paceron-brand.jsx';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useAuthStore } from '../../store/auth-store.js';
import { usePermissions } from '../../hooks/use-user.js';
import { ThemeToggle } from '../theme/theme-toggle.jsx';
import { RoleSwitchToggle } from '../profile/role-switch-toggle.jsx';
import { AnimatedDropdown } from '../shared/animated-dropdown.jsx';
import { useShellContext } from '../../hooks/use-shell-context.js';
import { Button } from '../shared/button.jsx';
import { AppSideNav } from './app-side-nav.jsx';
import { useSideNav } from '../../hooks/use-side-nav.js';
import { LAYOUT } from '../../theme/tokens.js';
import { AdminTotpGateModal } from './admin-totp-gate-modal.jsx';

function DropdownMenu({ onClose, onRequestAdminEntry }) {
  const router = useRouter();
  const colors = useThemeColors();
  const userId = useAuthStore((s) => s.userId);
  const { roles } = usePermissions(userId);
  const hasTrainerRole = roles.some((r) => r.name === 'entrenador');
  const hasPlatformAdminRole = roles.some((r) => r.name === 'admin');
  const [loggingOut, setLoggingOut] = useState(false);

  const handleEnterAdminMode = () => {
    onRequestAdminEntry();
    onClose();
  };

  // logout() ahora pega al backend (revoca el refresh token) antes de
  // limpiar el estado local — sin esperar esa promesa, el replace a '/'
  // corría con el usuario todavía autenticado en el store y la ruta raíz
  // mostraba Home un instante antes de reaccionar al logout real.
  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    await useAuthStore.getState().logout();
    setLoggingOut(false);
    onClose();
    router.replace('/');
  };

  return (
    <View className="w-64" nativeID="web-shell-dropdown-menu" testID="web-shell-dropdown-menu">
      <View className="overflow-hidden rounded-xl border border-line-light bg-surface-light shadow-2xl dark:border-slate-800 dark:bg-surface-2" nativeID="web-shell-dropdown-menu-panel" testID="web-shell-dropdown-menu-panel">
        {hasTrainerRole && (
          <>
            <View className="items-center px-3 py-3" nativeID="web-shell-dropdown-role-switch-row" testID="web-shell-dropdown-role-switch-row">
              <RoleSwitchToggle idPrefix="web-shell-dropdown-role-switch-toggle" onClose={onClose} />
            </View>
            <View className="mx-4 border-t border-line-light dark:border-slate-800" nativeID="web-shell-dropdown-divider-role" testID="web-shell-dropdown-divider-role" />
          </>
        )}

        {hasPlatformAdminRole && (
          <>
            <Pressable
              className="flex-row items-center gap-3 px-4 py-3.5 hover:bg-surface-light-3 dark:hover:bg-slate-800 active:bg-surface-light-2 dark:active:bg-slate-800/50 transition-colors duration-150"
              nativeID="web-shell-dropdown-admin-link"
              onPress={handleEnterAdminMode}
              testID="web-shell-dropdown-admin-link"
            >
              <MaterialCommunityIcons name="shield-crown-outline" size={18} color={colors.onSurfaceVariant} />
              <Text className="flex-1 text-sm font-medium text-on-light dark:text-white" nativeID="web-shell-dropdown-admin-link-label" testID="web-shell-dropdown-admin-link-label">Administración</Text>
            </Pressable>
            <View className="mx-4 border-t border-line-light dark:border-slate-800" nativeID="web-shell-dropdown-divider-admin" testID="web-shell-dropdown-divider-admin" />
          </>
        )}

        <View className="flex-row items-center justify-between px-4 py-3.5" nativeID="web-shell-dropdown-theme-row" testID="web-shell-dropdown-theme-row">
          <View className="flex-row items-center gap-3" nativeID="web-shell-dropdown-theme-label-group" testID="web-shell-dropdown-theme-label-group">
            <MaterialCommunityIcons name="theme-light-dark" size={18} color={colors.onSurfaceVariant} />
            <Text className="text-sm font-medium text-on-light dark:text-white" nativeID="web-shell-dropdown-theme-label" testID="web-shell-dropdown-theme-label">Tema</Text>
          </View>
          <ThemeToggle />
        </View>

        <View className="mx-4 border-t border-line-light dark:border-slate-800" nativeID="web-shell-dropdown-divider-theme" testID="web-shell-dropdown-divider-theme" />

        <Pressable
          className="flex-row items-center gap-3 px-4 py-3.5 hover:bg-surface-light-3 dark:hover:bg-slate-800 active:bg-surface-light-2 dark:active:bg-slate-800/50 transition-colors duration-150"
          nativeID="web-shell-dropdown-profile-link"
          onPress={() => { router.push('/profile'); onClose(); }}
          testID="web-shell-dropdown-profile-link"
        >
          <MaterialCommunityIcons name="account-circle" size={18} color={colors.onSurfaceVariant} />
          <Text className="flex-1 text-sm font-medium text-on-light dark:text-white" nativeID="web-shell-dropdown-profile-link-label" testID="web-shell-dropdown-profile-link-label">Ver perfil</Text>
        </Pressable>

        <View className="mx-4 border-t border-line-light dark:border-slate-800" nativeID="web-shell-dropdown-divider-settings-above" testID="web-shell-dropdown-divider-settings-above" />

        <Pressable
          className="flex-row items-center gap-3 px-4 py-3.5 hover:bg-surface-light-3 dark:hover:bg-slate-800 active:bg-surface-light-2 dark:active:bg-slate-800/50 transition-colors duration-150"
          nativeID="web-shell-dropdown-settings-link"
          onPress={() => { router.push('/settings'); onClose(); }}
          testID="web-shell-dropdown-settings-link"
        >
          <MaterialCommunityIcons name="cog-outline" size={18} color={colors.onSurfaceVariant} />
          <Text className="flex-1 text-sm font-medium text-on-light dark:text-white" nativeID="web-shell-dropdown-settings-link-label" testID="web-shell-dropdown-settings-link-label">Ajustes</Text>
        </Pressable>

        <View className="mx-4 border-t border-line-light dark:border-slate-800" nativeID="web-shell-dropdown-divider-profile" testID="web-shell-dropdown-divider-profile" />

        <Pressable
          className="flex-row items-center gap-3 px-4 py-3.5 hover:bg-rose-50 dark:hover:bg-rose-900/20 active:bg-rose-50 dark:active:bg-rose-900/20 transition-colors duration-150 disabled:opacity-60"
          disabled={loggingOut}
          nativeID="web-shell-dropdown-logout"
          onPress={handleLogout}
          testID="web-shell-dropdown-logout"
        >
          {loggingOut ? (
            <ActivityIndicator color={colors.error} size="small" />
          ) : (
            <MaterialCommunityIcons name="logout" size={18} color={colors.error} />
          )}
          <Text className="text-sm font-semibold text-rose-700 dark:text-rose-400" nativeID="web-shell-dropdown-logout-label" testID="web-shell-dropdown-logout-label">
            {loggingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

// Sin sesión no hay a dónde navegar: marca, tema e ingreso.
function GuestTopBar() {
  const router = useRouter();
  return (
    <View className="h-[60px] w-full flex-row items-center justify-between border-b border-line-light bg-surface-light px-4 dark:border-slate-800 dark:bg-surface" nativeID="web-shell-topbar" testID="web-shell-topbar">
      <Pressable accessibilityLabel="Paceron, ir a Inicio" accessibilityRole="link" nativeID="web-shell-topbar-brand" onPress={() => router.replace('/')} testID="web-shell-topbar-brand">
        <PaceronBrand size={16} />
      </Pressable>
      <View className="flex-row items-center gap-3" nativeID="web-shell-topbar-guest-actions" testID="web-shell-topbar-guest-actions">
        <ThemeToggle />
        <Button idPrefix="web-shell-topbar-login-button" label="Ingresar" level="primary" onPress={() => router.push('/login')} />
      </View>
    </View>
  );
}

// Web de 700 px o más: barra lateral y contenido.
export function AppWebShell({ children, pathname }) {
  const shell = useShellContext();
  const { canToggle, toggle, wide } = useSideNav();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <SafeAreaView className="flex-1 bg-paper dark:bg-ink" edges={['top', 'bottom']} nativeID="web-shell-safe-area" testID="web-shell-safe-area">
      <View className={`flex-1 ${shell.isGuest ? '' : 'flex-row'}`} nativeID="web-shell-root" testID="web-shell-root">
        {shell.isGuest ? <GuestTopBar /> : (
          <AppSideNav {...shell} canToggle={canToggle} onOpenUserMenu={() => setMenuOpen(true)} onToggle={toggle} pathname={pathname} userMenuOpen={menuOpen} wide={wide} />
        )}
        <View className="flex-1" nativeID="web-shell-content" testID="web-shell-content">{children}</View>
        {shell.isGuest ? null : (
          // Vive acá y no en DropdownMenu, que se desmonta al cerrarse: el
          // segundo factor tiene que sobrevivir al menú que lo dispara.
          <AnimatedDropdown anchorStyle={{ bottom: 12, left: (wide ? LAYOUT.sidebar.expanded : LAYOUT.sidebar.compact) + 8 }} onClose={closeMenu} open={menuOpen}>
            <DropdownMenu onClose={closeMenu} onRequestAdminEntry={shell.onOpenAdmin} />
          </AnimatedDropdown>
        )}
        {shell.showAdmin ? <AdminTotpGateModal {...shell.totpGate} userId={shell.userId} /> : null}
      </View>
    </SafeAreaView>
  );
}
