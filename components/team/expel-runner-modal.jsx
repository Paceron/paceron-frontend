import { useEffect, useState } from 'react';
import { notifyWarning } from '../../utils/haptics.js';
import { ConfirmDestructiveModal } from '../shared/confirm-destructive-modal.jsx';

// Saca al corredor del equipo entero, no solo de su grupo.
export function ExpelRunnerModal({ visible, runnerName, onCancel, onConfirm }) {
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
      confirmLabel="Sacar del equipo"
      description={`${runnerName} va a dejar de ser parte del equipo por completo, no solo del grupo actual.`}
      idPrefix="expel-runner-modal"
      loading={loading}
      onCancel={handleCancel}
      onConfirm={handleConfirm}
      title="Sacar del equipo"
      visible={visible}
    />
  );
}
