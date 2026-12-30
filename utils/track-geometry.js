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
