import { useEffect, useState } from 'react';
import { notifyWarning } from '../../utils/haptics.js';
import { ConfirmDestructiveModal } from '../shared/confirm-destructive-modal.jsx';

// Los corredores del grupo no salen del equipo: pasan al principal.
export function DeleteGroupModal({ visible, groupName, onCancel, onConfirm }) {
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
      confirmLabel="Eliminar grupo"
      description={`Vas a eliminar "${groupName}" de forma permanente. Los corredores de este grupo pasan al grupo principal. No se puede deshacer.`}
      idPrefix="delete-group-modal"
      loading={loading}
      onCancel={handleCancel}
      onConfirm={handleConfirm}
      title="Eliminar grupo"
      visible={visible}
    />
  );
}
