import { appendTracePoint } from '../utils/trace-points.js';

const buildPoints = (count, start = 0) =>
  Array.from({ length: count }, (_, index) => ({ latitude: start + index, longitude: -64 }));

describe('appendTracePoint', () => {
  test('appends when still below the limit', () => {
    const points = buildPoints(2);
    const next = appendTracePoint(points, { latitude: 99, longitude: -64 }, 5);
    expect(next).toHaveLength(3);
    expect(next[2]).toEqual({ latitude: 99, longitude: -64 });
    expect(points).toHaveLength(2);
  });

  test('caps the trace at the limit when it grows past it', () => {
    const points = buildPoints(5);
    const next = appendTracePoint(points, { latitude: 99, longitude: -64 }, 5);
    expect(next).toHaveLength(5);
  });

  test('keeps the first point and the newest point when compressing', () => {
    const points = buildPoints(8, 10);
    const newest = { latitude: 99, longitude: -64 };
    const next = appendTracePoint(points, newest, 5);
    expect(next[0]).toEqual(points[0]);
    expect(next[next.length - 1]).toEqual(newest);
  });

  test('does not mutate the input array', () => {
    const points = buildPoints(8, 10);
    const snapshot = points.map((point) => ({ ...point }));
    appendTracePoint(points, { latitude: 99, longitude: -64 }, 4);
    expect(points).toEqual(snapshot);
  });
});
