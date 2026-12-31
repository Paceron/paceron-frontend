import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { getOperationalSummary, listOnlineUsers } from '../services/admin-operations.js';

// "Quién está conectado ahora" cambia solo, sin que el admin interactúe con
// la pantalla -- a diferencia del resto de las queries de este módulo, acá
// sí tiene sentido un refetch automático (30s, igual orden de magnitud que
// la ventana de 5 minutos del backend).
const LIVE_REFETCH_INTERVAL_MS = 30_000;

export function useOperationalSummary() {
  const query = useQuery({
    queryKey: ['admin-operational-summary'],
    queryFn: getOperationalSummary,
    refetchInterval: LIVE_REFETCH_INTERVAL_MS,
  });
  return { summary: query.data ?? null, loading: query.isLoading, error: query.error ?? null, refetch: query.refetch };
}

export function useOnlineUsers(page) {
  const query = useQuery({
    queryKey: ['admin-online-users', page],
    queryFn: () => listOnlineUsers({ page }),
    refetchInterval: LIVE_REFETCH_INTERVAL_MS,
    placeholderData: keepPreviousData,
  });

  return {
    refetch: query.refetch,
    users: query.data?.users ?? [],
    total: query.data?.total ?? 0,
    page: query.data?.page ?? page,
    pageSize: query.data?.pageSize ?? 20,
    windowMinutes: query.data?.windowMinutes ?? 5,
    loading: query.isLoading,
    refreshing: query.isFetching,
    error: query.error ?? null,
  };
}
