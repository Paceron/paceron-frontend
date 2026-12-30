import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { notifyWarning } from '../../utils/haptics.js';
import { Button } from '../shared/button.jsx';
import { useThemeColors } from '../../theme/colors.js';

// Mismo patrón que ExpelRunnerModal/DeleteTeamModal. A diferencia de esas
// dos, es una acción del propio corredor sobre sí mismo, no de quien
// gestiona el equipo — sigue siendo grupo → grupo principal (fallback),
// no team → afuera.
export function LeaveGroupModal({ visible, groupName, onCancel, onConfirm }) {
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
    <Modal nativeID="leave-group-modal" testID="leave-group-modal" animationType="fade" onRequestClose={handleCancel} transparent visible={visible}>
      <Pressable nativeID="leave-group-modal-backdrop" onPress={handleCancel} testID="leave-group-modal-backdrop" className="flex-1 items-center justify-center bg-black/50 px-4">
        <Pressable nativeID="leave-group-modal-card" onPress={() => {}} testID="leave-group-modal-card" className="w-full max-w-md rounded-2xl border border-line-light bg-surface-light p-6 shadow-xl dark:border-slate-700 dark:bg-surface">
          <View nativeID="leave-group-modal-header" testID="leave-group-modal-header" className="mb-3 flex-row items-center gap-2">
            <MaterialCommunityIcons color={colors.error} name="exit-run" size={20} />
            <Text nativeID="leave-group-modal-title" testID="leave-group-modal-title" className="text-lg font-bold text-rose-700 dark:text-rose-400">Salir del grupo</Text>
          </View>

          <Text nativeID="leave-group-modal-description" testID="leave-group-modal-description" className="mb-5 text-sm leading-5 text-muted-light dark:text-slate-300">
            Vas a salir de &quot;{groupName}&quot; y pasás al grupo principal del equipo. Seguís siendo parte del equipo.
          </Text>

          <View nativeID="leave-group-modal-actions" testID="leave-group-modal-actions" className="flex-row gap-3">
            <Button className="flex-1" disabled={loading} idPrefix="leave-group-modal-cancel-button" label="Cancelar" onPress={handleCancel} />
            <Button className="flex-1" idPrefix="leave-group-modal-confirm-button" label="Salir" level="danger" loading={loading} onPress={handleConfirm} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
