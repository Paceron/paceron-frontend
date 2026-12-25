import api from './api.js';

function toQueryString(params) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') qs.append(key, String(value));
  });
  const s = qs.toString();
  return s ? `?${s}` : '';
}

// GET /admin/finance/summary — resumen de cobros de TODOS los entrenadores de
// la plataforma (Fase 6, modulo-administrador-sistema), agrupado por
// entrenador con sus equipos anidados debajo. Mismos parámetros que
// GET /payments/received/summary (`months`, `until` para correr la ventana
// del gráfico hacia atrás) — ver services/payment-history.js.
export async function getGlobalFinanceSummary({ months = 6, until } = {}) {
  return await api.get(`/admin/finance/summary${toQueryString({ months, until })}`);
}
