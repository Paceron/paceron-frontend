import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useGroups } from '../../hooks/use-groups.js';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';

// Atajo para operaciones multi-día (estampar plan, seleccionar varios días)
// desde el calendario general: el usuario elige equipo→grupo acá, y el
// caller navega a /teams/{id}/groups/{id}/calendar -- la pantalla YA
// construida, con su propia grilla y modo selección. No reimplementa nada
// de eso, solo ahorra el paso manual de ir a Equipos → el equipo → el
// grupo → Calendario.
export function TeamGroupPickerModal({ visible, onClose, teamOptions, userId, onConfirm, initialTeamId = '', initialGroupId = '' }) {
  const colors = useThemeColors();
  const [teamId, setTeamId] = useState(initialTeamId);
  const [groupId, setGroupId] = useState(initialGroupId);
  const { groups: groupOptions, loading: groupsLoading, error: groupsError } = useGroups(teamId || null, userId);

  useEffect(() => {
    if (!visible) return;
    setTeamId(initialTeamId ?? '');
    setGroupId(initialGroupId ?? '');
  }, [initialGroupId, initialTeamId, visible]);

  useEffect(() => {
    if (!visible || teamId === '' || groupId !== '') return;
    if (groupOptions.length === 1) setGroupId(String(groupOptions[0].id));
  }, [groupId, groupOptions, teamId, visible]);

  const handleTeamChange = (id) => {
    setTeamId(id);
    setGroupId('');
  };

  const reset = () => {
    setTeamId('');
    setGroupId('');
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleConfirm = () => {
    if (!teamId || !groupId) return;
    onConfirm(teamId, groupId);
    reset();
  };

  return (
    <Modal animationType="fade" nativeID="team-group-picker-modal" onRequestClose={handleClose} testID="team-group-picker-modal" transparent visible={visible}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-4" nativeID="team-group-picker-modal-backdrop" onPress={handleClose} testID="team-group-picker-modal-backdrop">
        <Pressable className="w-full max-w-md rounded-2xl border border-line-light bg-surface-light p-6 shadow-xl dark:border-slate-700 dark:bg-surface" nativeID="team-group-picker-modal-card" onPress={() => {}} testID="team-group-picker-modal-card">
          <View className="mb-4 flex-row items-center gap-2" nativeID="team-group-picker-modal-header" testID="team-group-picker-modal-header">
            <MaterialCommunityIcons color={colors.onSurfaceVariant} name="calendar-edit" size={20} />
            <Text className="text-lg font-bold text-on-light dark:text-white" nativeID="team-group-picker-modal-title" testID="team-group-picker-modal-title">
              Ir al calendario de un grupo
            </Text>
          </View>

          <View className="gap-3" nativeID="team-group-picker-modal-fields" testID="team-group-picker-modal-fields">
            <ResponsiveSelectField
              label="Equipo"
              onChange={handleTeamChange}
              options={teamOptions}
              placeholder="Elegí un equipo"
              value={teamId}
            />
            <ResponsiveSelectField
              disabled={!teamId || groupsLoading}
              label="Grupo"
              loading={groupsLoading}
              onChange={setGroupId}
              options={groupOptions.map((g) => ({ id: g.id, name: g.name }))}
              placeholder={!teamId ? 'Elegí un equipo primero' : groupsLoading ? 'Cargando grupos…' : 'Elegí un grupo'}
              value={groupId}
            />
            {groupsError ? (
              <Text className="text-xs text-rose-700 dark:text-rose-400" nativeID="team-group-picker-modal-groups-error" testID="team-group-picker-modal-groups-error">
                No pudimos cargar los grupos de este equipo.
              </Text>
            ) : null}
          </View>

          <View className="mt-5 flex-row gap-3" nativeID="team-group-picker-modal-actions" testID="team-group-picker-modal-actions">
            <Pressable
              accessibilityLabel="Cancelar"
              accessibilityRole="button"
              className="h-11 flex-1 items-center justify-center rounded-xl border border-line-light hover:bg-surface-light-3 active:opacity-70 dark:border-slate-700 dark:hover:bg-slate-800"
              nativeID="team-group-picker-modal-cancel-button"
              onPress={handleClose}
              testID="team-group-picker-modal-cancel-button"
            >
              <Text className="text-sm font-semibold text-on-light dark:text-slate-200" nativeID="team-group-picker-modal-cancel-label" testID="team-group-picker-modal-cancel-label">Cancelar</Text>
            </Pressable>
            <Pressable
              accessibilityLabel="Ir al calendario del grupo"
              accessibilityRole="button"
              accessibilityState={{ disabled: !teamId || !groupId }}
              className={`h-11 flex-1 items-center justify-center rounded-xl hover:bg-primary-hover active:bg-primary-press ${teamId && groupId ? 'bg-primary' : 'bg-surface-light-3 dark:bg-slate-700'}`}
              disabled={!teamId || !groupId}
              nativeID="team-group-picker-modal-confirm-button"
              onPress={handleConfirm}
              testID="team-group-picker-modal-confirm-button"
            >
              <Text className={`text-sm font-semibold ${teamId && groupId ? 'text-on-primary' : 'text-muted-light dark:text-slate-400'}`} nativeID="team-group-picker-modal-confirm-label" testID="team-group-picker-modal-confirm-label">
                Ir
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
