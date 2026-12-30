import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { notifyWarning } from '../../utils/haptics.js';
import { Button } from '../shared/button.jsx';
import { useThemeColors } from '../../theme/colors.js';

// Mismo patrón que DeleteTeamModal — confirmación de una acción
// destructiva (saca al corredor del equipo entero, DELETE
// /teams/{id}/users/{user_id}, no solo del grupo actual).
export function ExpelRunnerModal({ visible, runnerName, onCancel, onConfirm }) {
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
    <Modal nativeID="expel-runner-modal" testID="expel-runner-modal" animationType="fade" onRequestClose={handleCancel} transparent visible={visible}>
      <Pressable nativeID="expel-runner-modal-backdrop" onPress={handleCancel} testID="expel-runner-modal-backdrop" className="flex-1 items-center justify-center bg-black/50 px-4">
        <Pressable nativeID="expel-runner-modal-card" onPress={() => {}} testID="expel-runner-modal-card" className="w-full max-w-md rounded-2xl border border-rose-300 bg-surface-light p-6 shadow-xl dark:border-rose-900/50 dark:bg-surface">
          <View nativeID="expel-runner-modal-header" testID="expel-runner-modal-header" className="mb-3 flex-row items-center gap-2">
            <MaterialCommunityIcons color={colors.error} name="alert-outline" size={20} />
            <Text nativeID="expel-runner-modal-title" testID="expel-runner-modal-title" className="text-lg font-bold text-rose-700 dark:text-rose-400">Sacar del equipo</Text>
          </View>

          <Text nativeID="expel-runner-modal-description" testID="expel-runner-modal-description" className="mb-5 text-sm leading-5 text-muted-light dark:text-slate-300">
            {runnerName} va a dejar de ser parte del equipo por completo, no solo del grupo actual.
          </Text>

          <View nativeID="expel-runner-modal-actions" testID="expel-runner-modal-actions" className="flex-row gap-3">
            <Button className="flex-1" disabled={loading} idPrefix="expel-runner-modal-cancel-button" label="Cancelar" onPress={handleCancel} />
            <Button className="flex-1" idPrefix="expel-runner-modal-confirm-button" label="Sacar" level="danger" loading={loading} onPress={handleConfirm} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
