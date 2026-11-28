import { getTeamJoinState } from '../utils/team-join-state.js';

describe('getTeamJoinState', () => {
  const team = { id: '5', isPublic: true, memberCount: 3, maxMembers: 10 };

  test('permite solicitar cuando el equipo es público y tiene cupo', () => {
    expect(getTeamJoinState(team, new Set())).toEqual({ disabled: false, label: 'Solicitar unirse' });
  });

  test('bloquea si ya hay una solicitud pendiente', () => {
    expect(getTeamJoinState(team, new Set(['5'])).label).toBe('Solicitud enviada');
  });

  test('bloquea equipos privados', () => {
    expect(getTeamJoinState({ ...team, isPublic: false }, new Set()).label).toBe('No acepta solicitudes');
  });

  test('bloquea equipos completos', () => {
    expect(getTeamJoinState({ ...team, memberCount: 10 }, new Set()).label).toBe('Equipo completo');
  });
});
