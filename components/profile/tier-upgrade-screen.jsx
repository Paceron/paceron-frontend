import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import Toast from 'react-native-toast-message';
import { useThemeColors } from '../../theme/colors.js';
import { isWeb, isMobile } from '../../utils/platform.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { useIsNarrowWeb } from '../../hooks/use-is-narrow-web.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useUser, usePermissions } from '../../hooks/use-user.js';
import { useTierSubscription } from '../../hooks/use-tier-subscription.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { PAYMENT_HISTORY_KEYS, useUpcomingPayments } from '../../hooks/use-payment-history.js';
import { dueTone, dueWhen } from '../../utils/payment-due.js';
import { listTiers } from '../../services/tiers.js';
import { createPreference } from '../../services/payments.js';
import { toTierModel, toCreatePreferencePayload, toPreferenceResponseModel } from '../../services/normalizers.js';
import { notifySuccess, notifyError } from '../../utils/haptics.js';
import { formatArs } from '../../utils/currency.js';
import { formatTierName as formatTierDisplayName } from '../../utils/tier-name.js';
import { ScreenCard } from '../shared/screen-card.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { CancelPendingPaymentModal } from '../shared/cancel-pending-payment-modal.jsx';
// Sin extensión a propósito: Metro solo aplica resolución por
// plataforma (.web.jsx antes que .jsx) cuando el specifier no trae
// extensión — ver quirk en CLAUDE.md.
import { CheckoutFlow } from '../payments/checkout-flow';
import { ConfirmModal } from '../shared/confirm-modal.jsx';
import { StatusTag } from '../shared/status-tag.jsx';
import { SectionCard } from '../forms/section-card.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { Button } from '../shared/button.jsx';

const ROLE_LABEL = { corredor: 'Corredor', entrenador: 'Entrenador' };
const TIER_CONTENT = {
  base: { description: '1 equipo de hasta 10 integrantes', icon: 'account-group' },
  medium: { description: '5 equipos y hasta 60 corredores, con consultas de IA sobre tus equipos', icon: 'creation' },
  premium: { description: '10 equipos y hasta 100 corredores, con acceso a todos los servicios de IA', icon: 'crown-outline', accentIcon: 'creation' },
};

function tierContent(tier) {
  const name = formatTierDisplayName(tier.name)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^tier\s+/i, '')
    .toLowerCase();
  const key = name.startsWith('base')
    ? 'base'
    : name.startsWith('medium') || name.startsWith('medio') || name.startsWith('intermedio')
      ? 'medium'
      : name.startsWith('premium')
        ? 'premium'
        : null;
  return key ? TIER_CONTENT[key] : { description: tier.description, icon: 'star-four-points' };
}

function formatTierPrice(tierAmount, paymentRequired) {
  if (!paymentRequired || !tierAmount) return 'Gratis';
  return formatArs(tierAmount);
}

