import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { useThemeColors } from '../../theme/colors.js';
import { useIsNarrowWeb } from '../../hooks/use-is-narrow-web.js';
import { useAdminUsersList, useAdminUserMutations } from '../../hooks/use-admin-users.js';
import { SectionCard } from '../forms/section-card.jsx';
import { FIELD_LABEL } from '../forms/fields.jsx';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { ConfirmDestructiveModal } from '../shared/confirm-destructive-modal.jsx';
import { USER_STATUS_OPTIONS } from '../../utils/user-account-status.js';
import { AdminUserRow, ADMIN_USERS_COLUMNS, ADMIN_USERS_COLUMNS_NARROW } from './admin-user-row.jsx';
import { AdminUserDetailModal } from './admin-user-detail-modal.jsx';
import { ChangeUserStatusModal } from './change-user-status-modal.jsx';

// Roles de negocio que puede tener un usuario -- "admin" aparece acá para
// poder FILTRAR por él (ver quién ya es admin), aunque otorgarlo/revocarlo
// es una acción de fila, no algo que se setee desde este select.
const ROLE_OPTIONS = [
  { id: 'corredor', name: 'Corredor' },
  { id: 'entrenador', name: 'Entrenador' },
  { id: 'admin', name: 'Administrador' },
];
const STATUS_FILTER_OPTIONS = [{ id: '', name: 'Todos' }, ...USER_STATUS_OPTIONS];
const ROLE_FILTER_OPTIONS = [{ id: '', name: 'Todos' }, ...ROLE_OPTIONS];

