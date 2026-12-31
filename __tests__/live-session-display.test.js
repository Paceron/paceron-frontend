import { formatLapTime, formatLiveClock, livePace } from '../utils/time.js';
import { laneGeometry } from '../utils/track-geometry.js';
import { mapStyleFor } from '../config/maps.js';

describe('formatLiveClock', () => {
  test.each([
    [0, '0:00'],
    [7400, '0:07'],
    [765000, '12:45'],
    [3765000, '1:02:45'],
    [-5, '0:00'],
    [null, '0:00'],
  ])('%p ms -> %s', (ms, text) => expect(formatLiveClock(ms)).toBe(text));
});

test('el tiempo final de una serie lleva décimas', () => {
  expect(formatLapTime(35490)).toBe('0:35,4');
});

describe('livePace', () => {
  test('minutos por kilómetro', () => expect(livePace(300000, 1000)).toBe('5:00'));
  test('con pocos metros todavía no hay ritmo', () => {
    expect(livePace(10000, 20)).toBeNull();
    expect(livePace(10000, null)).toBeNull();
  });
  test('casi quieto no es un ritmo', () => expect(livePace(3600000, 100)).toBeNull());
});

describe('laneGeometry', () => {
  test('el largo es el de una pista: dos rectas y dos medios círculos', () => {
    const lane = laneGeometry({ height: 100, width: 300 });
    expect(lane.radius).toBe(50);
    expect(lane.perimeter).toBeCloseTo(400 + Math.PI * 100);
  });
  test('un andarivel de más adentro es más corto', () => {
    expect(laneGeometry({ height: 100, inset: 20, width: 300 }).perimeter).toBeLessThan(laneGeometry({ height: 100, width: 300 }).perimeter);
  });
});

test('el mapa acompaña el tema', () => {
  expect(mapStyleFor('dark')).not.toBe(mapStyleFor('light'));
});
