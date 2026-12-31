import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { CheckboxField } from '../forms/checkbox-field.jsx';
import { notifyWarning } from '../../utils/haptics.js';
import { ConfirmDestructiveModal } from '../shared/confirm-destructive-modal.jsx';

// Borrado en bloque de N ejercicios seleccionados — mismo criterio que
// DeleteCatalogItemModal (individual): si alguno está en uso en
// sesiones, se lista aparte y exige el mismo checkbox "entiendo" antes
// de habilitar "Eliminar". `items` = lista completa de ejercicios
// seleccionados (para el conteo/nombres); `withUsage` = el subconjunto
// que exercisesWithUsage() marcó como en uso.
export function BulkDeleteExercisesModal({ visible, items, withUsage, onCancel, onConfirm }) {
  const [loading, setLoading] = useState(false);
  const [understood, setUnderstood] = useState(false);
  const hasUsage = withUsage.length > 0;

  useEffect(() => {
    if (visible) { setUnderstood(false); notifyWarning(); }
  }, [visible]);

  const handleConfirm = async () => {
    if (loading || (hasUsage && !understood)) return;
    setLoading(true);
    await onConfirm();
    setLoading(false);
  };

  const handleCancel = () => {
    if (loading) return;
    onCancel();
  };

  return (
    <ConfirmDestructiveModal
      confirmDisabled={hasUsage && !understood}
      confirmLabel="Eliminar"
      description="Esta acción no se puede deshacer."
      idPrefix="bulk-delete-exercises-modal"
      loading={loading}
      onCancel={handleCancel}
      onConfirm={handleConfirm}
      title={`Eliminar ${items.length} ejercicio${items.length === 1 ? '' : 's'}`}
      visible={visible}
    >
      {hasUsage && (
        <View className="mb-4 rounded-xl bg-amber-50 p-4 dark:bg-amber-900/20" nativeID="bulk-delete-exercises-modal-usage" testID="bulk-delete-exercises-modal-usage">
          <Text className="mb-2 text-sm font-semibold text-amber-800 dark:text-amber-400" nativeID="bulk-delete-exercises-modal-usage-title" testID="bulk-delete-exercises-modal-usage-title">
            {withUsage.length} de estos están en uso en sesiones:
          </Text>
          <ScrollView className="max-h-28" nativeID="bulk-delete-exercises-modal-usage-list" persistentScrollbar showsVerticalScrollIndicator testID="bulk-delete-exercises-modal-usage-list">
            {withUsage.map(({ exercise, usedIn }) => (
              <Text className="text-xs text-amber-700 dark:text-amber-300" key={exercise.id} nativeID={`bulk-delete-exercises-modal-usage-item-${exercise.id}`} testID={`bulk-delete-exercises-modal-usage-item-${exercise.id}`}>
                • {exercise.name} ({usedIn.length} {usedIn.length === 1 ? 'sesión' : 'sesiones'})
              </Text>
            ))}
          </ScrollView>
          <CheckboxField checked={understood} idPrefix="bulk-delete-exercises-modal-checkbox" onChange={setUnderstood}>
            <Text className="text-xs text-amber-800 dark:text-amber-300" nativeID="bulk-delete-exercises-modal-checkbox-label" testID="bulk-delete-exercises-modal-checkbox-label">
              Entiendo que van a dejar de estar en esas sesiones.
            </Text>
          </CheckboxField>
        </View>
      )}
    </ConfirmDestructiveModal>
  );
}
