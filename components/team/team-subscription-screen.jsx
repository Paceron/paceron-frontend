import { useEffect, useRef, useState } from 'react';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { useThemeColors } from '../../theme/colors.js';
import { isMobile } from '../../utils/platform.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useTeam } from '../../hooks/use-teams.js';
import { useTeamSubscription } from '../../hooks/use-team-subscription.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { PAYMENT_HISTORY_KEYS, useUpcomingPayments } from '../../hooks/use-payment-history.js';
import { createPreference } from '../../services/payments.js';
import { toCreatePreferencePayload, toPreferenceResponseModel } from '../../services/normalizers.js';
import { dueTone, dueWhen } from '../../utils/payment-due.js';
import { formatMonthlyFee, formatArs } from '../../utils/currency.js';
import { formatDisplayDate } from '../../utils/format-date-display.js';
import { notifySuccess } from '../../utils/haptics.js';
import { ErrorState } from '../shared/error-state.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { RequireAuth } from '../guards/require-auth.jsx';
// Sin extensión a propósito: Metro solo aplica resolución por plataforma
// (.web.jsx antes que .jsx) cuando el specifier no trae extensión — ver quirk
// en CLAUDE.md.
import { CheckoutFlow } from '../payments/checkout-flow';
import { Button } from '../shared/button.jsx';

// Los timestamps del backend son ISO completos (2026-10-01T00:00:00Z) y
// formatDisplayDate espera YYYY-MM-DD.
function formatIsoDate(iso) {
  if (!iso) return null;
  return formatDisplayDate(String(iso).slice(0, 10));
}

function DetailRow({ id, label, value }) {
  return (
    <View className="flex-row items-baseline justify-between gap-3 py-2" nativeID={`team-subscription-detail-${id}`} testID={`team-subscription-detail-${id}`}>
      <Text className="text-sm text-muted-light dark:text-slate-400" nativeID={`team-subscription-detail-${id}-label`} testID={`team-subscription-detail-${id}-label`}>
        {label}
      </Text>
      <Text className="text-sm font-semibold text-on-light dark:text-white" nativeID={`team-subscription-detail-${id}-value`} testID={`team-subscription-detail-${id}-value`}>
        {value}
      </Text>
    </View>
  );
}

