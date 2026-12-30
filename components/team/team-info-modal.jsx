import { Modal, Pressable, Text, View } from 'react-native';
import { DetailField } from '../shared/detail-field.jsx';
import { IconButton } from '../shared/icon-button.jsx';

// "Sobre el equipo" -- antes vivía como card suelta en la pestaña General
// (ya borrada, ver team-detail-screen.jsx). Mismo contenido, movido a un
// modal accesible desde el botón "i" del header, al lado de editar/salir.
export function TeamInfoModal({ visible, onClose, ownerName, description, requirements }) {
  return (
    <Modal animationType="fade" nativeID="team-info-modal" onRequestClose={onClose} testID="team-info-modal" transparent visible={visible}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-4" nativeID="team-info-modal-backdrop" onPress={onClose} testID="team-info-modal-backdrop">
        <Pressable className="w-full max-w-md rounded-2xl border border-line-light bg-surface-light p-6 shadow-xl dark:border-slate-700 dark:bg-surface" nativeID="team-info-modal-card" onPress={() => {}} testID="team-info-modal-card">
          <View className="mb-4 flex-row items-center gap-2" nativeID="team-info-modal-header" testID="team-info-modal-header">
            <Text className="flex-1 text-base font-bold text-on-light dark:text-white" nativeID="team-info-modal-title" testID="team-info-modal-title">
              Sobre el equipo
            </Text>
            <IconButton icon="close" iconSize={18} idPrefix="team-info-modal-close-button" label="Cerrar" onPress={onClose} size={44} />
          </View>

          <DetailField idPrefix="team-info-modal-owner" label="Entrenador a cargo" value={ownerName} />
          <DetailField idPrefix="team-info-modal-description" label="Descripción" value={description} />
          <DetailField idPrefix="team-info-modal-requirements" label="Requisitos de pertenencia" value={requirements} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}
