import { Button } from '../shared/button.jsx';
import { StatusTag } from '../shared/status-tag.jsx';

// Parte visual del botón de conectar Mercado Pago, compartida por las dos
// variantes de plataforma (mp-connect-button.jsx / .web.jsx) — el flujo de
// autorización es distinto en cada una, el aspecto no.
export function MpConnectButtonView({ connected, loading, disabled, onPress, compact = false }) {
  if (connected) return <StatusTag idPrefix="mp-connect-button-connected" label="Cuenta conectada" tone="ok" />;
  return <Button disabled={disabled} icon="link-variant" idPrefix="mp-connect-button" label={compact ? 'Conectar' : 'Conectar Mercado Pago'} level="tonal" loading={loading} onPress={onPress} size={compact ? 'sm' : 'lg'} />;
}
