import { Modal, Pressable, Text, View } from 'react-native';
import { Button } from './button.jsx';

// Shell de confirmación para una acción destructiva e irreversible. Reemplaza
// a las 4 copias que había (de las cuales se migra solo la de borrar equipo
// en este change — ver D12: las otras quedan como precedente).
//
// El componente NO dispara `notifyWarning()`: eso lo hace el caller en su
// propio `useEffect`, para que el shell no decida cuándo vibrar.
//
// `idPrefix` es requerido por la misma razón que en `StatTile` — la regla
// `local/require-native-id` exige ids y hardcodearlos haría colisionar dos
// modales destructivos en el mismo árbol, que es justo el caso de uso para el
// que se extrae.
export function ConfirmDestructiveModal({
  visible,
  title,
  description,
  confirmLabel,
  loading,
  onCancel,
  onConfirm,
  idPrefix,
}) {
  return (
    <Modal nativeID={idPrefix} testID={idPrefix} animationType="fade" onRequestClose={onCancel} transparent visible={visible}>
      <Pressable nativeID={`${idPrefix}-backdrop`} onPress={onCancel} testID={`${idPrefix}-backdrop`} className="flex-1 items-center justify-center bg-black/50 px-4">
        <Pressable nativeID={`${idPrefix}-card`} onPress={() => {}} testID={`${idPrefix}-card`} className="w-full max-w-md rounded-2xl border border-line-light bg-surface-light p-6 shadow-xl dark:border-slate-700 dark:bg-surface">
          <Text accessibilityRole="header" className="mb-2 text-lg font-bold text-on-light dark:text-white" nativeID={`${idPrefix}-title`} testID={`${idPrefix}-title`}>
            {title}
          </Text>

          <Text nativeID={`${idPrefix}-description`} testID={`${idPrefix}-description`} className="mb-5 text-sm leading-5 text-muted-light dark:text-slate-300">
            {description}
          </Text>

          <View className="flex-row gap-3" nativeID={`${idPrefix}-actions`} testID={`${idPrefix}-actions`}>
            <Button className="flex-1" disabled={loading} idPrefix={`${idPrefix}-cancel-button`} label="Cancelar" onPress={onCancel} />
            <Button className="flex-1" idPrefix={`${idPrefix}-confirm-button`} label={confirmLabel} level="danger" loading={loading} onPress={onConfirm} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
