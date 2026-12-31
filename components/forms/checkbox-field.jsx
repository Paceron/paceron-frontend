import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';

// Checkbox con label presionable y error opcional debajo.
// El label se pasa como children para permitir texto enriquecido (ej. un
// link inline que abre un modal); un Pressable anidado maneja su propio
// toque sin togglear el checkbox.
export function CheckboxField({ checked, onChange, error, idPrefix, children }) {
  const colors = useThemeColors();
  return (
    <View className="mb-2" nativeID={idPrefix} testID={idPrefix}>
      <Pressable
        aria-checked={checked}
        className="min-h-[44px] flex-row items-center gap-3 py-1"
        nativeID={`${idPrefix}-pressable`}
        testID={`${idPrefix}-pressable`}
        onPress={() => onChange(!checked)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
      >
        <View
          className={`h-5 w-5 items-center justify-center rounded border-2 ${
            checked
              ? 'border-accent-deep dark:border-primary bg-primary'
              : error
                ? 'border-rose-400 dark:border-rose-800'
                : 'border-line-strong-light dark:border-slate-600'
          }`}
          nativeID={`${idPrefix}-box`}
          testID={`${idPrefix}-box`}
        >
          {checked ? (
            <MaterialCommunityIcons color={colors.onPrimary} name="check-bold" size={14} />
          ) : null}
        </View>

        <View className="flex-1" nativeID={`${idPrefix}-label`} testID={`${idPrefix}-label`}>
          {children}
        </View>
      </Pressable>

      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          className="mt-1.5 text-xs text-rose-700 dark:text-rose-400"
          nativeID={`${idPrefix}-error`}
          testID={`${idPrefix}-error`}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}
