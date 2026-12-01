import { resolveGroupShortcutTarget } from '../utils/calendar-group-shortcut.js';

describe('resolveGroupShortcutTarget', () => {
  test('navega directo cuando equipo y grupo ya están filtrados', () => {
    expect(resolveGroupShortcutTarget({ teamId: '4', groupId: '6', groups: [] })).toEqual({
      mode: 'direct',
      teamId: '4',
      groupId: '6',
    });
  });

  test('navega directo si el equipo tiene un solo grupo', () => {
    expect(resolveGroupShortcutTarget({ teamId: '4', groups: [{ id: '4' }] })).toEqual({
      mode: 'direct',
      teamId: '4',
      groupId: '4',
    });
  });

  test('abre el picker cuando falta grupo o hay varios', () => {
    expect(resolveGroupShortcutTarget({ groups: [] })).toEqual({ mode: 'picker', teamId: '', groupId: '' });
    expect(resolveGroupShortcutTarget({ teamId: '4', groups: [{ id: '4' }, { id: '6' }] })).toEqual({
      mode: 'picker',
      teamId: '4',
      groupId: '',
    });
  });
});
