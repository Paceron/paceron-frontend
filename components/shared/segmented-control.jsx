import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';

// Elegir entre dos o tres opciones del MISMO dato (Mes/Semana/Día,
// Bruto/Neto). Para moverse entre secciones va TabBar, que es subrayado.
export function SegmentedControl({ options, value, onChange, idPrefix, className = '', stretch = false }) {
  const colors = useThemeColors();
  return (
    <View
      accessibilityRole="radiogroup"
      className={`flex-row rounded-xl bg-surface-light-3 p-1 dark:bg-surface-2 ${stretch ? '' : 'self-start'} ${className}`}
      nativeID={idPrefix}
      testID={idPrefix}
    >
      {options.map((option) => {
        const selected = option.id === value;
        const id = `${idPrefix}-${option.id}`;
        return (
          <Pressable
            accessibilityLabel={option.label}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected, selected }}
            aria-checked={selected}
            className={`min-h-[36px] flex-row items-center justify-center gap-1.5 rounded-lg px-3.5 hover:opacity-80 active:opacity-70 ${stretch ? 'flex-1' : ''} ${selected ? 'bg-surface-light dark:bg-surface-3' : 'bg-transparent'}`}
            hitSlop={{ top: 4, bottom: 4 }}
            key={option.id}
            nativeID={id}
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
