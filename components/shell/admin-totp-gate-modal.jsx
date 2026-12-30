import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useTotpStatus, useVerifyTotp } from '../../hooks/use-totp.js';
import { OtpInput } from '../forms/otp-input.jsx';
import { TotpEnrollmentForm } from '../shared/totp-enrollment-form.jsx';
import { validateOtpCode } from '../../utils/otp-validators.js';

// Se interpone entre "Administración" y enterAdminMode() SIEMPRE (D9,
// modulo-administrador-sistema, decisión del usuario 2026-12-19): sin 2FA
// configurado todavía, el alta (QR + confirmación) es OBLIGATORIA acá
// mismo, en el momento de querer entrar -- no hay forma de entrar al modo
// admin sin pasar por esto al menos una vez. Con 2FA ya activo, solo pide
// el código (sin QR). Mismo patrón backdrop+card que
// discard-changes-modal.jsx (sin lista scrolleable adentro).
export function AdminTotpGateModal({ visible, userId, onCancel, onVerified }) {
  const colors = useThemeColors();
  const { active, loading } = useTotpStatus(userId);
  const verifyMutation = useVerifyTotp(userId);
  const [code, setCode] = useState('');
  const [touched, setTouched] = useState(false);

  const codeError = touched ? validateOtpCode(code) : null;

  const resetVerifyState = () => {
    setCode('');
    setTouched(false);
    verifyMutation.reset();
  };

  const handleClose = () => {
    resetVerifyState();
    onCancel();
  };

  const handleVerified = () => {
    resetVerifyState();
    onVerified();
  };

  const handleConfirm = async () => {
    setTouched(true);
    if (validateOtpCode(code)) return;

    try {
      await verifyMutation.mutateAsync(code);
      handleVerified();
    } catch {
      // El mensaje de error ya se muestra debajo del campo (ver abajo) --
      // nada más que hacer acá, el usuario reintenta sin cerrar el modal.
    }
  };

  const serverError = verifyMutation.isError ? 'Código inválido. Probá de nuevo.' : null;
  const title = !loading && !active ? 'Configurá la verificación en dos pasos' : 'Verificación en dos pasos';

  return (
    <Modal animationType="fade" nativeID="admin-totp-gate-modal" onRequestClose={handleClose} testID="admin-totp-gate-modal" transparent visible={visible}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-4" nativeID="admin-totp-gate-modal-backdrop" onPress={handleClose} testID="admin-totp-gate-modal-backdrop">
        <Pressable className="w-full max-w-sm rounded-2xl border border-line-light bg-surface-light p-6 shadow-xl dark:border-slate-800 dark:bg-surface" nativeID="admin-totp-gate-modal-card" onPress={() => {}} testID="admin-totp-gate-modal-card">
          <View className="mb-3 flex-row items-center gap-2" nativeID="admin-totp-gate-modal-header" testID="admin-totp-gate-modal-header">
            <MaterialCommunityIcons color={colors.accent} name="shield-key-outline" size={20} />
            <Text className="text-lg font-bold text-on-light dark:text-white" nativeID="admin-totp-gate-modal-title" testID="admin-totp-gate-modal-title">{title}</Text>
          </View>

          {loading && (
            <View className="items-center py-4" nativeID="admin-totp-gate-modal-loading" testID="admin-totp-gate-modal-loading">
              <ActivityIndicator color={colors.accent} size="small" />
            </View>
          )}

          {!loading && !active && (
            <>
              <Text className="mb-1 text-sm leading-5 text-muted-light dark:text-slate-300" nativeID="admin-totp-gate-modal-first-time-notice" testID="admin-totp-gate-modal-first-time-notice">
                Todavía no configuraste la verificación en dos pasos. Es obligatoria para entrar al modo administración.
              </Text>
              <TotpEnrollmentForm idPrefix="admin-totp-gate-modal-enrollment" onCancel={handleClose} onVerified={handleVerified} userId={userId} />
            </>
          )}

          {!loading && active && (
            <>
              <Text className="mb-4 text-sm leading-5 text-muted-light dark:text-slate-300" nativeID="admin-totp-gate-modal-description" testID="admin-totp-gate-modal-description">
                Ingresá el código de tu app autenticadora para entrar al modo administración.
              </Text>

              <OtpInput error={codeError ?? serverError} label="Código" onChange={(v) => { setCode(v); setTouched(true); }} value={code} />

              <View className="flex-row gap-3" nativeID="admin-totp-gate-modal-actions" testID="admin-totp-gate-modal-actions">
                <Pressable
                  className="h-11 flex-1 items-center justify-center rounded-xl border border-line-light hover:bg-surface-light-3 active:opacity-70 dark:border-slate-700 dark:hover:bg-slate-800"
                  disabled={verifyMutation.isPending}
                  nativeID="admin-totp-gate-modal-cancel-button"
                  onPress={handleClose}
                  testID="admin-totp-gate-modal-cancel-button"
                >
                  <Text className="text-sm font-semibold text-on-light dark:text-slate-200" nativeID="admin-totp-gate-modal-cancel-label" testID="admin-totp-gate-modal-cancel-label">Cancelar</Text>
                </Pressable>
                <Pressable
                  className={`h-11 flex-1 items-center justify-center rounded-xl ${!validateOtpCode(code) ? 'bg-primary hover:bg-primary-hover' : 'bg-surface-light-2 dark:bg-slate-800'} active:bg-primary-press`}
                  disabled={verifyMutation.isPending}
                  nativeID="admin-totp-gate-modal-confirm-button"
                  onPress={handleConfirm}
                  testID="admin-totp-gate-modal-confirm-button"
                >
                  {verifyMutation.isPending ? (
                    <ActivityIndicator color={colors.onPrimary} size="small" />
                  ) : (
                    <Text
                      className={`text-sm font-semibold ${!validateOtpCode(code) ? 'text-on-primary' : 'text-muted-light dark:text-slate-400'}`}
                      nativeID="admin-totp-gate-modal-confirm-label"
                      testID="admin-totp-gate-modal-confirm-label"
                    >
                      Confirmar
                    </Text>
                  )}
                </Pressable>
              </View>
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
