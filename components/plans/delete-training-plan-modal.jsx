import { useEffect, useState } from 'react';
import { notifyWarning } from '../../utils/haptics.js';
import { ConfirmDestructiveModal } from '../shared/confirm-destructive-modal.jsx';

// Un click alcanza: ya está detrás de un botón que solo ve el dueño del plan.
// El backend deja las asignaciones del calendario y solo les quita el origen.
export function DeleteTrainingPlanModal({ visible, planName, onCancel, onConfirm }) {
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible) notifyWarning();
  }, [visible]);

  const handleConfirm = async () => {
    if (loading) return;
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
      confirmLabel="Eliminar"
      description={`Vas a eliminar "${planName}" de forma permanente. Los días ya cargados en calendarios no cambian. Esta acción no se puede deshacer.`}
      idPrefix="delete-training-plan-modal"
      loading={loading}
      onCancel={handleCancel}
      onConfirm={handleConfirm}
      title="Eliminar plan"
      visible={visible}
    />
  );
}
