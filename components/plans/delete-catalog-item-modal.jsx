import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { CheckboxField } from '../forms/checkbox-field.jsx';
import { notifyWarning } from '../../utils/haptics.js';
import { ConfirmDestructiveModal } from '../shared/confirm-destructive-modal.jsx';

// Modal de borrado reusado por el catálogo de ejercicios y el de
// sesiones — ver docs/superpowers/specs/2026-09-03-exercises-sessions-catalog-design.md.
// Sin uso (`usedIn` vacío): confirmación simple, mismo patrón que
// DeleteTrainingPlanModal. Con uso: lista dónde está y exige un
// checkbox tildado antes de habilitar "Eliminar" — pedido explícito
// del usuario, para que el entrenador no borre algo referenciado sin
// darse cuenta de qué rompe.
export function DeleteCatalogItemModal({ visible, itemKind, itemName, usageLabel, usedIn, onCancel, onConfirm }) {
  const [loading, setLoading] = useState(false);
  const [understood, setUnderstood] = useState(false);
  const hasUsage = usedIn.length > 0;

  useEffect(() => {
    if (visible) setUnderstood(false);
  }, [visible]);

  useEffect(() => {
    if (visible) notifyWarning();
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
      description={`Vas a eliminar "${itemName}" de forma permanente. Esta acción no se puede deshacer.`}
      idPrefix="delete-catalog-item-modal"
      loading={loading}
      onCancel={handleCancel}
      onConfirm={handleConfirm}
      title={`Eliminar ${itemKind}`}
      visible={visible}
    >
      {hasUsage && (
        <View className="mb-4 rounded-xl bg-amber-50 p-4 dark:bg-amber-900/20" nativeID="delete-catalog-item-modal-usage" testID="delete-catalog-item-modal-usage">
          <Text className="mb-2 text-sm font-semibold text-amber-800 dark:text-amber-400" nativeID="delete-catalog-item-modal-usage-title" testID="delete-catalog-item-modal-usage-title">
            Está en uso en {usedIn.length} {usageLabel}:
          </Text>
          <ScrollView className="max-h-28" nativeID="delete-catalog-item-modal-usage-list" persistentScrollbar showsVerticalScrollIndicator testID="delete-catalog-item-modal-usage-list">
            {usedIn.map((item) => (
              <Text className="text-xs text-amber-700 dark:text-amber-300" key={item.id} nativeID={`delete-catalog-item-modal-usage-item-${item.id}`} testID={`delete-catalog-item-modal-usage-item-${item.id}`}>
                • {item.name}
              </Text>
            ))}
          </ScrollView>
          <CheckboxField checked={understood} idPrefix="delete-catalog-item-modal-checkbox" onChange={setUnderstood}>
            <Text className="text-xs text-amber-800 dark:text-amber-300" nativeID="delete-catalog-item-modal-checkbox-label" testID="delete-catalog-item-modal-checkbox-label">
              Entiendo que {itemKind === 'ejercicio' ? 'este ejercicio va a dejar de estar' : 'esta sesión va a dejar de estar'} en {usedIn.length === 1 ? 'esa' : 'esas'} {usageLabel}.
            </Text>
          </CheckboxField>
        </View>
      )}
    </ConfirmDestructiveModal>
  );
}
