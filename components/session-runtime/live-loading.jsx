import { Text, View } from 'react-native';
import { TrackLoader } from '../shared/track-laps.jsx';

// Mientras se arma la sesión en el teléfono.
export function LiveLoading({ idPrefix, label = 'Preparando la sesión' }) {
  return (
    <View className="flex-1 items-center justify-center bg-hero" nativeID={`${idPrefix}-loading`} testID={`${idPrefix}-loading`}>
      <TrackLoader id={`${idPrefix}-loading-track`} />
      <Text accessibilityLiveRegion="polite" className="mt-6 text-base font-semibold text-on-hero" nativeID={`${idPrefix}-loading-label`} testID={`${idPrefix}-loading-label`}>{label}</Text>
    </View>
  );
}
