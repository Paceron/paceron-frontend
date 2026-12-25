import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { InputField } from '../forms/fields.jsx';

// Edición de un tier existente (Name/Description/PaymentRequired/TierAmount)
// -- `Hierarchy` se muestra de solo lectura: UpdateTierRequest del backend
// (cmd/api/domains/tier/tier_request.go) no lo acepta, así que no hay nada
// que mandar aunque se quisiera -- cambiar el orden jerárquico de un tier
// necesitaría una capacidad de backend que no existe todavía.
export function EditTierModal({ visible, tier, loading, onCancel, onSave }) {
  const colors = useThemeColors();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [paymentRequired, setPaymentRequired] = useState(false);
  const [tierAmount, setTierAmount] = useState('');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!visible || !tier) return;
    setName(tier.name ?? '');
    setDescription(tier.description ?? '');
    setPaymentRequired(tier.paymentRequired ?? false);
    setTierAmount(tier.paymentRequired ? String(tier.tierAmount ?? '') : '');
    setTouched(false);
  }, [visible, tier]);

  if (!tier) return null;

  const nameError = touched && !name.trim() ? 'El nombre es requerido.' : null;
  const amountError = touched && paymentRequired && !(Number(tierAmount) > 0) ? 'Ingresá un monto mayor a 0.' : null;
  const canSubmit = name.trim().length > 0 && (!paymentRequired || Number(tierAmount) > 0);

  const handleSubmit = () => {
    setTouched(true);
    if (!canSubmit) return;
    onSave({
      name: name.trim(),
      description: description.trim(),
      paymentRequired,
      tierAmount: paymentRequired ? Number(tierAmount) : 0,
    });
  };

  return (
    <Modal animationType="fade" nativeID="edit-tier-modal" onRequestClose={onCancel} testID="edit-tier-modal" transparent visible={visible}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-4" nativeID="edit-tier-modal-backdrop" onPress={onCancel} testID="edit-tier-modal-backdrop">
        <Pressable className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-surface" nativeID="edit-tier-modal-card" onPress={() => {}} testID="edit-tier-modal-card">
          <View className="mb-4 flex-row items-center gap-2" nativeID="edit-tier-modal-header" testID="edit-tier-modal-header">
            <MaterialCommunityIcons color={colors.primary} name="tag-outline" size={20} />
            <Text className="text-lg font-bold text-slate-900 dark:text-white" nativeID="edit-tier-modal-title" testID="edit-tier-modal-title">
              Editar plan
            </Text>
          </View>

          <InputField dense error={nameError} label="Nombre" onBlur={() => setTouched(true)} onChange={setName} placeholder="Ej. Premium" value={name} />
          <InputField dense label="Descripción (opcional)" multiline numberOfLines={3} onChange={setDescription} placeholder="Qué incluye este plan" value={description} />

          <Pressable
            accessibilityLabel="Requiere pago"
            accessibilityRole="checkbox"
            accessibilityState={{ checked: paymentRequired }}
            className="mb-3 flex-row items-center gap-3 py-1"
            disabled={loading}
            nativeID="edit-tier-modal-payment-required-checkbox"
            onPress={() => setPaymentRequired((v) => !v)}
            testID="edit-tier-modal-payment-required-checkbox"
          >
            <View
              className={`h-5 w-5 items-center justify-center rounded border ${paymentRequired ? 'border-primary bg-primary' : 'border-slate-300 dark:border-slate-600'}`}
              nativeID="edit-tier-modal-payment-required-checkbox-box"
              testID="edit-tier-modal-payment-required-checkbox-box"
            >
              {paymentRequired && <MaterialCommunityIcons color={colors.onPrimary} name="check-bold" size={14} />}
            </View>
            <Text className="text-sm font-medium text-slate-900 dark:text-white" nativeID="edit-tier-modal-payment-required-label" testID="edit-tier-modal-payment-required-label">
              Requiere pago
            </Text>
          </Pressable>

          {paymentRequired && (
            <InputField dense error={amountError} keyboardType="number-pad" label="Monto" onBlur={() => setTouched(true)} onChange={setTierAmount} placeholder="Ej. 15000" value={tierAmount} />
          )}

          <View className="mb-2 flex-row items-center justify-between" nativeID="edit-tier-modal-hierarchy-row" testID="edit-tier-modal-hierarchy-row">
            <Text className="text-xs text-slate-500 dark:text-slate-400" nativeID="edit-tier-modal-hierarchy-label" testID="edit-tier-modal-hierarchy-label">
              Orden jerárquico
            </Text>
            <Text className="text-xs font-semibold text-slate-700 dark:text-slate-200" nativeID="edit-tier-modal-hierarchy-value" testID="edit-tier-modal-hierarchy-value">
              {tier.hierarchy} (no editable acá)
            </Text>
          </View>

          <View className="mt-3 flex-row gap-3" nativeID="edit-tier-modal-actions" testID="edit-tier-modal-actions">
            <Pressable
              className="h-11 flex-1 items-center justify-center rounded-full border border-slate-200 hover:bg-slate-100 active:opacity-70 dark:border-slate-700 dark:hover:bg-slate-800"
              disabled={loading}
              nativeID="edit-tier-modal-cancel-button"
              onPress={onCancel}
              testID="edit-tier-modal-cancel-button"
            >
              <Text className="text-sm font-semibold text-slate-700 dark:text-slate-200" nativeID="edit-tier-modal-cancel-label" testID="edit-tier-modal-cancel-label">
                Cancelar
              </Text>
            </Pressable>
            <Pressable
              className={`h-11 flex-1 items-center justify-center rounded-full ${canSubmit ? 'bg-primary hover:opacity-90' : 'bg-slate-100 dark:bg-slate-800'} active:opacity-80`}
              disabled={loading}
              nativeID="edit-tier-modal-confirm-button"
              onPress={handleSubmit}
              testID="edit-tier-modal-confirm-button"
            >
              {loading ? (
                <ActivityIndicator color="#111518" size="small" />
              ) : (
                <Text
                  className={`text-sm font-semibold uppercase tracking-wide ${canSubmit ? 'text-[#111518]' : 'text-slate-500 dark:text-slate-400'}`}
                  nativeID="edit-tier-modal-confirm-label"
                  testID="edit-tier-modal-confirm-label"
                >
                  Guardar
                </Text>
              )}
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
