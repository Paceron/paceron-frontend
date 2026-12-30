import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { ErrorState } from '../shared/error-state.jsx';
import { useThemeColors } from '../../theme/colors.js';
import { useAdminRoles, useAdminTiers, useAdminPermissionsCatalog, useTierPermissionsMatrix, useAdminAccessMutations } from '../../hooks/use-admin-access.js';
import { formatTierName } from '../../utils/tier-name.js';
import { roleNames } from '../../utils/user-account-status.js';
import { SectionCard } from '../forms/section-card.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { isProtectedTierRole } from '../../utils/protected-tier.js';

// Ancho fijo de la columna de nombre de permiso (primera columna) -- el
// resto de las columnas (una por tier) reparten el espacio restante en
// partes iguales (flex: 1), agrupadas visualmente bajo el nombre de su rol
// en la fila de arriba (misma cantidad de "flex units" que tiers tenga ese
// rol -- simula un colspan sin que RN lo soporte nativamente).
const LABEL_COLUMN_WIDTH = 220;
const TIER_COLUMN_WIDTH = 96;

function PermissionToggle({ assigned, disabled, loading, onPress, id }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: assigned, disabled }}
      aria-checked={assigned}
      accessibilityHint={disabled ? 'El rol corredor no admite permisos por tier' : (assigned ? 'Quitar este permiso' : 'Asignar este permiso al tier')}
      className={`h-11 w-11 items-center justify-center rounded-xl hover:bg-surface-light-3 dark:hover:bg-slate-800 ${disabled ? 'opacity-40' : ''}`}
      disabled={disabled || loading}
      nativeID={id}
      onPress={onPress}
      testID={id}
    >
      {loading ? (
        <ActivityIndicator color={colors.accent} size="small" />
      ) : (
        <MaterialCommunityIcons
          color={assigned ? colors.accent : colors.onSurfaceVariant}
          name={assigned ? 'check-circle' : 'circle-outline'}
          size={20}
        />
      )}
    </Pressable>
  );
}

