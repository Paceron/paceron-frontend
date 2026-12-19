import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useVerifyTotp } from '../../hooks/use-totp.js';
import { OtpInput } from '../forms/otp-input.jsx';
import { validateOtpCode } from '../../utils/otp-validators.js';

// Se interpone entre "Administración" y enterAdminMode() SOLO cuando el
// usuario ya tiene el segundo factor activo (D9, modulo-administrador-sistema
// -- ver edit-profile-screen.jsx para el alta). Mismo patrón backdrop+card
// que discard-changes-modal.jsx (sin lista scrolleable adentro, no hace
// falta el patrón de hermanos de session-messages-modal.jsx).
export function AdminTotpGateModal({ visible, userId, onCancel, onVerified }) {
  const colors = useThemeColors();
  const verifyMutation = useVerifyTotp(userId);
  const [code, setCode] = useState('');
  const [touched, setTouched] = useState(false);

  const codeError = touched ? validateOtpCode(code) : null;

  const handleClose = () => {
    setCode('');
    setTouched(false);
    verifyMutation.reset();
    onCancel();
  };

  const handleConfirm = async () => {
    setTouched(true);
    if (validateOtpCode(code)) return;

    try {
      await verifyMutation.mutateAsync(code);
      setCode('');
      setTouched(false);
      onVerified();
    } catch {
      // El mensaje de error ya se muestra debajo del campo (ver abajo) --
      // nada más que hacer acá, el usuario reintenta sin cerrar el modal.
    }
  };

  const serverError = verifyMutation.isError ? 'Código inválido. Probá de nuevo.' : null;

  return (
    <Modal animationType="fade" nativeID="admin-totp-gate-modal" onRequestClose={handleClose} testID="admin-totp-gate-modal" transparent visible={visible}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-4" nativeID="admin-totp-gate-modal-backdrop" onPress={handleClose} testID="admin-totp-gate-modal-backdrop">
        <Pressable className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-surface" nativeID="admin-totp-gate-modal-card" onPress={() => {}} testID="admin-totp-gate-modal-card">
          <View className="mb-3 flex-row items-center gap-2" nativeID="admin-totp-gate-modal-header" testID="admin-totp-gate-modal-header">
            <MaterialCommunityIcons color={colors.primary} name="shield-key-outline" size={20} />
            <Text className="text-lg font-bold text-slate-900 dark:text-white" nativeID="admin-totp-gate-modal-title" testID="admin-totp-gate-modal-title">Verificación en dos pasos</Text>
          </View>

          <Text className="mb-4 text-sm leading-5 text-slate-600 dark:text-slate-300" nativeID="admin-totp-gate-modal-description" testID="admin-totp-gate-modal-description">
            Ingresá el código de tu app autenticadora para entrar al modo administración.
          </Text>

          <OtpInput error={codeError ?? serverError} label="Código" onChange={(v) => { setCode(v); setTouched(true); }} value={code} />

          <View className="flex-row gap-3" nativeID="admin-totp-gate-modal-actions" testID="admin-totp-gate-modal-actions">
            <Pressable
              className="h-11 flex-1 items-center justify-center rounded-full border border-slate-200 hover:bg-slate-100 active:opacity-70 dark:border-slate-700 dark:hover:bg-slate-800"
              disabled={verifyMutation.isPending}
              nativeID="admin-totp-gate-modal-cancel-button"
              onPress={handleClose}
              testID="admin-totp-gate-modal-cancel-button"
            >
              <Text className="text-sm font-semibold text-slate-700 dark:text-slate-200" nativeID="admin-totp-gate-modal-cancel-label" testID="admin-totp-gate-modal-cancel-label">Cancelar</Text>
            </Pressable>
            <Pressable
              className={`h-11 flex-1 items-center justify-center rounded-full ${!validateOtpCode(code) ? 'bg-primary hover:opacity-90' : 'bg-slate-100 dark:bg-slate-800'} active:opacity-80`}
              disabled={verifyMutation.isPending}
              nativeID="admin-totp-gate-modal-confirm-button"
              onPress={handleConfirm}
              testID="admin-totp-gate-modal-confirm-button"
            >
              {verifyMutation.isPending ? (
                <ActivityIndicator color={colors.onPrimary} size="small" />
              ) : (
                <Text
                  className={`text-sm font-semibold uppercase tracking-wide ${!validateOtpCode(code) ? 'text-[#111518]' : 'text-slate-500 dark:text-slate-400'}`}
                  nativeID="admin-totp-gate-modal-confirm-label"
                  testID="admin-totp-gate-modal-confirm-label"
                >
                  Confirmar
                </Text>
              )}
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
