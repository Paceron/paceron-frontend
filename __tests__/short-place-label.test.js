import { shortPlaceLabel } from '../utils/location-address-format.js';

test('se queda con las tres primeras partes de la dirección', () => {
  expect(shortPlaceLabel('Bulevar del Kempes, Villa Los Ángeles, Córdoba, Municipio de Córdoba, X5009, Argentina')).toBe('Bulevar del Kempes, Villa Los Ángeles, Córdoba');
  expect(shortPlaceLabel('Parque Sarmiento')).toBe('Parque Sarmiento');
  expect(shortPlaceLabel(null)).toBe('');
});
