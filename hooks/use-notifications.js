import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toNotificationModel } from '../services/normalizers.js';
import { getNotifications, getUnreadNotifications, markNotificationsRead } from '../services/notifications.js';
import { useAuthStore } from '../store/auth-store.js';

const ROLE_PARAM = { runner: 'corredor', trainer: 'entrenador' };
const NONE = { runner: 0, trainer: 0, total: 0 };
const keys = {
  list: (userId) => ['notifications', userId],
  unread: (userId) => ['notifications-unread', userId],
};

// Cuántos avisos sin leer hay, por rol. `total` no cuenta dos veces los que valen
// para ambos.
export function useUnreadNotifications() {
  const userId = useAuthStore((state) => state.userId);
  const query = useQuery({
    queryKey: keys.unread(userId),
    queryFn: getUnreadNotifications,
    enabled: Boolean(userId),
    refetchInterval: 90_000,
    retry: false,
    staleTime: 30_000,
  });
  return query.data ?? NONE;
}

// Los avisos de un rol, de a páginas.
export function useNotifications(role) {
  const userId = useAuthStore((state) => state.userId);
  const queryClient = useQueryClient();
  const query = useInfiniteQuery({
    queryKey: [...keys.list(userId), role],
    queryFn: ({ pageParam }) => getNotifications({ page: pageParam, role: ROLE_PARAM[role] }),
    initialPageParam: 1,
    getNextPageParam: (last, all) => (last?.has_more ? all.length + 1 : undefined),
    enabled: Boolean(userId),
  });
  const read = useMutation({
    mutationFn: ({ ids = [], all = false }) => markNotificationsRead({ ids, role: all ? ROLE_PARAM[role] : '' }),
    // Se apaga en el momento: esperar la respuesta deja el punto prendido al volver.
    onMutate: ({ ids = [], all = false }) => {
      queryClient.setQueriesData({ queryKey: keys.list(userId) }, (data) => data && {
        ...data,
        pages: data.pages.map((page) => ({ ...page, items: page.items.map((item) => (all || ids.includes(item.id) ? { ...item, read: true } : item)) })),
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: keys.unread(userId) });
    },
  });
  return {
    items: (query.data?.pages ?? []).flatMap((page) => page.items.map(toNotificationModel)),
    loading: query.isLoading,
    failed: query.isError,
    refetch: query.refetch,
    hasMore: Boolean(query.hasNextPage),
    loadMore: query.fetchNextPage,
    loadingMore: query.isFetchingNextPage,
    markRead: (ids) => read.mutate({ ids }),
    markAllRead: () => read.mutate({ all: true }),
  };
}
