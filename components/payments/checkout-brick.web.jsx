import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { initMercadoPago, Payment, StatusScreen } from '@mercadopago/sdk-react';
import { processPayment } from '../../services/payments.js';
import { toProcessPaymentPayload, toPaymentModel } from '../../services/normalizers.js';
import { useThemeColors } from '../../theme/colors.js';
import { useThemeMode } from '../../providers/theme-provider.jsx';
import { paymentOutcome } from '../../utils/payment-outcome.js';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { PaymentOutcomeNotice } from './payment-outcome-notice.jsx';

// customization.paymentMethods es requerido por el SDK (@mercadopago/sdk-react
// type.d.ts) — sin él el Brick rechaza la inicialización contra la API real
// de MP con "No payment type was selected" (400), recién detectable contra
// credenciales reales — nunca se notó con mocks porque el Brick ni siquiera
// llega a llamar a MP con la public key falsa. Solo tarjetas: efectivo
// (ticket) no genera token y el backend lo exige, y la billetera de
// Mercado Pago / Mercado Crédito no manda formData (handleSubmit lee
// formData.token) y además confirma por redirect + webhook, que no está
// cableado. Mostrarlos solo llevaba a un error.
const PAYMENT_METHODS = { creditCard: 'all', debitCard: 'all' };

// Brick real de Mercado Pago, sin chrome propio — lo envuelve
// checkout-flow.web.jsx (modal) para los callers normales de la app web, o
// se usa directo (sin chrome) desde checkout-web-page.jsx, que ya corre
// dentro del modal nativo de checkout-flow.jsx. Ver
// docs/superpowers/specs/2026-09-04-checkout-modal-unification-design.md.
// El wrapper de React del SDK desmonta el brick solo al desmontar este
// componente — no hace falta llamar unmount() a mano (eso es necesario
// con el SDK vanilla JS, no con este wrapper).
// `concept` es opcional y solo lo pasa el pago de cuota de equipo
// ("team_subscription"): el backend lo necesita para resolver el access token
// de Mercado Pago del ENTRENADOR y cobrar con split. Sin él el pago se cobra
// con el token de Paceron y la plata no le llega al entrenador, sin ningún
// error visible. Los callers de tier/testbed no lo pasan y siguen igual.
export function CheckoutBrick({ preferenceId, publicKey, amount, installmentId, marketplace, concept, onApproved, onPending, onError }) {
  const colors = useThemeColors();
  const { colorScheme } = useThemeMode();
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    initMercadoPago(publicKey);
  }, [publicKey]);

  // El <Payment> del SDK desmonta y vuelve a crear el brick cada vez que
  // cambia la REFERENCIA de initialization, customization, onSubmit u onError
  // (son deps de su useEffect). Con objetos y funciones inline, cualquier
  // re-render lo reiniciaba: en Chrome de Android abrir el teclado achica la
  // ventana, algo arriba re-renderiza con useWindowDimensions y el formulario
  // se recargaba con lo tipeado perdido (bug real, 2026-11-10). Por eso los
  // objetos van memoizados por sus valores y los callbacks son estables y
  // leen las props actuales desde un ref.
  const latest = useRef({});
  latest.current = { preferenceId, installmentId, concept, onApproved, onPending, onError };

  const initialization = useMemo(
    () => ({ amount, preferenceId, ...(marketplace ? { marketplace: true } : {}) }),
    [amount, preferenceId, marketplace],
  );

  // En claro, el color base es el verde profundo: la lima no contrasta.
  const customization = useMemo(() => {
    const dark = colorScheme === 'dark';
    return {
      paymentMethods: PAYMENT_METHODS,
      visual: {
        style: {
          theme: dark ? 'dark' : 'default',
          customVariables: {
            baseColor: colors.accent,
            buttonTextColor: dark ? colors.onPrimary : '#ffffff',
            formBackgroundColor: colors.surface,
            inputBackgroundColor: colors.surface,
            textPrimaryColor: colors.onSurface,
            textSecondaryColor: colors.onSurfaceVariant,
            errorColor: colors.error,
            successColor: colors.ok,
            outlinePrimaryColor: colors.accent,
            outlineSecondaryColor: colors.outlineVariant,
          },
        },
      },
    };
  }, [colorScheme, colors]);

  // El Brick espera que onSubmit devuelva una Promise: resuelve para que
  // el brick muestre su propio estado de éxito, rechaza para que
  // muestre su propio estado de error (contrato de @mercadopago/sdk-react).
  const handleSubmit = useCallback(({ formData }) => {
    const current = latest.current;
    return processPayment(toProcessPaymentPayload({
      token: formData.token,
      transactionAmount: formData.transaction_amount,
      paymentMethodId: formData.payment_method_id,
      installments: formData.installments,
      payerEmail: formData.payer.email,
      preferenceId: current.preferenceId,
      installmentId: current.installmentId,
      concept: current.concept,
    }))
      .then((dto) => {
        const payment = toPaymentModel(dto);
        const outcome = paymentOutcome(payment.status);
        setResult({ outcome, paymentId: payment.paymentId });
        if (outcome === 'approved') latest.current.onApproved?.(payment);
        if (outcome === 'pending') latest.current.onPending?.(payment);
      })
      .catch((error) => {
        latest.current.onError?.(error);
        throw error;
      });
  }, []);

  const handleError = useCallback((error) => {
    setReady(true);
    latest.current.onError?.(error);
  }, []);

  const handleReady = useCallback(() => setReady(true), []);

  const handleRetry = () => {
    setResult(null);
    setReady(false);
    setAttempt((n) => n + 1);
  };

  const approvedPaymentId = result?.outcome === 'approved' ? result.paymentId : null;
  const statusInitialization = useMemo(() => ({ paymentId: approvedPaymentId }), [approvedPaymentId]);

  if (approvedPaymentId) {
    return (
      <View nativeID="checkout-brick-status" testID="checkout-brick-status">
        <StatusScreen initialization={statusInitialization} />
      </View>
    );
  }

  if (result) return <PaymentOutcomeNotice onRetry={handleRetry} outcome={result.outcome} />;

  return (
    <View nativeID="checkout-brick-payment" testID="checkout-brick-payment">
      {ready ? null : (
        <View className="gap-3" nativeID="checkout-brick-loading" testID="checkout-brick-loading">
          <SkeletonBlock height={56} nativeID="checkout-brick-loading-method" testID="checkout-brick-loading-method" width="100%" />
          <SkeletonBlock height={220} nativeID="checkout-brick-loading-form" testID="checkout-brick-loading-form" width="100%" />
          <SkeletonBlock height={48} nativeID="checkout-brick-loading-button" testID="checkout-brick-loading-button" width="100%" />
        </View>
      )}
      <Payment
        customization={customization}
        initialization={initialization}
        key={attempt}
        onError={handleError}
        onReady={handleReady}
        onSubmit={handleSubmit}
      />
    </View>
  );
}
