import { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/auth-store.js';
import { useThemeMode } from '../../providers/theme-provider.jsx';
import { AvatarPicker } from '../shared/avatar-picker.jsx';
import { Button } from '../shared/button.jsx';
import { RoleSwitchToggle } from '../profile/role-switch-toggle.jsx';
import { ThemeToggle } from '../theme/theme-toggle.jsx';
import { afterNextPaint } from '../../utils/after-next-paint.js';
import { isWeb } from '../../utils/platform.js';

const ANIMATION_CONFIG = { duration: 280, easing: Easing.out(Easing.cubic) };
const TONE = {
  light: { on: '#cdeb9c', off: '#d3e3d9', danger: '#fecdd3' },
  dark: { on: '#8cc63e', off: '#cbd5e1', danger: '#fb7185' },
};

// Menú desplegable de la app nativa y de la web de menos de 700 px. Mismos
// colores que la barra lateral (app-side-nav.jsx): lo que existe en uno tiene
// que ser alcanzable en el otro.
//
// Cerrado no existe: se desmonta al terminar la animación, así no se vuelve a
// dibujar con cada cambio de pantalla. Mientras se cierra sale del árbol de
// accesibilidad.
export function NavigationDrawer({ idPrefix, open, onClose, pathname, routes, user, userInitials, roleLabel, hasUnread, showAchievements, hasUnseenAchievements, showAdmin, onOpenAdmin }) {
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const { colorScheme } = useThemeMode();
  const isDark = colorScheme === 'dark';
  const tone = TONE[isDark ? 'dark' : 'light'];
  const logout = useAuthStore((s) => s.logout);
  const [loggingOut, setLoggingOut] = useState(false);
  const width = Math.min(320, Math.round(windowWidth * 0.88));
  const progress = useSharedValue(open ? 1 : 0);
  const [mounted, setMounted] = useState(open);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (open && !mounted) return; // espera a que el panel exista para entrar deslizando
    progress.value = reducedMotion ? (open ? 1 : 0) : withTiming(open ? 1 : 0, ANIMATION_CONFIG);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, open]);

  useEffect(() => {
    if (open) {
      setMounted(true);
      return undefined;
    }
    const timer = setTimeout(() => setMounted(false), ANIMATION_CONFIG.duration);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    if (isWeb) {
      const handleKeyDown = (event) => {
        if (event.key === 'Escape') onClose();
      };
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose, open]);

  const panelStyle = useAnimatedStyle(() => ({ transform: [{ translateX: (progress.value - 1) * width }] }), [width]);
  const veilStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  // Primero se cierra el menú y después se abre la pantalla: montarla en el mismo
  // cuadro trababa la animación y el toque parecía no responder.
  const goTo = (href) => () => {
    onClose();
    afterNextPaint(() => router.push(href));
  };

  // logout() revoca el refresh token en el backend antes de limpiar el estado:
  // sin esperarlo, el replace a '/' mostraba el Inicio un instante.
  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    await logout();
    setLoggingOut(false);
    onClose();
    router.replace('/');
  };

  const row = ({ key, icon, label, onPress, active = false, dot = false, danger = false, busy = false }) => {
    const id = `${idPrefix}-drawer-${key}`;
    return (
      <Pressable
        accessibilityLabel={dot ? `${label}, hay sin leer` : label}
        accessibilityRole="button"
        accessibilityState={{ busy, selected: active }}
        className={`min-h-[46px] flex-row items-center gap-3 rounded-xl px-3 hover:bg-[rgba(243,250,245,0.13)] active:bg-[rgba(243,250,245,0.2)] ${active ? 'bg-primary/25 dark:bg-primary/15' : 'bg-transparent'}`}
        disabled={busy}
        key={key}
        nativeID={id}
        onPress={onPress}
        testID={id}
      >
        {busy ? <ActivityIndicator color={tone.danger} size="small" /> : <MaterialCommunityIcons color={danger ? tone.danger : active ? tone.on : tone.off} name={icon} size={21} />}
        <Text
          className={`flex-1 text-sm ${danger ? 'font-semibold text-rose-200 dark:text-rose-400' : active ? 'font-bold text-on-side-active dark:text-[#a8d95c]' : 'font-semibold text-on-side dark:text-slate-300'}`}
          nativeID={`${id}-label`}
          testID={`${id}-label`}
        >
          {label}
        </Text>
        {dot ? <View className="h-2 w-2 rounded-full bg-primary" nativeID={`${id}-dot`} testID={`${id}-dot`} /> : null}
      </Pressable>
    );
  };
  const divider = (key) => <View className="my-2 h-px bg-[rgba(243,250,245,0.15)] dark:bg-slate-800" key={key} nativeID={`${idPrefix}-drawer-${key}`} testID={`${idPrefix}-drawer-${key}`} />;

  if (!mounted) return null;
  return (
    <View
      accessibilityElementsHidden={!open}
      aria-hidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      nativeID={`${idPrefix}-drawer-layer`}
      pointerEvents={open ? 'auto' : 'none'}
      style={[{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 60 }, null]}
      testID={`${idPrefix}-drawer-layer`}
    >
      <Animated.View nativeID={`${idPrefix}-drawer-veil`} style={[{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(2, 6, 23, 0.5)' }, veilStyle]} testID={`${idPrefix}-drawer-veil`}>
        <Pressable accessibilityLabel="Cerrar menú" className="flex-1" nativeID={`${idPrefix}-drawer-backdrop`} onPress={onClose} testID={`${idPrefix}-drawer-backdrop`} />
      </Animated.View>
      <Animated.View nativeID={`${idPrefix}-drawer-panel`} style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, width }, panelStyle]} testID={`${idPrefix}-drawer-panel`}>
        <View className="flex-1 bg-side dark:border-r dark:border-slate-800 dark:bg-surface" nativeID={`${idPrefix}-drawer`} testID={`${idPrefix}-drawer`}>
          <SafeAreaView className="flex-1" edges={['top', 'left', 'bottom']} nativeID={`${idPrefix}-drawer-safe-area`} testID={`${idPrefix}-drawer-safe-area`}>
            {user ? (
              <Pressable accessibilityLabel="Ver mi perfil" accessibilityRole="button" className="mx-3 mt-3 min-h-[56px] flex-row items-center gap-3 rounded-xl px-2 hover:bg-[rgba(243,250,245,0.13)] active:bg-[rgba(243,250,245,0.2)]" nativeID={`${idPrefix}-drawer-profile-row`} onPress={goTo('/profile')} testID={`${idPrefix}-drawer-profile-row`}>
                <AvatarPicker accessibilityLabel="Tu foto" fallbackIcon="account" idPrefix={`${idPrefix}-drawer-profile-avatar`} initials={userInitials} size={40} uri={user.photoUrl} />
                <View className="min-w-0 flex-1" nativeID={`${idPrefix}-drawer-profile-info`} testID={`${idPrefix}-drawer-profile-info`}>
                  <Text className="text-[15px] font-bold text-on-hero dark:text-white" nativeID={`${idPrefix}-drawer-user-name`} numberOfLines={1} testID={`${idPrefix}-drawer-user-name`}>{user.name}</Text>
                  <Text className="text-xs font-semibold text-on-side dark:text-slate-400" nativeID={`${idPrefix}-drawer-user-role`} testID={`${idPrefix}-drawer-user-role`}>{roleLabel}</Text>
                </View>
                <MaterialCommunityIcons color={tone.off} name="chevron-right" size={20} />
              </Pressable>
            ) : (
              <View className="p-3" nativeID={`${idPrefix}-drawer-guest-row`} testID={`${idPrefix}-drawer-guest-row`}>
                <Button idPrefix={`${idPrefix}-drawer-login-button`} label="Ingresar" level="primary" onPress={goTo('/login')} />
              </View>
            )}
            {user ? <View className="px-3 pt-2" nativeID={`${idPrefix}-drawer-role`} testID={`${idPrefix}-drawer-role`}><RoleSwitchToggle idPrefix={`${idPrefix}-drawer-role-switch`} onClose={onClose} tone="side" /></View> : null}
            <ScrollView className="flex-1" contentContainerClassName="px-3 pb-3" nativeID={`${idPrefix}-drawer-scroll`} showsVerticalScrollIndicator={false} testID={`${idPrefix}-drawer-scroll`}>
              {user ? (
                <>
                  {divider('divider-routes')}
                  {routes.map((route) => row({ key: `route-${route.name}`, icon: route.icon, label: route.label, onPress: goTo(route.href), active: route.href === '/' ? pathname === '/' : pathname === route.href || pathname.startsWith(`${route.href}/`) }))}
                  {showAchievements ? row({ key: 'achievements', icon: 'trophy-outline', label: 'Mi progreso', onPress: goTo('/achievements'), dot: hasUnseenAchievements, active: pathname === '/achievements' }) : null}
                  {showAdmin ? row({ key: 'admin', icon: 'shield-crown-outline', label: 'Administración', onPress: () => { onClose(); onOpenAdmin(); } }) : null}
                  {divider('divider-account')}
                  {row({ key: 'notifications', icon: 'bell-outline', label: 'Notificaciones', onPress: goTo('/notifications'), dot: hasUnread, active: pathname === '/notifications' })}
                  {row({ key: 'settings', icon: 'cog-outline', label: 'Ajustes', onPress: goTo('/settings'), active: pathname === '/settings' })}
                </>
              ) : null}
            </ScrollView>
            <View className="gap-2 border-t border-[rgba(243,250,245,0.15)] px-3 pb-2 pt-3 dark:border-slate-800" nativeID={`${idPrefix}-drawer-foot`} testID={`${idPrefix}-drawer-foot`}>
              <ThemeToggle iconOnly={false} idPrefix={`${idPrefix}-drawer-theme`} stretch tone="side" />
              {user ? row({ key: 'logout', icon: 'logout', label: loggingOut ? 'Cerrando sesión…' : 'Cerrar sesión', onPress: handleLogout, danger: true, busy: loggingOut }) : null}
            </View>
          </SafeAreaView>
        </View>
      </Animated.View>
    </View>
  );
}
