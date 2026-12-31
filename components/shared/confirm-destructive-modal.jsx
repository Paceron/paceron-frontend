import { Modal, Pressable, Text, View } from 'react-native';
import { Button } from './button.jsx';

// Shell de confirmación para una acción destructiva e irreversible.
//
// El componente NO dispara `notifyWarning()`: eso lo hace el caller en su
// propio `useEffect`, para que el shell no decida cuándo vibrar.
//
// `idPrefix` es requerido porque la regla `local/require-native-id` exige ids y
// hardcodearlos haría colisionar dos modales destructivos en el mismo árbol.
export function ConfirmDestructiveModal({
  visible,
  title,
  description,
  confirmLabel,
  loading,
  onCancel,
  onConfirm,
  idPrefix,
  children = null,
  confirmDisabled = false,
}) {
  return (
    <Modal nativeID={idPrefix} testID={idPrefix} animationType="fade" onRequestClose={onCancel} transparent visible={visible}>
      {/* Backdrop y tarjeta hermanos: `children` puede traer una lista que scrollea. */}
      <View className="flex-1 items-center justify-center bg-black/50 px-4" nativeID={`${idPrefix}-container`} testID={`${idPrefix}-container`}>
        <Pressable className="absolute inset-0" nativeID={`${idPrefix}-backdrop`} onPress={onCancel} testID={`${idPrefix}-backdrop`} />
        <View nativeID={`${idPrefix}-card`} testID={`${idPrefix}-card`} className="w-full max-w-md rounded-2xl border border-line-light bg-surface-light p-6 shadow-xl dark:border-slate-700 dark:bg-surface">
          <Text accessibilityRole="header" className="mb-2 text-lg font-bold text-on-light dark:text-white" nativeID={`${idPrefix}-title`} testID={`${idPrefix}-title`}>
            {title}
          </Text>

          <Text nativeID={`${idPrefix}-description`} testID={`${idPrefix}-description`} className="mb-5 text-sm leading-5 text-muted-light dark:text-slate-300">
            {description}
          </Text>

          {children}

          <View className="flex-row gap-3" nativeID={`${idPrefix}-actions`} testID={`${idPrefix}-actions`}>
            <Button className="flex-1" disabled={loading} idPrefix={`${idPrefix}-cancel-button`} label="Cancelar" onPress={onCancel} />
            <Button className="flex-1" disabled={confirmDisabled} idPrefix={`${idPrefix}-confirm-button`} label={confirmLabel} level="danger" loading={loading} onPress={onConfirm} />
          </View>
        </View>
      </View>
    </Modal>
  );
}
