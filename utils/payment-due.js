// Cuotas para avisar en el Home y a qué pantalla lleva "Pagar". Se alimenta de
// GET /payments/upcoming (toUpcomingPaymentModel): la próxima cuota sin pagar
// de cada equipo y de cada tier del usuario.

import { formatDueDate } from './payments-summary.js';

const DAY_MS = 24 * 60 * 60 * 1000;

// El corredor ya no tiene tiers (Gap 42 del backend: su monetización es por
// equipos), pero GET /payments/upcoming sigue devolviendo las suscripciones de
// tier que quedaron en la base, porque la purga es un script manual. Esas
// cuotas no se muestran ni se ofrecen para pagar.
export function isPayableUpcoming(item) {
  return Boolean(item) && !(item.type === 'subscription' && item.tierRoleName === 'corredor');
}

// Perfil activo que viaja a /payments/upcoming y /payments/history. El backend
// recorta las suscripciones de tier a ese rol: el corredor no ve las del
// entrenador. Las membresías de equipo no dependen del perfil.
export function paymentProfileForRole(activeRole) {
  return activeRole === 'trainer' ? 'entrenador' : 'corredor';
}

// Cuántos días antes del vencimiento una cuota pasa a mostrarse en el Home.
export const HOME_DUE_WINDOW_DAYS = 10;

// Tono de una cuota: `overdue` (vencida, en rojo), `soon` (vence dentro de la
// ventana, en ámbar) o `normal` (falta más, o no tiene fecha).
export function dueTone(item, now = new Date(), days = HOME_DUE_WINDOW_DAYS) {
  if (!item) return 'normal';
  if (item.overdue) return 'overdue';
  const due = item.dueDate ? new Date(item.dueDate).getTime() : NaN;
  return Number.isFinite(due) && due <= now.getTime() + days * DAY_MS ? 'soon' : 'normal';
}

// Variante de SectionCard para la tarjeta que lista esas cuotas: roja si hay
// alguna vencida, ámbar (`warning`) si alguna vence pronto, normal si no.
export function dueCardVariant(items, now = new Date(), days = HOME_DUE_WINDOW_DAYS) {
  const tones = (items ?? []).map((item) => dueTone(item, now, days));
  if (tones.includes('overdue')) return 'rose';
  if (tones.includes('soon')) return 'warning';
  return 'default';
}

// Las vencidas siempre; las demás, si vencen dentro de la ventana. Mantiene el
// orden que trae el backend (por vencimiento).
export function homeDuePayments(items, now = new Date(), days = HOME_DUE_WINDOW_DAYS) {
  return (items ?? []).filter((item) => item && dueTone(item, now, days) !== 'normal');
}

// Ruta que abre el pago de esa cuota con el checkout ya iniciado (`pay=1`).
// Las cuotas de tier van a la pantalla de tiers del rol de ESA suscripción, que
// no tiene por qué ser el rol activo. null si no hay a dónde ir.
export function payRouteFor(item) {
  if (!item) return null;
  if (item.type === 'subscription') {
    return { pathname: '/profile/tier-upgrade', params: item.tierRoleName ? { pay: '1', role: item.tierRoleName } : { pay: '1' } };
  }
  if (item.teamId == null) return null;
  return { pathname: '/teams/[teamId]/subscription', params: { teamId: String(item.teamId), pay: '1' } };
}

// Cuándo vence, dicho como lo diría una persona. El día se corta en hora
// argentina, igual que formatDueDate.
export function dueWhen(item, now = new Date()) {
  const dayOf = (time) => Math.floor((time - 3 * 60 * 60 * 1000) / DAY_MS);
  const due = item?.dueDate ? new Date(item.dueDate).getTime() : NaN;
  if (!Number.isFinite(due)) return '';
  const days = dayOf(due) - dayOf(now.getTime());
  if (item.overdueCount > 1) return `${item.overdueCount} cuotas vencidas, desde el ${formatDueDate(item.dueDate)}`;
  if (days < 0) return days === -1 ? 'Venció ayer' : `Venció hace ${-days} días`;
  if (days === 0) return 'Vence hoy';
  if (days === 1) return 'Vence mañana';
  return days <= 30 ? `Vence en ${days} días` : `Vence el ${formatDueDate(item.dueDate)}`;
}

// Lo que se dice arriba de todo en Pagos: si hay algo que pagar ya, cuánto; si
// no, que está al día y cuándo es lo próximo. El monto es el de la cuota que sigue
// en cada equipo: con varias vencidas no alcanza para ponerse al día, y no lo dice.
export function owedSummary(items, now = new Date()) {
  const list = items ?? [];
  const current = list.filter((item) => dueTone(item, now) !== 'normal');
  if (current.length) {
    return { tone: 'due', label: current.length === 1 ? 'Próximo pago' : 'Próximos pagos', amount: current.reduce((sum, item) => sum + (Number(item.amount) || 0), 0), detail: current.length === 1 ? dueWhen(current[0], now) : `${current.length} cuotas` };
  }
  const next = list[0];
  return { tone: 'ok', label: 'Estás al día', amount: null, detail: next ? `Lo próximo es ${next.title || 'una cuota'}: ${dueWhen(next, now).toLowerCase()}.` : 'No tenés cuotas por pagar.' };
}

// Pagos agrupados por año, con lo pagado en cada uno. El total sale solo si el
// año está completo: con páginas sin cargar o filtros puestos sería otro número.
export function paymentsByYear(items, { partial = false } = {}) {
  const groups = [];
  (items ?? []).forEach((item) => {
    const year = new Date(item.createdAt).getFullYear();
    const last = groups[groups.length - 1];
    if (last?.year === year) last.items.push(item);
    else groups.push({ year, items: [item] });
  });
  return groups.map((group, index) => ({
    ...group,
    total: partial && index === groups.length - 1 ? null : group.items.filter((item) => item.status === 'approved').reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
  }));
}
