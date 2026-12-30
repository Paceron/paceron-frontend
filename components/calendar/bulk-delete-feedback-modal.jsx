import { useState } from 'react';
import { ConfirmDestructiveModal } from '../shared/confirm-destructive-modal.jsx';

export function BulkDeleteFeedbackModal({ visible, count, onCancel, onConfirm }) {
  const [loading, setLoading] = useState(false);
  const noun = count === 1 ? 'sesión' : 'sesiones';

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
      confirmLabel={`Eliminar ${noun}`}
      description="Esta acción no se puede deshacer."
      idPrefix="bulk-delete-feedback-modal"
      loading={loading}
      onCancel={handleCancel}
      onConfirm={handleConfirm}
      title={`Eliminar ${count} ${noun}`}
      visible={visible}
    />
  );
}
