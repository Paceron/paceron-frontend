import { trackPoint } from '../utils/track-geometry.js';

const near = (p, x, y) => { expect(p.x).toBeCloseTo(x, 1); expect(p.y).toBeCloseTo(y, 1); };

describe('trackPoint', () => {
  const W = 300;
  const H = 100;
  const perimeter = 2 * 200 + 2 * Math.PI * 50;

  test('arranca en la recta de abajo y corre hacia la derecha', () => {
    near(trackPoint(0, W, H), 50, 100);
    near(trackPoint(100 / perimeter, W, H), 150, 100);
  });

  test('a mitad de la primera curva está en el extremo derecho', () => {
    near(trackPoint((200 + (Math.PI * 50) / 2) / perimeter, W, H), 300, 50);
  });

  test('media vuelta después está en la recta de arriba, y la vuelta cierra', () => {
    near(trackPoint(0.5, W, H), 250, 0);
    near(trackPoint(1, W, H), 50, 100);
    near(trackPoint(0.999999, W, H), 50, 100);
  });

  test('un carril interior queda dentro del exterior', () => {
    near(trackPoint(0, W, H, 10), 50, 90);
  });
});
