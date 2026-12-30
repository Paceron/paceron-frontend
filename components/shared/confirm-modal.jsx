import { Modal, Pressable, Text, View } from 'react-native';
import { Button } from './button.jsx';

// Confirmación de algo que se puede deshacer o que solo cambia de pantalla. Lo
// destructivo va en ConfirmDestructiveModal, con el botón rojo.
export function ConfirmModal({ visible, title, description, confirmLabel, cancelLabel = 'Cancelar', loading = false, onCancel, onConfirm, idPrefix }) {
  return (
    <Modal animationType="fade" nativeID={idPrefix} onRequestClose={onCancel} testID={idPrefix} transparent visible={visible}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-4" nativeID={`${idPrefix}-backdrop`} onPress={onCancel} testID={`${idPrefix}-backdrop`}>
        <Pressable className="w-full max-w-md rounded-2xl border border-line-light bg-surface-light p-6 dark:border-slate-700 dark:bg-surface" nativeID={`${idPrefix}-card`} onPress={() => {}} testID={`${idPrefix}-card`}>
          <Text accessibilityRole="header" className="mb-2 text-lg font-bold text-on-light dark:text-white" nativeID={`${idPrefix}-title`} testID={`${idPrefix}-title`}>{title}</Text>
          <Text className="mb-5 text-sm leading-5 text-muted-light dark:text-slate-300" nativeID={`${idPrefix}-description`} testID={`${idPrefix}-description`}>{description}</Text>
          <View className="flex-row gap-3" nativeID={`${idPrefix}-actions`} testID={`${idPrefix}-actions`}>
            <Button className="flex-1" disabled={loading} idPrefix={`${idPrefix}-cancel-button`} label={cancelLabel} onPress={onCancel} />
            <Button className="flex-1" idPrefix={`${idPrefix}-confirm-button`} label={confirmLabel} level="primary" loading={loading} onPress={onConfirm} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
