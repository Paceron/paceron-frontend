import { withLeaderboardGaps } from '../utils/leaderboard-rows.js';

test('barra contra el primero y distancia al de arriba', () => {
  const rows = withLeaderboardGaps([{ rank: 1, value: 100 }, { rank: 2, value: 80 }, { rank: 7, value: 20 }], 'distance');
  expect(rows.map((r) => [r.share, r.gap])).toEqual([[100, null], [80, 20], [20, null]]);
});

test('en ritmo gana el menor', () => {
  expect(withLeaderboardGaps([{ rank: 1, value: 4 }, { rank: 2, value: 5 }], 'pace').map((r) => r.share)).toEqual([100, 80]);
});

test('sin valor no hay barra ni distancia', () => {
  expect(withLeaderboardGaps([{ rank: 1, value: null }, { rank: 2, value: null }], 'distance').map((r) => [r.share, r.gap])).toEqual([[0, null], [0, null]]);
  expect(withLeaderboardGaps()).toEqual([]);
});
