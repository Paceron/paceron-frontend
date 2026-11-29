export const TRACE_POINT_LIMIT = 600;

// El mapa reconstruye la polilínea completa en cada punto: sin tope, una
// sesión larga termina copiando/renderizando miles de puntos por segundo.
// Al pasar el límite se muestrea parejo conservando primero y último (el
// inicio del recorrido y la posición actual) -- los puntos completos siguen
// viviendo en SQLite para el sync, esto es solo para dibujar.
export function appendTracePoint(points, point, limit = TRACE_POINT_LIMIT) {
  const current = Array.isArray(points) ? points : [];
  const next = [...current, point];
  if (!Number.isFinite(limit) || limit <= 0 || next.length <= limit) return next;
  if (limit === 1) return [next[next.length - 1]];

  const step = (next.length - 1) / (limit - 1);
  return Array.from({ length: limit }, (_, index) => next[Math.round(index * step)]);
}
