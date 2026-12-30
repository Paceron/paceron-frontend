import { runnerSubscription, runnerSummary, sortSubscriptions, teamSubscribers } from '../utils/subscriptions.js';

const now = new Date('2026-12-30T15:00:00Z');
const team = { id: '4', name: 'Fondistas', membershipFee: 5000 };
const sub = (over = {}, membership = {}) => ({ team: { membershipFee: 5000 }, membership: { subscriptionStatus: 'active', paidInstallments: 2, startDate: '2026-10-01T00:00:00Z', ...membership }, nextInstallment: { nextDueDate: '2027-02-20T15:00:00Z' }, hasDebt: false, ...over });

test('estado de cada suscripción del corredor', () => {
  const state = (subscription, due, own = team) => runnerSubscription({ team: own, subscription, due }, now).state;
  expect(state(sub())).toBe('ok');
  expect(state(sub({ hasDebt: true }))).toBe('overdue');
  expect(state(sub(), { dueDate: '2026-11-01T00:00:00Z', overdue: true, overdueCount: 2 })).toBe('overdue');
  expect(state(sub({ nextInstallment: { nextDueDate: '2027-01-02T15:00:00Z' } }))).toBe('soon');
  expect(state(sub({ nextInstallment: { nextDueDate: null } }, { subscriptionStatus: 'first_payment_pending' }))).toBe('first');
  expect(state(sub({ team: { membershipFee: 0 }, nextInstallment: null }), null, { ...team, membershipFee: 0 })).toBe('free');
});

test('un equipo que pasó a gratis pero con cuotas viejas sigue mostrando la deuda', () => {
  const result = runnerSubscription({ team, subscription: sub({ team: { membershipFee: 0 }, hasDebt: true }), due: { dueDate: '2026-10-23T00:00:00Z', overdue: true, overdueCount: 3 } }, now);
  expect(result).toMatchObject({ state: 'overdue', canPay: true, detail: '3 cuotas vencidas, desde el 22/10/2026' });
});

test('lo que hay que pagar va primero', () => {
  expect(sortSubscriptions([{ state: 'free', name: 'A' }, { state: 'ok', name: 'Z' }, { state: 'ok', name: 'B' }, { state: 'overdue', name: 'C' }]).map((item) => item.name)).toEqual(['C', 'B', 'Z', 'A']);
});

test('resumen de un equipo del entrenador', () => {
  const members = [{ hasDebt: true, subscriptionStatus: 'active' }, { hasDebt: false, subscriptionStatus: 'first_payment_pending' }, { hasDebt: false, subscriptionStatus: 'active' }];
  expect(teamSubscribers(members, 10)).toEqual({ total: 3, debt: 1, first: 1, ok: 1, max: 10, fill: 0.3, full: false });
  expect(teamSubscribers(members, 3).full).toBe(true);
  expect(teamSubscribers(undefined, null)).toMatchObject({ total: 0, max: null, fill: null, full: false });
});

test('el encabezado suma lo que hay que pagar, o dice qué sigue', () => {
  const due = (name, amount, tone, detail, dueAt) => ({ name, amount, tone, detail, dueAt, label: 'Vencida' });
  expect(runnerSummary([due('A', 5000, 'warn', 'Venció ayer'), due('B', 2000, 'ok', 'Vence en 20 días')])).toEqual({ ok: false, title: 5000, detail: 'A: venció ayer' });
  expect(runnerSummary([due('A', 5000, 'warn', ''), due('B', 2000, 'warn', '')])).toMatchObject({ title: 7000, detail: 'Una cuota de cada uno de 2 equipos' });
  expect(runnerSummary([due('A', 1, 'ok', 'Vence en 25 días', 9), due('B', 1, 'ok', 'Vence en 20 días', 3)]).detail).toBe('Lo próximo es B: vence en 20 días.');
  expect(runnerSummary([due('A', 0, 'ok', '')]).detail).toBe('No tenés cuotas por pagar.');
});
