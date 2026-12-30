import { Modal, Pressable, Text, View } from 'react-native';
import { Button } from './button.jsx';

// Mismo patrón visual que components/team/delete-team-modal.jsx, sin
// `loading` (esto no dispara ninguna request, es instantáneo) y con
// paleta ámbar en vez de roja — perdés tu trabajo, no se borra nada del
// servidor.
export function DiscardChangesModal({ visible, onCancel, onConfirm }) {
  return (
    <Modal nativeID="discard-changes-modal" testID="discard-changes-modal" animationType="fade" onRequestClose={onCancel} transparent visible={visible}>
      <Pressable nativeID="discard-changes-modal-backdrop" onPress={onCancel} testID="discard-changes-modal-backdrop" className="flex-1 items-center justify-center bg-black/50 px-4">
        <Pressable nativeID="discard-changes-modal-card" onPress={() => {}} testID="discard-changes-modal-card" className="w-full max-w-md rounded-2xl border border-line-light bg-surface-light p-6 shadow-xl dark:border-slate-700 dark:bg-surface">
          <Text accessibilityRole="header" className="mb-2 text-lg font-bold text-on-light dark:text-white" nativeID="discard-changes-modal-title" testID="discard-changes-modal-title">¿Salir sin guardar?</Text>

          <Text nativeID="discard-changes-modal-description" testID="discard-changes-modal-description" className="mb-5 text-sm leading-5 text-muted-light dark:text-slate-300">
            Tenés cambios sin guardar. Si salís ahora, se van a perder.
          </Text>

          <View className="flex-row gap-3" nativeID="discard-changes-modal-actions" testID="discard-changes-modal-actions">
            <Button className="flex-1" idPrefix="discard-changes-modal-confirm-button" label="Salir sin guardar" level="dangerQuiet" onPress={onConfirm} />
            <Button className="flex-1" idPrefix="discard-changes-modal-cancel-button" label="Seguir editando" level="tonal" onPress={onCancel} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
