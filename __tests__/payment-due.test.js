import { HOME_DUE_WINDOW_DAYS, dueCardVariant, dueTone, dueWhen, homeDuePayments, isPayableUpcoming, owedSummary, payRouteFor, paymentProfileForRole, paymentsByYear } from '../utils/payment-due.js';

const NOW = new Date('2026-11-03T15:00:00Z');
const item = (over) => ({ key: 'k', type: 'trainer_payment', teamId: 7, dueDate: '2026-11-20T00:00:00Z', overdue: false, ...over });

describe('homeDuePayments', () => {
  test('muestra las vencidas aunque la fecha sea vieja', () => {
    const late = item({ key: 'late', dueDate: '2026-08-22T00:00:00Z', overdue: true });
    expect(homeDuePayments([late], NOW)).toEqual([late]);
  });

  test('muestra las que vencen dentro de la ventana y no las más lejanas', () => {
    const soon = item({ key: 'soon', dueDate: '2026-11-12T23:00:00Z' });
    const far = item({ key: 'far', dueDate: '2026-11-20T00:00:00Z' });
    expect(HOME_DUE_WINDOW_DAYS).toBe(10);
    expect(homeDuePayments([soon, far], NOW).map((i) => i.key)).toEqual(['soon']);
  });

  test('respeta el orden y descarta items sin fecha', () => {
    const a = item({ key: 'a', dueDate: '2026-11-04T00:00:00Z' });
    const b = item({ key: 'b', overdue: true, dueDate: '2026-10-01T00:00:00Z' });
    expect(homeDuePayments([a, item({ key: 'x', dueDate: null }), b, null], NOW).map((i) => i.key)).toEqual(['a', 'b']);
    expect(homeDuePayments(undefined, NOW)).toEqual([]);
  });
});

describe('dueTone y dueCardVariant', () => {
  const late = item({ key: 'late', dueDate: '2026-10-01T00:00:00Z', overdue: true });
  const soon = item({ key: 'soon', dueDate: '2026-11-03T20:00:00Z' });
  const far = item({ key: 'far', dueDate: '2026-12-20T00:00:00Z' });

  test('vencida en rojo, dentro de la ventana en ámbar, el resto neutro', () => {
    expect(dueTone(late, NOW)).toBe('overdue');
    expect(dueTone(soon, NOW)).toBe('soon');
    expect(dueTone(far, NOW)).toBe('normal');
    expect(dueTone(item({ dueDate: null }), NOW)).toBe('normal');
  });

  test('la tarjeta toma el tono más urgente de sus filas', () => {
    expect(dueCardVariant([far, soon, late], NOW)).toBe('rose');
    expect(dueCardVariant([far, soon], NOW)).toBe('warning');
    expect(dueCardVariant([far], NOW)).toBe('default');
    expect(dueCardVariant(undefined, NOW)).toBe('default');
  });
});

describe('payRouteFor', () => {
  test('cuota de equipo va a la suscripción del equipo con el pago iniciado', () => {
    expect(payRouteFor(item({ teamId: 32 }))).toEqual({ pathname: '/teams/[teamId]/subscription', params: { teamId: '32', pay: '1' } });
  });

  test('cuota de tier va a la pantalla de tiers del rol de la suscripción', () => {
    expect(payRouteFor({ type: 'subscription', tierRoleName: 'corredor' })).toEqual({ pathname: '/profile/tier-upgrade', params: { pay: '1', role: 'corredor' } });
    expect(payRouteFor({ type: 'subscription', tierRoleName: null })).toEqual({ pathname: '/profile/tier-upgrade', params: { pay: '1' } });
  });

  test('sin equipo ni tier no hay ruta', () => {
    expect(payRouteFor(item({ teamId: null }))).toBeNull();
    expect(payRouteFor(null)).toBeNull();
  });
});

describe('isPayableUpcoming', () => {
  test('descarta las cuotas de tier del corredor', () => {
    expect(isPayableUpcoming(item({ type: 'subscription', teamId: null, tierRoleName: 'corredor' }))).toBe(false);
  });

  test('mantiene las de tier del entrenador y las de equipo', () => {
    expect(isPayableUpcoming(item({ type: 'subscription', teamId: null, tierRoleName: 'entrenador' }))).toBe(true);
    expect(isPayableUpcoming(item())).toBe(true);
  });

  test('descarta un item vacío', () => {
    expect(isPayableUpcoming(null)).toBe(false);
  });
});

describe('paymentProfileForRole', () => {
  test('el rol entrenador viaja como entrenador; cualquier otro como corredor', () => {
    expect(paymentProfileForRole('trainer')).toBe('entrenador');
    expect(paymentProfileForRole('runner')).toBe('corredor');
    expect(paymentProfileForRole(undefined)).toBe('corredor');
  });
});

describe('lo que se debe, en palabras', () => {
  const now = new Date('2026-12-30T15:00:00Z');
  const item = (dueDate, extra = {}) => ({ dueDate, amount: 5000, title: 'Animals', overdue: new Date(dueDate) < now, overdueCount: 0, ...extra });
  test('dueWhen habla de días y corta en hora argentina', () => {
    expect(dueWhen(item('2026-12-30T20:00:00Z'), now)).toBe('Vence hoy');
    expect(dueWhen(item('2026-12-31T20:00:00Z'), now)).toBe('Vence mañana');
    expect(dueWhen(item('2027-01-09T20:00:00Z'), now)).toBe('Vence en 10 días');
    expect(dueWhen(item('2027-03-09T20:00:00Z'), now)).toBe('Vence el 09/03/2027');
    expect(dueWhen(item('2026-12-29T20:00:00Z'), now)).toBe('Venció ayer');
    expect(dueWhen(item('2026-10-23T12:00:00Z', { overdueCount: 3 }), now)).toBe('3 cuotas vencidas, desde el 23/10/2026');
    expect(dueWhen({}, now)).toBe('');
  });
  test('owedSummary suma solo lo que apura', () => {
    expect(owedSummary([item('2026-12-20T12:00:00Z'), item('2027-01-02T12:00:00Z'), item('2027-03-02T12:00:00Z')], now)).toMatchObject({ tone: 'due', label: 'Próximos pagos', amount: 10000, detail: '2 cuotas' });
    expect(owedSummary([item('2027-03-09T20:00:00Z')], now)).toMatchObject({ tone: 'ok', label: 'Estás al día', amount: null, detail: 'Lo próximo es Animals: vence el 09/03/2027.' });
    expect(owedSummary([], now).detail).toBe('No tenés cuotas por pagar.');
  });
  test('paymentsByYear no muestra un total que puede ser parcial', () => {
    const pay = (createdAt, status = 'approved') => ({ createdAt, status, amount: 100 });
    const list = [pay('2026-12-01T12:00:00Z'), pay('2026-11-01T12:00:00Z', 'rejected'), pay('2025-11-01T12:00:00Z')];
    expect(paymentsByYear(list).map((g) => [g.year, g.items.length, g.total])).toEqual([[2026, 2, 100], [2025, 1, 100]]);
    expect(paymentsByYear(list, { partial: true }).map((g) => g.total)).toEqual([100, null]);
  });
});
