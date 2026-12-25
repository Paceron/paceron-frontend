import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { useThemeColors } from '../../theme/colors.js';
import { useAdminRoles, useAdminTiers, useAdminAccessMutations } from '../../hooks/use-admin-access.js';
import { SectionCard } from '../forms/section-card.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { formatMonthlyFee } from '../../utils/currency.js';
import { isProtectedTierRole } from '../../utils/protected-tier.js';
import { EditTierModal } from './edit-tier-modal.jsx';

function TierPlanCard({ tier, onEdit }) {
  const colors = useThemeColors();
  const protectedTier = isProtectedTierRole(tier.roleName);
  const priceLabel = formatMonthlyFee(tier.tierAmount);
  const id = `admin-plans-tier-card-${tier.id}`;

  return (
    <View className="flex-row items-center justify-between gap-3 border-b border-slate-200/60 py-3 last:border-b-0 dark:border-slate-800/60" nativeID={id} testID={id}>
      <View className="flex-1" nativeID={`${id}-info`} testID={`${id}-info`}>
        <Text className="text-sm font-semibold text-slate-900 dark:text-white" nativeID={`${id}-name`} numberOfLines={1} testID={`${id}-name`}>
          {tier.name}
        </Text>
        <Text className="text-xs text-slate-500 dark:text-slate-400" nativeID={`${id}-meta`} numberOfLines={1} testID={`${id}-meta`}>
          {priceLabel} · jerarquía {tier.hierarchy}
        </Text>
      </View>
      <Pressable
        accessibilityHint={protectedTier ? 'El rol corredor no admite edición de precio' : 'Editar este plan'}
        className="h-9 flex-row items-center gap-1.5 rounded-full border border-slate-200 px-3 hover:bg-slate-100 active:opacity-70 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
        disabled={protectedTier}
        nativeID={`${id}-edit-button`}
        onPress={onEdit}
        testID={`${id}-edit-button`}
      >
        <MaterialCommunityIcons color={colors.onSurfaceVariant} name="pencil-outline" size={16} />
        <Text className="text-xs font-semibold text-slate-700 dark:text-slate-200" nativeID={`${id}-edit-label`} testID={`${id}-edit-label`}>
          Editar
        </Text>
      </Pressable>
    </View>
  );
}

// Precios y alcances de planes (submódulo 3, comparte entidad `tiers` con
// Accesos y permisos pero es un tab aparte, a pedido explícito de la
// spec). Edita Name/Description/PaymentRequired/TierAmount de un tier
// EXISTENTE -- crear tiers nuevos desde cero queda fuera de alcance, mismo
// criterio que Accesos y permisos.
export function PlansPricingTab() {
  const { roles } = useAdminRoles();
  const { tiers, loading } = useAdminTiers();
  const { update } = useAdminAccessMutations();
  const [editingTier, setEditingTier] = useState(null);

  const roleGroups = roles
    .map((role) => ({ role, tiers: tiers.filter((t) => t.roleId === role.id).sort((a, b) => a.hierarchy - b.hierarchy) }))
    .filter((group) => group.tiers.length > 0);

  const handleSave = async (payload) => {
    try {
      await update.mutateAsync({ tierId: editingTier.id, payload });
      Toast.show({ type: 'success', text1: 'Plan actualizado', text2: `${payload.name} se guardó correctamente.` });
      setEditingTier(null);
    } catch (err) {
      Toast.show({ type: 'error', text1: 'Error', text2: err.message || 'No se pudo guardar el plan.' });
    }
  };

  return (
    <SectionCard icon="tag-outline" scope="admin-plans" title="Precios y alcances de planes">
      <Text className="mb-4 text-sm text-slate-500 dark:text-slate-400" nativeID="admin-plans-description" testID="admin-plans-description">
        Nombre, descripción y precio de cada plan. El rol corredor no admite edición de precio.
      </Text>

      {loading ? (
        <View className="gap-2" nativeID="admin-plans-loading" testID="admin-plans-loading">
          {[0, 1, 2].map((i) => (
            <SkeletonBlock key={i} height={48} nativeID={`admin-plans-skeleton-${i}`} rounded="rounded-lg" testID={`admin-plans-skeleton-${i}`} />
          ))}
        </View>
      ) : !roleGroups.length ? (
        <Text className="py-4 text-sm text-slate-500 dark:text-slate-400" nativeID="admin-plans-empty" testID="admin-plans-empty">
          No hay planes cargados todavía.
        </Text>
      ) : (
        roleGroups.map((group) => (
          <View key={group.role.id} className="mb-4" nativeID={`admin-plans-role-group-${group.role.id}`} testID={`admin-plans-role-group-${group.role.id}`}>
            <Text className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400" nativeID={`admin-plans-role-group-${group.role.id}-label`} testID={`admin-plans-role-group-${group.role.id}-label`}>
              {group.role.name}
            </Text>
            {group.tiers.map((tier) => (
              <TierPlanCard key={tier.id} onEdit={() => setEditingTier(tier)} tier={tier} />
            ))}
          </View>
        ))
      )}

      <EditTierModal loading={update.isPending} onCancel={() => setEditingTier(null)} onSave={handleSave} tier={editingTier} visible={Boolean(editingTier)} />
    </SectionCard>
  );
}
