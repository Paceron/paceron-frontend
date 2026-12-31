import { Modal, Pressable, Text, View } from 'react-native';
import { formatDMY } from '../../utils/datetime-parts.js';
import { roleNames, userStatusMeta } from '../../utils/user-account-status.js';
import { Button } from '../shared/button.jsx';

// Detalle "ligero" (v1): solo los campos que ya trae GET /admin/users --
// nombre, email, estado, roles, fecha de alta. La spec original también
// pide equipos + historial de pagos resumido ahí, pero eso implica
// endpoints/agregación nuevos que no existen todavía -- queda para un
// próximo incremento (ver docs/superpowers/plans/2026-12-19-system-admin-module.md).
function DetailRow({ label, value, id }) {
  return (
    <View className="mb-3" nativeID={id} testID={id}>
      <Text className="text-xs font-semibold text-muted-light dark:text-slate-500" nativeID={`${id}-label`} testID={`${id}-label`}>
        {label}
      </Text>
      <Text className="mt-0.5 text-sm text-on-light dark:text-white" nativeID={`${id}-value`} testID={`${id}-value`}>
        {value}
      </Text>
    </View>
  );
}

export function AdminUserDetailModal({ visible, user, onClose, onChangeStatus, onToggleAdmin }) {
  if (!user) return null;
  const statusLabel = userStatusMeta(user.status).label;

  return (
    <Modal animationType="fade" nativeID="admin-user-detail-modal" onRequestClose={onClose} testID="admin-user-detail-modal" transparent visible={visible}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-4" nativeID="admin-user-detail-modal-backdrop" onPress={onClose} testID="admin-user-detail-modal-backdrop">
        <Pressable className="w-full max-w-sm rounded-2xl border border-line-light bg-surface-light p-6 shadow-xl dark:border-slate-800 dark:bg-surface" nativeID="admin-user-detail-modal-card" onPress={() => {}} testID="admin-user-detail-modal-card">
          <View className="mb-4 flex-row items-center gap-2" nativeID="admin-user-detail-modal-header" testID="admin-user-detail-modal-header">
            <Text className="flex-1 text-lg font-bold text-on-light dark:text-white" nativeID="admin-user-detail-modal-title" numberOfLines={1} testID="admin-user-detail-modal-title">
              {user.name} {user.surname}
            </Text>
          </View>

          <DetailRow id="admin-user-detail-modal-email" label="Email" value={user.email} />
          <DetailRow id="admin-user-detail-modal-status" label="Estado" value={statusLabel} />
          <DetailRow id="admin-user-detail-modal-roles" label="Roles" value={roleNames(user.roles)} />
          <DetailRow id="admin-user-detail-modal-created-at" label="Fecha de alta" value={user.createdAt ? formatDMY(new Date(user.createdAt)) : 'Sin fecha'} />

          <View className="mt-2 gap-2.5" nativeID="admin-user-detail-modal-actions" testID="admin-user-detail-modal-actions">
            <Button idPrefix="admin-user-detail-modal-status-button" label="Cambiar estado de la cuenta" level="tonal" onPress={onChangeStatus} />
            <Button idPrefix="admin-user-detail-modal-admin-button" label={user.roles.includes('admin') ? 'Quitar rol de administrador' : 'Dar rol de administrador'} level={user.roles.includes('admin') ? 'dangerQuiet' : 'quiet'} onPress={onToggleAdmin} />
            <Button idPrefix="admin-user-detail-modal-close-button" label="Cerrar" onPress={onClose} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
