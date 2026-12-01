import { Modal, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { IconButton } from '../shared/icon-button.jsx';

const DASH = '—';
function display(value) {
  return value && String(value).trim() ? String(value) : DASH;
}

function InfoField({ icon, iconColor, label, value, idPrefix }) {
  return (
    <View className="mb-4 flex-row items-start gap-2.5" nativeID={idPrefix} testID={idPrefix}>
      <View className="mt-0.5 h-7 w-7 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800" nativeID={`${idPrefix}-icon-wrapper`} testID={`${idPrefix}-icon-wrapper`}>
        <MaterialCommunityIcons color={iconColor} name={icon} size={15} />
      </View>
      <View className="min-w-0 flex-1" nativeID={`${idPrefix}-content`} testID={`${idPrefix}-content`}>
        <Text className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400" nativeID={`${idPrefix}-label`} testID={`${idPrefix}-label`}>
          {label}
        </Text>
        <Text className="text-sm leading-5 text-slate-700 dark:text-slate-200" nativeID={`${idPrefix}-value`} testID={`${idPrefix}-value`}>
          {value}
        </Text>
      </View>
    </View>
  );
}

// "Sobre el equipo" -- antes vivía como card suelta en la pestaña General
// (ya borrada, ver team-detail-screen.jsx). Mismo contenido, movido a un
// modal accesible desde el botón "i" del header, al lado de editar/salir.
export function TeamInfoModal({ visible, onClose, ownerName, description, requirements }) {
  const colors = useThemeColors();

  return (
    <Modal animationType="fade" nativeID="team-info-modal" onRequestClose={onClose} testID="team-info-modal" transparent visible={visible}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-4" nativeID="team-info-modal-backdrop" onPress={onClose} testID="team-info-modal-backdrop">
        <Pressable className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-surface" nativeID="team-info-modal-card" onPress={() => {}} testID="team-info-modal-card">
          <View className="mb-4 flex-row items-center gap-2" nativeID="team-info-modal-header" testID="team-info-modal-header">
            <MaterialCommunityIcons color={colors.primary} name="information-outline" size={20} />
            <Text className="flex-1 text-base font-bold text-slate-900 dark:text-white" nativeID="team-info-modal-title" testID="team-info-modal-title">
              Sobre el equipo
            </Text>
            <IconButton icon="close" iconSize={18} idPrefix="team-info-modal-close-button" label="Cerrar" onPress={onClose} size={32} />
          </View>

          <InfoField icon="account-tie-outline" iconColor={colors.primary} idPrefix="team-info-modal-owner" label="Entrenador a cargo" value={display(ownerName)} />
          <InfoField icon="text-box-outline" iconColor={colors.onSurfaceVariant} idPrefix="team-info-modal-description" label="Descripción" value={display(description)} />
          <InfoField icon="clipboard-check-outline" iconColor="#d97706" idPrefix="team-info-modal-requirements" label="Requisitos de pertenencia" value={display(requirements)} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}
