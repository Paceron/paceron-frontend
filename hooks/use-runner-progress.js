import { useQuery } from '@tanstack/react-query';
import { getRunnerProgress } from '../services/runner-kpis.js';
import { toRunnerProgressModel } from '../services/normalizers.js';
import { useAuthStore } from '../store/auth-store.js';

export function useRunnerProgress({ enabled = true } = {}) {
  const userId = useAuthStore((state) => state.userId);
  const query = useQuery({
    queryKey: ['runner-progress', userId],
    queryFn: () => getRunnerProgress().then(toRunnerProgressModel),
    enabled: enabled && Boolean(userId),
  });
  return { data: query.data ?? null, loading: query.isLoading, failed: query.isError, refetch: query.refetch };
}
