import { buildHomePending, groupHomePending } from '../utils/home-pending.js';

const NOW = new Date('2026-12-30T12:00:00-03:00');
const pay = (over) => ({ key: 'trainer_payment-4', type: 'trainer_payment', teamId: 4, title: 'Fondistas', amount: 12000, installmentNumber: 3, dueDate: '2027-01-02T00:00:00-03:00', overdue: false, overdueCount: 0, ...over });

test('sin nada que avisar devuelve una lista vacía', () => {
  expect(buildHomePending({}, NOW)).toEqual([]);
  expect(buildHomePending({ isTrainer: true, owed: { amount: 0, netAmount: 0, count: 0 } }, NOW)).toEqual([]);
});

test('ordena tus cuotas con lo vencido primero, lo adeudado y lo que espera respuesta', () => {
  const items = buildHomePending({
    invitationsCount: 1,
    isTrainer: true,
    owed: { amount: 49000, netAmount: 46550, count: 3 },
    payments: [pay(), pay({ key: 'trainer_payment-5', teamId: 5, overdue: true, overdueCount: 2, dueDate: '2026-11-15T00:00:00-03:00' })],
    requestsCount: 2,
  }, NOW);
  expect(items.map((i) => i.key)).toEqual(['pay-trainer_payment-5', 'pay-trainer_payment-4', 'owed', 'requests', 'invitations']);
  expect(items[2].title).toContain('46.550');
  expect(items[2].detail).toBe('3 cuotas de corredores sin pagar');
  expect(groupHomePending(items).map((g) => [g.kind, g.items.length])).toEqual([['pay', 2], ['owed', 1], ['answer', 2]]);
});

test('un corredor no ve lo adeudado ni las solicitudes', () => {
  const items = buildHomePending({ owed: { amount: 49000, netAmount: 46550, count: 3 }, requestsCount: 2, invitationsCount: 1 }, NOW);
  expect(items.map((i) => i.key)).toEqual(['invitations']);
});

test('pagar abre el checkout de esa cuota', () => {
  const [item] = buildHomePending({ payments: [pay()] }, NOW);
  expect(item).toMatchObject({ pay: true, action: 'Pagar', route: { params: { teamId: '4', pay: '1' } } });
});

test('un tipo sin pendientes no aparece', () => {
  expect(groupHomePending(buildHomePending({ invitationsCount: 1 }, NOW)).map((g) => g.kind)).toEqual(['answer']);
  expect(groupHomePending([])).toEqual([]);
});

describe('cruces de horario', () => {
  const day = (date, name, timeFrom, presencialCollision = null) => ({ date, timeFrom, presencialCollision, sessionInstance: { name } });
  const days = [
    day('2027-01-05', 'Pasadas', '07:30', { conflicts: [] }),
    day('2027-01-02', 'Fondo', '07:00', { conflicts: [] }),
    day('2027-01-02', 'Series', '07:30', { conflicts: [] }),
    day('2027-01-03', 'Suave', '08:00'),
  ];

  test('uno por día, en orden, con las sesiones que se pisan', () => {
    const items = buildHomePending({ days, isTrainer: true });
    expect(items.map((i) => i.key)).toEqual(['conflict-2027-01-02', 'conflict-2027-01-05']);
    expect(items[0].detail).toBe('07:00 Fondo y 07:30 Series');
    expect(items[0].route).toBe('/administered-calendar?date=2027-01-02');
    expect(groupHomePending(items).map((g) => g.kind)).toEqual(['conflict']);
  });

  test('el corredor no los ve', () => {
    expect(buildHomePending({ days, isTrainer: false })).toEqual([]);
  });
});
