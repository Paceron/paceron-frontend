import { Modal, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { formatDMY } from '../../utils/datetime-parts.js';
import { userStatusMeta } from '../../utils/user-account-status.js';

// Detalle "ligero" (v1): solo los campos que ya trae GET /admin/users --
// nombre, email, estado, roles, fecha de alta. La spec original también
// pide equipos + historial de pagos resumido ahí, pero eso implica
// endpoints/agregación nuevos que no existen todavía -- queda para un
// próximo incremento (ver docs/superpowers/plans/2026-12-19-system-admin-module.md).
function DetailRow({ label, value, id }) {
  return (
    <View className="mb-3" nativeID={id} testID={id}>
      <Text className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500" nativeID={`${id}-label`} testID={`${id}-label`}>
        {label}
      </Text>
      <Text className="mt-0.5 text-sm text-slate-900 dark:text-white" nativeID={`${id}-value`} testID={`${id}-value`}>
        {value}
      </Text>
    </View>
  );
}

export function AdminUserDetailModal({ visible, user, onClose }) {
  if (!user) return null;
  const statusLabel = userStatusMeta(user.status).label;

  return (
    <Modal animationType="fade" nativeID="admin-user-detail-modal" onRequestClose={onClose} testID="admin-user-detail-modal" transparent visible={visible}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-4" nativeID="admin-user-detail-modal-backdrop" onPress={onClose} testID="admin-user-detail-modal-backdrop">
        <Pressable className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-surface" nativeID="admin-user-detail-modal-card" onPress={() => {}} testID="admin-user-detail-modal-card">
          <View className="mb-4 flex-row items-center gap-2" nativeID="admin-user-detail-modal-header" testID="admin-user-detail-modal-header">
            <MaterialCommunityIcons color="#4f46e5" name="account-details-outline" size={20} />
            <Text className="flex-1 text-lg font-bold text-slate-900 dark:text-white" nativeID="admin-user-detail-modal-title" numberOfLines={1} testID="admin-user-detail-modal-title">
              {user.name} {user.surname}
            </Text>
          </View>

          <DetailRow id="admin-user-detail-modal-email" label="Email" value={user.email} />
          <DetailRow id="admin-user-detail-modal-status" label="Estado" value={statusLabel} />
          <DetailRow id="admin-user-detail-modal-roles" label="Roles" value={user.roles.length ? user.roles.join(', ') : 'Sin rol'} />
          <DetailRow id="admin-user-detail-modal-created-at" label="Fecha de alta" value={user.createdAt ? formatDMY(new Date(user.createdAt)) : '—'} />

          <Pressable
            className="mt-1 h-11 items-center justify-center rounded-full border border-slate-200 hover:bg-slate-100 active:opacity-70 dark:border-slate-700 dark:hover:bg-slate-800"
            nativeID="admin-user-detail-modal-close-button"
            onPress={onClose}
            testID="admin-user-detail-modal-close-button"
          >
            <Text className="text-sm font-semibold text-slate-700 dark:text-slate-200" nativeID="admin-user-detail-modal-close-label" testID="admin-user-detail-modal-close-label">
              Cerrar
            </Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
