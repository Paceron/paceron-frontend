import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../store/auth-store.js';
import { getStamps } from '../services/achievements.js';
import { toStampModel } from '../services/normalizers.js';

// Copas de las competencias ganadas.
export function useStamps() {
  const userId = useAuthStore((s) => s.userId);
  const query = useQuery({
    queryKey: ['stamps', userId],
    queryFn: () => getStamps(userId).then((dtos) => dtos.map(toStampModel)),
    enabled: Boolean(userId),
  });
  return { competitions: (query.data ?? []).filter((stamp) => stamp.type === 'competition'), loading: query.isLoading, error: query.error ?? null, refetch: query.refetch };
}
