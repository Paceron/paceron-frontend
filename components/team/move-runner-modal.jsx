import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { Button } from '../shared/button.jsx';
import { useThemeColors } from '../../theme/colors.js';

// Mover = DELETE /groups/{id}/users/{user_id} (grupo actual) + POST
// /teams/{id}/groups/{group_id}/users (grupo nuevo) — 2 llamadas sin
// transacción del lado del backend, ver plan
// docs/superpowers/plans/2026-08-02-team-roster-and-membership.md.
export function MoveRunnerModal({ visible, runnerName, groups, currentGroupId, onCancel, onConfirm }) {
  const colors = useThemeColors();
  const [targetGroupId, setTargetGroupId] = useState('');
  const [loading, setLoading] = useState(false);

  const groupOptions = groups.filter((g) => g.id !== currentGroupId);

  const handleConfirm = async () => {
    if (loading || !targetGroupId) return;
    setLoading(true);
    await onConfirm(targetGroupId);
    setLoading(false);
    setTargetGroupId('');
  };

  const handleCancel = () => {
    if (loading) return;
    setTargetGroupId('');
    onCancel();
  };

  return (
    <Modal nativeID="move-runner-modal" testID="move-runner-modal" animationType="fade" onRequestClose={handleCancel} transparent visible={visible}>
      <Pressable nativeID="move-runner-modal-backdrop" onPress={handleCancel} testID="move-runner-modal-backdrop" className="flex-1 items-center justify-center bg-black/50 px-4">
        <Pressable nativeID="move-runner-modal-card" onPress={() => {}} testID="move-runner-modal-card" className="w-full max-w-md rounded-2xl border border-line-light bg-surface-light p-6 shadow-xl dark:border-slate-700 dark:bg-surface">
          <View nativeID="move-runner-modal-header" testID="move-runner-modal-header" className="mb-3 flex-row items-center gap-2">
            <MaterialCommunityIcons color={colors.onPrimary} name="account-switch-outline" size={20} className="dark:text-white" />
            <Text nativeID="move-runner-modal-title" testID="move-runner-modal-title" className="text-lg font-bold text-on-light dark:text-white">Mover de grupo</Text>
          </View>

          <Text nativeID="move-runner-modal-description" testID="move-runner-modal-description" className="mb-4 text-sm leading-5 text-muted-light dark:text-slate-300">
            Elegí a qué grupo pasa {runnerName} dentro del equipo.
          </Text>

          <View className="mb-5" nativeID="move-runner-modal-field-wrapper" testID="move-runner-modal-field-wrapper">
            <ResponsiveSelectField
              label="Grupo destino"
              onChange={setTargetGroupId}
              options={groupOptions}
              placeholder="Elegí un grupo"
              value={targetGroupId}
            />
          </View>

          <View nativeID="move-runner-modal-actions" testID="move-runner-modal-actions" className="flex-row gap-3">
            <Button className="flex-1" disabled={loading} idPrefix="move-runner-modal-cancel-button" label="Cancelar" onPress={handleCancel} />
            <Button
              className="flex-1"
              disabled={!targetGroupId}
              idPrefix="move-runner-modal-confirm-button"
              label="Mover"
              level="primary"
              loading={loading}
              onPress={handleConfirm}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
