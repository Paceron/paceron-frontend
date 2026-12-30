import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeMode } from '../../providers/theme-provider.jsx';
import { PaceronBrand } from '../brand/paceron-brand.jsx';
import { AvatarPicker } from '../shared/avatar-picker.jsx';
import { IconTooltip } from '../shared/icon-tooltip.jsx';
import { ThemeToggle } from '../theme/theme-toggle.jsx';
import { LAYOUT } from '../../theme/tokens.js';

// Barra lateral de la web (DESIGN.md, "Navigation"). Es oscura en los dos temas:
// en claro, el verde de la dirección un tono más bajo que el bloque principal de
// cada pantalla; en oscuro, la superficie de las tarjetas. Ancha muestra nombre;
// compacta, solo el ícono, y el nombre aparece con el mouse o el teclado.
const ICON = { on: { light: '#cdeb9c', dark: '#8cc63e' }, off: { light: '#d3e3d9', dark: '#cbd5e1' } };

function SideItem({ icon, label, onPress, active = false, dot = false, wide, id, role = 'link', expanded }) {
  const { colorScheme } = useThemeMode();
  const tone = colorScheme === 'dark' ? 'dark' : 'light';
  const button = (
    <Pressable
      accessibilityLabel={dot ? `${label}, hay sin leer` : label}
      accessibilityRole={role}
      accessibilityState={{ selected: active, expanded }}
      aria-current={active ? 'page' : undefined}
      className={`min-h-[44px] flex-row items-center gap-3 rounded-xl ${wide ? 'px-3' : 'justify-center'} hover:bg-[rgba(243,250,245,0.13)] active:bg-[rgba(243,250,245,0.2)] ${active ? 'bg-primary/25 dark:bg-primary/15' : 'bg-transparent'}`}
      nativeID={id}
      onPress={onPress}
      testID={id}
    >
      <View nativeID={`${id}-icon`} testID={`${id}-icon`}>
        <MaterialCommunityIcons color={ICON[active ? 'on' : 'off'][tone]} name={icon} size={21} />
        {dot && !wide ? <View className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-primary" nativeID={`${id}-dot-compact`} testID={`${id}-dot-compact`} /> : null}
      </View>
      {wide ? (
        <Text
          className={`flex-1 text-[13.5px] ${active ? 'font-bold text-on-side-active dark:text-[#a8d95c]' : 'font-semibold text-on-side dark:text-slate-300'}`}
          nativeID={`${id}-label`}
          numberOfLines={1}
          testID={`${id}-label`}
        >
          {label}
        </Text>
      ) : null}
      {dot && wide ? <View className="h-2 w-2 rounded-full bg-primary" nativeID={`${id}-dot`} testID={`${id}-dot`} /> : null}
    </Pressable>
  );
  // El tooltip se monta siempre y se apaga con el ancho: si envolviera solo a la
  // compacta, contraer la barra desmontaría el botón que tiene el foco.
  return wide ? button : <IconTooltip align="start" idPrefix={`${id}-tooltip`} label={label} position="right">{button}</IconTooltip>;
}

function Divider({ id }) {
  return <View className="my-2.5 h-px bg-[rgba(243,250,245,0.15)] dark:bg-slate-800" nativeID={id} testID={id} />;
}

export function AppSideNav({ routes, pathname, wide, canToggle, onToggle, user, userInitials, roleLabel, hasUnread, showAchievements, hasUnseenAchievements, showAdmin, onOpenAdmin, onOpenUserMenu, userMenuOpen }) {
  const router = useRouter();
  const { colorScheme, toggleThemeMode } = useThemeMode();
  const isDark = colorScheme === 'dark';
  const go = (href) => () => router.push(href);
  const isActive = (href) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <View
      accessibilityLabel="Menú principal"
      className="h-full bg-side dark:border-r dark:border-slate-800 dark:bg-surface"
      nativeID="side-nav"
      role="navigation"
      style={{ width: wide ? LAYOUT.sidebar.expanded : LAYOUT.sidebar.compact }}
      testID="side-nav"
    >
      <View className={`px-3.5 pb-2 pt-4 ${wide ? 'flex-row items-center justify-between' : 'items-center gap-2'}`} nativeID="side-nav-top" testID="side-nav-top">
        <Pressable accessibilityLabel="Paceron, ir a Inicio" accessibilityRole="link" className={`justify-center ${wide ? 'pl-1' : ''}`} nativeID="side-nav-brand" onPress={() => router.replace('/')} testID="side-nav-brand">
          {wide ? <PaceronBrand onDark size={16} /> : (
            <Image
              accessibilityLabel="Paceron"
              nativeID="side-nav-symbol"
              resizeMode="contain"
              source={require('../../assets/paceron-symbol-transparent.png')}
              style={{ height: 34, width: 34 }}
              testID="side-nav-symbol"
            />
          )}
        </Pressable>
        {canToggle ? (
          <View className="w-11" nativeID="side-nav-toggle-wrap" testID="side-nav-toggle-wrap">
            <SideItem expanded={wide} icon={wide ? 'dock-left' : 'dock-right'} id="side-nav-toggle" label={wide ? 'Contraer el menú' : 'Expandir el menú'} onPress={onToggle} role="button" wide={false} />
          </View>
        ) : null}
      </View>

      <ScrollView className="flex-1" contentContainerClassName="gap-0.5 px-3.5 pt-2" nativeID="side-nav-scroll" showsVerticalScrollIndicator={false} testID="side-nav-scroll">
        {routes.map((route) => (
          <SideItem active={isActive(route.href)} icon={route.icon} id={`side-nav-item-${route.name}`} key={route.name} label={route.label} onPress={go(route.href)} wide={wide} />
        ))}
        {showAchievements || showAdmin ? <Divider id="side-nav-divider-more" /> : null}
        {showAchievements ? (
          <SideItem active={isActive('/achievements')} dot={hasUnseenAchievements} icon="trophy-outline" id="side-nav-item-achievements" label="Mi progreso" onPress={go('/achievements')} wide={wide} />
        ) : null}
        {showAdmin ? (
          <SideItem active={isActive('/admin')} icon="shield-crown-outline" id="side-nav-item-admin" label="Administración" onPress={onOpenAdmin} wide={wide} />
        ) : null}
      </ScrollView>

      <View className="gap-0.5 px-3.5 pb-3.5" nativeID="side-nav-foot" testID="side-nav-foot">
        <SideItem active={isActive('/notifications')} dot={hasUnread} icon="bell-outline" id="side-nav-item-notifications" label="Notificaciones" onPress={go('/notifications')} wide={wide} />
        {wide ? <ThemeToggle className="my-1" iconOnly={false} idPrefix="side-nav-theme" stretch tone="side" /> : <SideItem icon={isDark ? 'white-balance-sunny' : 'weather-night'} id="side-nav-item-theme" label={isDark ? 'Tema claro' : 'Tema oscuro'} onPress={toggleThemeMode} role="button" wide={false} />}
        <Divider id="side-nav-divider-user" />
        <Pressable
          accessibilityLabel={user?.name ? `Menú de ${user.name}` : 'Menú de usuario'}
          accessibilityRole="button"
          accessibilityState={{ expanded: userMenuOpen }}
          className={`min-h-[48px] flex-row items-center gap-2.5 rounded-xl ${wide ? 'px-2' : 'justify-center'} hover:bg-[rgba(243,250,245,0.13)] active:bg-[rgba(243,250,245,0.2)] ${userMenuOpen ? 'bg-[rgba(243,250,245,0.13)]' : 'bg-transparent'}`}
          nativeID="side-nav-user"
          onPress={onOpenUserMenu}
          testID="side-nav-user"
        >
          <AvatarPicker accessibilityLabel="Tu foto" fallbackIcon="account" idPrefix="side-nav-user-avatar" initials={userInitials} size={34} uri={user?.photoUrl} />
          {wide ? (
            <>
              <View className="min-w-0 flex-1" nativeID="side-nav-user-info" testID="side-nav-user-info">
                <Text className="text-[13px] font-bold text-on-hero dark:text-white" nativeID="side-nav-user-name" numberOfLines={1} testID="side-nav-user-name">{user?.name ?? ''}</Text>
                <Text className="text-[11.5px] font-semibold text-on-side dark:text-slate-400" nativeID="side-nav-user-role" testID="side-nav-user-role">{roleLabel}</Text>
              </View>
              <MaterialCommunityIcons color={ICON.off[isDark ? 'dark' : 'light']} name="unfold-more-horizontal" size={18} />
            </>
          ) : null}
        </Pressable>
      </View>
    </View>
  );
}
