// components/payments/checkout-flow.jsx
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { useThemeColors } from '../../theme/colors.js';
import { useThemeMode } from '../../providers/theme-provider.jsx';
import { useAuthStore } from '../../store/auth-store.js';
import { WEB_ORIGIN } from '../../config/env.js';
import { Button } from '../shared/button.jsx';
import { IconButton } from '../shared/icon-button.jsx';
import { formatArs } from '../../utils/currency.js';
import { paymentOutcome } from '../../utils/payment-outcome.js';
import { PaymentOutcomeNotice } from './payment-outcome-notice.jsx';

// Rama nativa de CheckoutFlow — WebView cargando la misma página web del
// checkout (app/checkout.jsx), en vez de duplicar UI nativa o salir a un
// navegador externo (Checkout Pro). Firma idéntica a la variante web
// (ambas son modal + onCancel) — ver
// docs/superpowers/specs/2026-09-03-payments-checkout-webview-design.md y
// docs/superpowers/specs/2026-09-04-checkout-modal-unification-design.md.
export function CheckoutFlow({ preferenceId, publicKey, amount, installmentId, marketplace, concept, onApproved, onPending, onError, onCancel }) {
  const colors = useThemeColors();
  const { themeMode } = useThemeMode();
  const webViewRef = useRef(null);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [resolved, setResolved] = useState(false);
  const [outcome, setOutcome] = useState(null);

  // Sesión mínima, NO el objeto completo que persiste auth-store.js — sin
  // refreshToken. Si el access token vence a mitad del pago, el refresh
  // silenciosamente falla en un contexto de menor confianza en vez de
  // exponer el refresh token ahí — recuperable reabriendo el checkout, la
  // sesión real de la app (expo-secure-store) no se toca.
  const [session] = useState(() => {
    const { user, token, expiresAt, activeRole } = useAuthStore.getState();
    return { user, token, expiresAt, activeRole };
  });

  // Sin sesión, ni se monta el WebView. onError se llama en un efecto, no
  // durante el render (llamar un callback del padre en medio del render
  // es un anti-patrón de React — puede disparar el warning "Cannot
  // update a component while rendering a different component").
  useEffect(() => {
    if (!session.token) onError?.(new Error('No se pudo abrir el pago. Volvé a iniciar sesión.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!session.token) return null;

  const injectedJavaScriptBeforeContentLoaded = `
    window.localStorage.setItem('paceron.auth', ${JSON.stringify(JSON.stringify(session))});
    window.localStorage.setItem('paceron-theme-mode', ${JSON.stringify(themeMode)});
    true;
  `;

  const queryParams = new URLSearchParams({
    preferenceId,
    publicKey,
    amount: String(amount),
    ...(installmentId ? { installmentId: String(installmentId) } : {}),
    ...(marketplace ? { marketplace: 'true' } : {}),
    // Sin `concept`, el pago de una cuota de equipo se cobraría con el token de
    // Paceron en vez del del entrenador — ver checkout-brick.web.jsx.
    ...(concept ? { concept } : {}),
  });
  const checkoutUrl = `${WEB_ORIGIN}/checkout?${queryParams.toString()}`;

  const handleMessage = (event) => {
    let payload;
    try {
      payload = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }
    if (!payload || typeof payload !== 'object') return;
    if (payload.status === 'approved' && payload.payment) {
      // La web del checkout puede ser una versión anterior que manda
      // "approved" para cualquier estado: se vuelve a mirar el del pago.
      const result = paymentOutcome(payload.payment.status);
      if (result === 'approved') {
        setResolved(true);
        onApproved?.(payload.payment);
      } else {
        setOutcome(result);
        if (result === 'pending') onPending?.(payload.payment);
      }
    } else if (payload.status === 'pending' && payload.payment) {
      // El aviso lo muestra la propia página; acá no se cierra nada.
      onPending?.(payload.payment);
    } else if (payload.status === 'error') {
      setResolved(true);
      onError?.(new Error(payload.message ?? 'Error en el checkout'));
    }
  };

  const handleClose = () => {
    if (!resolved) onCancel?.();
  };

  const handleShouldStartLoadWithRequest = (request) => request.url.startsWith(WEB_ORIGIN);

  const handleRetry = () => {
    setLoadError(false);
    setLoading(true);
    webViewRef.current?.reload();
  };

  return (
    <Modal animationType="slide" nativeID="checkout-flow-modal" onRequestClose={handleClose} testID="checkout-flow-modal" visible>
      {/* El Modal de RN no respeta la status bar por sí solo -- sin esto el
          header ("Checkout" + cerrar) queda dibujado detrás de la barra de
          estado de Android. Mismo patrón que attendance-session-modal.jsx
          (react-native-safe-area-context, no el SafeAreaView de 'react-native'
          -- ese es iOS-only/deprecado). */}
      <SafeAreaView className="flex-1 bg-paper dark:bg-ink" edges={['top', 'bottom']} nativeID="checkout-flow-modal-root" testID="checkout-flow-modal-root">
        <View className="flex-row items-center justify-between border-b border-line-light px-4 py-3 dark:border-slate-700" nativeID="checkout-flow-modal-header" testID="checkout-flow-modal-header">
          <Text accessibilityRole="header" className="text-lg font-bold text-on-light dark:text-white" nativeID="checkout-flow-modal-title" testID="checkout-flow-modal-title">{['Pagar', formatArs(amount)].filter(Boolean).join(' ')}</Text>
          <IconButton icon="close" iconSize={22} idPrefix="checkout-flow-modal-close-button" label="Cerrar" onPress={handleClose} size={44} variant="ghost" />
        </View>

        {outcome ? (
          <PaymentOutcomeNotice onRetry={() => { setOutcome(null); setLoading(true); }} outcome={outcome} />
        ) : loadError ? (
          <View className="flex-1 items-center justify-center gap-4 px-6" nativeID="checkout-flow-modal-error" testID="checkout-flow-modal-error">
            <Text className="text-center text-sm text-muted-light dark:text-slate-400" nativeID="checkout-flow-modal-error-label" testID="checkout-flow-modal-error-label">
              No pudimos cargar el checkout.
            </Text>
            <Button idPrefix="checkout-flow-modal-retry-button" label="Reintentar" level="primary" onPress={handleRetry} />
          </View>
        ) : (
          <View className="flex-1" nativeID="checkout-flow-modal-webview-wrap" testID="checkout-flow-modal-webview-wrap">
            <WebView
              allowFileAccess={false}
              incognito
              injectedJavaScriptBeforeContentLoaded={injectedJavaScriptBeforeContentLoaded}
              javaScriptCanOpenWindowsAutomatically={false}
              mixedContentMode="never"
              onError={() => { setLoadError(true); setLoading(false); }}
              onHttpError={() => { setLoadError(true); setLoading(false); }}
              onLoadEnd={() => setLoading(false)}
              onMessage={handleMessage}
              onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
              originWhitelist={[WEB_ORIGIN]}
              ref={webViewRef}
              setSupportMultipleWindows={false}
              source={{ uri: checkoutUrl }}
              style={{ flex: 1 }}
            />
            {loading && (
              <View className="absolute inset-0 items-center justify-center bg-paper dark:bg-ink" nativeID="checkout-flow-modal-loading" testID="checkout-flow-modal-loading">
                <ActivityIndicator color={colors.accent} />
              </View>
            )}
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
}
