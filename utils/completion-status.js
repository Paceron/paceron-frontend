// El estado de una serie se guarda como texto libre. La app escribe "completed";
// "completa" y "terminada" vienen de datos anteriores. Espeja
// `ParseCompletionStatus` del backend: sin esto el historial contaba como no
// hechas series que el resto de las pantallas daba por completas.
const COMPLETED = new Set(['completed', 'completa', 'terminada']);

export const toCompletionStatus = (raw) => (COMPLETED.has(raw) ? 'completed' : raw ?? null);
