import { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getRoutesByRole } from '../../routes/catalog.js';
import { PaceronBrand } from '../brand/paceron-brand.jsx';
import { useThemeColors } from '../../theme/colors.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useUser, usePermissions } from '../../hooks/use-user.js';
import { useMyInvitations } from '../../hooks/use-invitations.js';
import { ThemeToggle } from '../theme/theme-toggle.jsx';
import { RoleBadge } from './role-badge.jsx';
import { RoleSwitchToggle } from '../profile/role-switch-toggle.jsx';
import { AvatarPicker } from '../shared/avatar-picker.jsx';
import { getUserInitials } from '../../utils/user-initials.js';
import { usePendingRequestsCount } from '../../hooks/use-join-requests.js';
import { useGamificationBadge } from '../../hooks/use-gamification-badge.js';
import { IconButton } from '../shared/icon-button.jsx';
import { AdminTotpGateModal } from './admin-totp-gate-modal.jsx';

const isWeb = Platform.OS === 'web';
const ANIMATION_CONFIG = { duration: 280, easing: Easing.out(Easing.cubic) };

// Alto real de TopAppBar (h-[60px] más abajo) — exportado para que
// cualquier posicionamiento absoluto medido contra la ventana completa
// (ej. DragGhost en session-drag-and-drop.jsx) pueda descontar este
// offset: el contenido de cada pantalla arranca este tanto más abajo del
// borde real de la ventana, sumado al inset de la safe area.
export const MOBILE_TOPBAR_HEIGHT = 60;

function TopAppBar({ onTogglePress, open }) {
  return (
    <View
      className="h-[60px] w-full flex-row items-center justify-center border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-surface"
      nativeID="mobile-topbar"
      style={{ zIndex: 70 }}
      testID="mobile-topbar"
    >
      <IconButton
        accessibilityState={{ expanded: open }}
        className="absolute left-4"
        icon={open ? 'close' : 'menu'}
        iconSize={24}
        idPrefix="mobile-topbar-menu-toggle"
        label={open ? 'Cerrar menú' : 'Abrir menú'}
        onPress={onTogglePress}
      />
      <View className="flex-row items-center gap-3" nativeID="mobile-topbar-brand" testID="mobile-topbar-brand">
        <PaceronBrand size={18} />
      </View>
    </View>
  );
}

