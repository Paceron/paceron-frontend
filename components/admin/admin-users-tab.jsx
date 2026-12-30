import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { useThemeColors } from '../../theme/colors.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useAdminUsersList, useAdminUserMutations } from '../../hooks/use-admin-users.js';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { ConfirmDestructiveModal } from '../shared/confirm-destructive-modal.jsx';
import { ConfirmModal } from '../shared/confirm-modal.jsx';
import { USER_STATUS_OPTIONS, userStatusMeta } from '../../utils/user-account-status.js';
import { AdminUserRow, AdminUsersHeader } from './admin-user-row.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { Pager } from '../shared/pager.jsx';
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

// Gestión global de usuarios (submódulo 1 del panel de administración):
// listado paginado con filtros, cambio de estado de cuenta y otorgar/revocar
// el rol admin -- las 3 acciones administrativas sobre un usuario (D3 del
// change de OpenSpec backend). El texto libre se aplica al enviar (enter/
// blur del input), estado y rol se aplican de inmediato al elegirlos --
// mismo criterio que la mayoría de los filtros por select del repo.
export function AdminUsersTab() {
  const colors = useThemeColors();
  const wide = useContentIsWide();
  const userId = useAuthStore((state) => state.userId);

  const [searchDraft, setSearchDraft] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);

  const { users, total, pageSize, loading, refreshing, error, refetch } = useAdminUsersList({ status, role, query }, page);
  const { changeStatus, grantAdmin, revokeAdmin } = useAdminUserMutations();

  const [detailUser, setDetailUser] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [adminToggleTarget, setAdminToggleTarget] = useState(null);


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
      Toast.show({ type: 'success', text1: 'Estado actualizado', text2: `${target.name} ${target.surname} quedó con la cuenta ${userStatusMeta(newStatus).label.toLowerCase()}.` });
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
        Toast.show({ type: 'success', text1: 'Rol de administrador quitado' });
      } else {
        await grantAdmin.mutateAsync(target.userId);
        Toast.show({ type: 'success', text1: 'Rol de administrador asignado' });
      }
      setAdminToggleTarget(null);
    } catch (err) {
      Toast.show({ type: 'error', text1: 'Error', text2: err.message || 'No se pudo completar la acción.' });
    }
  };

  return (
    <View nativeID="admin-users-tab" testID="admin-users-tab">
      <View className={`mb-4 gap-2.5 ${wide ? 'flex-row items-center' : ''}`} nativeID="admin-users-filters" testID="admin-users-filters">
        <View className={`h-12 flex-row items-center gap-2 rounded-xl border border-line-strong-light bg-surface-light px-3 dark:border-slate-700 dark:bg-slate-900 ${wide ? 'min-w-0 flex-1' : ''}`} nativeID="admin-users-search" testID="admin-users-search">
          <MaterialCommunityIcons color={colors.onSurfaceVariant} name="magnify" size={18} />
          <TextInput
            accessibilityLabel="Buscar por nombre o email"
            className="min-w-0 flex-1 text-sm text-on-light outline-none dark:text-white"
            nativeID="admin-users-search-input"
            onBlur={handleSearchSubmit}
            onChangeText={setSearchDraft}
            onSubmitEditing={handleSearchSubmit}
            placeholder="Buscar por nombre o email"
            placeholderTextColor={colors.onSurfaceVariant}
            returnKeyType="search"
            testID="admin-users-search-input"
            value={searchDraft}
          />
        </View>
        <View className="flex-row gap-2.5" nativeID="admin-users-selects" testID="admin-users-selects">
          <View className={wide ? 'w-44' : 'min-w-0 flex-1'} nativeID="admin-users-status-filter" testID="admin-users-status-filter">
            <ResponsiveSelectField className="mb-0" hideErrorRow hideLabel label="Estado" onChange={handleStatusFilterChange} options={USER_STATUS_OPTIONS} placeholder="Todos los estados" value={status} />
          </View>
          <View className={wide ? 'w-44' : 'min-w-0 flex-1'} nativeID="admin-users-role-filter" testID="admin-users-role-filter">
            <ResponsiveSelectField className="mb-0" hideErrorRow hideLabel label="Rol" onChange={handleRoleFilterChange} options={ROLE_OPTIONS} placeholder="Todos los roles" value={role} />
          </View>
        </View>
      </View>

      {loading ? <SkeletonBlock height={320} nativeID="admin-users-loading" rounded="rounded-2xl" testID="admin-users-loading" width="100%" />
        : error ? <ErrorState idPrefix="admin-users-error" message="No pudimos cargar la lista de usuarios." onRetry={refetch} />
          : !users.length ? <Text className="py-4 text-sm text-muted-light dark:text-slate-400" nativeID="admin-users-empty" testID="admin-users-empty">No hay usuarios que coincidan con estos filtros.</Text> : (
            <View className="overflow-hidden rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface" nativeID="admin-users-table" testID="admin-users-table">
              {wide ? <AdminUsersHeader /> : null}
              {users.map((user, index) => <AdminUserRow first={index === 0} isMe={String(user.userId) === String(userId)} key={user.userId} onPress={() => setDetailUser(user)} user={user} />)}
            </View>
          )}
      <Pager idPrefix="admin-users-pagination" loading={refreshing && !loading} onChange={setPage} page={page} pageSize={pageSize} total={total} />

      <AdminUserDetailModal
        onChangeStatus={() => { setStatusTarget(detailUser); setDetailUser(null); }}
        onClose={() => setDetailUser(null)}
        onToggleAdmin={() => { setAdminToggleTarget(detailUser); setDetailUser(null); }}
        user={detailUser} visible={Boolean(detailUser)} />

      <ChangeUserStatusModal
        loading={changeStatus.isPending}
        onCancel={() => setStatusTarget(null)}
        onConfirm={handleConfirmStatusChange}
        user={statusTarget}
        visible={Boolean(statusTarget)}
      />

      {/* Otorgar no borra nada: solo quitar va en rojo. */}
      {adminToggleTarget?.roles.includes('admin') ? (
        <ConfirmDestructiveModal
          confirmLabel="Quitar rol"
          description={`${adminToggleTarget.name} ${adminToggleTarget.surname} va a perder el acceso al modo administración.`}
          idPrefix="admin-users-admin-toggle-modal"
          loading={revokeAdmin.isPending}
          onCancel={() => setAdminToggleTarget(null)}
          onConfirm={handleConfirmAdminToggle}
          title="¿Quitar el rol de administrador?"
          visible
        />
      ) : (
        <ConfirmModal
          confirmLabel="Dar rol"
          description={adminToggleTarget ? `${adminToggleTarget.name} ${adminToggleTarget.surname} va a poder entrar al modo administración y gestionar la plataforma.` : ''}
          idPrefix="admin-users-admin-toggle-modal"
          loading={grantAdmin.isPending}
          onCancel={() => setAdminToggleTarget(null)}
          onConfirm={handleConfirmAdminToggle}
          title="¿Dar el rol de administrador?"
          visible={Boolean(adminToggleTarget)}
        />
      )}
    </View>
  );
}
