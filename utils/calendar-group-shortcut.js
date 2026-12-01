function groupIdOf(group) {
  return group?.id ?? group?.groupId ?? null;
}

export function resolveGroupShortcutTarget({ teamId = '', groupId = '', groups = [] } = {}) {
  if (teamId && groupId) return { mode: 'direct', teamId, groupId };

  const normalizedGroups = (groups ?? []).filter((group) => groupIdOf(group) != null);
  if (teamId && normalizedGroups.length === 1) {
    return { mode: 'direct', teamId, groupId: String(groupIdOf(normalizedGroups[0])) };
  }

  return { mode: 'picker', teamId, groupId: '' };
}
