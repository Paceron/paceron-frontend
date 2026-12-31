import { displayName } from '../utils/display-name.js';

test('sube solo la primera letra', () => {
  expect(['entrada en calor', ' ñandú sur', 'PARQUE SARMIENTO', '15 km', '', null].map(displayName)).toEqual(['Entrada en calor', 'Ñandú sur', 'PARQUE SARMIENTO', '15 km', '', '']);
});
