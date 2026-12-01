import { useQuery } from '@tanstack/react-query';
import { getSessionParticipantsStatus } from '../services/runnerSession.js';
import { toSessionParticipantsStatusModel } from '../services/normalizers.js';

export function sessionParticipantsStatusQueryKey(sessionInstanceId) {
  return ['session-participants-status', String(sessionInstanceId)];
}

export function sessionParticipantsStatusQueryOptions(
  sessionInstanceId,
  { enabled = true, refetchInterval = false } = {},
) {
  return {
    queryKey: sessionParticipantsStatusQueryKey(sessionInstanceId),
    queryFn: () => getSessionParticipantsStatus(sessionInstanceId).then((res) => toSessionParticipantsStatusModel(res?.data ?? null)),
    enabled: Boolean(sessionInstanceId) && enabled,
    refetchInterval,
  };
}

export function useSessionParticipantsStatus(sessionInstanceId, options = {}) {
  const query = useQuery(sessionParticipantsStatusQueryOptions(sessionInstanceId, options));
  return {
    status: query.data ?? null,
    loading: query.isLoading,
    fetching: query.isFetching,
    error: query.error ?? null,
    refetch: query.refetch,
  };
}
