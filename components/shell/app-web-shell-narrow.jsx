import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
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
import { isWeb } from '../../utils/platform.js';

const ANIMATION_CONFIG = { duration: 280, easing: Easing.out(Easing.cubic) };

function TopBarNarrow({ onTogglePress, open }) {
  return (
    <View
      className="h-[60px] w-full flex-row items-center justify-center border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-surface"
      nativeID="web-narrow-topbar"
      style={{ zIndex: 70 }}
      testID="web-narrow-topbar"
    >
      <IconButton
        accessibilityState={{ expanded: open }}
        className="absolute left-4"
        icon={open ? 'close' : 'menu'}
        iconSize={24}
        idPrefix="web-narrow-topbar-menu-toggle"
        label={open ? 'Cerrar menú' : 'Abrir menú'}
        onPress={onTogglePress}
      />
      <View className="flex-row items-center gap-3" nativeID="web-narrow-topbar-brand" testID="web-narrow-topbar-brand">
        <PaceronBrand size={18} />
      </View>
    </View>
  );
}

function NavigationDrawerNarrow({ open, pathname, onClose }) {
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

  // Con el drawer cerrado el panel queda fuera de pantalla por `translateX`,
  // pero en web sus controles seguían en el orden de tabulación. Se oculta de
  // verdad (visibility) recién cuando termina la animación de cierre, y se
  // muestra al abrir antes de animar, así no se pierde el deslizamiento.
  const [renderedOnWeb, setRenderedOnWeb] = useState(open);

  useEffect(() => {
    if (open) {
      setRenderedOnWeb(true);
      return undefined;
    }
    const timer = setTimeout(() => setRenderedOnWeb(false), ANIMATION_CONFIG.duration);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!isWeb || !open || typeof document === 'undefined') return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose, open]);

  const drawerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const goTo = (href) => {
    router.push(href);
    onClose();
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
    <Animated.View
      accessibilityElementsHidden={!open}
      aria-hidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      nativeID="web-narrow-drawer-panel"
      pointerEvents={open ? 'auto' : 'none'}
      style={[
        { position: 'absolute', top: 0, bottom: 0, left: 0, width, zIndex: 60 },
        isWeb && !renderedOnWeb ? { visibility: 'hidden' } : null,
        drawerAnimatedStyle,
      ]}
      testID="web-narrow-drawer-panel"
    >
      <View className="flex-1 bg-white dark:bg-surface" nativeID="web-narrow-drawer" testID="web-narrow-drawer">
        <SafeAreaView className="flex-1" edges={['top', 'left', 'right', 'bottom']} nativeID="web-narrow-drawer-safe-area" testID="web-narrow-drawer-safe-area">
          <View className="flex-1" nativeID="web-narrow-drawer-body" style={{ paddingTop: 60 }} testID="web-narrow-drawer-body">
            {user ? (
              <>
                <Pressable
                  className="flex-row items-center gap-3 border-b border-slate-200 px-5 py-4 hover:bg-slate-100 active:opacity-70 dark:border-slate-800 dark:hover:bg-slate-800"
                  nativeID="web-narrow-drawer-profile-row"
                  onPress={() => goTo('/profile')}
                  testID="web-narrow-drawer-profile-row"
                >
                  <AvatarPicker
                    accessibilityLabel="Ver perfil"
                    fallbackIcon="account"
                    idPrefix="web-narrow-drawer-profile-avatar"
                    initials={getUserInitials(user)}
                    size={40}
                    uri={user.photoUrl}
                  />
                  <View className="flex-1 flex-row items-center gap-2" nativeID="web-narrow-drawer-profile-info" testID="web-narrow-drawer-profile-info">
                    <Text className="text-sm font-semibold text-slate-900 dark:text-white" nativeID="web-narrow-drawer-user-name" testID="web-narrow-drawer-user-name">{user.name}</Text>
                    <RoleBadge role={activeRole} />
                  </View>
                  <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-right" size={20} />
                </Pressable>

              </>
            ) : (
              <View className="border-b border-slate-200 px-5 py-4 dark:border-slate-800" nativeID="web-narrow-drawer-guest-row" testID="web-narrow-drawer-guest-row">
                <Pressable
                  className="h-11 items-center justify-center rounded-full bg-primary hover:opacity-90 active:opacity-80"
                  nativeID="web-narrow-drawer-login-button"
                  onPress={() => { router.push('/login'); onClose(); }}
                  testID="web-narrow-drawer-login-button"
                >
                  <Text className="text-sm font-semibold uppercase tracking-wide text-[#111518]" nativeID="web-narrow-drawer-login-button-label" testID="web-narrow-drawer-login-button-label">Ingresar</Text>
                </Pressable>
              </View>
            )}

            {user && hasTrainerRole && (
              <View className="items-center border-b border-slate-200 px-5 py-2 dark:border-slate-800" nativeID="web-narrow-drawer-role-switch-row" testID="web-narrow-drawer-role-switch-row">
                <RoleSwitchToggle idPrefix="web-narrow-drawer-role-switch-toggle" onClose={onClose} wide />
              </View>
            )}

            {user && (
              <View className="flex-row border-b border-slate-200 dark:border-slate-800" nativeID="web-narrow-drawer-quick-actions-row" testID="web-narrow-drawer-quick-actions-row">
                <Pressable
                  className="flex-1 flex-row items-center justify-center gap-2 border-r border-slate-200 py-2.5 hover:bg-slate-100 active:opacity-70 dark:border-slate-800 dark:hover:bg-slate-800"
                  nativeID="web-narrow-drawer-settings-row"
                  onPress={() => goTo('/settings')}
                  testID="web-narrow-drawer-settings-row"
                >
                  <MaterialCommunityIcons color={colors.onSurfaceVariant} name="cog-outline" size={18} />
                  <Text className="text-sm font-medium text-slate-700 dark:text-slate-200" nativeID="web-narrow-drawer-settings-label" testID="web-narrow-drawer-settings-label">Ajustes</Text>
                </Pressable>
                <Pressable
                  className={`flex-1 flex-row items-center justify-center gap-2 py-2.5 hover:bg-slate-100 active:opacity-70 dark:hover:bg-slate-800 ${activeRole === 'runner' || activeRole === 'trainer' ? 'border-r border-slate-200 dark:border-slate-800' : ''}`}
                  nativeID="web-narrow-drawer-notifications-row"
                  onPress={() => goTo('/notifications')}
                  testID="web-narrow-drawer-notifications-row"
                >
                  <View className="relative" nativeID="web-narrow-drawer-notifications-icon-wrapper" testID="web-narrow-drawer-notifications-icon-wrapper">
                    <MaterialCommunityIcons color={colors.onSurfaceVariant} name="bell-outline" size={18} />
                    {notificationsBadgeCount > 0 && (
                      <View className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-red-500" nativeID="web-narrow-drawer-notifications-badge" testID="web-narrow-drawer-notifications-badge" />
                    )}
                  </View>
                  <Text className="text-sm font-medium text-slate-700 dark:text-slate-200" nativeID="web-narrow-drawer-notifications-label" testID="web-narrow-drawer-notifications-label">Notificaciones</Text>
                </Pressable>
                {/* Gamificación es un módulo pensado para corredores --
                    oculto para entrenador a propósito (pedido real,
                    2026-10-15), reversible: solo este guard de `activeRole`. */}
                {/* Asistente de IA (feature/ai-assistant-chat): solo entrenador, ocupa
                    el lugar que Logros ocupa para el corredor. */}
                {activeRole === 'trainer' && (
                  <Pressable
                    className="flex-1 flex-row items-center justify-center gap-2 py-2.5 hover:bg-slate-100 active:opacity-70 dark:hover:bg-slate-800"
                    nativeID="web-narrow-drawer-assistant-row"
                    onPress={() => goTo('/assistant')}
                    testID="web-narrow-drawer-assistant-row"
                  >
                    <MaterialCommunityIcons color={colors.onSurfaceVariant} name="robot-outline" size={18} />
                    <Text className="text-sm font-medium text-slate-700 dark:text-slate-200" nativeID="web-narrow-drawer-assistant-label" testID="web-narrow-drawer-assistant-label">Asistente</Text>
                  </Pressable>
                )}
                {activeRole === 'runner' && (
                  <Pressable
                    className="flex-1 flex-row items-center justify-center gap-2 py-2.5 hover:bg-slate-100 active:opacity-70 dark:hover:bg-slate-800"
                    nativeID="web-narrow-drawer-achievements-row"
                    onPress={() => goTo('/achievements')}
                    testID="web-narrow-drawer-achievements-row"
                  >
                    <View className="relative" nativeID="web-narrow-drawer-achievements-icon-wrapper" testID="web-narrow-drawer-achievements-icon-wrapper">
                      <MaterialCommunityIcons color={colors.onSurfaceVariant} name="trophy-outline" size={18} />
                      {gamificationHasUnseen && (
                        <View className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-red-500" nativeID="web-narrow-drawer-achievements-badge" testID="web-narrow-drawer-achievements-badge" />
                      )}
                    </View>
                    <Text className="text-sm font-medium text-slate-700 dark:text-slate-200" nativeID="web-narrow-drawer-achievements-label" testID="web-narrow-drawer-achievements-label">Logros</Text>
                  </Pressable>
                )}
              </View>
            )}

            {user && (
              <ScrollView className="flex-1 px-2 py-4" nativeID="web-narrow-drawer-routes" testID="web-narrow-drawer-routes">
                {routes.map((route) => {
                  if (route.name === 'notifications') return null;

                  const isActive = pathname === route.href;

                  return (
                    <Pressable
                      key={route.name}
                      className={`mb-0.5 flex-row items-center gap-3 rounded-xl border-l-4 px-3 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 active:opacity-90 ${
                        isActive ? 'border-primary bg-primary-tint-subtle dark:bg-primary/10' : 'border-transparent bg-transparent'
                      }`}
                      nativeID={`web-narrow-drawer-route-${route.name}`}
                      onPress={() => goTo(route.href)}
                      testID={`web-narrow-drawer-route-${route.name}`}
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
                        nativeID={`web-narrow-drawer-route-label-${route.name}`}
                        testID={`web-narrow-drawer-route-label-${route.name}`}
                      >
                        {route.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            <View className="flex-row items-center justify-between border-b border-t border-slate-200 px-5 py-2 dark:border-slate-800" nativeID="web-narrow-drawer-theme-row" testID="web-narrow-drawer-theme-row">
              <View className="flex-row items-center gap-3" nativeID="web-narrow-drawer-theme-label-group" testID="web-narrow-drawer-theme-label-group">
                <MaterialCommunityIcons color={colors.onSurfaceVariant} name="theme-light-dark" size={20} />
                <Text className="text-sm font-medium text-slate-700 dark:text-slate-200" nativeID="web-narrow-drawer-theme-label" testID="web-narrow-drawer-theme-label">Tema</Text>
              </View>
              <ThemeToggle />
            </View>

            {user && (
              <View className="p-3" nativeID="web-narrow-drawer-logout-row" testID="web-narrow-drawer-logout-row">
                <Pressable
                  className="flex-row items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-red-50 active:opacity-80 dark:hover:bg-red-900/20 disabled:opacity-60"
                  disabled={loggingOut}
                  nativeID="web-narrow-drawer-logout-button"
                  onPress={handleLogout}
                  testID="web-narrow-drawer-logout-button"
                >
                  {loggingOut ? (
                    <ActivityIndicator color={colors.error} size="small" />
                  ) : (
                    <MaterialCommunityIcons color={colors.error} name="logout" size={20} />
                  )}
                  <Text className="text-sm font-semibold text-red-600 dark:text-red-400" nativeID="web-narrow-drawer-logout-label" testID="web-narrow-drawer-logout-label">
                    {loggingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        </SafeAreaView>
      </View>
    </Animated.View>
  );
}

export function AppWebShellNarrow({ children, pathname }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const contentRef = useRef(null);

  useEffect(() => {
    if (!isWeb) return;
    const node = contentRef.current;
    if (!node) return;
    if (drawerOpen) node.setAttribute('inert', '');
    else node.removeAttribute('inert');
  }, [drawerOpen]);

  return (
    <SafeAreaView
      className="flex-1 bg-white dark:bg-surface"
      edges={['top', 'left', 'right']}
      nativeID="app-web-shell-narrow"
      testID="app-web-shell-narrow"
    >
      <TopBarNarrow onTogglePress={() => setDrawerOpen((v) => !v)} open={drawerOpen} />
      <NavigationDrawerNarrow onClose={() => setDrawerOpen(false)} open={drawerOpen} pathname={pathname} />
      <View
        aria-hidden={drawerOpen}
        className="flex-1"
        nativeID="app-web-shell-narrow-content"
        ref={contentRef}
        testID="app-web-shell-narrow-content"
      >
        {children}
      </View>
    </SafeAreaView>
  );
}
