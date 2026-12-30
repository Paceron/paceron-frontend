import { useEffect } from 'react';
import { BackHandler, Pressable, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useThemeColors } from '../../theme/colors.js';
import { goBackOr } from '../../utils/go-back.js';
import { isWeb } from '../../utils/platform.js';

export function ScreenBackButton({
  accessibilityLabel = 'Volver',
  className = '',
  iconSize = 18,
  idPrefix = 'screen-back',
  label = 'Volver',
  onPress,
  // Para un detalle que comparte pantalla con su lista: el botón atrás de
  // Android hace lo mismo en vez de salir de la pantalla.
  handleHardwareBack = false,
}) {
  const router = useRouter();
  const colors = useThemeColors();
  const handlePress = onPress ?? (() => goBackOr(router));

  useEffect(() => {
    if (!handleHardwareBack || isWeb) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onPress?.();
      return true;
    });
    return () => sub.remove();
  }, [handleHardwareBack, onPress]);

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      className={`h-9 flex-row items-center gap-1.5 self-start rounded-xl py-1 pr-2 active:opacity-70 ${className}`}
      hitSlop={6}
      nativeID={`${idPrefix}-button`}
      onPress={handlePress}
      testID={`${idPrefix}-button`}
    >
      <MaterialCommunityIcons color={colors.onSurfaceVariant} name="arrow-left" size={iconSize} />
      <Text
        className="text-sm font-semibold text-on-light dark:text-slate-200"
        nativeID={`${idPrefix}-label`}
        testID={`${idPrefix}-label`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
