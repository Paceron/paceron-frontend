import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { notifyWarning } from '../../utils/haptics.js';
import { Button } from '../shared/button.jsx';
import { useThemeColors } from '../../theme/colors.js';

// Mismo patrón que DeleteTeamModal — confirmación de una acción
// destructiva e irreversible, un click alcanza porque ya está detrás de
// un botón que solo ve el dueño del plan.
export function DeleteTrainingPlanModal({ visible, planName, onCancel, onConfirm }) {
  const colors = useThemeColors();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible) notifyWarning();
  }, [visible]);

  const handleConfirm = async () => {
    if (loading) return;
    setLoading(true);
    await onConfirm();
    setLoading(false);
  };

  const handleCancel = () => {
    if (loading) return;
    onCancel();
  };

  return (
    <Modal animationType="fade" nativeID="delete-training-plan-modal" onRequestClose={handleCancel} testID="delete-training-plan-modal" transparent visible={visible}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-4" nativeID="delete-training-plan-modal-backdrop" onPress={handleCancel} testID="delete-training-plan-modal-backdrop">
        <Pressable className="w-full max-w-md rounded-2xl border border-rose-300 bg-surface-light p-6 shadow-xl dark:border-rose-900/50 dark:bg-surface" nativeID="delete-training-plan-modal-card" onPress={() => {}} testID="delete-training-plan-modal-card">
          <View className="mb-3 flex-row items-center gap-2" nativeID="delete-training-plan-modal-header" testID="delete-training-plan-modal-header">
            <MaterialCommunityIcons color={colors.error} name="alert-outline" size={20} />
            <Text className="text-lg font-bold text-rose-700 dark:text-rose-400" nativeID="delete-training-plan-modal-title" testID="delete-training-plan-modal-title">Eliminar plan</Text>
          </View>

          <Text className="mb-5 text-sm leading-5 text-muted-light dark:text-slate-300" nativeID="delete-training-plan-modal-description" testID="delete-training-plan-modal-description">
            Vas a eliminar &quot;{planName}&quot; de forma permanente, y se va a desasignar de cualquier grupo o corredor que lo tenga hoy. Esta acción no se puede deshacer.
          </Text>

          <View className="flex-row gap-3" nativeID="delete-training-plan-modal-actions" testID="delete-training-plan-modal-actions">
            <Button className="flex-1" disabled={loading} idPrefix="delete-training-plan-modal-cancel-button" label="Cancelar" onPress={handleCancel} />
            <Button
              className="flex-1"
              idPrefix="delete-training-plan-modal-confirm-button"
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
