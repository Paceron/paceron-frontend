import { goBackOr } from '../utils/go-back.js';

describe('goBackOr', () => {
  test('vuelve atrás si existe historial', () => {
    const router = { canGoBack: jest.fn(() => true), back: jest.fn(), replace: jest.fn() };
    goBackOr(router);
    expect(router.back).toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  test('usa el fallback cuando no hay historial', () => {
    const router = { canGoBack: jest.fn(() => false), back: jest.fn(), replace: jest.fn() };
    goBackOr(router, '/teams');
    expect(router.back).not.toHaveBeenCalled();
    expect(router.replace).toHaveBeenCalledWith('/teams');
  });
});
