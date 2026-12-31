import { StyleSheet } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { Button } from '../shared/button.jsx';
import { MessageScreen } from '../shared/message-screen.jsx';

// Los textos son del front, NO del backend (D7): el mensaje del servidor no se
// muestra salvo cuando no se puede clasificar, para no filtrar nada de la
// sesión. `status` viene de `error.status` de services/api.js.
const MESSAGES = {
  registered: { title: 'Asistencia registrada', icon: 'check-bold', tone: 'success' },
  duplicate: { title: 'Ya estaba registrada', icon: 'check-bold', tone: 'success' },
  forbidden: { title: 'No pertenecés a este equipo', icon: 'close-thick', tone: 'error' },
  invalid: { title: 'El QR no es válido', icon: 'close-thick', tone: 'error' },
  gone: { title: 'La sesión ya no existe', icon: 'close-thick', tone: 'error' },
  unknown: { title: 'No pudimos registrar tu asistencia', icon: 'close-thick', tone: 'error' },
};

// Tapa la cámara con el resultado. Aceptar sale del escáner (ver `handleAccept`).
export function CheckinResult({ visible, outcome, onAccept }) {
  const reducedMotion = useReducedMotion();
  if (!visible) return null;
  const result = MESSAGES[outcome?.kind] ?? MESSAGES.unknown;
  const success = result.tone === 'success';
  return (
    <Animated.View accessibilityViewIsModal entering={reducedMotion ? undefined : FadeIn.duration(180)} nativeID="checkin-result-overlay" style={StyleSheet.absoluteFill} testID="checkin-result-overlay">
      <MessageScreen icon={result.icon} idPrefix="checkin-result" text={outcome?.detail || (success ? 'Que tengas un buen entrenamiento.' : 'Podés intentar de nuevo escaneando el código.')} title={result.title} tone={success ? 'ok' : 'error'}>
        <Button idPrefix="checkin-result-accept-button" label="Aceptar" level="primary" onPress={onAccept} size="lg" />
      </MessageScreen>
    </Animated.View>
  );
}