// Accesos y permisos por rol/plan (submódulo 2): matriz filas=permisos,
// columnas=tiers agrupados por rol, celda=toggle asignado/no asignado. Solo
// administra ASIGNACIONES sobre el catálogo existente -- crear
// roles/tiers/permisos nuevos desde cero queda fuera de alcance (un
// permiso/rol nuevo sin código que lo verifique en ningún lado no hace
// nada; ver docs/superpowers/plans/2026-12-19-system-admin-module.md).
export function AccessPermissionsTab() {
  const queryClient = useQueryClient();
  const { roles, error: rolesError } = useAdminRoles();
  const { tiers, loading: loadingTiers, error: tiersError } = useAdminTiers();
  const { permissions, loading: loadingPermissions, error: permissionsError } = useAdminPermissionsCatalog();
  const tierIds = tiers.map((t) => t.id);
  const { permissionIdsByTier, loading: loadingMatrix } = useTierPermissionsMatrix(tierIds);
  const { assign, unassign } = useAdminAccessMutations();

  const loading = loadingTiers || loadingPermissions || loadingMatrix;

  const failed = Boolean(rolesError || tiersError || permissionsError);
  const retry = () => ['admin-roles', 'admin-tiers', 'admin-permissions-catalog'].forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));

  const roleGroups = roles
    .map((role) => ({ role, tiers: tiers.filter((t) => t.roleId === role.id).sort((a, b) => a.hierarchy - b.hierarchy) }))
    .filter((group) => group.tiers.length > 0);
  const orderedTiers = roleGroups.flatMap((group) => group.tiers);

  const isPending = (tierId, permissionId) => {
    return (
      (assign.isPending && assign.variables?.tierId === tierId && assign.variables?.permissionId === permissionId) ||
      (unassign.isPending && unassign.variables?.tierId === tierId && unassign.variables?.permissionId === permissionId)
    );
  };

  const handleToggle = (tier, permissionId, assigned) => {
    if (isProtectedTierRole(tier.roleName)) return;
    if (assigned) {
      unassign.mutate({ tierId: tier.id, permissionId });
    } else {
      assign.mutate({ tierId: tier.id, permissionId });
    }
  };

  return (
    <SectionCard scope="admin-access" title="Qué puede hacer cada plan">
      <Text className="mb-4 text-sm text-muted-light dark:text-slate-400" nativeID="admin-access-description" testID="admin-access-description">
        Tocá una celda para dar o quitar el permiso. Los planes de corredor no admiten cambios.
      </Text>

      {loading ? (
        <View className="gap-2" nativeID="admin-access-loading" testID="admin-access-loading">
          {[0, 1, 2, 3].map((i) => (
            <SkeletonBlock key={i} height={40} nativeID={`admin-access-skeleton-${i}`} rounded="rounded-lg" testID={`admin-access-skeleton-${i}`} />
          ))}
        </View>
      ) : failed ? (
        <ErrorState idPrefix="admin-access-error" message="No pudimos cargar los planes y permisos." onRetry={retry} />
      ) : !orderedTiers.length || !permissions.length ? (
        <Text className="py-4 text-sm text-muted-light dark:text-slate-400" nativeID="admin-access-empty" testID="admin-access-empty">
          Todavía no hay planes o permisos cargados.
        </Text>
      ) : (
        <ScrollView horizontal nativeID="admin-access-scroll" showsHorizontalScrollIndicator testID="admin-access-scroll">
          <View nativeID="admin-access-table" style={{ minWidth: LABEL_COLUMN_WIDTH + orderedTiers.length * TIER_COLUMN_WIDTH }} testID="admin-access-table">
            {/* Fila 1: nombre de rol, agrupando sus tiers (flex = cantidad de tiers del rol) */}
            <View className="flex-row border-b border-line-light dark:border-slate-800" nativeID="admin-access-role-header-row" testID="admin-access-role-header-row">
              <View nativeID="admin-access-role-header-spacer" style={{ width: LABEL_COLUMN_WIDTH }} testID="admin-access-role-header-spacer" />
              {roleGroups.map((group) => (
                <View
                  key={group.role.id}
                  className="items-center border-l border-line-light bg-surface-light-2 py-1.5 dark:border-slate-800 dark:bg-slate-900/40"
                  nativeID={`admin-access-role-header-${group.role.id}`}
                  style={{ width: group.tiers.length * TIER_COLUMN_WIDTH }}
                  testID={`admin-access-role-header-${group.role.id}`}
                >
                  <Text className="text-xs font-semibold text-muted-light dark:text-slate-400" nativeID={`admin-access-role-header-${group.role.id}-label`} testID={`admin-access-role-header-${group.role.id}-label`}>
                    {roleNames([group.role.name])}
                  </Text>
                </View>
              ))}
            </View>

            {/* Fila 2: nombre de cada tier */}
            <View className="flex-row border-b border-line-light dark:border-slate-800" nativeID="admin-access-tier-header-row" testID="admin-access-tier-header-row">
              <View className="justify-end pb-2" nativeID="admin-access-permission-column-header" style={{ width: LABEL_COLUMN_WIDTH }} testID="admin-access-permission-column-header">
                <Text className="text-xs font-semibold text-muted-light dark:text-slate-400" nativeID="admin-access-permission-column-label" testID="admin-access-permission-column-label">
                  Permiso
                </Text>
              </View>
              {orderedTiers.map((tier) => (
                <View key={tier.id} className="items-center border-l border-line-light py-2 dark:border-slate-800" nativeID={`admin-access-tier-header-${tier.id}`} style={{ width: TIER_COLUMN_WIDTH }} testID={`admin-access-tier-header-${tier.id}`}>
                  <Text className="text-xs font-semibold text-on-light dark:text-slate-200" nativeID={`admin-access-tier-header-${tier.id}-label`} numberOfLines={1} testID={`admin-access-tier-header-${tier.id}-label`}>
                    {formatTierName(tier.name)}
                  </Text>
                </View>
              ))}
            </View>

            {permissions.map((permission) => (
              <View key={permission.id} className="flex-row items-center border-b border-line-light dark:border-slate-800/60" nativeID={`admin-access-row-${permission.id}`} testID={`admin-access-row-${permission.id}`}>
                <View className="justify-center py-2 pr-2" nativeID={`admin-access-row-${permission.id}-label`} style={{ width: LABEL_COLUMN_WIDTH }} testID={`admin-access-row-${permission.id}-label`}>
                  <Text className="text-sm text-on-light dark:text-white" nativeID={`admin-access-row-${permission.id}-name`} numberOfLines={2} testID={`admin-access-row-${permission.id}-name`}>
                    {permission.name}
                  </Text>
                </View>
                {orderedTiers.map((tier) => {
                  const assignedIds = permissionIdsByTier[tier.id] ?? [];
                  const assigned = assignedIds.includes(permission.id);
                  const protectedTier = isProtectedTierRole(tier.roleName);
                  const cellId = `admin-access-cell-${tier.id}-${permission.id}`;
                  return (
                    <View key={tier.id} className="items-center border-l border-line-light dark:border-slate-800/60" nativeID={`admin-access-cell-wrapper-${tier.id}-${permission.id}`} style={{ width: TIER_COLUMN_WIDTH }} testID={`admin-access-cell-wrapper-${tier.id}-${permission.id}`}>
                      <PermissionToggle
                        assigned={assigned}
                        disabled={protectedTier}
                        id={cellId}
                        loading={isPending(tier.id, permission.id)}
                        onPress={() => handleToggle(tier, permission.id, assigned)}
                      />
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
        </ScrollView>
      )}
    </SectionCard>
  );
}
