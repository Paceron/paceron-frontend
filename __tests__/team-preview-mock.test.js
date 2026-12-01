import {
  __resetMockTeams,
  mockGetTeamPreview,
  mockUpdateTeam,
} from '../services/__mocks__/teams-mock.js';

describe('teams mock preview', () => {
  beforeEach(() => {
    __resetMockTeams();
  });

  test('devuelve grupos y roster visible con sus grupos', async () => {
    const preview = await mockGetTeamPreview(4);

    expect(preview.team.id).toBe(4);
    expect(preview.groups.map((group) => group.name)).toEqual(['General', 'Avanzado']);
    expect(preview.members).toHaveLength(6);
    expect(preview.members[0]).toMatchObject({
      user_id: 101,
      name: 'Lucía',
      surname: 'Fernández',
    });
    expect(preview.members.some((member) => member.group_ids.length === 1)).toBe(true);
  });

  test('oculta grupos y group_ids cuando el equipo no los comparte', async () => {
    await mockUpdateTeam(4, { show_groups_to_runners: false });

    const preview = await mockGetTeamPreview(4);

    expect(preview.groups).toEqual([]);
    expect(preview.members.every((member) => member.group_ids.length === 0)).toBe(true);
  });

  test('responde 404 si el equipo no es visible', async () => {
    await mockUpdateTeam(4, { visible: false });

    await expect(mockGetTeamPreview(4)).rejects.toMatchObject({ status: 404 });
  });
});
