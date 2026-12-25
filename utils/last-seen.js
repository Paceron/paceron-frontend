const MINUTE_MS = 60 * 1000;

// Para la lista de "usuarios conectados ahora" (ventana de 5 minutos del
// backend) -- utils/relative-time.js#formatRelativeTime solo distingue a
// nivel de DÍA ("Hoy" para cualquier cosa de menos de 24hs), que acá no
// sirve de nada: toda esta lista cae siempre dentro de esa ventana, así que
// TODO se vería "Hoy" sin importar si fue hace 10 segundos o hace 4 minutos.
export function formatLastSeen(dateIso) {
  if (!dateIso) return 'Nunca';
  const diffMinutes = Math.floor((Date.now() - new Date(dateIso).getTime()) / MINUTE_MS);
  if (diffMinutes < 1) return 'Ahora mismo';
  if (diffMinutes === 1) return 'Hace 1 minuto';
  return `Hace ${diffMinutes} minutos`;
}
