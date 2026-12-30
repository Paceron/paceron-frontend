import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Button } from '../shared/button.jsx';
import { useThemeColors } from '../../theme/colors.js';

export function BulkDeleteFeedbackModal({ visible, count, onCancel, onConfirm }) {
  const colors = useThemeColors();
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    if (loading) return;
    setLoading(true);
    await onConfirm();
    // setLoading(false) after onConfirm resolves is a no-op once the parent has already hidden
    // the modal (visible=false), but is kept for symmetry/safety in case a future caller keeps
    // the modal open on partial failure.
    setLoading(false);
  };

  const handleCancel = () => {
    if (loading) return;
    onCancel();
  };

  return (
    <Modal animationType="fade" nativeID="bulk-delete-feedback-modal" onRequestClose={handleCancel} testID="bulk-delete-feedback-modal" transparent visible={visible}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-4" nativeID="bulk-delete-feedback-modal-backdrop" onPress={handleCancel} testID="bulk-delete-feedback-modal-backdrop">
        <Pressable className="w-full max-w-md rounded-2xl border border-rose-300 bg-surface-light p-6 shadow-xl dark:border-rose-900/50 dark:bg-surface" nativeID="bulk-delete-feedback-modal-card" onPress={() => {}} testID="bulk-delete-feedback-modal-card">
          <View className="mb-3 flex-row items-center gap-2" nativeID="bulk-delete-feedback-modal-header" testID="bulk-delete-feedback-modal-header">
            <MaterialCommunityIcons color={colors.error} name="alert-outline" size={20} />
            <Text className="text-lg font-bold text-rose-700 dark:text-rose-400" nativeID="bulk-delete-feedback-modal-title" testID="bulk-delete-feedback-modal-title">
              Eliminar {count} sesión{count === 1 ? '' : 'es'}
            </Text>
          </View>

          <Text className="mb-4 text-sm leading-5 text-muted-light dark:text-slate-300" nativeID="bulk-delete-feedback-modal-description" testID="bulk-delete-feedback-modal-description">
            Esta acción no se puede deshacer.
          </Text>

          <View className="flex-row gap-3" nativeID="bulk-delete-feedback-modal-actions" testID="bulk-delete-feedback-modal-actions">
            <Button className="flex-1" disabled={loading} idPrefix="bulk-delete-feedback-modal-cancel-button" label="Cancelar" onPress={handleCancel} />
            <Button
              className="flex-1"
              idPrefix="bulk-delete-feedback-modal-confirm-button"
              label="Eliminar"
              level="danger"
              loading={loading}
              onPress={handleConfirm}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
