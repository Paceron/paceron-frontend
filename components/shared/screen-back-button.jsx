import { Pressable, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useThemeColors } from '../../theme/colors.js';
import { goBackOr } from '../../utils/go-back.js';

export function ScreenBackButton({
  accessibilityLabel = 'Volver',
  className = '',
  iconSize = 18,
  idPrefix = 'screen-back',
  label = 'Volver',
  onPress,
}) {
  const router = useRouter();
  const colors = useThemeColors();
  const handlePress = onPress ?? (() => goBackOr(router));

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      className={`h-9 flex-row items-center gap-1.5 self-start rounded-full py-1 pr-2 active:opacity-70 ${className}`}
      hitSlop={6}
      nativeID={`${idPrefix}-button`}
      onPress={handlePress}
      testID={`${idPrefix}-button`}
    >
      <MaterialCommunityIcons color={colors.onSurfaceVariant} name="arrow-left" size={iconSize} />
      <Text
        className="text-sm font-semibold text-slate-700 dark:text-slate-200"
        nativeID={`${idPrefix}-label`}
        testID={`${idPrefix}-label`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
