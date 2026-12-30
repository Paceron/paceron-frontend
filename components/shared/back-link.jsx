import { useEffect } from 'react';
import { BackHandler, Pressable, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { isWeb } from '../../utils/platform.js';

// Volver del detalle a la lista cuando los dos comparten pantalla en el
// teléfono. En Android responde también al botón atrás del sistema.
export function BackLink({ label, onPress, idPrefix }) {
  const colors = useThemeColors();
  useEffect(() => {
    if (isWeb) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onPress();
      return true;
    });
    return () => sub.remove();
  }, [onPress]);
  return (
    <Pressable accessibilityRole="button" className="mb-2 min-h-[44px] flex-row items-center gap-1 self-start active:opacity-70" nativeID={idPrefix} onPress={onPress} testID={idPrefix}>
      <MaterialCommunityIcons color={colors.accent} name="chevron-left" size={20} />
      <Text className="text-sm font-bold text-accent-deep dark:text-primary" nativeID={`${idPrefix}-label`} testID={`${idPrefix}-label`}>{label}</Text>
    </Pressable>
  );
}
