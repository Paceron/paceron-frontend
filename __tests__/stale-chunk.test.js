import { isStaleChunkError, shouldReloadForChunk } from '../utils/stale-chunk.js';

const store = () => {
  const data = {};
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
};

test('reconoce el archivo que ya no está y nada más', () => {
  expect(isStaleChunkError(new Error('Failed to fetch dynamically imported module: x'))).toBe(true);
  expect(isStaleChunkError(new SyntaxError("Unexpected token '<'"))).toBe(true);
  expect(isStaleChunkError(new Error('Network request failed'))).toBe(false);
  expect(isStaleChunkError(undefined)).toBe(false);
});

test('recarga una vez y no entra en un ciclo', () => {
  const storage = store();
  const error = new Error('Loading chunk 3 failed');
  expect(shouldReloadForChunk(error, storage, 100_000)).toBe(true);
  expect(shouldReloadForChunk(error, storage, 110_000)).toBe(false);
  expect(shouldReloadForChunk(error, storage, 140_000)).toBe(true);
});