function NavigationDrawer({ open, pathname, onClose }) {
  const router = useRouter();
  const colors = useThemeColors();
  const { width } = useWindowDimensions();

  const userId = useAuthStore((s) => s.userId);
  const { user } = useUser(userId);
  const logout = useAuthStore((s) => s.logout);
  const [loggingOut, setLoggingOut] = useState(false);
  const activeRole = useAuthStore((s) => s.activeRole);
  const { roles } = usePermissions(userId);
  const hasTrainerRole = roles.some((r) => r.name === 'entrenador');
  const hasPlatformAdminRole = roles.some((r) => r.name === 'admin');
  const [totpGateVisible, setTotpGateVisible] = useState(false);

  // activeRole, no un userRole estático que nunca llegó a existir en el
  // modelo real (el backend no trackea "el" rol, solo el conjunto
  // asignado) — así "Mis planes"/"Planes de entrenamiento" cambian solos
  // al switchear de rol, igual que el resto de los gates de esta pantalla.
  const routes = getRoutesByRole(activeRole);

  const { invitations: myInvitations } = useMyInvitations(user?.userId, user?.email);
  const myInvitationsCount = myInvitations.length;
  const pendingRequestsCount = usePendingRequestsCount(activeRole === 'trainer');
  const notificationsBadgeCount = activeRole === 'trainer' ? pendingRequestsCount : myInvitationsCount;
  const { hasUnseen: gamificationHasUnseen } = useGamificationBadge();

  const translateX = useSharedValue(-width);

  useEffect(() => {
    translateX.value = withTiming(open ? 0 : -width, ANIMATION_CONFIG);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, width]);

  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [open, onClose]);

  const drawerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const goTo = (href) => {
    router.push(href);
    onClose();
  };

  // El drawer sigue montado cuando está cerrado (translateX, ver nota
  // "Drawer de navegación cerrado" en CLAUDE.md) -- el estado del gate
  // sobrevive el cierre de la fila que lo dispara, a diferencia del
  // DropdownMenu de la web shell (se desmonta, por eso ahí el gate vive un
  // nivel más arriba, en AppWebShell). SIEMPRE se abre -- el modal decide
  // adentro si hace falta alta o solo verificación (D9, modulo-administrador-sistema).
  const handleEnterAdminMode = () => {
    setTotpGateVisible(true);
    onClose();
  };

  const handleTotpVerified = () => {
    setTotpGateVisible(false);
    useAuthStore.getState().enterAdminMode();
  };

  // logout() ahora pega al backend (revoca el refresh token) antes de
  // limpiar el estado local — sin esperar esa promesa, el replace a '/'
  // corría con el usuario todavía autenticado en el store y la ruta raíz
  // mostraba Home un instante antes de reaccionar al logout real.
  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    await logout();
    setLoggingOut(false);
    onClose();
    router.replace('/');
  };

  return (
    <>
      <Animated.View
        accessibilityElementsHidden={!open}
        aria-hidden={!open}
        importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
        nativeID="mobile-drawer-panel"
        pointerEvents={open ? 'auto' : 'none'}
        style={[
          { position: 'absolute', top: 0, bottom: 0, left: 0, width, zIndex: 60 },
          drawerAnimatedStyle,
        ]}
        testID="mobile-drawer-panel"
      >
        <View className="flex-1 bg-white dark:bg-surface" nativeID="mobile-drawer" testID="mobile-drawer">
          <SafeAreaView className="flex-1" edges={['top', 'bottom']} nativeID="mobile-drawer-safe-area" testID="mobile-drawer-safe-area">
            <View className="flex-1" nativeID="mobile-drawer-body" style={{ paddingTop: 60 }} testID="mobile-drawer-body">
              {user ? (
                <>
                  <Pressable
                    className="flex-row items-center gap-3 border-b border-slate-200 px-5 py-4 hover:bg-slate-100 active:opacity-70 dark:border-slate-800 dark:hover:bg-slate-800"
                    nativeID="mobile-drawer-profile-row"
                    onPress={() => goTo('/profile')}
                    testID="mobile-drawer-profile-row"
                  >
                    <AvatarPicker
                      accessibilityLabel="Ver perfil"
                      fallbackIcon="account"
                      idPrefix="mobile-drawer-profile-avatar"
                      initials={getUserInitials(user)}
                      size={40}
                      uri={user.photoUrl}
                    />
                    <View className="flex-1 flex-row items-center gap-2" nativeID="mobile-drawer-profile-info" testID="mobile-drawer-profile-info">
                      <Text className="text-sm font-semibold text-slate-900 dark:text-white" nativeID="mobile-drawer-user-name" testID="mobile-drawer-user-name">{user.name}</Text>
                      <RoleBadge role={activeRole} />
                    </View>
                    <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-right" size={20} />
                  </Pressable>

                </>
              ) : (
                <View className="border-b border-slate-200 px-5 py-4 dark:border-slate-800" nativeID="mobile-drawer-guest-row" testID="mobile-drawer-guest-row">
                  <Pressable
                    className="h-11 items-center justify-center rounded-full bg-primary hover:opacity-90 active:opacity-80"
                    nativeID="mobile-drawer-login-button"
                    onPress={() => { router.push('/login'); onClose(); }}
                    testID="mobile-drawer-login-button"
                  >
                    <Text className="text-sm font-semibold uppercase tracking-wide text-[#111518]" nativeID="mobile-drawer-login-button-label" testID="mobile-drawer-login-button-label">Ingresar</Text>
                  </Pressable>
                </View>
              )}

              {user && hasTrainerRole && (
                <View className="items-center border-b border-slate-200 px-5 py-2 dark:border-slate-800" nativeID="mobile-drawer-role-switch-row" testID="mobile-drawer-role-switch-row">
                  <RoleSwitchToggle idPrefix="mobile-drawer-role-switch-toggle" onClose={onClose} wide />
                </View>
              )}

              {user && hasPlatformAdminRole && (
                <Pressable
                  className="flex-row items-center gap-3 border-b border-slate-200 px-5 py-3 hover:bg-slate-100 active:opacity-70 dark:border-slate-800 dark:hover:bg-slate-800"
                  nativeID="mobile-drawer-admin-row"
                  onPress={handleEnterAdminMode}
                  testID="mobile-drawer-admin-row"
                >
                  <MaterialCommunityIcons color={colors.onSurfaceVariant} name="shield-crown-outline" size={18} />
                  <Text className="text-sm font-medium text-slate-700 dark:text-slate-200" nativeID="mobile-drawer-admin-label" testID="mobile-drawer-admin-label">Administración</Text>
                </Pressable>
              )}

              {user && (
                <View className="flex-row border-b border-slate-200 dark:border-slate-800" nativeID="mobile-drawer-quick-actions-row" testID="mobile-drawer-quick-actions-row">
                  <Pressable
                    className="flex-1 flex-row items-center justify-center gap-2 border-r border-slate-200 py-2.5 hover:bg-slate-100 active:opacity-70 dark:border-slate-800 dark:hover:bg-slate-800"
                    nativeID="mobile-drawer-settings-row"
                    onPress={() => goTo('/settings')}
                    testID="mobile-drawer-settings-row"
                  >
                    <MaterialCommunityIcons color={colors.onSurfaceVariant} name="cog-outline" size={18} />
                    <Text className="text-sm font-medium text-slate-700 dark:text-slate-200" nativeID="mobile-drawer-settings-label" testID="mobile-drawer-settings-label">Ajustes</Text>
                  </Pressable>
                  <Pressable
                    className={`flex-1 flex-row items-center justify-center gap-2 py-2.5 hover:bg-slate-100 active:opacity-70 dark:hover:bg-slate-800 ${activeRole === 'runner' || activeRole === 'trainer' ? 'border-r border-slate-200 dark:border-slate-800' : ''}`}
                    nativeID="mobile-drawer-notifications-row"
                    onPress={() => goTo('/notifications')}
                    testID="mobile-drawer-notifications-row"
                  >
                    <View className="relative" nativeID="mobile-drawer-notifications-icon-wrapper" testID="mobile-drawer-notifications-icon-wrapper">
                      <MaterialCommunityIcons color={colors.onSurfaceVariant} name="bell-outline" size={18} />
                      {notificationsBadgeCount > 0 && (
                        <View className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-red-500" nativeID="mobile-drawer-notifications-badge" testID="mobile-drawer-notifications-badge" />
                      )}
                    </View>
                    <Text className="text-sm font-medium text-slate-700 dark:text-slate-200" nativeID="mobile-drawer-notifications-label" testID="mobile-drawer-notifications-label">Notificaciones</Text>
                  </Pressable>
                  {/* Gamificación es un módulo pensado para corredores --
                      oculto para entrenador a propósito (pedido real,
                      2026-10-15), reversible: solo este guard de `activeRole`. */}
                  {/* Asistente de IA (feature/ai-assistant-chat): solo entrenador, ocupa
                      el lugar que Logros ocupa para el corredor. */}
                  {activeRole === 'trainer' && (
                    <Pressable
                      className="flex-1 flex-row items-center justify-center gap-2 py-2.5 hover:bg-slate-100 active:opacity-70 dark:hover:bg-slate-800"
                      nativeID="mobile-drawer-assistant-row"
                      onPress={() => goTo('/assistant')}
                      testID="mobile-drawer-assistant-row"
                    >
                      <MaterialCommunityIcons color={colors.onSurfaceVariant} name="robot-outline" size={18} />
                      <Text className="text-sm font-medium text-slate-700 dark:text-slate-200" nativeID="mobile-drawer-assistant-label" testID="mobile-drawer-assistant-label">Asistente</Text>
                    </Pressable>
                  )}
                  {activeRole === 'runner' && (
                    <Pressable
                      className="flex-1 flex-row items-center justify-center gap-2 py-2.5 hover:bg-slate-100 active:opacity-70 dark:hover:bg-slate-800"
                      nativeID="mobile-drawer-achievements-row"
                      onPress={() => goTo('/achievements')}
                      testID="mobile-drawer-achievements-row"
                    >
                      <View className="relative" nativeID="mobile-drawer-achievements-icon-wrapper" testID="mobile-drawer-achievements-icon-wrapper">
                        <MaterialCommunityIcons color={colors.onSurfaceVariant} name="trophy-outline" size={18} />
                        {gamificationHasUnseen && (
                          <View className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-red-500" nativeID="mobile-drawer-achievements-badge" testID="mobile-drawer-achievements-badge" />
                        )}
                      </View>
                      <Text className="text-sm font-medium text-slate-700 dark:text-slate-200" nativeID="mobile-drawer-achievements-label" testID="mobile-drawer-achievements-label">Logros</Text>
                    </Pressable>
                  )}
                </View>
              )}

              {user && (
                <ScrollView className="flex-1 px-2 py-4" nativeID="mobile-drawer-routes" testID="mobile-drawer-routes">
                  {routes.map((route) => {
                    if (route.name === 'notifications') return null;

                    const isActive = pathname === route.href;

                    return (
                      <Pressable
                        key={route.name}
                        className={`mb-0.5 flex-row items-center gap-3 rounded-xl border-l-4 px-3 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 active:opacity-90 ${
                          isActive ? 'border-primary bg-primary-tint-subtle dark:bg-primary/10' : 'border-transparent bg-transparent'
                        }`}
                        nativeID={`mobile-drawer-route-${route.name}`}
                        onPress={() => goTo(route.href)}
                        testID={`mobile-drawer-route-${route.name}`}
                      >
                        <MaterialCommunityIcons
                          color={isActive ? colors.primary : colors.onSurfaceVariant}
                          name={route.icon ?? 'circle-small'}
                          size={22}
                        />
                        <Text
                          className={`text-sm font-semibold ${
                            isActive ? 'text-on-primary-tint dark:text-primary' : 'text-slate-600 dark:text-slate-300'
                          }`}
                          nativeID={`mobile-drawer-route-label-${route.name}`}
                          testID={`mobile-drawer-route-label-${route.name}`}
                        >
                          {route.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              )}

              <View className="flex-row items-center justify-between border-b border-t border-slate-200 px-5 py-2 dark:border-slate-800" nativeID="mobile-drawer-theme-row" testID="mobile-drawer-theme-row">
                <View className="flex-row items-center gap-3" nativeID="mobile-drawer-theme-label-group" testID="mobile-drawer-theme-label-group">
                  <MaterialCommunityIcons color={colors.onSurfaceVariant} name="theme-light-dark" size={20} />
                  <Text className="text-sm font-medium text-slate-700 dark:text-slate-200" nativeID="mobile-drawer-theme-label" testID="mobile-drawer-theme-label">Tema</Text>
                </View>
                <ThemeToggle />
              </View>

              {user && (
                <View className="p-3" nativeID="mobile-drawer-logout-row" testID="mobile-drawer-logout-row">
                  <Pressable
                    className="flex-row items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-red-50 active:opacity-80 dark:hover:bg-red-900/20 disabled:opacity-60"
                    disabled={loggingOut}
                    nativeID="mobile-drawer-logout-button"
                    onPress={handleLogout}
                    testID="mobile-drawer-logout-button"
                  >
                    {loggingOut ? (
                      <ActivityIndicator color={colors.error} size="small" />
                    ) : (
                      <MaterialCommunityIcons color={colors.error} name="logout" size={20} />
                    )}
                    <Text className="text-sm font-semibold text-red-600 dark:text-red-400" nativeID="mobile-drawer-logout-label" testID="mobile-drawer-logout-label">
                      {loggingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          </SafeAreaView>
        </View>
      </Animated.View>
      {user && hasPlatformAdminRole && (
        <AdminTotpGateModal onCancel={() => setTotpGateVisible(false)} onVerified={handleTotpVerified} userId={userId} visible={totpGateVisible} />
      )}
    </>
  );
}

export function AppMobileShell({ children, pathname }) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <SafeAreaView
      className="flex-1 bg-white dark:bg-surface"
      edges={isWeb ? ['top', 'left', 'right'] : ['top', 'bottom']}
      nativeID="app-mobile-shell"
      testID="app-mobile-shell"
    >
      <TopAppBar onTogglePress={() => setDrawerOpen((v) => !v)} open={drawerOpen} />
      <NavigationDrawer onClose={() => setDrawerOpen(false)} open={drawerOpen} pathname={pathname} />
      <View className="flex-1" nativeID="app-mobile-shell-content" testID="app-mobile-shell-content">{children}</View>
    </SafeAreaView>
  );
}
