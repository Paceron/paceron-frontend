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
  const base = { id: team.id, name: team.name, iconUrl: team.iconUrl ?? null, fee, paid: subscription?.membership?.paidInstallments ?? 0, since: subscription?.membership?.startDate ?? null, dueAt: owed?.dueDate ? new Date(owed.dueDate).getTime() : Infinity, canPay: Boolean(next), amount: due?.amount ?? next?.installmentAmount ?? null, detail: dueWhen(owed, now) };
  if (!next && fee <= 0) return { ...base, state: 'free', label: 'Gratis', tone: 'ok' };
  if (tone === 'overdue') return { ...base, state: 'overdue', label: 'Vencida', tone: 'warn' };
  if (status === 'first_payment_pending') return { ...base, state: 'first', label: 'Primer pago pendiente', tone: 'warn' };
  if (tone === 'soon') return { ...base, state: 'soon', label: 'Vence pronto', tone: 'warn' };
  return { ...base, state: 'ok', label: 'Al día', tone: 'ok' };
}

// Lo que va arriba de todo: cuánto hay que pagar ya, o que está al día y qué sigue.
export function runnerSummary(items) {
  const pending = items.filter((item) => item.tone === 'warn');
  if (!pending.length) {
    const next = items.filter((item) => item.detail).sort((a, b) => a.dueAt - b.dueAt)[0];
    return { ok: true, title: 'Estás al día', detail: next ? `Lo próximo es ${next.name}: ${next.detail.toLowerCase()}.` : 'No tenés cuotas por pagar.' };
  }
  return {
    ok: false,
    title: pending.reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
    detail: pending.length === 1 ? `${pending[0].name}: ${(pending[0].detail || pending[0].label).toLowerCase()}` : `Una cuota de cada uno de ${pending.length} equipos`,
  };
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
