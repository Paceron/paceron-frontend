export function getTeamJoinState(team, pendingTeamIds = new Set()) {
  if (pendingTeamIds.has(team.id)) return { disabled: true, label: 'Solicitud enviada' };
  if (!team.isPublic) return { disabled: true, label: 'No acepta solicitudes' };
  if (team.memberCount >= team.maxMembers) return { disabled: true, label: 'Equipo completo' };
  return { disabled: false, label: 'Solicitar unirse' };
}
