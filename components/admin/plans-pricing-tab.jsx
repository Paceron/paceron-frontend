import { useState } from 'react';
import { Text, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { useQueryClient } from '@tanstack/react-query';
import { ErrorState } from '../shared/error-state.jsx';
import { useAdminRoles, useAdminTiers, useAdminAccessMutations } from '../../hooks/use-admin-access.js';
import { formatTierName } from '../../utils/tier-name.js';
import { roleNames } from '../../utils/user-account-status.js';
import { Button } from '../shared/button.jsx';
import { ListRow } from '../shared/list-row.jsx';
import { SectionCard } from '../forms/section-card.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { formatMonthlyFee } from '../../utils/currency.js';
import { isProtectedTierRole } from '../../utils/protected-tier.js';
import { EditTierModal } from './edit-tier-modal.jsx';

// Precios y alcances de planes (submódulo 3, comparte entidad `tiers` con
// Accesos y permisos pero es un tab aparte, a pedido explícito de la
// spec). Edita Name/Description/PaymentRequired/TierAmount de un tier
// EXISTENTE -- crear tiers nuevos desde cero queda fuera de alcance, mismo
// criterio que Accesos y permisos.
export function PlansPricingTab() {
  const queryClient = useQueryClient();
  const { roles, error: rolesError } = useAdminRoles();
  const { tiers, loading, error: tiersError, refetch: refetchTiers } = useAdminTiers();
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
    <View nativeID="admin-plans" testID="admin-plans">
      {loading ? <SkeletonBlock height={240} nativeID="admin-plans-loading" rounded="rounded-2xl" testID="admin-plans-loading" width="100%" />
        : rolesError || tiersError ? <ErrorState idPrefix="admin-plans-error" message="No pudimos cargar los planes." onRetry={() => { queryClient.invalidateQueries({ queryKey: ['admin-roles'] }); refetchTiers(); }} />
        : !roleGroups.length ? <Text className="py-2 text-sm text-muted-light dark:text-slate-400" nativeID="admin-plans-empty" testID="admin-plans-empty">Todavía no hay planes cargados.</Text>
          : roleGroups.map(({ role, tiers: roleTiers }) => {
            const locked = isProtectedTierRole(role.name);
            return (
              <SectionCard key={role.id} scope={`admin-plans-role-${role.id}`} title={`Planes de ${roleNames([role.name]).toLowerCase()}`}>
                {locked ? <Text className="-mt-2 mb-1 text-[13px] text-muted-light dark:text-slate-400" nativeID={`admin-plans-role-${role.id}-note`} testID={`admin-plans-role-${role.id}-note`}>Este rol no admite cambios de precio.</Text> : null}
                {roleTiers.map((tier, index) => {
                  const id = `admin-plans-tier-${tier.id}`;
                  return (
                    <ListRow
                      actions={locked ? null : <Button accessibilityLabel={`Editar ${formatTierName(tier.name)}`} icon="pencil-outline" idPrefix={`${id}-edit-button`} label="Editar" onPress={() => setEditingTier(tier)} size="sm" />}
                      detail={tier.description || null}
                      extra={<Text className="mt-1 text-sm font-semibold text-on-light dark:text-slate-100" nativeID={`${id}-price`} testID={`${id}-price`}>{formatMonthlyFee(tier.tierAmount)}{tier.tierAmount > 0 ? ' por mes' : ''}</Text>}
                      first={index === 0}
                      idPrefix={id}
                      key={tier.id}
                      title={formatTierName(tier.name)}
                    />
                  );
                })}
              </SectionCard>
            );
          })}
      <EditTierModal loading={update.isPending} onCancel={() => setEditingTier(null)} onSave={handleSave} tier={editingTier} visible={Boolean(editingTier)} />
    </View>
  );
}
