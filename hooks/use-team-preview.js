import { useQuery } from '@tanstack/react-query';
import { getTeamPreview } from '../services/teams.js';
import { toTeamPreviewModel } from '../services/normalizers.js';

export function teamPreviewQueryOptions(teamId, { enabled = true } = {}) {
  return {
    queryKey: ['team-preview', teamId],
    queryFn: () => getTeamPreview(teamId).then(toTeamPreviewModel),
    enabled: Boolean(teamId) && enabled,
  };
}

export function useTeamPreview(teamId, options = {}) {
  const query = useQuery(teamPreviewQueryOptions(teamId, options));
  return { preview: query.data ?? null, loading: query.isLoading, error: query.error };
}
