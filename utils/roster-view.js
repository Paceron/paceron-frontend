// Por debajo de esto el cumplimiento pide atención (misma zona que el tablero).
export const LOW_COMPLIANCE = 80;

const SUBSCRIPTION_ORDER = { vencido: 0, en_prueba: 1, activo: 2 };

// Primero quien tiene la cuota vencida; el resto, por nombre.
export function sortRoster(members = []) {
  return [...members].sort((a, b) => (
    (SUBSCRIPTION_ORDER[a.subscriptionStatus] === 0 ? 0 : 1) - (SUBSCRIPTION_ORDER[b.subscriptionStatus] === 0 ? 0 : 1)
    || String(a.name).localeCompare(String(b.name), 'es')
  ));
}

// Resumen de un grupo: promedio de quienes tienen dato, cuántos están por debajo
// y los kilómetros sumados. `null` significa "sin datos", nunca cero.
export function summarizeGroup(members = [], activity = new Map()) {
  const rows = members.map((m) => activity.get(String(m.userId))).filter(Boolean);
  const rated = rows.filter((r) => r.compliance != null);
  const withKm = rows.filter((r) => r.distanceKm != null);
  return {
    compliance: rated.length ? rated.reduce((sum, r) => sum + r.compliance, 0) / rated.length : null,
    low: rated.filter((r) => r.compliance < LOW_COMPLIANCE).length,
    distanceKm: withKm.length ? withKm.reduce((sum, r) => sum + r.distanceKm, 0) : null,
  };
}

// Dentro de un grupo, del que menos cumple al que más; sin datos, al final.
export function sortByCompliance(members = [], activity = new Map()) {
  const rate = (m) => activity.get(String(m.userId))?.compliance ?? Infinity;
  return [...members].sort((a, b) => rate(a) - rate(b) || String(a.name).localeCompare(String(b.name), 'es'));
}

export const formatKm = (km, digits = 1) => (km == null ? null : `${km.toFixed(digits).replace('.', ',')} km`);
export const formatPct = (value) => (value == null ? null : `${Math.round(value)} %`);
