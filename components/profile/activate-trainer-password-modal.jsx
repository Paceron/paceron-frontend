import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useKeyboardHeight } from '../../hooks/use-keyboard-height.js';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { InputField } from '../forms/fields.jsx';
import { Button } from '../shared/button.jsx';

// Paso intermedio entre "completé el alias" y "mandar la activación" —
// el backend ahora exige confirmar la contraseña actual
// (userrole.ActivateEntrenadorRequest.password, obligatorio) antes de
// activar el rol entrenador. Mismo patrón visual que
// deactivate-trainer-modal.jsx (modal propio con su loading interno).
export function ActivateTrainerPasswordModal({ visible, onCancel, onConfirm }) {
  const keyboard = useKeyboardHeight();
  const colors = useThemeColors();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // El modal queda montado: sin esto reaparece con la contraseña escrita.
  useEffect(() => {
    if (visible) return;
    setPassword('');
    setShowPassword(false);
  }, [visible]);

  const handleConfirm = async () => {
    if (loading || !password) return;
    setLoading(true);
    await onConfirm(password);
    setLoading(false);
  };

  const handleCancel = () => {
    if (loading) return;
    onCancel();
  };

  return (
    <Modal nativeID="activate-trainer-password-modal" testID="activate-trainer-password-modal" animationType="fade" onRequestClose={handleCancel} transparent visible={visible}>
      <Pressable nativeID="activate-trainer-password-modal-backdrop" style={{ paddingBottom: keyboard }} onPress={handleCancel} testID="activate-trainer-password-modal-backdrop" className="flex-1 items-center justify-center bg-black/50 px-4">
        <Pressable nativeID="activate-trainer-password-modal-card" onPress={() => {}} testID="activate-trainer-password-modal-card" className="w-full max-w-md rounded-2xl border border-line-light bg-surface-light p-6 shadow-xl dark:border-slate-700 dark:bg-surface">
          <View nativeID="activate-trainer-password-modal-header" testID="activate-trainer-password-modal-header" className="mb-3 flex-row items-center gap-2">
            <MaterialCommunityIcons color={colors.accent} name="lock-outline" size={20} />
            <Text nativeID="activate-trainer-password-modal-title" testID="activate-trainer-password-modal-title" className="text-lg font-bold text-on-light dark:text-white">
              Confirmá tu contraseña
            </Text>
          </View>

          <Text nativeID="activate-trainer-password-modal-description" testID="activate-trainer-password-modal-description" className="mb-4 text-sm leading-5 text-muted-light dark:text-slate-300">
            Por seguridad, confirmá tu contraseña actual para activar el perfil de entrenador.
          </Text>

          <InputField
            autoComplete="current-password"
            dense
            label="Contraseña"
            onChange={setPassword}
            onSubmitEditing={handleConfirm}
            onToggleSecure={() => setShowPassword((v) => !v)}
            placeholder="Tu contraseña"
            returnKeyType="done"
            secureTextEntry={!showPassword}
            showSecure={showPassword}
            textContentType="password"
            value={password}
          />

          <View nativeID="activate-trainer-password-modal-actions" testID="activate-trainer-password-modal-actions" className="mt-2 flex-row gap-3">
            <Button className="flex-1" disabled={loading} idPrefix="activate-trainer-password-modal-cancel-button" label="Cancelar" onPress={handleCancel} />
            <Button
              className="flex-1"
              disabled={!password}
              idPrefix="activate-trainer-password-modal-confirm-button"
              label="Confirmar"
              level="primary"
              loading={loading}
              onPress={handleConfirm}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