function TeamSubscriptionScreenContent({ teamId }) {
  const router = useRouter();
  const colors = useThemeColors();
  const userId = useAuthStore((s) => s.userId);
  const queryClient = useQueryClient();

  const { team } = useTeam(teamId);
  const { subscription, hasDebt, nextInstallment, loading, error, fetching, refetch } = useTeamSubscription(userId, teamId);
  const upcoming = useUpcomingPayments().items.find((item) => String(item.teamId) === String(teamId));
  const { refreshing, onRefresh } = usePullToRefresh(() => refetch());

  const [checkoutData, setCheckoutData] = useState(null);
  const [starting, setStarting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  // `?pay=1` (botón "Pagar" del Home y de Pagos): abre el checkout apenas
  // llega la cuota, una sola vez. El param se borra para que un F5 o volver
  // atrás no lo reabra.
  const { pay } = useLocalSearchParams();
  const autoStarted = useRef(false);

  const teamName = subscription?.team?.name ?? team?.name ?? 'el equipo';
  const membershipFee = subscription?.team?.membershipFee ?? team?.membershipFee ?? 0;
  const status = subscription?.membership?.subscriptionStatus ?? null;
  const paidInstallments = subscription?.membership?.paidInstallments ?? 0;
  const isFirstPayment = nextInstallment?.installmentNumber === 1;

  const startCheckout = () => {
    if (!nextInstallment) return;
    autoStarted.current = true;
    setStarting(true);
    createPreference(toCreatePreferencePayload({
      // `concept: 'team_subscription'` es lo que hace que el backend resuelva el
      // access token de Mercado Pago del ENTRENADOR y cobre con split. Viaja
      // también hasta POST /payments vía la prop `concept` de CheckoutFlow.
      concept: 'team_subscription',
      description: `Cuota mensual de membresía a ${teamName}`,
      items: [{ title: `Participación en ${teamName}`, quantity: 1, unitPrice: nextInstallment.installmentAmount }],
      installmentId: nextInstallment.installmentId,
    }))
      .then((dto) => {
        const preference = toPreferenceResponseModel(dto);
        setCheckoutData({
          preferenceId: preference.preferenceId,
          // La public_key SIEMPRE sale de la preferencia (es la del vendedor).
          // La que viene en subscription.mercadopago es la de integrador de
          // Paceron: mezclarla con el access token del entrenador da el error
          // 2034 "Invalid users involved" de MP.
          publicKey: preference.publicKey,
          amount: nextInstallment.installmentAmount,
          installmentId: nextInstallment.installmentId,
          paidInstallmentsBefore: paidInstallments,
        });
      })
      .catch((error) => {
        // No podemos distinguir "el entrenador no conectó Mercado Pago"
        // (SELLER_NOT_CONNECTED) de una caída real: el backend colapsa todo
        // error de este endpoint a un 500 genérico, y /connect/status es
        // self-only, así que tampoco se puede chequear antes. Mensaje honesto,
        // sin afirmar una causa que no verificamos.
        Toast.show({
          type: 'error',
          text1: 'No pudimos iniciar el pago',
          text2: 'Puede que el equipo todavía no esté listo para cobrar. Probá de nuevo en un rato.',
        });
        if (__DEV__) console.warn('[team-subscription] createPreference falló:', error?.message);
      })
      .finally(() => setStarting(false));
  };

  useEffect(() => {
    if (pay !== '1' || autoStarted.current || loading || !nextInstallment) return;
    router.setParams({ pay: undefined });
    startCheckout();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pay, loading, nextInstallment]);

  // Confirmación post-pago: el webhook de Mercado Pago es asíncrono (y en local
  // sin túnel puede no llegar nunca), así que no se puede esperar sincrónico.
  // Mismo patrón que tier-upgrade-screen.jsx: un check a los 5s y, si no se
  // reflejó, un segundo intento. El éxito se mide por paid_installments, que
  // sirve igual para la cuota #1 (además pasa a `active`) y para una renovación
  // (donde la membresía ya venía activa y el status no cambia).
  const handleApproved = async () => {
    const before = checkoutData?.paidInstallmentsBefore ?? paidInstallments;
    setCheckoutData(null);
    setConfirming(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 5000));
      const { data } = await refetch();
      if ((data?.membership?.paidInstallments ?? 0) > before) {
        notifySuccess();
        Toast.show({ type: 'success', text1: 'Pago confirmado', text2: `Tu membresía a ${teamName} está al día.` });
        return;
      }
      Toast.show({ type: 'info', text1: 'Tu pago fue recibido', text2: 'Puede tardar unos minutos en reflejarse.' });
      await new Promise((resolve) => setTimeout(resolve, 5000));
      const { data: verificado } = await refetch();
      if ((verificado?.membership?.paidInstallments ?? 0) > before) {
        notifySuccess();
        Toast.show({ type: 'success', text1: 'Pago confirmado', text2: `Tu membresía a ${teamName} está al día.` });
      }
    } finally {
      setConfirming(false);
      // El aviso del Home y "Próximos vencimientos" de Pagos salen de acá.
      queryClient.invalidateQueries({ queryKey: PAYMENT_HISTORY_KEYS.upcoming(userId) });
    }
  };

  const handleCheckoutError = (error) => {
    setCheckoutData(null);
    Toast.show({ type: 'error', text1: 'No pudimos completar el pago', text2: error?.message });
  };

  // Que hoy no cobre no borra lo que ya se debía: eso se sigue pudiendo pagar.
  const due = { dueDate: nextInstallment?.nextDueDate, overdue: hasDebt, overdueCount: upcoming?.overdueCount ?? 0 };
  const urgent = Boolean(nextInstallment) && (isFirstPayment || dueTone(due) !== 'normal');
  const isFree = !membershipFee && !hasDebt && !nextInstallment;

  return (
    <PageReveal idPrefix="team-subscription-screen-page-reveal">
    <ScrollView
      className="flex-1 bg-paper dark:bg-ink"
      contentContainerClassName="px-4 py-6"
      nativeID="team-subscription-screen-scroll"
      refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.accent} /> : undefined}
      showsVerticalScrollIndicator={false}
      testID="team-subscription-screen-scroll"
    >
      <ScreenCard maxWidthClassName="max-w-[880px]" nativeID="team-subscription-screen-card" testID="team-subscription-screen-card">
        <ScreenHeader
          backLabel="Equipo"
          idPrefix="team-subscription-screen"
          onBack={() => router.replace(`/teams/${teamId}`)}
          title="Mi cuota"
        />

        {confirming && (
          <View className="mb-4 flex-row items-center gap-3 rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-800 dark:bg-surface" nativeID="team-subscription-confirming-banner" testID="team-subscription-confirming-banner">
            <ActivityIndicator color={colors.accent} />
            <Text className="text-sm text-muted-light dark:text-slate-300" nativeID="team-subscription-confirming-banner-label" testID="team-subscription-confirming-banner-label">
              Confirmando pago…
            </Text>
          </View>
        )}

        {!loading && error && !subscription ? (
          <ErrorState idPrefix="team-subscription-screen-error" message="No pudimos cargar tu cuota." onRetry={refetch} retrying={fetching} />
        ) : (
        loading ? <SkeletonBlock height={320} nativeID="team-subscription-screen-loading" rounded="rounded-2xl" testID="team-subscription-screen-loading" width="100%" /> : (
          <View className="overflow-hidden rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface" nativeID="team-subscription-card" testID="team-subscription-card">
            <View className="flex-row items-center gap-4 bg-hero p-5" nativeID="team-subscription-hero" testID="team-subscription-hero">
              <View className="min-w-0 flex-1" nativeID="team-subscription-hero-text" testID="team-subscription-hero-text">
                <Text className="text-sm text-on-hero" nativeID="team-subscription-hero-label" testID="team-subscription-hero-label">{teamName}</Text>
                <Text accessibilityRole="header" className={`font-extrabold text-on-hero ${nextInstallment ? 'text-[36px] leading-[44px]' : 'mt-0.5 text-[24px] leading-8'}`} nativeID="team-subscription-hero-value" style={{ fontVariant: ['tabular-nums'] }} testID="team-subscription-hero-value">
                  {nextInstallment ? formatArs(nextInstallment.installmentAmount) : isFree ? 'Sin cuota' : 'Estás al día'}
                </Text>
                <Text className="mt-1 text-[13px] leading-[18px] text-muted-hero" nativeID="team-subscription-hero-detail" testID="team-subscription-hero-detail">
                  {isFree ? 'Este equipo no cobra. No tenés nada que pagar.' : nextInstallment ? due.overdueCount > 1 ? dueWhen(due) : [`Cuota ${nextInstallment.installmentNumber}`, dueWhen(due).toLowerCase()].filter(Boolean).join(', ') : 'No tenés cuotas pendientes.'}
                </Text>
              </View>
              <View className="h-12 w-12 items-center justify-center rounded-full bg-hero-2" nativeID="team-subscription-hero-icon" testID="team-subscription-hero-icon">
                <MaterialCommunityIcons color={urgent ? '#fcd34d' : '#8cc63e'} name={urgent ? 'calendar-alert' : 'check-bold'} size={24} />
              </View>
            </View>
            {isFree ? null : (
              <View className="p-5" nativeID="team-subscription-screen-detail" testID="team-subscription-screen-detail">
                {hasDebt ? (
                  <View className="mb-4 flex-row items-start gap-2.5 rounded-xl bg-amber-50 p-3.5 dark:bg-[#221a0e]" nativeID="team-subscription-screen-debt-hint" testID="team-subscription-screen-debt-hint">
                    <MaterialCommunityIcons color={colors.warn} name="alert-circle-outline" size={19} />
                    <Text className="min-w-0 flex-1 text-[13px] leading-[19px] text-amber-900 dark:text-amber-300" nativeID="team-subscription-screen-debt-hint-text" testID="team-subscription-screen-debt-hint-text">
                      {membershipFee ? '' : 'El equipo ya no cobra, pero te quedaron cuotas de antes. '}Mientras tengas deuda no vas a poder salir del equipo.
                    </Text>
                  </View>
                ) : null}
                {nextInstallment ? (
                  <Button disabled={confirming} idPrefix="team-subscription-screen-pay-button" label={isFirstPayment ? 'Hacer el primer pago' : 'Pagar cuota'} level="primary" loading={starting} onPress={startCheckout} size="lg" />
                ) : null}
                <View className={nextInstallment ? 'mt-3' : ''} nativeID="team-subscription-screen-details" testID="team-subscription-screen-details">
                  <DetailRow id="status" label="Estado" value={hasDebt ? 'Con cuotas vencidas' : status === 'first_payment_pending' ? 'Falta el primer pago' : 'Al día'} />
                  <DetailRow id="fee" label="Precio de hoy" value={membershipFee ? `${formatMonthlyFee(membershipFee)} por mes` : 'Sin cuota'} />
                  <DetailRow id="paid" label="Cuotas pagadas" value={String(paidInstallments)} />
                  {nextInstallment?.nextDueDate ? <DetailRow id="due" label="Vencimiento" value={formatIsoDate(nextInstallment.nextDueDate)} /> : null}
                </View>
                <Text className="mt-3 text-xs leading-[18px] text-muted-light dark:text-slate-400" nativeID="team-subscription-screen-recipient-hint" testID="team-subscription-screen-recipient-hint">El pago va directo a la cuenta de Mercado Pago de quien entrena al equipo.</Text>
              </View>
            )}
          </View>
        ))}

        {checkoutData && (
          <CheckoutFlow
            amount={checkoutData.amount}
            concept="team_subscription"
            installmentId={checkoutData.installmentId}
            key={checkoutData.preferenceId}
            marketplace
            onApproved={handleApproved}
            onCancel={() => setCheckoutData(null)}
            onError={handleCheckoutError}
            preferenceId={checkoutData.preferenceId}
            publicKey={checkoutData.publicKey}
          />
        )}
      </ScreenCard>
    </ScrollView>
    </PageReveal>
  );
}

export function TeamSubscriptionScreen({ teamId }) {
  return (
    <RequireAuth>
      <TeamSubscriptionScreenContent teamId={teamId} />
    </RequireAuth>
  );
}
