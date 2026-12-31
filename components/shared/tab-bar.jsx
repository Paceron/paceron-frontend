import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { BREAKPOINTS } from '../../theme/tokens.js';
import { isWeb } from '../../utils/platform.js';

// Barra de pestañas horizontal reusada por pantallas con secciones que
// merecen navegación propia en vez de ir todas apiladas — hoy
// TeamDetailScreen, TrainingPlansScreen y PaymentsScreen (las tres plataformas,
// ver docs/superpowers/specs/2026-09-03-exercises-sessions-catalog-design.md).
// `scope` prefija los nativeID/testID para que no colisionen entre
// pantallas que la usen a la vez.
//
// Accesibilidad: implementa el patrón ARIA de tablist completo. Dos detalles
// del repo que condicionan cómo se escribe:
//
//  - `accessibilityRole` solo acepta roles que existen en
//    ReactAccessibilityDelegate.java — los valida
//    __tests__/accessibility-roles.test.js. `tab` y `tablist` están;
//    `tabpanel` NO existe, así que el panel de la pantalla lo tiene que poner
//    con el prop crudo `role` (no se hace acá: esta barra no conoce el panel).
//  - react-native-web@0.21 no implementa `accessibilityState`, así que el
//    estado seleccionado va por los dos caminos: `accessibilityState` (nativo)
//    y `aria-selected` plano (web). Mismo criterio que SearchablePickerField.
//
// Navegación por teclado: solo web, donde tiene sentido (flechas del teclado
// físico). En nativo el acceso es por touch y las flechas no aplican.
//
// `variant='compact'` (pedido real, 2026-10-15: subtabs de CompetitionsTab
// necesitaban distinguirse de las tabs de módulo de TeamDetailScreen, que
// usan esta misma barra) -- mismo componente/lógica, trae un tratamiento
// visual más chico y con subrayado en vez de pill de fondo, para que se lea
// como navegación anidada/secundaria en vez de repetir el look de las tabs
// de primer nivel.
// `hover:` vive en `tabClassName` (aplicada siempre, activa o no) en vez
// de en `activeClassName`/`inactiveClassName` -- si el pseudo-estado solo
// aparece en UNA de las dos ramas, NativeWind remonta el Pressable en
// nativo al cambiar de tab y el remount puede quedar sin estilo (ver
// CLAUDE.md "Quirks conocidos", mismo bug real encontrado en
// role-switch-toggle.jsx). Acá entra siempre, nunca se agrega/saca.
// Las dos variantes son texto con subrayado, sin caja: una pestaña dice dónde
// estoy y no tiene que parecer un botón. `compact` es la misma idea más chica,
// para navegación anidada dentro de una sección.
const VARIANT = {
  default: {
    wrapClassName: 'mb-5 flex-row border-b border-line-strong-light dark:border-slate-700',
    tabClassName: '-mb-px gap-2 border-b-[3px] px-3.5 min-h-[44px] hover:bg-surface-light-3/60 dark:hover:bg-surface-2',
    iconSize: 17,
    gapClassName: '',
    activeClassName: 'border-accent-deep dark:border-primary',
    inactiveClassName: 'border-transparent',
    labelActiveClassName: 'font-bold text-on-light dark:text-white',
    labelInactiveClassName: 'font-semibold text-muted-light dark:text-slate-400',
    labelClassName: 'text-sm',
  },
  compact: {
    wrapClassName: 'mb-4 flex-row gap-4 border-b border-line-light dark:border-slate-700',
    tabClassName: '-mb-px gap-1.5 border-b-2 px-0.5 min-h-[40px] hover:opacity-80',
    iconSize: 14,
    gapClassName: 'gap-4',
    activeClassName: 'border-accent-deep dark:border-primary',
    inactiveClassName: 'border-transparent',
    labelActiveClassName: 'font-bold text-on-light dark:text-white',
    labelInactiveClassName: 'font-semibold text-muted-light dark:text-slate-400',
    labelClassName: 'text-[13px]',
  },
};

const SLIDE = { duration: 240, easing: Easing.out(Easing.cubic) };

// El subrayado de la activa. Se desliza de una pestaña a otra; la primera vez
// aparece en su lugar. Hasta tener la medida, lo dibuja el borde de la pestaña.
function Underline({ box, height, id }) {
  const colors = useThemeColors();
  const reducedMotion = useReducedMotion();
  const x = useSharedValue(box.x);
  const width = useSharedValue(box.width);
  useEffect(() => {
    x.value = reducedMotion ? box.x : withTiming(box.x, SLIDE);
    width.value = reducedMotion ? box.width : withTiming(box.width, SLIDE);
  }, [box.x, box.width, reducedMotion, width, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }], width: width.value }));
  return <Animated.View nativeID={id} pointerEvents="none" style={[{ backgroundColor: colors.accent, borderTopLeftRadius: 2, borderTopRightRadius: 2, bottom: 0, height, left: 0, position: 'absolute' }, style]} testID={id} />;
}

