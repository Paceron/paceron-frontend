import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useKeyboardHeight } from '../../hooks/use-keyboard-height.js';
import { InputField } from '../forms/fields.jsx';
import { Button } from '../shared/button.jsx';

// Rechazo de una propuesta de competencia (Gap 33) -- motivo opcional,
// sin guard de cambios sin guardar (es un solo campo de texto corto, no
// amerita el mecanismo completo de useFormDirty/useUnsavedChangesGuard).
export function RejectCompetitionModal({ visible, onClose, onConfirm }) {
  const keyboard = useKeyboardHeight();
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) setReason('');
  }, [visible]);

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    await onConfirm(reason.trim() || null);
    setSubmitting(false);
  };

  return (
    <Modal animationType="fade" nativeID="reject-competition-modal" onRequestClose={onClose} testID="reject-competition-modal" transparent visible={visible}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-4" nativeID="reject-competition-modal-backdrop" style={{ paddingBottom: keyboard }} onPress={onClose} testID="reject-competition-modal-backdrop">
        <Pressable className="w-full max-w-md rounded-2xl border border-line-light bg-surface-light p-6 shadow-xl dark:border-slate-700 dark:bg-surface" nativeID="reject-competition-modal-card" onPress={() => {}} testID="reject-competition-modal-card">
          <Text className="mb-3 text-lg font-bold text-on-light dark:text-white" nativeID="reject-competition-modal-title" testID="reject-competition-modal-title">
            Rechazar propuesta
          </Text>
          <InputField className="mb-0" dense hideErrorRow label="Motivo (opcional)" multiline numberOfLines={3} onChange={setReason} placeholder="Ej. Se superpone con otra competencia." value={reason} />
          <View className="mt-4 flex-row gap-3" nativeID="reject-competition-modal-actions" testID="reject-competition-modal-actions">
            <Button className="flex-1" disabled={submitting} idPrefix="reject-competition-modal-cancel-button" label="Volver" onPress={onClose} />
            <Button
              className="flex-1"
              idPrefix="reject-competition-modal-confirm-button"
              label="Rechazar"
              level="danger"
              loading={submitting}
              onPress={handleConfirm}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
