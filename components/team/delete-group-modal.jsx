import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { notifyWarning } from '../../utils/haptics.js';
import { Button } from '../shared/button.jsx';
import { useThemeColors } from '../../theme/colors.js';

// Mismo patrón que DeleteTeamModal — confirmación de una acción
// destructiva e irreversible, un click alcanza porque ya está detrás de
// un botón que solo ve quien administra el equipo.
export function DeleteGroupModal({ visible, groupName, onCancel, onConfirm }) {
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
    <Modal nativeID="delete-group-modal" testID="delete-group-modal" animationType="fade" onRequestClose={handleCancel} transparent visible={visible}>
      <Pressable nativeID="delete-group-modal-backdrop" onPress={handleCancel} testID="delete-group-modal-backdrop" className="flex-1 items-center justify-center bg-black/50 px-4">
        <Pressable nativeID="delete-group-modal-card" onPress={() => {}} testID="delete-group-modal-card" className="w-full max-w-md rounded-2xl border border-rose-300 bg-surface-light p-6 shadow-xl dark:border-rose-900/50 dark:bg-surface">
          <View nativeID="delete-group-modal-header" testID="delete-group-modal-header" className="mb-3 flex-row items-center gap-2">
            <MaterialCommunityIcons color={colors.error} name="alert-outline" size={20} />
            <Text nativeID="delete-group-modal-title" testID="delete-group-modal-title" className="text-lg font-bold text-rose-700 dark:text-rose-400">Eliminar grupo</Text>
          </View>

          <Text nativeID="delete-group-modal-description" testID="delete-group-modal-description" className="mb-5 text-sm leading-5 text-muted-light dark:text-slate-300">
            Vas a eliminar &quot;{groupName}&quot; de forma permanente. Los corredores de este grupo pasan al grupo principal — esta acción no se puede deshacer.
          </Text>

          <View nativeID="delete-group-modal-actions" testID="delete-group-modal-actions" className="flex-row gap-3">
            <Button className="flex-1" disabled={loading} idPrefix="delete-group-modal-cancel-button" label="Cancelar" onPress={handleCancel} />
            <Button className="flex-1" idPrefix="delete-group-modal-confirm-button" label="Eliminar" level="danger" loading={loading} onPress={handleConfirm} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
