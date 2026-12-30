import { Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { PAYMENT_OUTCOME_COPY } from '../../utils/payment-outcome.js';
import { Button } from '../shared/button.jsx';

// Resultado de un pago que no quedó aprobado, dentro del mismo checkout.
export function PaymentOutcomeNotice({ outcome, onRetry }) {
  const colors = useThemeColors();
  const copy = PAYMENT_OUTCOME_COPY[outcome];
  const rejected = outcome === 'rejected';
  return (
    <View accessibilityLiveRegion="polite" className="items-center gap-2 px-4 py-8" nativeID={`checkout-outcome-${outcome}`} testID={`checkout-outcome-${outcome}`}>
      <MaterialCommunityIcons color={rejected ? colors.error : colors.warn} name={rejected ? 'alert-circle-outline' : 'clock-outline'} size={32} />
      <Text className="text-center text-base font-bold text-on-light dark:text-white" nativeID="checkout-outcome-title" testID="checkout-outcome-title">{copy.title}</Text>
      <Text className="text-center text-sm leading-5 text-muted-light dark:text-slate-300" nativeID="checkout-outcome-detail" testID="checkout-outcome-detail">{copy.detail}</Text>
      {rejected && onRetry ? <Button className="mt-2" idPrefix="checkout-outcome-retry-button" label="Probar de nuevo" level="primary" onPress={onRetry} /> : null}
    </View>
  );
}
