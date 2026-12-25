import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getRoles, listAllTiers, listAllPermissions, getTierPermissionIds,
  assignTierPermission, unassignTierPermission, updateTier,
} from '../services/admin-access.js';

const tierPermissionsKey = (tierId) => ['admin-tier-permissions', tierId];

export function useAdminRoles() {
  const query = useQuery({ queryKey: ['admin-roles'], queryFn: getRoles });
  return { roles: query.data ?? [], loading: query.isLoading, error: query.error ?? null };
}

export function useAdminTiers() {
  const query = useQuery({ queryKey: ['admin-tiers'], queryFn: listAllTiers });
  return { tiers: query.data ?? [], loading: query.isLoading, error: query.error ?? null, refetch: query.refetch };
}

export function useAdminPermissionsCatalog() {
  const query = useQuery({ queryKey: ['admin-permissions-catalog'], queryFn: listAllPermissions });
  return { permissions: query.data ?? [], loading: query.isLoading, error: query.error ?? null };
}

// Una query por tier (fan-out con useQueries, mismo patrón que
// hooks/use-team-fees.js) -- no hay un endpoint que traiga "todos los
// tier_permissions de una", así que la matriz se arma pidiendo cada
// columna por separado. N de tiers es chico (un puñado por rol), no un
// problema de escala.
export function useTierPermissionsMatrix(tierIds) {
  const ids = [...new Set((tierIds ?? []).filter((id) => id != null))];

  const queries = useQueries({
    queries: ids.map((tierId) => ({
      queryKey: tierPermissionsKey(tierId),
      queryFn: () => getTierPermissionIds(tierId),
      enabled: Boolean(tierId),
    })),
  });

  const permissionIdsByTier = {};
  ids.forEach((tierId, i) => {
    permissionIdsByTier[tierId] = queries[i]?.data ?? [];
  });

  return {
    permissionIdsByTier,
    loading: queries.some((q) => q.isLoading),
  };
}

export function useAdminAccessMutations() {
  const queryClient = useQueryClient();

  const assign = useMutation({
    mutationFn: ({ tierId, permissionId }) => assignTierPermission(tierId, permissionId),
    onSuccess: (_, { tierId }) => queryClient.invalidateQueries({ queryKey: tierPermissionsKey(tierId) }),
  });

  const unassign = useMutation({
    mutationFn: ({ tierId, permissionId }) => unassignTierPermission(tierId, permissionId),
    onSuccess: (_, { tierId }) => queryClient.invalidateQueries({ queryKey: tierPermissionsKey(tierId) }),
  });

  const update = useMutation({
    mutationFn: ({ tierId, payload }) => updateTier(tierId, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-tiers'] }),
  });

  return { assign, unassign, update };
}
