import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { USER_STATUS_OPTIONS } from '../../utils/user-account-status.js';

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
            <MaterialCommunityIcons color="#d97706" name="account-cog-outline" size={20} />
            <Text className="text-lg font-bold text-on-light dark:text-white" nativeID="change-user-status-modal-title" testID="change-user-status-modal-title">
              Cambiar estado de cuenta
            </Text>
          </View>

          <Text className="mb-4 text-sm leading-5 text-muted-light dark:text-slate-300" nativeID="change-user-status-modal-description" numberOfLines={2} testID="change-user-status-modal-description">
            {user.name} {user.surname} ({user.email})
          </Text>

          <ResponsiveSelectField dense hideErrorRow label="Nuevo estado" onChange={setStatus} options={USER_STATUS_OPTIONS} value={status} />

          <View className="mt-2 flex-row gap-3" nativeID="change-user-status-modal-actions" testID="change-user-status-modal-actions">
            <Pressable
              className="h-11 flex-1 items-center justify-center rounded-xl border border-line-light hover:bg-surface-light-3 active:opacity-70 dark:border-slate-700 dark:hover:bg-slate-800"
              disabled={loading}
              nativeID="change-user-status-modal-cancel-button"
              onPress={onCancel}
              testID="change-user-status-modal-cancel-button"
            >
              <Text className="text-sm font-semibold text-on-light dark:text-slate-200" nativeID="change-user-status-modal-cancel-label" testID="change-user-status-modal-cancel-label">
                Cancelar
              </Text>
            </Pressable>
            <Pressable
              className={`h-11 flex-1 items-center justify-center rounded-xl ${!unchanged ? 'bg-primary hover:bg-primary-hover' : 'bg-surface-light-2 dark:bg-slate-800'} active:bg-primary-press`}
              disabled={loading || unchanged}
              nativeID="change-user-status-modal-confirm-button"
              onPress={() => onConfirm(status)}
              testID="change-user-status-modal-confirm-button"
            >
              {loading ? (
                <ActivityIndicator color="#111518" size="small" />
              ) : (
                <Text
                  className={`text-sm font-semibold ${!unchanged ? 'text-on-primary' : 'text-muted-light dark:text-slate-400'}`}
                  nativeID="change-user-status-modal-confirm-label"
                  testID="change-user-status-modal-confirm-label"
                >
                  Guardar
                </Text>
              )}
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
