import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { USER_STATUS_OPTIONS } from '../../utils/user-account-status.js';
import { Button } from '../shared/button.jsx';

// A diferencia de ConfirmDestructiveModal (título/descripción/confirmar fijo),
// acá hace falta elegir el estado nuevo antes de confirmar -- select propio,
// mismo shell visual. El select arranca siempre en el estado ACTUAL del
// usuario (se resetea cada vez que se abre para otro usuario, ver effect).
export function ChangeUserStatusModal({ visible, user, loading, onCancel, onConfirm }) {
  const [status, setStatus] = useState(user?.status ?? 'active');

  useEffect(() => {
    if (visible) setStatus(user?.status ?? 'active');
  }, [visible, user?.status]);

  if (!user) return null;

  const unchanged = status === user.status;

  return (
    <Modal animationType="fade" nativeID="change-user-status-modal" onRequestClose={onCancel} testID="change-user-status-modal" transparent visible={visible}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-4" nativeID="change-user-status-modal-backdrop" onPress={onCancel} testID="change-user-status-modal-backdrop">
        <Pressable className="w-full max-w-sm rounded-2xl border border-line-light bg-surface-light p-6 shadow-xl dark:border-slate-800 dark:bg-surface" nativeID="change-user-status-modal-card" onPress={() => {}} testID="change-user-status-modal-card">
          <View className="mb-3 flex-row items-center gap-2" nativeID="change-user-status-modal-header" testID="change-user-status-modal-header">
            <Text className="text-lg font-bold text-on-light dark:text-white" nativeID="change-user-status-modal-title" testID="change-user-status-modal-title">
              Cambiar estado de cuenta
            </Text>
          </View>

          <Text className="mb-4 text-sm leading-5 text-muted-light dark:text-slate-300" nativeID="change-user-status-modal-description" numberOfLines={2} testID="change-user-status-modal-description">
            {user.name} {user.surname} ({user.email})
          </Text>

          <ResponsiveSelectField hideErrorRow label="Nuevo estado" onChange={setStatus} options={USER_STATUS_OPTIONS} value={status} />

          <View className="mt-2 flex-row gap-3" nativeID="change-user-status-modal-actions" testID="change-user-status-modal-actions">
            <Button className="flex-1" disabled={loading} idPrefix="change-user-status-modal-cancel-button" label="Cancelar" onPress={onCancel} />
            <Button className="flex-1" disabled={unchanged} idPrefix="change-user-status-modal-confirm-button" label="Guardar" level="primary" loading={loading} onPress={() => onConfirm(status)} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
