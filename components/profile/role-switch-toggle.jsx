import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/auth-store.js';
import { useThemeColors } from '../../theme/colors.js';
import { useThemeMode } from '../../providers/theme-provider.jsx';
import { usePermissions } from '../../hooks/use-user.js';
import { formatTierName } from '../../utils/tier-name.js';

const ACTIVE_TEXT = 'text-on-light dark:text-white';
const MUTED_TEXT = 'text-muted-light dark:text-slate-400';
const SLIDE = { duration: 200, easing: Easing.out(Easing.cubic) };
const THUMB = { light: '#fdfdfb', dark: '#334155' };

// Etiqueta corta del tier para el segmento del switch. `roles[].tier` trae
// el nombre resuelto del tier (ej. "premium_entrenador", "base_entrenador",
// "base") — se toma la parte antes del sufijo de rol y se capitaliza. Antes
// se comparaba `tier === 'premium'` contra el nombre completo y nunca
// matcheaba, así que siempre daba "BASE" aunque se hubiera pagado.
// null cuando no hay dato = no dibuja la línea de tier en el segmento.
function tierLabel(tierName) {
  return formatTierName(tierName) || null;
}

// Un segmento del switch. En modo compacto (dropdown/sidebar) el tier va
// en una segunda línea debajo del ícono+label; en modo wide (Profile, con
// todo el ancho disponible) va inline en la misma línea, separado por "·".
function Segment({ id, wide, active, icon, label, tier, onPress, onLayout, accessibilityLabel }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      // Sin animaciones por `hover:`: en touch quedan pegadas tras el tap.
      className={`min-h-[40px] items-center justify-center rounded-lg px-3 hover:opacity-80 active:opacity-70 ${wide ? 'flex-1' : ''}`}
      hitSlop={{ top: 4, bottom: 4 }}
      nativeID={id}
      onLayout={onLayout}
      onPress={onPress}
      testID={id}
    >
      <View className="flex-row items-center gap-1.5" nativeID={`${id}-content`} testID={`${id}-content`}>
        <MaterialCommunityIcons color={active ? colors.accent : colors.onSurfaceVariant} name={icon} size={16} />
        <Text className={`text-xs font-semibold ${active ? ACTIVE_TEXT : MUTED_TEXT}`} nativeID={`${id}-label`} testID={`${id}-label`}>{label}</Text>
        {wide && tier != null && (
          <Text className={`text-[11px] font-medium opacity-70 ${active ? ACTIVE_TEXT : MUTED_TEXT}`} nativeID={`${id}-tier-inline`} testID={`${id}-tier-inline`}>
            · {tier}
          </Text>
        )}
      </View>
      {!wide && tier != null && (
        <Text className={`text-[11px] font-medium ${active ? ACTIVE_TEXT : MUTED_TEXT}`} nativeID={`${id}-tier-stacked`} testID={`${id}-tier-stacked`}>
          {tier}
        </Text>
      )}
    </Pressable>
  );
}

// Fondo que se desliza hasta el segmento activo, como en SegmentedControl
// (que no sirve acá: el segmento lleva el plan y sus propios ids).
function Segments({ idPrefix, wide, activeKey, segments }) {
  const { colorScheme } = useThemeMode();
  const reducedMotion = useReducedMotion();
  const [boxes, setBoxes] = useState({});
  const box = boxes[activeKey];
  const x = useSharedValue(0);
  const width = useSharedValue(0);

  useEffect(() => {
    if (!box) return;
    const jump = reducedMotion || width.value === 0;
    x.value = jump ? box.x : withTiming(box.x, SLIDE);
    width.value = jump ? box.width : withTiming(box.width, SLIDE);
  }, [box, reducedMotion, width, x]);

  const thumbStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }], width: width.value }));
  const measure = (key) => ({ nativeEvent: { layout } }) => setBoxes((current) => (
    current[key]?.x === layout.x && current[key]?.width === layout.width ? current : { ...current, [key]: { x: layout.x, width: layout.width } }
  ));

  return (
    <View className={`flex-row rounded-xl bg-surface-light-3 p-1 dark:bg-surface-2 ${wide ? 'w-full' : ''}`} nativeID={`${idPrefix}-segments`} testID={`${idPrefix}-segments`}>
      <Animated.View
        nativeID={`${idPrefix}-thumb`}
        pointerEvents="none"
        style={[{ backgroundColor: THUMB[colorScheme === 'dark' ? 'dark' : 'light'], borderRadius: 8, bottom: 4, left: 0, position: 'absolute', top: 4 }, thumbStyle]}
        testID={`${idPrefix}-thumb`}
      />
      {segments.map(({ key, ...segment }) => (
        <Segment key={key} {...segment} active={key === activeKey} onLayout={measure(key)} wide={wide} />
      ))}
    </View>
  );
}

