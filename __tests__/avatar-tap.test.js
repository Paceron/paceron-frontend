import { resolveAvatarTap } from '../utils/avatar-tap.js';

test('editable con foto -> visor editable', () => {
  expect(resolveAvatarTap({ editable: true, viewable: false, hasPhoto: true })).toBe('view-editable');
});
test('editable sin foto -> visor editable (cambiar desde el visor)', () => {
  expect(resolveAvatarTap({ editable: true, viewable: false, hasPhoto: false })).toBe('view-editable');
});
test('solo lectura viewable con foto -> visor solo lectura', () => {
  expect(resolveAvatarTap({ editable: false, viewable: true, hasPhoto: true })).toBe('view-readonly');
});
test('solo lectura viewable sin foto -> nada', () => {
  expect(resolveAvatarTap({ editable: false, viewable: true, hasPhoto: false })).toBe('none');
});
test('solo lectura sin viewable -> nada (el padre maneja el tap)', () => {
  expect(resolveAvatarTap({ editable: false, viewable: false, hasPhoto: true })).toBe('none');
});
