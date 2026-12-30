import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { notifyWarning } from '../../utils/haptics.js';
import { Button } from '../shared/button.jsx';
import { useThemeColors } from '../../theme/colors.js';

// Confirmación liviana (a diferencia de DeactivateAccountModal, que exige
// tipear el email porque borra la cuenta entera) — esto es reversible y no
// pierde datos personales, un click alcanza.
export function DeactivateTrainerModal({ visible, onCancel, onConfirm }) {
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
    <Modal nativeID="deactivate-trainer-modal" testID="deactivate-trainer-modal" animationType="fade" onRequestClose={handleCancel} transparent visible={visible}>
      <Pressable nativeID="deactivate-trainer-modal-backdrop" onPress={handleCancel} testID="deactivate-trainer-modal-backdrop" className="flex-1 items-center justify-center bg-black/50 px-4">
        <Pressable nativeID="deactivate-trainer-modal-card" onPress={() => {}} testID="deactivate-trainer-modal-card" className="w-full max-w-md rounded-2xl border border-rose-300 bg-surface-light p-6 shadow-xl dark:border-rose-900/50 dark:bg-surface">
          <View nativeID="deactivate-trainer-modal-header" testID="deactivate-trainer-modal-header" className="mb-3 flex-row items-center gap-2">
            <MaterialCommunityIcons color={colors.error} name="alert-outline" size={20} />
            <Text nativeID="deactivate-trainer-modal-title" testID="deactivate-trainer-modal-title" className="text-lg font-bold text-rose-700 dark:text-rose-400">Dar de baja perfil de entrenador</Text>
          </View>

          <Text nativeID="deactivate-trainer-modal-description" testID="deactivate-trainer-modal-description" className="mb-5 text-sm leading-5 text-muted-light dark:text-slate-300">
            Vas a dejar de tener acceso a las funciones de entrenador y volvés a ver solo tu perfil de corredor. Podés volver a activarlo cuando quieras.
          </Text>

          <View nativeID="deactivate-trainer-modal-actions" testID="deactivate-trainer-modal-actions" className="flex-row gap-3">
            <Button className="flex-1" disabled={loading} idPrefix="deactivate-trainer-modal-cancel-button" label="Cancelar" onPress={handleCancel} />
            <Button
              className="flex-1"
              idPrefix="deactivate-trainer-modal-confirm-button"
              label="Dar de baja"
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
