import { toTeamPreviewModel } from '../services/normalizers.js';

describe('toTeamPreviewModel', () => {
  test('maps team, groups and members into the preview shape', () => {
    const model = toTeamPreviewModel({
      team: { id: 7, name: 'Equipo', max_members: 20, owner_id: 1 },
      groups: [{ id: 3, team_id: 7, name: 'General', is_main: true }],
      members: [
        { user_id: 101, name: 'Lucía', surname: 'Fernández', photo_url: null, group_ids: [3], joined_at: '2026-01-02T00:00:00Z' },
      ],
    });

    expect(model.team.id).toBe('7');
    expect(model.groups).toEqual([{ id: '3', name: 'General' }]);
    expect(model.members).toEqual([
      {
        id: '101',
        userId: '101',
        name: 'Lucía Fernández',
        photoUrl: null,
        groupId: '3',
        groupIds: ['3'],
        joinedAt: '2026-01-02T00:00:00Z',
      },
    ]);
  });

  test('tolerates missing preview fields', () => {
    const model = toTeamPreviewModel({ team: { id: 9, name: 'Solo' } });

    expect(model.groups).toEqual([]);
    expect(model.members).toEqual([]);
  });

  test('returns null without data', () => {
    expect(toTeamPreviewModel(null)).toBeNull();
    expect(toTeamPreviewModel(undefined)).toBeNull();
  });
});
