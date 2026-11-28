import { overlaps, groupOverlapping } from '../utils/assignment-overlap.js';

// Fábrica mínima: cada test solo necesita timeFrom/timeTo/kind, el resto de
// los campos del modelo (groupId, date, etc.) no participan del predicado.
const assignment = (overrides) => ({
  id: 1,
  kind: 'training',
  timeFrom: null,
  timeTo: null,
  position: 0,
  ...overrides,
});

describe('overlaps', () => {
  test('bordes que se tocan no solapan — fija el intervalo medio abierto', () => {
    const a = assignment({ id: 1, timeFrom: '18:00', timeTo: '19:00' });
    const b = assignment({ id: 2, timeFrom: '19:00', timeTo: '20:00' });
    expect(overlaps(a, b)).toBe(false);
    expect(overlaps(b, a)).toBe(false);
  });

  test('solapamiento parcial', () => {
    const a = assignment({ id: 1, timeFrom: '18:00', timeTo: '19:30' });
    const b = assignment({ id: 2, timeFrom: '18:30', timeTo: '19:30' });
    expect(overlaps(a, b)).toBe(true);
  });

  test('contención: una ventana adentro de otra también solapa', () => {
    const a = assignment({ id: 1, timeFrom: '08:00', timeTo: '12:00' });
    const b = assignment({ id: 2, timeFrom: '09:00', timeTo: '10:00' });
    expect(overlaps(a, b)).toBe(true);
    expect(overlaps(b, a)).toBe(true);
  });

  test('una asignación sin horario nunca solapa', () => {
    const a = assignment({ id: 1, timeFrom: null, timeTo: null });
    const b = assignment({ id: 2, timeFrom: '18:00', timeTo: '19:00' });
    expect(overlaps(a, b)).toBe(false);
    expect(overlaps(b, a)).toBe(false);
  });

  test('una asignación con timeFrom pero sin timeTo tampoco solapa', () => {
    const a = assignment({ id: 1, timeFrom: '18:00', timeTo: null });
    const b = assignment({ id: 2, timeFrom: '18:00', timeTo: '19:00' });
    expect(overlaps(a, b)).toBe(false);
  });

  test('dos sin horario entre sí nunca solapan', () => {
    const a = assignment({ id: 1, timeFrom: null, timeTo: null });
    const b = assignment({ id: 2, timeFrom: null, timeTo: null });
    expect(overlaps(a, b)).toBe(false);
  });

  test('una cancelada nunca solapa, aunque el horario se pise', () => {
    const cancelled = assignment({ id: 1, kind: 'cancelled', timeFrom: '18:00', timeTo: '19:30' });
    const other = assignment({ id: 2, timeFrom: '18:30', timeTo: '19:30' });
    expect(overlaps(cancelled, other)).toBe(false);
    expect(overlaps(other, cancelled)).toBe(false);
  });

  test('dos canceladas con ventanas iguales tampoco solapan', () => {
    const a = assignment({ id: 1, kind: 'cancelled', timeFrom: '18:00', timeTo: '19:00' });
    const b = assignment({ id: 2, kind: 'cancelled', timeFrom: '18:00', timeTo: '19:00' });
    expect(overlaps(a, b)).toBe(false);
  });
});

describe('groupOverlapping', () => {
  test('tres en cadena transitiva forman un solo grupo de 3', () => {
    const a = assignment({ id: 1, timeFrom: '08:00', timeTo: '10:00' });
    const b = assignment({ id: 2, timeFrom: '09:00', timeTo: '11:00' });
    const c = assignment({ id: 3, timeFrom: '10:30', timeTo: '12:00' });
    const groups = groupOverlapping([a, b, c]);
    expect(groups).toHaveLength(1);
    expect(groups[0]).toHaveLength(3);
    const ids = groups[0].map((x) => x.id).sort();
    expect(ids).toEqual([1, 2, 3]);
  });

  test('dos pares separados dan dos grupos', () => {
    const a = assignment({ id: 1, timeFrom: '08:00', timeTo: '09:00' });
    const b = assignment({ id: 2, timeFrom: '08:30', timeTo: '09:30' });
    const c = assignment({ id: 3, timeFrom: '14:00', timeTo: '15:00' });
    const d = assignment({ id: 4, timeFrom: '14:30', timeTo: '15:30' });
    const groups = groupOverlapping([a, b, c, d]);
    expect(groups).toHaveLength(2);
    expect(groups.map((g) => g.length).sort()).toEqual([2, 2]);
  });

  test('una sola asignación forma un grupo de 1', () => {
    const a = assignment({ id: 1, timeFrom: '08:00', timeTo: '09:00' });
    const groups = groupOverlapping([a]);
    expect(groups).toEqual([[a]]);
  });

  test('sin asignaciones con horario no hay grupos', () => {
    const a = assignment({ id: 1, timeFrom: null, timeTo: null });
    expect(groupOverlapping([a])).toEqual([[a]]);
  });

  test('lista vacía da lista vacía', () => {
    expect(groupOverlapping([])).toEqual([]);
  });

  test('una cancelada queda en su propio grupo, nunca encadenada', () => {
    const cancelled = assignment({ id: 1, kind: 'cancelled', timeFrom: '18:00', timeTo: '19:30' });
    const other = assignment({ id: 2, timeFrom: '18:30', timeTo: '19:30' });
    const groups = groupOverlapping([cancelled, other]);
    expect(groups).toHaveLength(2);
    expect(groups.every((g) => g.length === 1)).toBe(true);
  });

  test('la cadena usa el máximo acumulado, no solo el fin del anterior', () => {
    // a es larga y contiene a b por completo; c no toca a b pero sí el final
    // de a. Un agrupado que compare solo contra el fin de b (el anterior en
    // el orden) en vez del máximo de la cadena abierta, perdería a c.
    const a = assignment({ id: 1, timeFrom: '08:00', timeTo: '11:00' });
    const b = assignment({ id: 2, timeFrom: '08:30', timeTo: '09:00' });
    const c = assignment({ id: 3, timeFrom: '10:00', timeTo: '12:00' });
    const groups = groupOverlapping([a, b, c]);
    expect(groups).toHaveLength(1);
    expect(groups[0].map((x) => x.id).sort()).toEqual([1, 2, 3]);
  });

  test('bordes que se tocan quedan en grupos separados', () => {
    const a = assignment({ id: 1, timeFrom: '18:00', timeTo: '19:00' });
    const b = assignment({ id: 2, timeFrom: '19:00', timeTo: '20:00' });
    const groups = groupOverlapping([a, b]);
    expect(groups).toHaveLength(2);
  });
});
