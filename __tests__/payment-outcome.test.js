import { paymentOutcome } from '../utils/payment-outcome.js';

describe('paymentOutcome', () => {
  it('solo da por pagado un estado aprobado', () => {
    expect(paymentOutcome('approved')).toBe('approved');
  });

  it.each(['rejected', 'cancelled', 'refunded', 'charged_back'])('trata %s como rechazado', (status) => {
    expect(paymentOutcome(status)).toBe('rejected');
  });

  it.each(['pending', 'in_process', 'authorized', 'otro', undefined])('trata %s como en proceso', (status) => {
    expect(paymentOutcome(status)).toBe('pending');
  });
});
