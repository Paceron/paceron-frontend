import { Pressable, Text, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useEffect } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { Collapsible } from '../shared/collapsible.jsx';

// El color queda para lo que pide atención: `warning` espera un pago o una
// decisión, `rose` es un error o algo que se borra. `amber` y `nested` son
// nombres históricos: hoy se ven igual que `default`, porque la pantalla ya no
// tiene una tarjeta que envuelva a las demás.
const PLAIN = { box: 'border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface', title: 'text-on-light dark:text-white', icon: null };
const VARIANT = {
  default: PLAIN,
  amber: PLAIN,
  nested: PLAIN,
  warning: { box: 'border-amber-300 bg-amber-50 dark:border-[#4a3413] dark:bg-[#221a0e]', title: 'text-amber-800 dark:text-amber-400', icon: 'warn' },
  rose: { box: 'border-rose-200 bg-rose-50 dark:border-[#4c1d24] dark:bg-[#24111a]', title: 'text-rose-800 dark:text-rose-300', icon: 'error' },
};

// Card de sección compartida por ProfileScreen, EditProfileScreen y
// RegisterScreen. Header estático por default; con collapsible=true se
// vuelve presionable y agrega un chevron animado que expande/contrae
// children (usado por RegisterScreen). variant='amber' da el tratamiento
// especial usado para datos de entrenador (local-only, no persistido en
// backend todavía).
// `headerRight` va pegado al título (una ayuda, un dato); `action`, a la derecha.
export function SectionCard({ title, icon, children, collapsible = false, collapsed = false, onToggle, variant = 'default', headerRight = null, action = null, scope = 'section-card' }) {
  const colors = useThemeColors();
  const rotateAnim = useSharedValue(collapsed ? 1 : 0);
  const style = VARIANT[variant] ?? VARIANT.default;

  useEffect(() => {
    if (!collapsible) return;
    rotateAnim.value = withTiming(collapsed ? 1 : 0, { duration: 200 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collapsed]);

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${interpolate(rotateAnim.value, [0, 1], [0, -90])}deg` }],
  }));

  const Header = collapsible ? Pressable : View;

  return (
    <View className={`mb-5 rounded-2xl border p-4 ${style.box}`} nativeID={scope} testID={scope}>
      <View className={`flex-row items-center gap-2 ${!collapsed || !collapsible ? 'mb-4' : ''}`} nativeID={`${scope}-header-row`} testID={`${scope}-header-row`}>
        <Header
          className={`flex-1 flex-row items-center gap-2 ${collapsible ? 'min-h-[32px] hover:opacity-70 active:opacity-70' : ''}`}
          nativeID={`${scope}-header`}
          onPress={collapsible ? onToggle : undefined}
          testID={`${scope}-header`}
        >
          {collapsible && (
            <Animated.View nativeID={`${scope}-chevron`} style={chevronStyle} testID={`${scope}-chevron`}>
              <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-down" size={18} />
            </Animated.View>
          )}
          {icon ? <MaterialCommunityIcons color={style.icon ? colors[style.icon] : colors.onSurfaceVariant} name={icon} size={18} /> : null}
          <Text className={`shrink text-base font-bold ${style.title}`} nativeID={`${scope}-title`} testID={`${scope}-title`}>{title}</Text>
          {headerRight}
        </Header>
        {action}
      </View>
      {collapsible ? (
        <Collapsible expanded={!collapsed} idPrefix={`${scope}-content`}>
          {children}
        </Collapsible>
      ) : children}
    </View>
  );
}
