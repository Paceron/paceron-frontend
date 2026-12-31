// Punto de una pista (dos rectas y dos curvas) para un avance `t` de 0 a 1.
// Se corre en sentido antihorario, como en atletismo: recta de abajo hacia la
// derecha, curva, recta de arriba y curva. `inset` es la distancia al borde.
export function trackPoint(t, width, height, inset = 0) {
  'worklet';
  const w = width - inset * 2;
  const h = height - inset * 2;
  const r = h / 2;
  const straight = Math.max(0, w - h);
  const curve = Math.PI * r;
  let d = (t - Math.floor(t)) * (straight * 2 + curve * 2);

  if (d < straight) return { x: inset + r + d, y: inset + h };
  d -= straight;
  if (d < curve) {
    const a = d / r;
    return { x: inset + r + straight + r * Math.sin(a), y: inset + r + r * Math.cos(a) };
  }
  d -= curve;
  if (d < straight) return { x: inset + r + straight - d, y: inset };
  d -= straight;
  const a = d / r;
  return { x: inset + r - r * Math.sin(a), y: inset + r - r * Math.cos(a) };
}

// Un andarivel como rectángulo redondeado, con el largo que hace falta para
// dibujarlo de a poco. `inset` es la distancia al borde.
export function laneGeometry({ width, height, inset = 0 }) {
  const w = Math.max(0, width - inset * 2);
  const h = Math.max(0, height - inset * 2);
  const radius = Math.min(w, h) / 2;
  return { height: h, perimeter: 2 * (w + h) - 8 * radius + 2 * Math.PI * radius, radius, width: w, x: inset, y: inset };
}
