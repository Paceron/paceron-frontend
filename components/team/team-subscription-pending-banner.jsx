import { Text, View } from 'react-native';
import { teamSubscriptionBannerContent } from '../../utils/team-subscription-banner.js';
import { SectionCard } from '../forms/section-card.jsx';
import { Button } from '../shared/button.jsx';

// Aviso de la cuota del equipo, con acceso al pago. Se muestra siempre que el
// corredor integra un equipo que cobra: es el único camino al pago desde el
// equipo. Vencida o pendiente va en ámbar (espera un pago); al día, neutro.
//
// No bloquea nada: el backend tampoco lo hace (lo único que impide con deuda es
// salir del equipo), así que bloquear contenido sería enforcement solo de UI.
const ICONS = { debt: 'alert-circle-outline', pending: 'clock-outline', current: 'check-circle-outline' };

export function TeamSubscriptionPendingBanner({ hasDebt, isPendingFirstPayment, membershipFee, nextInstallment, onPay }) {
  const content = teamSubscriptionBannerContent({ hasDebt, isPendingFirstPayment, membershipFee, nextInstallment });

  return (
    <SectionCard
      action={<Button idPrefix="team-subscription-pending-banner-button" label={content.buttonLabel} level="primary" onPress={onPay} size="sm" />}
      icon={ICONS[content.variant]}
      scope="team-subscription-pending-banner"
      title={content.title}
      variant={content.variant === 'current' ? 'default' : 'warning'}
    >
      <View className="-mt-2" nativeID="team-subscription-pending-banner-text" testID="team-subscription-pending-banner-text">
        {content.amountLabel !== null && (
          <Text className="text-sm font-bold text-on-light dark:text-white" nativeID="team-subscription-pending-banner-amount" testID="team-subscription-pending-banner-amount">
            {content.amountLabel}
          </Text>
        )}
        <Text className="mt-0.5 text-xs text-muted-light dark:text-slate-300" nativeID="team-subscription-pending-banner-subtitle" testID="team-subscription-pending-banner-subtitle">
          {content.detail}
        </Text>
      </View>
    </SectionCard>
  );
}
