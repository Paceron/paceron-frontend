import { isWeb } from '../../utils/platform.js';

// En ancho el detalle queda a la vista mientras la lista scrollea, con scroll
// propio si es más alto que la ventana. Solo web: nativo no tiene `sticky`.
export const STICKY_DETAIL = isWeb ? { position: 'sticky', top: 16, maxHeight: 'calc(100vh - 32px)', overflowY: 'auto' } : undefined;
