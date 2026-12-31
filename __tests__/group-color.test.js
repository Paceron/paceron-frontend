import { GROUP_COLORS, groupColorIndex } from '../utils/group-color.js';

const groups = [{ id: '10' }, { id: 2 }, { id: '3' }];

test('el color sale del orden del id, sin importar cómo llega la lista ni el tipo', () => {
  expect(groupColorIndex(2, groups)).toBe(0);
  expect(groupColorIndex('2', [...groups].reverse())).toBe(0);
  expect(groupColorIndex(10, groups)).toBe(2);
});

test('agregar un grupo no le cambia el color a los anteriores', () => {
  expect(groupColorIndex('3', [...groups, { id: 11 }])).toBe(groupColorIndex('3', groups));
});

test('sin grupo o desconocido no tiene color; después del cuarto se repiten', () => {
  expect(groupColorIndex(null, groups)).toBeNull();
  expect(groupColorIndex(99, groups)).toBeNull();
  const many = Array.from({ length: 6 }, (_, i) => ({ id: i + 1 }));
  expect(groupColorIndex(5, many)).toBe(0);
  expect(GROUP_COLORS).toHaveLength(4);
});
