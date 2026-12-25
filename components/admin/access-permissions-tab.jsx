import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useAdminRoles, useAdminTiers, useAdminPermissionsCatalog, useTierPermissionsMatrix, useAdminAccessMutations } from '../../hooks/use-admin-access.js';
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
      accessibilityHint={disabled ? 'El rol corredor no admite permisos por tier' : (assigned ? 'Quitar este permiso del tier' : 'Asignar este permiso al tier')}
      className="h-8 w-8 items-center justify-center rounded-lg hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
      disabled={disabled || loading}
      nativeID={id}
      onPress={onPress}
      testID={id}
    >
      {loading ? (
        <ActivityIndicator color={colors.primary} size="small" />
      ) : (
        <MaterialCommunityIcons
          color={assigned ? '#16a34a' : colors.onSurfaceVariant}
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
  const { roles } = useAdminRoles();
  const { tiers, loading: loadingTiers } = useAdminTiers();
  const { permissions, loading: loadingPermissions } = useAdminPermissionsCatalog();
  const tierIds = tiers.map((t) => t.id);
  const { permissionIdsByTier, loading: loadingMatrix } = useTierPermissionsMatrix(tierIds);
  const { assign, unassign } = useAdminAccessMutations();

  const loading = loadingTiers || loadingPermissions || loadingMatrix;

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
    <SectionCard icon="shield-key-outline" scope="admin-access" title="Accesos y permisos por rol/plan">
      <Text className="mb-4 text-sm text-slate-500 dark:text-slate-400" nativeID="admin-access-description" testID="admin-access-description">
        Qué puede hacer cada plan. El rol corredor no admite permisos por tier — sus columnas aparecen bloqueadas.
      </Text>

      {loading ? (
        <View className="gap-2" nativeID="admin-access-loading" testID="admin-access-loading">
          {[0, 1, 2, 3].map((i) => (
            <SkeletonBlock key={i} height={40} nativeID={`admin-access-skeleton-${i}`} rounded="rounded-lg" testID={`admin-access-skeleton-${i}`} />
          ))}
        </View>
      ) : !orderedTiers.length || !permissions.length ? (
        <Text className="py-4 text-sm text-slate-500 dark:text-slate-400" nativeID="admin-access-empty" testID="admin-access-empty">
          No hay tiers o permisos cargados todavía.
        </Text>
      ) : (
        <ScrollView horizontal nativeID="admin-access-scroll" showsHorizontalScrollIndicator testID="admin-access-scroll">
          <View nativeID="admin-access-table" style={{ minWidth: LABEL_COLUMN_WIDTH + orderedTiers.length * TIER_COLUMN_WIDTH }} testID="admin-access-table">
            {/* Fila 1: nombre de rol, agrupando sus tiers (flex = cantidad de tiers del rol) */}
            <View className="flex-row border-b border-slate-200 dark:border-slate-800" nativeID="admin-access-role-header-row" testID="admin-access-role-header-row">
              <View nativeID="admin-access-role-header-spacer" style={{ width: LABEL_COLUMN_WIDTH }} testID="admin-access-role-header-spacer" />
              {roleGroups.map((group) => (
                <View
                  key={group.role.id}
                  className="items-center border-l border-slate-200 bg-slate-50 py-1.5 dark:border-slate-800 dark:bg-slate-900/40"
                  nativeID={`admin-access-role-header-${group.role.id}`}
                  style={{ width: group.tiers.length * TIER_COLUMN_WIDTH }}
                  testID={`admin-access-role-header-${group.role.id}`}
                >
                  <Text className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400" nativeID={`admin-access-role-header-${group.role.id}-label`} testID={`admin-access-role-header-${group.role.id}-label`}>
                    {group.role.name}
                  </Text>
                </View>
              ))}
            </View>

            {/* Fila 2: nombre de cada tier */}
            <View className="flex-row border-b border-slate-200 dark:border-slate-800" nativeID="admin-access-tier-header-row" testID="admin-access-tier-header-row">
              <View className="justify-end pb-2" nativeID="admin-access-permission-column-header" style={{ width: LABEL_COLUMN_WIDTH }} testID="admin-access-permission-column-header">
                <Text className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400" nativeID="admin-access-permission-column-label" testID="admin-access-permission-column-label">
                  Permiso
                </Text>
              </View>
              {orderedTiers.map((tier) => (
                <View key={tier.id} className="items-center border-l border-slate-200 py-2 dark:border-slate-800" nativeID={`admin-access-tier-header-${tier.id}`} style={{ width: TIER_COLUMN_WIDTH }} testID={`admin-access-tier-header-${tier.id}`}>
                  <Text className="text-xs font-semibold text-slate-700 dark:text-slate-200" nativeID={`admin-access-tier-header-${tier.id}-label`} numberOfLines={1} testID={`admin-access-tier-header-${tier.id}-label`}>
                    {tier.name}
                  </Text>
                </View>
              ))}
            </View>

            {permissions.map((permission) => (
              <View key={permission.id} className="flex-row items-center border-b border-slate-200/60 dark:border-slate-800/60" nativeID={`admin-access-row-${permission.id}`} testID={`admin-access-row-${permission.id}`}>
                <View className="justify-center py-2 pr-2" nativeID={`admin-access-row-${permission.id}-label`} style={{ width: LABEL_COLUMN_WIDTH }} testID={`admin-access-row-${permission.id}-label`}>
                  <Text className="text-sm text-slate-900 dark:text-white" nativeID={`admin-access-row-${permission.id}-name`} numberOfLines={2} testID={`admin-access-row-${permission.id}-name`}>
                    {permission.name}
                  </Text>
                </View>
                {orderedTiers.map((tier) => {
                  const assignedIds = permissionIdsByTier[tier.id] ?? [];
                  const assigned = assignedIds.includes(permission.id);
                  const protectedTier = isProtectedTierRole(tier.roleName);
                  const cellId = `admin-access-cell-${tier.id}-${permission.id}`;
                  return (
                    <View key={tier.id} className="items-center border-l border-slate-200/60 dark:border-slate-800/60" nativeID={`admin-access-cell-wrapper-${tier.id}-${permission.id}`} style={{ width: TIER_COLUMN_WIDTH }} testID={`admin-access-cell-wrapper-${tier.id}-${permission.id}`}>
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
