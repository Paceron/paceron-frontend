import { Text } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TrackLoader } from '../shared/track-laps.jsx';

// Mientras se registra la asistencia. Es una capa absoluta y no un `Modal`: el
// `Modal` monta su propia superficie nativa y encima de la cámara deja dos
// superficies apiladas. Con `pointerEvents` en el estilo, lo de abajo no recibe
// toques mientras espera.
export function CheckinWaitingOverlay({ visible }) {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  if (!visible) return null;

  return (
    <Animated.View
      accessibilityViewIsModal
      entering={reducedMotion ? undefined : FadeIn.duration(180)}
      nativeID="checkin-waiting-overlay"
      style={{ alignItems: 'center', backgroundColor: '#12402b', bottom: 0, justifyContent: 'center', left: 0, paddingBottom: insets.bottom, paddingHorizontal: 24, paddingTop: insets.top, pointerEvents: 'auto', position: 'absolute', right: 0, top: 0 }}
      testID="checkin-waiting-overlay"
    >
      <TrackLoader height={96} id="checkin-waiting-overlay-track" width={176} />
      <Text accessibilityLiveRegion="polite" className="mt-7 text-center text-lg font-semibold text-on-hero" nativeID="checkin-waiting-overlay-label" testID="checkin-waiting-overlay-label">
        Registrando asistencia
      </Text>
    </Animated.View>
  );
}
