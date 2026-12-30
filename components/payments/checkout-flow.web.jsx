import { useState } from 'react';
import { Dimensions, Modal, ScrollView, Text, View } from 'react-native';
import { formatArs } from '../../utils/currency.js';
import { IconButton } from '../shared/icon-button.jsx';
import { CheckoutBrick } from './checkout-brick.web.jsx';
import { IconTooltip } from '../shared/icon-tooltip.jsx';

// Wrapper de chrome para CheckoutBrick — modal centrado (no fullscreen,
// a diferencia de la rama nativa) porque en web hay más ancho disponible
// y este mismo patrón (Modal transparent + backdrop + card centrada,
// border+shadow+p-6, alto tope con ScrollView interno para contenido de
// alto variable) ya es el establecido en el repo para diálogos (ver
// components/team/delete-team-modal.jsx).
// Sin cierre al clickear afuera del backdrop — a propósito, mismo criterio
// que el resto de los modales de confirmación del repo (10 de 11 no
// cierran así; la única excepción, usage-list-modal.jsx, es informativa,
// sin riesgo de perder datos cargados). Firma idéntica a checkout-flow.jsx
// (nativo) — ambas variantes de plataforma aceptan las mismas props. Ver
// docs/superpowers/specs/2026-09-04-checkout-modal-unification-design.md.
export function CheckoutFlow({ preferenceId, publicKey, amount, installmentId, marketplace, concept, onApproved, onPending, onError, onCancel }) {
  // Bug real reportado 2026-11-08: la tarjeta usaba `max-h-[90%]` de un
  // padre `flex-1` -- ese 90% se recalcula contra el alto de VENTANA EN
  // VIVO. En mobile web, tocar un input del Brick abre el teclado y
  // `window.innerHeight` se achica para no tapar nada -- la tarjeta
  // volvía a encogerse en cascada sobre ese alto ya reducido, dando la
  // sensación de haberse cerrado. `Dimensions.get` (no el hook
  // `useWindowDimensions`, que SÍ re-renderiza con cada resize) capturado
  // una sola vez al montar: el tope de alto queda fijo en píxeles desde
  // el arranque, así que abrir el teclado ya no dispara un nuevo cálculo.
  const [maxCardHeight] = useState(() => Dimensions.get('window').height * 0.9);

  return (
    <Modal animationType="fade" nativeID="checkout-flow-modal" onRequestClose={onCancel} testID="checkout-flow-modal" transparent visible>
      <View className="flex-1 items-center justify-center bg-black/50 px-4" nativeID="checkout-flow-modal-backdrop" testID="checkout-flow-modal-backdrop">
        <View className="w-full max-w-lg rounded-2xl border border-line-light bg-surface-light p-6 shadow-xl dark:border-slate-700 dark:bg-surface" nativeID="checkout-flow-modal-card" style={{ maxHeight: maxCardHeight }} testID="checkout-flow-modal-card">
          <View className="mb-3 flex-row items-center justify-between" nativeID="checkout-flow-modal-header" testID="checkout-flow-modal-header">
            <Text accessibilityRole="header" className="text-lg font-bold text-on-light dark:text-white" nativeID="checkout-flow-modal-title" testID="checkout-flow-modal-title">
              {['Pagar', formatArs(amount)].filter(Boolean).join(' ')}
            </Text>
            <IconTooltip idPrefix="checkout-flow-modal-close-button-tooltip" label="Cerrar">
              <IconButton icon="close" iconSize={22} idPrefix="checkout-flow-modal-close-button" label="Cerrar" onPress={onCancel} size={44} variant="ghost" />
            </IconTooltip>
          </View>
          <ScrollView nativeID="checkout-flow-modal-scroll" showsVerticalScrollIndicator={false} testID="checkout-flow-modal-scroll">
            <CheckoutBrick
              amount={amount}
              concept={concept}
              installmentId={installmentId}
              marketplace={marketplace}
              onApproved={onApproved}
              onError={onError}
              onPending={onPending}
              preferenceId={preferenceId}
              publicKey={publicKey}
            />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
