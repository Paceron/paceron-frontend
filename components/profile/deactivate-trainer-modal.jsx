import { useEffect, useState } from 'react';
import { notifyWarning } from '../../utils/haptics.js';
import { ConfirmDestructiveModal } from '../shared/confirm-destructive-modal.jsx';

// Sin tipear el email, a diferencia del borrado de cuenta: es reversible.
export function DeactivateTrainerModal({ visible, onCancel, onConfirm }) {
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
      confirmLabel="Dar de baja"
      description="Vas a dejar de tener acceso a las funciones de entrenador y volvés a ver solo tu perfil de corredor. Podés volver a activarlo cuando quieras."
      idPrefix="deactivate-trainer-modal"
      loading={loading}
      onCancel={handleCancel}
      onConfirm={handleConfirm}
      title="Dar de baja perfil de entrenador"
      visible={visible}
    />
  );
}
