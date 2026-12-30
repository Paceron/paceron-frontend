import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeMode } from '../../providers/theme-provider.jsx';
import { useThemeColors } from '../../theme/colors.js';

const SLIDE = { duration: 180, easing: Easing.out(Easing.cubic) };
// Animated.View no toma className: mismos valores que surface-light y surface-3.
const THUMB = { light: '#fdfdfb', dark: '#334155' };
const SIDE_THUMB = 'rgba(243, 250, 245, 0.2)';
const SIDE_ICON = { on: '#cdeb9c', off: '#d3e3d9' };

// Elegir entre dos o tres opciones del MISMO dato (Mes/Semana/Día,
// Bruto/Neto). Para moverse entre secciones va TabBar, que es subrayado.
// `tone="side"` es para el menú, que es oscuro en los dos temas; `iconOnly` deja el
// nombre solo para lectores de pantalla.
export function SegmentedControl({ options, value, onChange, idPrefix, className = '', stretch = false, tone = 'page', iconOnly = false }) {
  const colors = useThemeColors();
  const { colorScheme } = useThemeMode();
  const side = tone === 'side';
  const reducedMotion = useReducedMotion();
  const [boxes, setBoxes] = useState({});
  const box = boxes[value];
  const x = useSharedValue(0);
  const width = useSharedValue(0);

  // La primera medición ubica el fondo sin animar; después se desliza.
  useEffect(() => {
    if (!box) return;
    const jump = reducedMotion || width.value === 0;
    x.value = jump ? box.x : withTiming(box.x, SLIDE);
    width.value = jump ? box.width : withTiming(box.width, SLIDE);
  }, [box, reducedMotion, width, x]);

  const thumbStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }], width: width.value }));

  const measure = (id, { x: left, width: size }) => setBoxes((current) => (
    current[id]?.x === left && current[id]?.width === size ? current : { ...current, [id]: { x: left, width: size } }
  ));

  return (
    <View
      accessibilityRole="radiogroup"
      className={`flex-row rounded-xl p-1 ${side ? 'bg-black/25' : 'bg-surface-light-3 dark:bg-surface-2'} ${stretch ? '' : 'self-start'} ${className}`}
      nativeID={idPrefix}
      testID={idPrefix}
    >
      <Animated.View
        nativeID={`${idPrefix}-thumb`}
        pointerEvents="none"
        style={[{ backgroundColor: side ? SIDE_THUMB : THUMB[colorScheme === 'dark' ? 'dark' : 'light'], borderRadius: 8, bottom: 4, left: 0, position: 'absolute', top: 4 }, thumbStyle]}
        testID={`${idPrefix}-thumb`}
      />
      {options.map((option) => {
        const selected = option.id === value;
        const id = `${idPrefix}-${option.id}`;
        return (
          <Pressable
            accessibilityLabel={option.label}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected, selected }}
            aria-checked={selected}
            className={`min-h-[36px] flex-row items-center justify-center gap-1.5 rounded-lg ${iconOnly ? 'w-10' : 'px-3.5'} hover:opacity-80 active:opacity-70 ${stretch ? 'flex-1' : ''}`}
            hitSlop={{ top: 4, bottom: 4 }}
            key={option.id}
            nativeID={id}
            onLayout={(event) => measure(option.id, event.nativeEvent.layout)}
            onPress={() => onChange(option.id)}
            testID={id}
          >
            {option.icon ? <MaterialCommunityIcons color={side ? SIDE_ICON[selected ? 'on' : 'off'] : selected ? colors.onSurface : colors.onSurfaceVariant} name={option.icon} size={iconOnly ? 18 : 16} /> : null}
            {iconOnly ? null : <Text
              className={`text-[13px] ${selected ? 'font-bold' : 'font-semibold'} ${side ? (selected ? 'text-on-side-active' : 'text-on-side') : selected ? 'text-on-light dark:text-white' : 'text-muted-light dark:text-slate-400'}`}
              nativeID={`${id}-label`}
              testID={`${id}-label`}
            >
              {option.label}
              {option.count != null ? ` ${option.count}` : ''}
            </Text>}
          </Pressable>
        );
      })}
    </View>
  );
}