export function TabBar({ active, onChange, tabs, scope = 'tab-bar', badges = {}, variant = 'default', wrapClassName = null }) {
  const style = VARIANT[variant] ?? VARIANT.default;
  const wrapClass = wrapClassName ?? style.wrapClassName;
  const colors = useThemeColors();
  const { width } = useWindowDimensions();
  const refs = useRef({});
  const [boxes, setBoxes] = useState({});
  const activeBox = boxes[active];

  const select = (index) => {
    const target = tabs[index];
    if (!target) return;
    onChange(target.id);
    // El foco DOM se mueve solo en web: en nativo las flechas no aplican, y
    // `findNodeHandle` además tira en react-native-web ("not supported on
    // web"), así que ni siquiera tiene sentido intentarlo — ver el early
    // return equivalente en SearchablePickerField.
    if (isWeb) refs.current[target.id]?.focus?.();
  };

  const handleKeyDown = (event, index) => {
    const positions = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: tabs.length - 1,
    };
    const next = positions[event.key];
    if (next === undefined) return;
    // Wrap-around: en una tablist las flechas dan vueltas, no se detienen en los
    // extremos — es lo que espera quien ya usa tabs en cualquier lado.
    event.preventDefault?.();
    select((next + tabs.length) % tabs.length);
  };

  // En ancho entran todas. En un teléfono (web angosta o app) la barra scrollea
  // en una sola fila: partirla en dos dejaba el subrayado flotando en el medio.
  // Ahí van sin ícono, para que entren más y la última asome cortada; y la
  // activa se trae a la vista, así nunca se está en una pestaña que no se ve.
  const scrolls = !isWeb || width < BREAKPOINTS.side;
  const scrollRef = useRef(null);
  const offsets = useRef({});
  const reveal = (id, animated = true) => {
    const x = offsets.current[id];
    if (x != null) scrollRef.current?.scrollTo?.({ x: Math.max(0, x - 48), animated });
  };
  useEffect(() => { reveal(active); }, [active]);

  // Sin tooltip -- a diferencia de un botón solo-ícono, la tab YA tiene su
  // label visible; repetirlo en un tooltip no aporta nada (pedido real,
  // 2026-10-15, "no tienen sentido").
  const tabContent = (tab, index) => {
    const isActive = tab.id === active;
    return (
      <Pressable
        accessibilityLabel={tab.label}
        accessibilityRole="tab"
        accessibilityState={{ selected: isActive }}
        aria-selected={isActive}
        className={`flex-row items-center ${style.tabClassName} ${scrolls ? 'shrink-0' : 'shrink'} active:opacity-70 ${isActive && !activeBox ? style.activeClassName : style.inactiveClassName}`}
        focusable={isWeb}
        key={tab.id}
        nativeID={`${scope}-${tab.id}`}
        onLayout={(event) => {
          const { x, width: tabWidth } = event.nativeEvent.layout;
          setBoxes((current) => (current[tab.id]?.x === x && current[tab.id]?.width === tabWidth ? current : { ...current, [tab.id]: { x, width: tabWidth } }));
          if (!scrolls) return;
          offsets.current[tab.id] = x;
          if (isActive) reveal(tab.id, false);
        }}
        // Pressable de react-native-web implementa onKeyDown (lo ve el
        // keyDownHandler de RNW); en nativo es no-op.
        onKeyDown={isWeb ? (event) => handleKeyDown(event, index) : undefined}
        onPress={() => onChange(tab.id)}
        ref={(node) => { refs.current[tab.id] = node; }}
        role="tab"
        // Solo la tab activa entra en el orden de tabulación: las flechas
        // hacen el resto del recorrido. Es el patrón de roving tabindex.
        tabIndex={isActive ? 0 : -1}
        testID={`${scope}-${tab.id}`}
      >
        {scrolls || !tab.icon ? null : <MaterialCommunityIcons color={isActive ? colors.accent : colors.onSurfaceVariant} name={tab.icon} size={style.iconSize} />}
        <Text
          className={`${style.labelClassName} ${isActive ? style.labelActiveClassName : style.labelInactiveClassName}`}
          nativeID={`${scope}-${tab.id}-label`}
          numberOfLines={1}
          testID={`${scope}-${tab.id}-label`}
        >
          {tab.label}
        </Text>
        {tab.count != null ? <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={`${scope}-${tab.id}-count`} testID={`${scope}-${tab.id}-count`}>{tab.count}</Text> : null}
        {badges[tab.id] ? <View accessibilityLabel="Hay novedades" className="h-2 w-2 rounded-full bg-accent-deep dark:bg-primary" nativeID={`${scope}-${tab.id}-badge`} testID={`${scope}-${tab.id}-badge`} /> : null}
      </Pressable>
    );
  };

  const underline = activeBox ? <Underline box={activeBox} height={variant === 'compact' ? 2 : 3} id={`${scope}-underline`} /> : null;

  if (scrolls) {
    return (
      <ScrollView
        accessibilityRole="tablist"
        className={wrapClass}
        contentContainerClassName={`flex-row ${style.gapClassName}`}
        horizontal
        nativeID={scope}
        ref={scrollRef}
        style={{ flexGrow: 0 }}
        showsHorizontalScrollIndicator={false}
        testID={scope}
      >
        {tabs.map((tab, index) => tabContent(tab, index))}
        {underline}
      </ScrollView>
    );
  }

  return (
    <View accessibilityRole="tablist" className={wrapClass} nativeID={scope} testID={scope}>
      {tabs.map((tab, index) => tabContent(tab, index))}
      {underline}
    </View>
  );
}