// Reusado en Profile, el dropdown web y el drawer mobile.
// - Sin perfil de entrenador: usa el mismo `Segment` que el switch real de
//   abajo, dentro del mismo contenedor (`role-switch-toggle-segments`,
//   mismo id/fondo) para que las dos lean como una sola estructura — antes
//   eran dos pills sueltas una al lado de la otra. Corredor va `active`
//   (coloreado, es el único rol real hoy — clickearlo no hace nada, igual
//   que clickear el segmento ya activo del switch real). "Volverse
//   Entrenador" va `active={false}` (mismo gris apagado que un segmento no
//   seleccionado) porque no es un rol activo, es un CTA — coloreado en
//   amber leía como si ya estuviera "activo" igual que Corredor.
// - Con perfil de entrenador: switch real de dos segmentos, cada uno con
//   su tier. `wide` estira el switch a todo el ancho disponible (Profile);
//   sin `wide`, mantiene su ancho intrínseco (dropdown/sidebar).
// Dropdown/sidebar solo montan este componente cuando el entrenador YA
// está activado (mismo gate que el pill viejo), para no reintroducir la
// activación fuera de Profile.
//
// `idPrefix` (default el de siempre, `role-switch-toggle`) -- el drawer
// mobile/narrow web queda montado fuera de pantalla para la animación de
// apertura incluso con el menú cerrado, así que su instancia convive en el
// DOM con la de la página (ej. /profile) al mismo tiempo. Sin prefijo
// propio por caller, las dos compartían nativeID/testID -- bug real
// reportado 2026-11-09 (`role-switch-toggle-runner-segment` duplicado,
// confirmado con `document.querySelectorAll`). Cada shell que lo monta en
// un drawer pasa el suyo; Profile usa el default.
//
// Ya NO ofrece acceso a "Mejorar tier" (sacado 2026-11-10): quedaba
// duplicado contra el botón de la misma función en TrainerDataSection
// (profile-screen.jsx, dentro de "Configuración de Membresía"), que es el
// único lugar que lo muestra ahora.
export function RoleSwitchToggle({ onClose, wide = false, idPrefix = 'role-switch-toggle' }) {
  const router = useRouter();
  const activeRole = useAuthStore((s) => s.activeRole);
  const userId = useAuthStore((s) => s.userId);
  const { roles } = usePermissions(userId);
  const switchRole = useAuthStore((s) => s.switchRole);
  const hasTrainerRole = roles.some((r) => r.name === 'entrenador');

  const handleActivate = () => {
    onClose?.();
    router.push('/profile/activate-trainer');
  };

  if (!hasTrainerRole) {
    return (
      <View className={wide ? 'w-full items-center' : ''} nativeID={idPrefix} testID={idPrefix}>
        <Segments
          activeKey="runner"
          idPrefix={idPrefix}
          segments={[
            { key: 'runner', accessibilityLabel: 'Corredor', icon: 'run-fast', id: `${idPrefix}-runner-badge`, label: 'Corredor', onPress: () => {} },
            { key: 'activate', accessibilityLabel: 'Volverse Entrenador', icon: 'whistle', id: `${idPrefix}-activate-trainer-button`, label: 'Volverse Entrenador', onPress: handleActivate },
          ]}
          wide={wide}
        />
      </View>
    );
  }

  const trainerTier = roles.find((r) => r.name === 'entrenador')?.tier;

  const handlePress = (role) => () => {
    if (activeRole !== role) switchRole();
    onClose?.();
  };

  return (
    <View className={wide ? 'w-full items-center' : ''} nativeID={idPrefix} testID={idPrefix}>
      <Segments
        activeKey={activeRole === 'trainer' ? 'trainer' : 'runner'}
        idPrefix={idPrefix}
        segments={[
          { key: 'runner', accessibilityLabel: 'Corredor', icon: 'run-fast', id: `${idPrefix}-runner-segment`, label: 'Corredor', onPress: handlePress('runner') },
          { key: 'trainer', accessibilityLabel: 'Entrenador', icon: 'whistle', id: `${idPrefix}-trainer-segment`, label: 'Entrenador', onPress: handlePress('trainer'), tier: tierLabel(trainerTier) },
        ]}
        wide={wide}
      />
    </View>
  );
}
