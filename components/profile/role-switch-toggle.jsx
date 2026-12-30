import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/auth-store.js';
import { usePermissions } from '../../hooks/use-user.js';
import { useThemeColors } from '../../theme/colors.js';
import { formatTierName } from '../../utils/tier-name.js';
import { SegmentedControl } from '../shared/segmented-control.jsx';

const SLIDE = { duration: 260, easing: Easing.out(Easing.cubic) };
const HERO = '#12402b';
const ON_HERO = '#cdeb9c';

function RoleTile({ id, active, icon, title, detail, onPress, accessibilityLabel }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="radio"
      accessibilityState={{ checked: active, selected: active }}
      aria-checked={active}
      className="min-h-[64px] min-w-0 flex-1 flex-row items-center gap-2.5 rounded-xl px-3 hover:opacity-80 active:opacity-70"
      nativeID={id}
      onPress={onPress}
      testID={id}
    >
      <View className={`h-9 w-9 items-center justify-center rounded-full ${active ? 'bg-hero-3' : 'bg-surface-light-2 dark:bg-surface-2'}`} nativeID={`${id}-icon`} testID={`${id}-icon`}>
        <MaterialCommunityIcons color={active ? ON_HERO : colors.onSurfaceVariant} name={icon} size={19} />
      </View>
      <View className="min-w-0 flex-1" nativeID={`${id}-text`} testID={`${id}-text`}>
        <Text className={`text-[15px] font-bold ${active ? 'text-on-hero' : 'text-on-light dark:text-white'}`} nativeID={`${id}-label`} numberOfLines={1} testID={`${id}-label`}>{title}</Text>
        {detail ? <Text className={`text-xs ${active ? 'text-muted-hero' : 'text-muted-light dark:text-slate-400'}`} nativeID={`${id}-detail`} numberOfLines={1} testID={`${id}-detail`}>{detail}</Text> : null}
      </View>
    </Pressable>
  );
}

// Los dos roles como dos mitades: la activa va en el verde de la dirección, que se
// desliza de una a otra.
function RoleTiles({ idPrefix, tiles, second }) {
  const reducedMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const position = useSharedValue(second ? 1 : 0);
  const half = Math.max(0, (width - 8) / 2);

  useEffect(() => {
    position.value = reducedMotion ? (second ? 1 : 0) : withTiming(second ? 1 : 0, SLIDE);
  }, [position, reducedMotion, second]);

  const thumbStyle = useAnimatedStyle(() => ({ transform: [{ translateX: position.value * half }] }), [half]);
  return (
    <View accessibilityRole="radiogroup" className="w-full flex-row rounded-2xl border border-line-light bg-surface-light p-1 dark:border-slate-800 dark:bg-surface" nativeID={idPrefix} onLayout={(event) => setWidth(event.nativeEvent.layout.width - 2)} testID={idPrefix}>
      {width ? <Animated.View nativeID={`${idPrefix}-thumb`} pointerEvents="none" style={[{ backgroundColor: HERO, borderRadius: 12, bottom: 4, left: 4, position: 'absolute', top: 4, width: half }, thumbStyle]} testID={`${idPrefix}-thumb`} /> : null}
      {tiles.map((tile) => <RoleTile {...tile} key={tile.id} />)}
    </View>
  );
}

// Cambiar entre corredor y entrenador. `wide` (Mi perfil) muestra las dos mitades
// con su plan, y ofrece activar el rol que falta. Sin `wide` (menús) es el control
// corto, y solo aparece si ya se tienen los dos.
//
// Cada menú pasa su `idPrefix`: el del menú lateral queda montado a la vez que el de
// la página, y sin prefijo propio repetían los ids.
export function RoleSwitchToggle({ onClose, wide = false, idPrefix = 'role-switch-toggle', tone = 'page' }) {
  const router = useRouter();
  const activeRole = useAuthStore((s) => s.activeRole);
  const userId = useAuthStore((s) => s.userId);
  const { roles } = usePermissions(userId);
  const switchRole = useAuthStore((s) => s.switchRole);
  const trainerRole = roles.find((r) => r.name === 'entrenador');
  const isTrainer = Boolean(trainerRole) && activeRole === 'trainer';

  const pick = (role) => {
    onClose?.();
    if (role !== (isTrainer ? 'trainer' : 'runner')) switchRole();
  };

  if (!wide) {
    if (!trainerRole) return null;
    return (
      <SegmentedControl
        idPrefix={idPrefix}
        onChange={pick}
        options={[{ id: 'runner', label: 'Corredor', icon: 'run-fast' }, { id: 'trainer', label: 'Entrenador', icon: 'whistle' }]}
        stretch
        tone={tone}
        value={isTrainer ? 'trainer' : 'runner'}
      />
    );
  }

  const tier = formatTierName(trainerRole?.tier);
  return (
    <RoleTiles
      idPrefix={idPrefix}
      second={isTrainer}
      tiles={[
        { id: `${idPrefix}-runner-segment`, accessibilityLabel: 'Corredor', active: !isTrainer, icon: 'run-fast', title: 'Corredor', detail: 'Tu actividad', onPress: () => pick('runner') },
        trainerRole
          ? { id: `${idPrefix}-trainer-segment`, accessibilityLabel: 'Entrenador', active: isTrainer, icon: 'whistle', title: 'Entrenador', detail: tier ? `Plan ${tier}` : 'Tus equipos', onPress: () => pick('trainer') }
          : { id: `${idPrefix}-activate-trainer-button`, accessibilityLabel: 'Activar el perfil de entrenador', active: false, icon: 'plus', title: 'Entrenador', detail: 'Activar perfil', onPress: () => { onClose?.(); router.push('/profile/activate-trainer'); } },
      ]}
    />
  );
}
