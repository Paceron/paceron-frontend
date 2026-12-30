import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PaceronBrand } from '../brand/paceron-brand.jsx';
import { AvatarPicker } from '../shared/avatar-picker.jsx';
import { IconButton } from '../shared/icon-button.jsx';

// Barra superior de la app nativa y de la web de menos de 700 px.
export function AppTopBar({ idPrefix, onMenuPress, menuOpen, user, userInitials, hasUnread }) {
  const router = useRouter();
  return (
    <View
      className="h-[60px] w-full flex-row items-center gap-1 border-b border-line-light bg-surface-light px-2 dark:border-slate-800 dark:bg-surface"
      nativeID={`${idPrefix}-topbar`}
      testID={`${idPrefix}-topbar`}
    >
      <IconButton accessibilityState={{ expanded: menuOpen }} icon="menu" iconSize={24} idPrefix={`${idPrefix}-topbar-menu-toggle`} label="Abrir menú" onPress={onMenuPress} size={44} variant="ghost" />
      <Pressable accessibilityLabel="Paceron, ir a Inicio" accessibilityRole="link" className="mr-auto min-h-[44px] justify-center active:opacity-70" nativeID={`${idPrefix}-topbar-brand`} onPress={() => router.replace('/')} testID={`${idPrefix}-topbar-brand`}>
        <PaceronBrand size={16} />
      </Pressable>
      {user ? (
        <>
          <IconButton icon="bell-outline" iconSize={22} idPrefix={`${idPrefix}-topbar-notifications`} label={hasUnread ? 'Notificaciones, hay sin leer' : 'Notificaciones'} onPress={() => router.push('/notifications')} size={44} variant="ghost">
            {hasUnread ? <View className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-accent-deep dark:bg-primary" nativeID={`${idPrefix}-topbar-notifications-dot`} testID={`${idPrefix}-topbar-notifications-dot`} /> : null}
          </IconButton>
          <Pressable accessibilityLabel="Mi perfil" accessibilityRole="link" className="h-11 w-11 items-center justify-center active:opacity-70" nativeID={`${idPrefix}-topbar-profile`} onPress={() => router.push('/profile')} testID={`${idPrefix}-topbar-profile`}>
            <View nativeID={`${idPrefix}-topbar-avatar-wrap`} pointerEvents="none" testID={`${idPrefix}-topbar-avatar-wrap`}>
              <AvatarPicker accessibilityLabel="Tu foto" fallbackIcon="account" idPrefix={`${idPrefix}-topbar-avatar`} initials={userInitials} size={34} uri={user.photoUrl} />
            </View>
          </Pressable>
        </>
      ) : null}
    </View>
  );
}
