// Corre algo pesado después de que se dibuje la respuesta al toque. Dos cuadros: el
// primero aplica el cambio de estado, el segundo ya lo muestra.
export function afterNextPaint(callback) {
  requestAnimationFrame(() => requestAnimationFrame(callback));
}
