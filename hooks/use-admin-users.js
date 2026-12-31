import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { listAdminUsers, changeUserStatusAsAdmin, grantAdminRole, revokeAdminRole } from '../services/admin-users.js';

const ADMIN_USERS_BASE_KEY = 'admin-users';

// keepPreviousData -- sin esto, cambiar de página o de filtro desmonta la
// tabla entera mientras llega la respuesta nueva (vuelve el skeleton), en
// vez de solo actualizarla en el lugar. Mismo criterio que
// DASHBOARD_METRIC_QUERY_OPTIONS en hooks/use-dashboard-query.js.
export function useAdminUsersList(filters, page) {
  const query = useQuery({
    queryKey: [ADMIN_USERS_BASE_KEY, filters, page],
    queryFn: () => listAdminUsers({ ...filters, page }),
    placeholderData: keepPreviousData,
  });

  return {
    refetch: query.refetch,
    users: query.data?.users ?? [],
    total: query.data?.total ?? 0,
    page: query.data?.page ?? page,
    pageSize: query.data?.pageSize ?? 20,
    loading: query.isLoading,
    refreshing: query.isFetching,
    error: query.error ?? null,
  };
}

// Las 3 acciones sobre un usuario de la tabla (cambiar estado, otorgar y
// revocar el rol admin) invalidan TODO ['admin-users', ...] -- cualquier
// combinación de filtros/página en caché puede mostrar a ese usuario, no
// solo la que está en pantalla.
export function useAdminUserMutations() {
  const queryClient = useQueryClient();
  const invalidateList = () => queryClient.invalidateQueries({ queryKey: [ADMIN_USERS_BASE_KEY] });

  const changeStatus = useMutation({
    mutationFn: ({ userId, status }) => changeUserStatusAsAdmin(userId, status),
    onSuccess: invalidateList,
  });

  const grantAdmin = useMutation({
    mutationFn: (userId) => grantAdminRole(userId),
    onSuccess: invalidateList,
  });

  const revokeAdmin = useMutation({
    mutationFn: (userId) => revokeAdminRole(userId),
    onSuccess: invalidateList,
  });

  return { changeStatus, grantAdmin, revokeAdmin };
}
