import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import Toast from 'react-native-toast-message';
import { useThemeColors } from '../../theme/colors.js';
import { useEnrollTotp, useVerifyTotp } from '../../hooks/use-totp.js';
import { OtpInput } from '../forms/otp-input.jsx';
import { validateOtpCode } from '../../utils/otp-validators.js';
import { notifySuccess, notifyError } from '../../utils/haptics.js';

// Alta/reconfiguración del segundo factor (TOTP, D9 de
// modulo-administrador-sistema): QR + secreto manual + confirmación de 6
// dígitos. Compartido entre la pestaña "Seguridad" de Mi Perfil
// (reconfigurar un secreto ya activo) y el gate de entrada al modo admin
// (alta obligatoria la primera vez, ver admin-totp-gate-modal.jsx) -- misma
// UI, solo cambia quién la monta y qué pasa al verificar con éxito.
//
// Arranca el enroll solo al montarse -- quien lo monta ya es la acción
// deliberada (tocar "Reconfigurar", o intentar entrar al modo admin sin
// tenerlo configurado todavía), no hace falta un botón "Generar código"
// intermedio.
export function TotpEnrollmentForm({ userId, idPrefix, onVerified, onCancel }) {
  const colors = useThemeColors();
  const enrollMutation = useEnrollTotp(userId);
  const verifyMutation = useVerifyTotp(userId);
  const [enrollment, setEnrollment] = useState(null);
  const [enrollError, setEnrollError] = useState(null);
  const [code, setCode] = useState('');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    let cancelled = false;
    enrollMutation.mutateAsync()
      .then((result) => { if (!cancelled) setEnrollment(result); })
      .catch((error) => { if (!cancelled) setEnrollError(error.message || 'No se pudo generar el segundo factor.'); });
    return () => { cancelled = true; };
    // Una sola vez al montar -- un remount (userId/idPrefix distintos) es lo
    // único que debería generar un secreto nuevo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const codeError = touched ? validateOtpCode(code) : null;

  const handleVerify = async () => {
    setTouched(true);
    if (validateOtpCode(code)) return;

    try {
      await verifyMutation.mutateAsync(code);
      notifySuccess();
      Toast.show({ type: 'success', text1: 'Verificación en dos pasos activada', text2: 'Te vamos a pedir un código cada vez que entres al modo administración.' });
      onVerified();
    } catch (error) {
      notifyError();
      Toast.show({ type: 'error', text1: 'Código inválido', text2: error.message || 'Revisá el código e intentá de nuevo.' });
    }
  };

  if (enrollError) {
    return (
      <Text className="text-sm text-red-600 dark:text-red-400" nativeID={`${idPrefix}-error`} testID={`${idPrefix}-error`}>
        {enrollError}
      </Text>
    );
  }

  if (!enrollment) {
    return (
      <View className="items-center py-4" nativeID={`${idPrefix}-loading`} testID={`${idPrefix}-loading`}>
        <ActivityIndicator color={colors.primary} size="small" />
      </View>
    );
  }

  return (
    <View nativeID={idPrefix} testID={idPrefix}>
      <Text className="mb-3 text-sm text-slate-700 dark:text-slate-200" nativeID={`${idPrefix}-instructions`} testID={`${idPrefix}-instructions`}>
        Escaneá este código con tu app autenticadora y confirmá con el código de 6 dígitos que te muestre.
      </Text>

      {enrollment.otpauthUrl && (
        // Fondo blanco fijo (sin dark:) a propósito -- un QR lo lee la
        // cámara del teléfono, no el tema de la app, y el contraste
        // negro-sobre-blanco es el que mejor garantiza una lectura
        // confiable en cualquier luz.
        <View className="mb-3 items-center justify-center self-center rounded-xl bg-white p-3" nativeID={`${idPrefix}-qr-wrapper`} testID={`${idPrefix}-qr-wrapper`}>
          <QRCode size={180} value={enrollment.otpauthUrl} />
        </View>
      )}

      {enrollment.secret && (
        <View className="mb-4 items-center" nativeID={`${idPrefix}-manual-secret-row`} testID={`${idPrefix}-manual-secret-row`}>
          <Text className="text-xs text-slate-500 dark:text-slate-400" nativeID={`${idPrefix}-manual-secret-label`} testID={`${idPrefix}-manual-secret-label`}>
            ¿No podés escanear? Cargá este código manualmente:
          </Text>
          <Text className="mt-1 text-sm font-semibold tracking-widest text-slate-900 dark:text-white" nativeID={`${idPrefix}-manual-secret-value`} testID={`${idPrefix}-manual-secret-value`}>
            {enrollment.secret}
          </Text>
        </View>
      )}

      <OtpInput error={codeError} label="Código de verificación" onChange={(v) => { setCode(v); setTouched(true); }} value={code} />

      <View className="flex-row gap-3" nativeID={`${idPrefix}-actions`} testID={`${idPrefix}-actions`}>
        {onCancel && (
          <Pressable
            className="h-12 flex-1 flex-row items-center justify-center rounded-full bg-slate-100 active:opacity-80 hover:opacity-90 dark:bg-slate-800"
            disabled={verifyMutation.isPending}
            nativeID={`${idPrefix}-cancel-button`}
            onPress={onCancel}
            testID={`${idPrefix}-cancel-button`}
          >
            <Text className="text-sm font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-200" nativeID={`${idPrefix}-cancel-label`} testID={`${idPrefix}-cancel-label`}>
              Cancelar
            </Text>
          </Pressable>
        )}
        <Pressable
          className={`h-12 flex-1 flex-row items-center justify-center gap-2 rounded-full ${!validateOtpCode(code) ? 'bg-primary hover:opacity-90' : 'bg-slate-100 dark:bg-slate-800'} active:opacity-80`}
          disabled={verifyMutation.isPending}
          nativeID={`${idPrefix}-confirm-button`}
          onPress={handleVerify}
          testID={`${idPrefix}-confirm-button`}
        >
          {verifyMutation.isPending ? (
            <ActivityIndicator color={colors.onPrimary} size="small" />
          ) : (
            <Text
              className={`text-sm font-semibold uppercase tracking-wide ${!validateOtpCode(code) ? 'text-[#111518]' : 'text-slate-500 dark:text-slate-400'}`}
              nativeID={`${idPrefix}-confirm-label`}
              testID={`${idPrefix}-confirm-label`}
            >
              Confirmar
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}
