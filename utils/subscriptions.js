import { dueTone, dueWhen } from './payment-due.js';

// Una suscripción del corredor a un equipo, lista para mostrar. `due` es la cuota
// de GET /payments/upcoming, que ya trae cuántas se deben; `next`, la que se puede
// pagar aunque falte.
export function runnerSubscription({ team, subscription, due }, now = new Date()) {
  const fee = subscription?.team?.membershipFee ?? team.membershipFee ?? 0;
  const next = subscription?.nextInstallment ?? null;
  const status = subscription?.membership?.subscriptionStatus ?? null;
  const owed = due ?? (next ? { dueDate: next.nextDueDate, overdue: Boolean(subscription.hasDebt) } : null);
  const tone = dueTone(owed, now);
  const base = { id: team.id, name: team.name, iconUrl: team.iconUrl ?? null, fee, paid: subscription?.membership?.paidInstallments ?? 0, since: subscription?.membership?.startDate ?? null, canPay: Boolean(next), detail: dueWhen(owed, now) };
  if (!next && fee <= 0) return { ...base, state: 'free', label: 'Gratis', tone: 'ok' };
  if (tone === 'overdue') return { ...base, state: 'overdue', label: 'Vencida', tone: 'warn' };
  if (status === 'first_payment_pending') return { ...base, state: 'first', label: 'Primer pago pendiente', tone: 'warn' };
  if (tone === 'soon') return { ...base, state: 'soon', label: 'Vence pronto', tone: 'warn' };
  return { ...base, state: 'ok', label: 'Al día', tone: 'ok' };
}

const ORDER = ['overdue', 'first', 'soon', 'ok', 'free'];
export const sortSubscriptions = (items) => [...items].sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state) || a.name.localeCompare(b.name, 'es'));

// Cómo está un equipo del entrenador: cuántos entran, cuántos pagan y cuántos deben.
export function teamSubscribers(members, maxMembers) {
  const list = members ?? [];
  const debt = list.filter((member) => member.hasDebt).length;
  const first = list.filter((member) => !member.hasDebt && member.subscriptionStatus === 'first_payment_pending').length;
  const max = Number(maxMembers) > 0 ? Number(maxMembers) : null;
  return { total: list.length, debt, first, ok: list.length - debt - first, max, fill: max ? Math.min(1, list.length / max) : null, full: Boolean(max) && list.length >= max };
}

export const people = (count) => `${count} ${count === 1 ? 'corredor' : 'corredores'}`;