// Gestión global de usuarios (submódulo 1 del panel de administración):
// listado paginado con filtros, cambio de estado de cuenta y otorgar/revocar
// el rol admin -- las 3 acciones administrativas sobre un usuario (D3 del
// change de OpenSpec backend). El texto libre se aplica al enviar (enter/
// blur del input), estado y rol se aplican de inmediato al elegirlos --
// mismo criterio que la mayoría de los filtros por select del repo.
export function AdminUsersTab() {
  const colors = useThemeColors();
  const isWide = !useIsNarrowWeb();

  const [searchDraft, setSearchDraft] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);

  const { users, total, pageSize, loading, refreshing, error } = useAdminUsersList({ status, role, query }, page);
  const { changeStatus, grantAdmin, revokeAdmin } = useAdminUserMutations();

  const [detailUser, setDetailUser] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [adminToggleTarget, setAdminToggleTarget] = useState(null);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const columns = isWide ? ADMIN_USERS_COLUMNS : ADMIN_USERS_COLUMNS_NARROW;

  const handleSearchSubmit = () => {
    setPage(1);
    setQuery(searchDraft.trim());
  };
  const handleStatusFilterChange = (value) => {
    setPage(1);
    setStatus(value);
  };
  const handleRoleFilterChange = (value) => {
    setPage(1);
    setRole(value);
  };

  const handleConfirmStatusChange = async (newStatus) => {
    const target = statusTarget;
    try {
      await changeStatus.mutateAsync({ userId: target.userId, status: newStatus });
      Toast.show({ type: 'success', text1: 'Estado actualizado', text2: `${target.name} ${target.surname} ahora está ${newStatus}.` });
      setStatusTarget(null);
    } catch (err) {
      Toast.show({ type: 'error', text1: 'Error', text2: err.message || 'No se pudo cambiar el estado.' });
    }
  };

  const handleConfirmAdminToggle = async () => {
    const target = adminToggleTarget;
    const isAdmin = target.roles.includes('admin');
    try {
      if (isAdmin) {
        await revokeAdmin.mutateAsync(target.userId);
        Toast.show({ type: 'success', text1: 'Rol admin revocado' });
      } else {
        await grantAdmin.mutateAsync(target.userId);
        Toast.show({ type: 'success', text1: 'Rol admin otorgado' });
      }
      setAdminToggleTarget(null);
    } catch (err) {
      Toast.show({ type: 'error', text1: 'Error', text2: err.message || 'No se pudo completar la acción.' });
    }
  };

  return (
    <View nativeID="admin-users-tab" testID="admin-users-tab">
      <SectionCard icon="magnify" scope="admin-users-filters" title="Filtros">
        <View className={isWide ? 'flex-row items-start gap-3' : 'gap-3'} nativeID="admin-users-filters-row" testID="admin-users-filters-row">
          <View className="mb-3 flex-1" nativeID="admin-users-search-wrapper" testID="admin-users-search-wrapper">
            {/* Mismo label + alto + borde/fondo que ResponsiveSelectField
                `dense` (FIELD_LABEL + h-8) -- sin esto el buscador quedaba
                sin label y 11px más alto que los selects de al lado,
                desalineado contra ellos en la misma fila. */}
            <Text className={FIELD_LABEL} nativeID="admin-users-search-label" testID="admin-users-search-label">Buscar</Text>
            <View className="h-8 flex-row items-center gap-2 rounded-xl border border-line-light bg-surface-light px-3 dark:border-slate-700 dark:bg-slate-900" nativeID="admin-users-search-input-wrapper" testID="admin-users-search-input-wrapper">
              <MaterialCommunityIcons color={colors.onSurfaceVariant} name="magnify" size={16} />
              <TextInput
                className="flex-1 text-sm text-on-light outline-none dark:text-white"
                nativeID="admin-users-search-input"
                onChangeText={setSearchDraft}
                onSubmitEditing={handleSearchSubmit}
                placeholder="Nombre o email"
                placeholderTextColor={colors.onSurfaceVariant}
                returnKeyType="search"
                testID="admin-users-search-input"
                value={searchDraft}
              />
            </View>
          </View>
          <View className={isWide ? 'w-48' : 'w-full'} nativeID="admin-users-status-filter-wrapper" testID="admin-users-status-filter-wrapper">
            <ResponsiveSelectField dense hideErrorRow label="Estado" onChange={handleStatusFilterChange} options={STATUS_FILTER_OPTIONS} value={status} />
          </View>
          <View className={isWide ? 'w-48' : 'w-full'} nativeID="admin-users-role-filter-wrapper" testID="admin-users-role-filter-wrapper">
            <ResponsiveSelectField dense hideErrorRow label="Rol" onChange={handleRoleFilterChange} options={ROLE_FILTER_OPTIONS} value={role} />
          </View>
        </View>
      </SectionCard>

      <View className="mt-4" nativeID="admin-users-list-wrapper" testID="admin-users-list-wrapper">
        {loading ? (
          <View className="gap-2" nativeID="admin-users-loading" testID="admin-users-loading">
            {[0, 1, 2].map((i) => (
              <SkeletonBlock key={i} height={56} nativeID={`admin-users-skeleton-${i}`} rounded="rounded-xl" testID={`admin-users-skeleton-${i}`} />
            ))}
          </View>
        ) : error ? (
          <Text className="py-4 text-sm text-rose-600 dark:text-rose-400" nativeID="admin-users-error" testID="admin-users-error">
            No pudimos cargar la lista de usuarios.
          </Text>
        ) : !users.length ? (
          <Text className="py-4 text-sm text-muted-light dark:text-slate-400" nativeID="admin-users-empty" testID="admin-users-empty">
            No hay usuarios que coincidan con estos filtros.
          </Text>
        ) : (
          <View className="overflow-hidden rounded-2xl border border-line-light bg-surface-light-2 dark:border-slate-800 dark:bg-surface-2" nativeID="admin-users-table" testID="admin-users-table">
            <View className={`flex-row border-b border-line-light bg-surface-light-2 dark:border-slate-800 dark:bg-slate-900/40 ${isWide ? 'gap-3 px-4 py-2.5' : 'gap-2 px-3 py-2'}`} nativeID="admin-users-table-header" testID="admin-users-table-header">
              {columns.map((column) => (
                <Text
                  key={column.key}
                  className="text-[11px] font-semibold text-muted-light dark:text-slate-400"
                  nativeID={`admin-users-table-header-${column.key}`}
                  style={{ flex: column.flex }}
                  testID={`admin-users-table-header-${column.key}`}
                >
                  {column.label}
                </Text>
              ))}
            </View>
            {users.map((user) => (
              <AdminUserRow key={user.userId} isWide={isWide} onChangeStatus={setStatusTarget} onToggleAdmin={setAdminToggleTarget} onViewDetail={setDetailUser} user={user} />
            ))}
          </View>
        )}

        {totalPages > 1 && (
          <View className="mt-3 flex-row items-center justify-center gap-3" nativeID="admin-users-pagination" testID="admin-users-pagination">
            <Pressable
              className="h-9 w-9 items-center justify-center rounded-full border border-line-light hover:bg-surface-light-3 active:opacity-70 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
              disabled={page <= 1}
              nativeID="admin-users-page-prev"
              onPress={() => setPage((p) => Math.max(1, p - 1))}
              testID="admin-users-page-prev"
            >
              <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-left" size={20} />
            </Pressable>
            <View className="w-28 items-center" nativeID="admin-users-page-label-wrapper" testID="admin-users-page-label-wrapper">
              {refreshing ? (
                <ActivityIndicator color={colors.accent} size="small" />
              ) : (
                <Text className="text-sm text-muted-light dark:text-slate-300" nativeID="admin-users-page-label" testID="admin-users-page-label">
                  Página {page} de {totalPages}
                </Text>
              )}
            </View>
            <Pressable
              className="h-9 w-9 items-center justify-center rounded-full border border-line-light hover:bg-surface-light-3 active:opacity-70 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
              disabled={page >= totalPages}
              nativeID="admin-users-page-next"
              onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
              testID="admin-users-page-next"
            >
              <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-right" size={20} />
            </Pressable>
          </View>
        )}
      </View>

      <AdminUserDetailModal onClose={() => setDetailUser(null)} user={detailUser} visible={Boolean(detailUser)} />

      <ChangeUserStatusModal
        loading={changeStatus.isPending}
        onCancel={() => setStatusTarget(null)}
        onConfirm={handleConfirmStatusChange}
        user={statusTarget}
        visible={Boolean(statusTarget)}
      />

      <ConfirmDestructiveModal
        confirmLabel={adminToggleTarget?.roles.includes('admin') ? 'Revocar' : 'Otorgar'}
        description={
          adminToggleTarget
            ? adminToggleTarget.roles.includes('admin')
              ? `${adminToggleTarget.name} ${adminToggleTarget.surname} va a perder el acceso al modo administración.`
              : `${adminToggleTarget.name} ${adminToggleTarget.surname} va a poder entrar al modo administración y gestionar la plataforma.`
            : ''
        }
        idPrefix="admin-users-admin-toggle-modal"
        loading={grantAdmin.isPending || revokeAdmin.isPending}
        onCancel={() => setAdminToggleTarget(null)}
        onConfirm={handleConfirmAdminToggle}
        title={adminToggleTarget?.roles.includes('admin') ? 'Revocar rol admin' : 'Otorgar rol admin'}
        visible={Boolean(adminToggleTarget)}
      />
    </View>
  );
}
