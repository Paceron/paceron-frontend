import { Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { Button } from './button.jsx';

export function ErrorState({ idPrefix, message, onRetry, retrying = false, retryId = `${idPrefix}-retry-button` }) {
  const colors = useThemeColors();

  return (
    <View className="items-center rounded-2xl border border-line-light bg-surface-light px-4 py-7 dark:border-slate-800 dark:bg-surface" nativeID={idPrefix} testID={idPrefix}>
      <MaterialCommunityIcons color={colors.error} name="alert-circle-outline" size={24} nativeID={`${idPrefix}-icon`} testID={`${idPrefix}-icon`} />
      <Text className="mt-2 text-center text-sm font-medium text-on-light dark:text-slate-200" nativeID={`${idPrefix}-message`} testID={`${idPrefix}-message`}>
        {message}
      </Text>
      {onRetry ? (
        <Button className="mt-3" icon="refresh" idPrefix={retryId} label="Reintentar" loading={retrying} onPress={onRetry} size="sm" />
      ) : null}
    </View>
  );
}