// El backend real devuelve el nombre del tier con el rol pegado como
// sufijo (ej. "Base_corredor") — el rol ya se muestra en el título de
// la sección ("Tiers de Corredor"), repetirlo en cada card es ruido.
// Card de un tier — "Tu plan actual" si coincide con roles[].tier del rol
// activo; si no y es un tier pago, botón "Mejorar" que dispara el
// flujo real (ver handleUpgrade en TierUpgradeScreen). Tiers gratis
// que no son el actual (no debería pasar hoy, 1 solo tier gratis por
// rol) no muestran ninguna acción.
function TierCard({ tier, isCurrent, loading, disabled, onUpgrade, currentTierName }) {
  const wide = useContentIsWide();
  const isCurrentPremium = String(currentTierName ?? '').toLowerCase().includes('premium');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const idPrefix = `tier-card-${tier.id}`;
  const content = tierContent(tier);
  return (
    <>
    <View
      className={`${wide ? 'min-h-[260px]' : ''} rounded-2xl border bg-surface-light p-5 dark:bg-surface ${isCurrent ? 'border-accent-deep dark:border-primary' : 'border-line-light dark:border-slate-800'}`}
      nativeID={idPrefix}
      testID={idPrefix}
    >
      <View className="grow" nativeID={`${idPrefix}-content`} testID={`${idPrefix}-content`}>
        <Text className="text-lg font-bold capitalize text-on-light dark:text-white" nativeID={`${idPrefix}-name`} testID={`${idPrefix}-name`}>{formatTierDisplayName(tier.name)}</Text>
        <View className="mt-1 flex-row items-baseline gap-1" nativeID={`${idPrefix}-price-row`} testID={`${idPrefix}-price-row`}>
          <Text className="text-3xl font-bold text-on-light dark:text-white" nativeID={`${idPrefix}-price`} testID={`${idPrefix}-price`}>{formatTierPrice(tier.tierAmount, tier.paymentRequired)}</Text>
          {tier.paymentRequired ? <Text className="text-sm text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-price-period`} testID={`${idPrefix}-price-period`}>por mes</Text> : null}
        </View>
        {content.description && (
          <Text className="mt-3 text-sm leading-5 text-muted-light dark:text-slate-300" nativeID={`${idPrefix}-description`} testID={`${idPrefix}-description`}>
            {content.description}
          </Text>
        )}
      </View>

      <View className="mt-auto pt-4" nativeID={`${idPrefix}-actions`} testID={`${idPrefix}-actions`}>
        {isCurrent ? (
          <StatusTag idPrefix={`${idPrefix}-current-badge`} label="Tu plan actual" tone="ok" />
        ) : (
          <Button
            idPrefix={`${idPrefix}-upgrade-button`}
            label={isCurrentPremium ? 'Pasar a este plan' : (tier.paymentRequired ? 'Mejorar plan' : 'Pasar a este plan')}
            level="tonal"
            disabled={disabled}
            loading={loading}
            onPress={() => {
              const downgrade = isCurrentPremium && !String(tier.name ?? '').toLowerCase().includes('premium');
              if (downgrade) setConfirmOpen(true);
              else onUpgrade(tier);
            }}
          />
        )}
      </View>
      <ConfirmModal confirmLabel="Cambiar" description="Un plan más chico reduce la cantidad de equipos y corredores que podés tener." idPrefix={`${idPrefix}-confirm`} onCancel={() => setConfirmOpen(false)} onConfirm={() => { setConfirmOpen(false); onUpgrade(tier); }} title="¿Cambiar de plan?" visible={confirmOpen} />
    </View>
    </>
  );
}

// Banner de pago pendiente — aparece cuando existe una suscripción
// first_payment_pending (el usuario cambió de tier hacia un tier pago
// pero nunca completó/confirmó el pago). Se alimenta de
// subscriptions/next (no de current, que solo devuelve subs `active`),
// por eso sigue apareciendo tras re-login. Lleva directo al checkout
// reusando la cuota existente (Completar pago) o cancela el pendiente
// para poder elegir otro tier (Cancelar).
// Próxima cuota de un tier pago que ya está activo (renovación): `current`
// trae la cuota sin pagar que sigue, y antes no había dónde pagarla.
function RenewalBanner({ subscription, onPay, loading }) {
  const tierName = formatTierDisplayName(subscription.tier?.name);
  // La misma cuenta que el Inicio y Finanzas, para que la fecha sea una sola.
  const due = useUpcomingPayments().items.find((item) => item.tierRoleName === subscription.role?.name) ?? null;
  const late = due && dueTone(due) !== 'normal';
  return (
    <View className="mb-4 flex-row items-center justify-between gap-3 rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-700 dark:bg-surface" nativeID="tier-upgrade-renewal-banner" testID="tier-upgrade-renewal-banner">
      <View className="flex-1" nativeID="tier-upgrade-renewal-banner-text" testID="tier-upgrade-renewal-banner-text">
        <Text className="text-sm font-semibold text-on-light dark:text-white" nativeID="tier-upgrade-renewal-banner-title" testID="tier-upgrade-renewal-banner-title">
          Cuota {subscription.installmentNumber} de {tierName}
        </Text>
        <Text className="mt-0.5 text-xs text-muted-light dark:text-slate-400" nativeID="tier-upgrade-renewal-banner-subtitle" testID="tier-upgrade-renewal-banner-subtitle">
          {[formatTierPrice(subscription.installmentAmount, true), due ? null : 'por mes'].filter(Boolean).join(' ')}
        </Text>
        {due ? <Text className={`mt-0.5 text-xs ${late ? 'font-semibold text-amber-800 dark:text-amber-400' : 'text-muted-light dark:text-slate-400'}`} nativeID="tier-upgrade-renewal-banner-due" testID="tier-upgrade-renewal-banner-due">{dueWhen(due)}</Text> : null}
      </View>
      <Button idPrefix="tier-upgrade-renewal-banner-button" label="Pagar cuota" level="primary" loading={loading} onPress={onPay} size="sm" />
    </View>
  );
}

function PendingPaymentBanner({ subscription, onResume, onCancel, loading, cancelling }) {
  const tierName = formatTierDisplayName(subscription.tier?.name);
  return (
    <SectionCard scope="tier-upgrade-pending-banner" title="Tenés un pago pendiente" variant="warning">
      <Text className="text-sm font-bold capitalize text-on-light dark:text-white" nativeID="tier-upgrade-pending-banner-tier" testID="tier-upgrade-pending-banner-tier">
        Se va a activar {tierName}
      </Text>
      <Text className="mt-0.5 text-xs text-muted-light dark:text-slate-400" nativeID="tier-upgrade-pending-banner-subtitle" testID="tier-upgrade-pending-banner-subtitle">
        {formatTierPrice(subscription.installmentAmount, true)} por mes
      </Text>
      <View className="mt-3 flex-row flex-wrap gap-2" nativeID="tier-upgrade-pending-banner-actions" testID="tier-upgrade-pending-banner-actions">
        <Button idPrefix="tier-upgrade-pending-banner-button" label="Completar pago" level="warn" loading={loading} onPress={onResume} size="sm" />
        <Button idPrefix="tier-upgrade-pending-banner-cancel-button" label="Cancelar" loading={cancelling} onPress={onCancel} size="sm" />
      </View>
    </SectionCard>
  );
}

export function TierUpgradeScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const isNarrowWeb = useIsNarrowWeb();
  const isDesktopWeb = isWeb && !isNarrowWeb;
  const reducedMotion = useReducedMotion();
  const activeRole = useAuthStore((s) => s.activeRole);
  const userId = useAuthStore((s) => s.userId);
  const { roles } = usePermissions(userId);
  const { user } = useUser(userId);
  const queryClient = useQueryClient();
  const fetchPermissions = () => queryClient.invalidateQueries({ queryKey: ['permissions', userId] });

  // `?role=` (botón "Pagar" de una cuota de tier) muestra los tiers de ese rol
  // aunque no sea el activo: la cuota es de esa suscripción. `?pay=1` abre el
  // checkout de la cuota pendiente apenas se conoce (ver efecto más abajo).
  const { role: roleParam, pay } = useLocalSearchParams();
  const currentRoleName = ROLE_LABEL[roleParam] ? roleParam : (activeRole === 'runner' ? 'corredor' : 'entrenador');
  const currentTierName = roles.find((r) => r.name === currentRoleName)?.tier;
  const currentRoleId = roles.find((r) => r.name === currentRoleName)?.id;

  const { data: tierDtos, isLoading: loadingTiers, isError: tiersFailed, isFetching: fetchingTiers, refetch: refetchTiers } = useQuery({
    queryKey: ['tiers-catalog', currentRoleId],
    queryFn: () => listTiers({ roleId: currentRoleId }),
  });
  const tiers = (tierDtos ?? []).map(toTierModel);

  const { subscription, refetchSubscription, changeTier, nextSubscription, refetchNextSubscription, cancelPending, isCancellingPending } = useTierSubscription(user?.userId, currentRoleId);

  const { refreshing, onRefresh } = usePullToRefresh(() => Promise.all([refetchTiers(), refetchSubscription(), refetchNextSubscription()]));

  const [processingTierId, setProcessingTierId] = useState(null);
  const [checkoutData, setCheckoutData] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [cancellingConfirm, setCancellingConfirm] = useState(false);
  const autoStarted = useRef(false);

  // Filtrado por rol ahora lo hace el backend (GET /tiers?role_id=), ver
  // services/tiers.js — solo queda ordenar por precio.
  const roleTiers = [...tiers].sort((a, b) => a.tierAmount - b.tierAmount);

  // `renewal`: cuota siguiente de un tier ya activo. Se confirma por
  // paid_installments, porque el tier y el estado no cambian al pagarla.
  const startCheckout = ({ installmentId, amount, tierId, renewal = false, paidBefore = 0 }) => {
    autoStarted.current = true;
    setProcessingTierId(tierId);
    createPreference(toCreatePreferencePayload({
      concept: 'subscription',
      description: 'Cuota de suscripción del plan',
      items: [{ title: 'Cuota mensual del plan', quantity: 1, unitPrice: amount }],
      installmentId,
    }))
      .then((dto) => {
        const preference = toPreferenceResponseModel(dto);
        setCheckoutData({ preferenceId: preference.preferenceId, publicKey: preference.publicKey, amount, tierId, installmentId, renewal, paidBefore });
      })
      .catch((error) => {
        Toast.show({ type: 'error', text1: 'No pudimos iniciar el pago', text2: error.message });
      })
      .finally(() => setProcessingTierId(null));
  };

  const handleUpgrade = async (tier) => {
    setProcessingTierId(tier.id);
    try {
      const sub = await changeTier(Number(tier.id));
      startCheckout({ installmentId: sub.installmentId, amount: sub.installmentAmount, tierId: sub.tier.id });
    } catch (error) {
      Toast.show({ type: 'error', text1: 'No pudimos cambiar de plan', text2: error.message });
      setProcessingTierId(null);
    }
  };

  // Pago pendiente que bloquea el cambio de tier: la sub que viene en
  // subscriptions/next (first_payment_pending). Tras un re-login, current
  // solo vuelve `active` y el pendiente solo asoma acá — de eso depende
  // que el banner siga apareciendo después de recargar la app.
  const pendingSubscription = nextSubscription?.subscriptionStatus === 'first_payment_pending'
    ? nextSubscription
    : (subscription?.subscriptionStatus === 'first_payment_pending' ? subscription : null);

  const handleResumePending = () => {
    if (!pendingSubscription) return;
    startCheckout({ installmentId: pendingSubscription.installmentId, amount: pendingSubscription.installmentAmount, tierId: pendingSubscription.tier.id });
  };

  const renewalSubscription = subscription?.subscriptionStatus === 'active' && subscription.tier?.paymentRequired && subscription.installmentId
    ? subscription
    : null;

  const handlePayRenewal = () => {
    if (!renewalSubscription) return;
    startCheckout({
      installmentId: renewalSubscription.installmentId,
      amount: renewalSubscription.installmentAmount,
      tierId: renewalSubscription.tier.id,
      renewal: true,
      paidBefore: renewalSubscription.paidInstallments,
    });
  };

  // Una sola vez, y borrando el param para que un F5 o volver atrás no lo
  // reabra. El pago pendiente del cambio de tier va primero: mientras exista,
  // no hay renovación que pagar.
  useEffect(() => {
    if (pay !== '1' || autoStarted.current) return;
    if (pendingSubscription) {
      router.setParams({ pay: undefined });
      handleResumePending();
    } else if (renewalSubscription) {
      router.setParams({ pay: undefined });
      handlePayRenewal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pay, pendingSubscription?.installmentId, renewalSubscription?.installmentId]);

  const handleCancelPending = async () => {
    if (!pendingSubscription) return;
    try {
      await cancelPending(pendingSubscription.tier.id);
      setCancellingConfirm(false);
      notifySuccess();
      Toast.show({ type: 'success', text1: 'Cambio de plan cancelado', text2: 'Ya podés elegir otro plan.' });
      await Promise.all([refetchNextSubscription(), refetchSubscription(), fetchPermissions()]);
    } catch (error) {
      notifyError();
      Toast.show({ type: 'error', text1: 'No pudimos cancelar el cambio de plan', text2: error.message });
    }
  };

  const handleRenewalApproved = async (paidBefore) => {
    setCheckoutData(null);
    setConfirming(true);
    try {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 5000));
        const { data } = await refetchSubscription();
        if ((data?.paidInstallments ?? 0) > paidBefore) {
          notifySuccess();
          Toast.show({ type: 'success', text1: 'Cuota pagada', text2: `Tu plan ${formatTierDisplayName(data.tier?.name)} sigue activo.` });
          return;
        }
      }
      Toast.show({ type: 'info', text1: 'Tu pago fue recibido', text2: 'Puede tardar unos minutos en reflejarse.' });
    } finally {
      setConfirming(false);
      queryClient.invalidateQueries({ queryKey: PAYMENT_HISTORY_KEYS.upcoming(userId) });
    }
  };

  const handleApproved = async () => {
    if (checkoutData?.renewal) return handleRenewalApproved(checkoutData.paidBefore);
    const expectedTierId = checkoutData?.tierId;
    setCheckoutData(null);
    setConfirming(true);
    await new Promise((resolve) => setTimeout(resolve, 5000));
    try {
      const [{ data }] = await Promise.all([refetchSubscription(), refetchNextSubscription()]);
      if (data?.subscriptionStatus === 'active' && data?.tier?.id === expectedTierId) {
        Toast.show({ type: 'success', text1: 'Tu plan actualizado', text2: `Ahora tenés ${formatTierDisplayName(data.tier.name)}.` });
        await fetchPermissions();
      } else {
        // Pago recibido pero todavía no reflejado: mientras confirming sigue
        // true el banner de pendiente queda oculto ("Tu pago fue recibido").
        // Re-consultamos una vez más a los 5s y recién ahí dejamos redibujar
        // el banner — que reaparece solo si el pendiente sigue existiendo.
        Toast.show({ type: 'info', text1: 'Tu pago fue recibido', text2: 'Puede tardar unos minutos en reflejarse.' });
        await new Promise((resolve) => setTimeout(resolve, 5000));
        const verificado = (await Promise.all([refetchSubscription(), refetchNextSubscription()]))[0].data;
        if (verificado?.subscriptionStatus === 'active' && verificado?.tier?.id === expectedTierId) {
          Toast.show({ type: 'success', text1: 'Tu plan actualizado', text2: `Ahora tenés ${formatTierDisplayName(verificado.tier.name)}.` });
          await fetchPermissions();
        }
      }
    } finally {
      setConfirming(false);
      queryClient.invalidateQueries({ queryKey: PAYMENT_HISTORY_KEYS.upcoming(userId) });
    }
  };

  const handleCheckoutPending = () => {
    queryClient.invalidateQueries({ queryKey: PAYMENT_HISTORY_KEYS.history(userId) });
  };

  const handleCheckoutError = (error) => {
    setCheckoutData(null);
    Toast.show({ type: 'error', text1: 'No pudimos completar el pago', text2: error?.message });
  };

  const handleCheckoutCancel = () => {
    setCheckoutData(null);
  };

  const loading = loadingTiers;
  // Mientras está el estado "Confirmando pago…" (post-aprobación, ~5s) no se
  // dibuja el banner de pendiente — `handleApproved` refetchea next al
  // terminar la espera, así que si el pago no quedó `active` el banner se
  // redibuja solo con el pendiente real (si sigue existiendo).
  const showPendingBanner = Boolean(pendingSubscription) && !confirming;

  // Gap 42 (2026-11-09): el backend confirmó que corredor no admite
  // tiers -- GET /tiers?role_id=<corredor> ya responde [], así que sin este
  // guard la pantalla mostraría una grilla vacía en vez de ocultarse. Va
  // DESPUÉS de todos los hooks (nunca antes) para no romper las Rules of
  // Hooks si el usuario cambia de rol mientras la pantalla sigue montada
  // (compartía mount con entrenador vía SHARED_ROLE_SCREENS hasta este
  // mismo cambio, ver role-switch-overlay.jsx).
  if (currentRoleName === 'corredor') {
    return <Redirect href="/profile" />;
  }

  return (
    <PageReveal idPrefix="tier-upgrade-screen-page-reveal">
    <ScrollView
      nativeID="tier-upgrade-screen-scroll"
      testID="tier-upgrade-screen-scroll"
      className="flex-1 bg-paper dark:bg-ink"
      contentContainerClassName="px-4 py-6"
      refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.accent} /> : undefined}
      showsVerticalScrollIndicator={false}
    >
      <ScreenCard maxWidthClassName="max-w-[1080px]" nativeID="tier-upgrade-screen-container" testID="tier-upgrade-screen-container">
        <ScreenHeader
          backLabel="Mi perfil"
          idPrefix="tier-upgrade-screen"
          onBack={() => router.replace('/profile')}
          subtitle="Define cuántos equipos y corredores podés tener."
          title="Tu plan"
        />

        {showPendingBanner && (
          <PendingPaymentBanner
            cancelling={isCancellingPending}
            loading={processingTierId !== null || isCancellingPending}
            onCancel={() => setCancellingConfirm(true)}
            onResume={handleResumePending}
            subscription={pendingSubscription}
          />
        )}

        {renewalSubscription && !showPendingBanner && !confirming && (
          <RenewalBanner loading={processingTierId !== null} onPay={handlePayRenewal} subscription={renewalSubscription} />
        )}

        {confirming && (
          <View className="mb-4 flex-row items-center gap-3 rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-700 dark:bg-surface" nativeID="tier-upgrade-confirming-banner" testID="tier-upgrade-confirming-banner">
            <ActivityIndicator color={colors.accent} />
            <Text className="text-sm text-muted-light dark:text-slate-300" nativeID="tier-upgrade-confirming-banner-label" testID="tier-upgrade-confirming-banner-label">
              Confirmando pago…
            </Text>
          </View>
        )}

        <View nativeID="tier-upgrade-screen-tiers" testID="tier-upgrade-screen-tiers">
          {loading ? (
            <View className={isDesktopWeb ? 'flex-row flex-wrap gap-5' : 'gap-3'} nativeID="tier-upgrade-screen-loading" testID="tier-upgrade-screen-loading">
              {[0, 1, 2].map((i) => (
                <View key={i} nativeID={`tier-upgrade-screen-loading-${i}`} style={{ width: isDesktopWeb ? 300 : '100%' }} testID={`tier-upgrade-screen-loading-${i}`}>
                  <SkeletonBlock height={260} nativeID={`tier-upgrade-screen-loading-${i}-block`} rounded="rounded-2xl" testID={`tier-upgrade-screen-loading-${i}-block`} width="100%" />
                </View>
              ))}
            </View>
          ) : tiersFailed && roleTiers.length === 0 ? (
            <ErrorState idPrefix="tier-upgrade-screen-error" message="No pudimos cargar los planes." onRetry={() => refetchTiers()} retrying={fetchingTiers} />
          ) : roleTiers.length === 0 ? (
            <Text className="py-2 text-sm text-muted-light dark:text-slate-400" nativeID="tier-upgrade-screen-empty" testID="tier-upgrade-screen-empty">
              Todavía no hay planes para elegir.
            </Text>
          ) : (
            <View className={isDesktopWeb ? 'flex-row flex-wrap gap-5' : 'gap-3'} nativeID="tier-upgrade-screen-cards" testID="tier-upgrade-screen-cards">
              {roleTiers.map((tier, index) => (
                <Animated.View
                  entering={reducedMotion ? undefined : FadeInDown.delay(index * 75).duration(280)}
                  key={tier.id}
                  nativeID={`tier-card-${tier.id}-entry`}
                  style={{ width: isDesktopWeb ? 300 : '100%' }}
                  testID={`tier-card-${tier.id}-entry`}
                >
                  <TierCard
                    currentTierName={currentTierName}
                    isCurrent={tier.name === currentTierName}
                    disabled={processingTierId !== null}
                    loading={String(processingTierId) === String(tier.id)}
                    onUpgrade={handleUpgrade}
                    tier={tier}
                  />
                </Animated.View>
              ))}
            </View>
          )}
        </View>

        {checkoutData && (
          <CheckoutFlow
            amount={checkoutData.amount}
            installmentId={checkoutData.installmentId}
            key={checkoutData.preferenceId}
            onApproved={handleApproved}
            onCancel={handleCheckoutCancel}
            onError={handleCheckoutError}
            onPending={handleCheckoutPending}
            preferenceId={checkoutData.preferenceId}
            publicKey={checkoutData.publicKey}
          />
        )}

        <CancelPendingPaymentModal
          onCancel={() => setCancellingConfirm(false)}
          onConfirm={handleCancelPending}
          tierName={formatTierDisplayName(pendingSubscription?.tier?.name)}
          visible={cancellingConfirm}
        />
      </ScreenCard>
    </ScrollView>
    </PageReveal>
  );
}
