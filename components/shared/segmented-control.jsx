import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeMode } from '../../providers/theme-provider.jsx';
import { useThemeColors } from '../../theme/colors.js';

const SLIDE = { duration: 180, easing: Easing.out(Easing.cubic) };
// Animated.View no toma className: mismos valores que surface-light y surface-3.
const THUMB = { light: '#fdfdfb', dark: '#334155' };

// Elegir entre dos o tres opciones del MISMO dato (Mes/Semana/Día,
// Bruto/Neto). Para moverse entre secciones va TabBar, que es subrayado.
export function SegmentedControl({ options, value, onChange, idPrefix, className = '', stretch = false }) {
  const colors = useThemeColors();
  const { colorScheme } = useThemeMode();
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
      className={`flex-row rounded-xl bg-surface-light-3 p-1 dark:bg-surface-2 ${stretch ? '' : 'self-start'} ${className}`}
      nativeID={idPrefix}
      testID={idPrefix}
    >
      <Animated.View
        nativeID={`${idPrefix}-thumb`}
        pointerEvents="none"
        style={[{ backgroundColor: THUMB[colorScheme === 'dark' ? 'dark' : 'light'], borderRadius: 8, bottom: 4, left: 0, position: 'absolute', top: 4 }, thumbStyle]}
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
            className={`min-h-[36px] flex-row items-center justify-center gap-1.5 rounded-lg px-3.5 hover:opacity-80 active:opacity-70 ${stretch ? 'flex-1' : ''}`}
            hitSlop={{ top: 4, bottom: 4 }}
            key={option.id}
            nativeID={id}
            onLayout={(event) => measure(option.id, event.nativeEvent.layout)}
            onPress={() => onChange(option.id)}
            testID={id}
          >
            {option.icon ? <MaterialCommunityIcons color={selected ? colors.onSurface : colors.onSurfaceVariant} name={option.icon} size={16} /> : null}
            <Text
              className={`text-[13px] ${selected ? 'font-bold text-on-light dark:text-white' : 'font-semibold text-muted-light dark:text-slate-400'}`}
              nativeID={`${id}-label`}
              testID={`${id}-label`}
            >
              {option.label}
              {option.count != null ? ` ${option.count}` : ''}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
