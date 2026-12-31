// En web cada pantalla baja su código al entrar. Si hubo un deploy con la pestaña
// abierta, ese archivo ya no existe: hay que recargar para tomar la versión nueva.
const PATTERN = /loading chunk|dynamically imported module|importing a module script|AsyncRequire|Unexpected token '<'|failed to load.*\.js|Could not load bundle/i;
const KEY = 'paceron-chunk-reload';
const WAIT_MS = 30_000;

export const isStaleChunkError = (error) => PATTERN.test(`${error?.name ?? ''} ${error?.message ?? ''}`);

// Una sola recarga automática cada tanto: si el problema es otro, se muestra el error.
export function shouldReloadForChunk(error, storage, now = Date.now()) {
  if (!isStaleChunkError(error)) return false;
  const last = Number(storage?.getItem(KEY)) || 0;
  if (now - last < WAIT_MS) return false;
  storage?.setItem(KEY, String(now));
  return true;
}
