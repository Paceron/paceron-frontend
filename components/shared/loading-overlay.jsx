import { ActivityIndicator, Text, View } from 'react-native';
import { useThemeColors } from '../../theme/colors.js';

export function LoadingOverlay({ visible, id = 'loading-overlay', label, fullScreen = false }) {
  const colors = useThemeColors();
  if (!visible) return null;

  return (
    <View
      accessibilityViewIsModal
      className={`absolute inset-0 items-center justify-center px-6 ${fullScreen ? '' : 'rounded-2xl'}`}
      nativeID={`${id}-overlay`}
      style={{ backgroundColor: 'rgba(2, 6, 23, 0.6)', pointerEvents: 'auto', zIndex: 50 }}
      testID={`${id}-overlay`}
    >
      <ActivityIndicator color={colors.primary} size="large" />
      {label ? (
        <Text
          accessibilityLiveRegion="polite"
          className="mt-4 text-center text-base font-semibold text-white"
          nativeID={`${id}-label`}
          testID={`${id}-label`}
        >
          {label}
        </Text>
      ) : null}
    </View>
  );
}
