import { useEffect, useState } from 'react';
import { notifyWarning } from '../../utils/haptics.js';
import { ConfirmDestructiveModal } from '../shared/confirm-destructive-modal.jsx';

// La usa el propio corredor: sale del grupo, no del equipo.
export function LeaveGroupModal({ visible, groupName, onCancel, onConfirm }) {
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
      confirmLabel="Salir del grupo"
      description={`Vas a salir de "${groupName}" y pasás al grupo principal del equipo. Seguís siendo parte del equipo.`}
      idPrefix="leave-group-modal"
      loading={loading}
      onCancel={handleCancel}
      onConfirm={handleConfirm}
      title="Salir del grupo"
      visible={visible}
    />
  );
}
