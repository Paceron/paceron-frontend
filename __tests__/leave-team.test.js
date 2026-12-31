import { leaveOptions } from '../utils/leave-team.js';

test('en el grupo principal solo se puede salir del equipo', () => {
  expect(leaveOptions({}).map((option) => option.id)).toEqual(['team']);
});

test('en un grupo secundario se ofrecen las dos', () => {
  const options = leaveOptions({ canLeaveGroup: true, groupName: 'Avanzados' });
  expect(options.map((option) => option.id)).toEqual(['group', 'team']);
  expect(options[0].title).toBe('Salir del grupo Avanzados');
});

test('con cuotas vencidas se puede cambiar de grupo pero no irse del equipo', () => {
  const [group, team] = leaveOptions({ canLeaveGroup: true, groupName: 'A', hasDebt: true });
  expect(group.blocked).toBe(false);
  expect(team.blocked).toBe(true);
});
