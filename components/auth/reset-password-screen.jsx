import { useEffect, useState } from 'react';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { InputField } from '../forms/fields.jsx';
import { OtpInput } from '../forms/otp-input.jsx';
import { AuthLink } from './auth-link.jsx';
import { AuthShell, useAuthLeave } from './auth-shell.jsx';
import { AuthSubmitButton } from './auth-submit-button.jsx';
import { PasswordRequirementsList, StrengthBar } from '../forms/password-strength.jsx';
import { forgotPassword, resetPassword } from '../../services/password.js';
import { validateOtpCode } from '../../utils/otp-validators.js';
import { PASSWORD_MAX_LENGTH, checkPasswordRequirements, isPasswordValid } from '../../utils/password-validators.js';

function ResetPasswordForm({ email }) {
  const router = useRouter();
  const leave = useAuthLeave();

  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setTimeout(() => setResendCooldown((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const touch = (field) => setTouched((prev) => ({ ...prev, [field]: true }));

  const codeError = touched.code ? validateOtpCode(code) : null;
  const passwordReqs = checkPasswordRequirements(password);
  const passwordValid = isPasswordValid(password);
  const passwordsMatch = password === confirmPassword && confirmPassword.length > 0;
  const canSubmit = !validateOtpCode(code) && passwordValid && passwordsMatch;

  const handleSubmit = async () => {
    if (loading) return;
    touch('code');
    touch('password');
    touch('confirm');
    if (!canSubmit) return;

    setLoading(true);
    try {
      await resetPassword({ email, code, newPassword: password, confirmPassword });
      Toast.show({ type: 'success', text1: '¡Contraseña actualizada!', text2: 'Ya podés iniciar sesión.' });
      leave(() => router.replace('/login'));
    } catch (error) {
      Toast.show({ type: 'error', text1: 'No pudimos cambiar la contraseña', text2: error.message || 'No se pudo restablecer la contraseña.' });
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resending || resendCooldown > 0) return;
    setResending(true);
    try {
      await forgotPassword(email);
      Toast.show({ type: 'success', text1: 'Código reenviado', text2: 'Si el email está registrado, te enviamos un código nuevo.' });
      setResendCooldown(30);
    } catch {
      Toast.show({ type: 'error', text1: 'Error de conexión', text2: 'Intentá de nuevo más tarde.' });
    } finally {
      setResending(false);
    }
  };

  return (
    <>
      <OtpInput error={codeError} label="Código" onChange={(v) => { setCode(v); touch('code'); }} value={code} />

          <InputField
            autoComplete="new-password"
            label="Nueva contraseña"
            onBlur={() => touch('password')}
            onChange={(v) => { if (v.length <= PASSWORD_MAX_LENGTH) setPassword(v); }}
            onToggleSecure={() => setShowPassword((v) => !v)}
            placeholder="Tu nueva contraseña"
            returnKeyType="next"
            secureTextEntry={!showPassword}
            showSecure={showPassword}
            textContentType="newPassword"
            value={password}
          />
          <InputField
            autoComplete="new-password"
            error={touched.confirm && !passwordsMatch && confirmPassword.length > 0 ? 'Las contraseñas no coinciden.' : null}
            label="Confirmar contraseña"
            onBlur={() => touch('confirm')}
            onChange={setConfirmPassword}
            onToggleSecure={() => setShowConfirm((v) => !v)}
            placeholder="Repetí tu nueva contraseña"
            returnKeyType="done"
            secureTextEntry={!showConfirm}
            showSecure={showConfirm}
            textContentType="newPassword"
            value={confirmPassword}
          />

      <PasswordRequirementsList reqs={passwordReqs} />
      <StrengthBar password={password} />

      <AuthSubmitButton className="mt-4" idPrefix="reset-password-screen" label="Restablecer contraseña" loading={loading} onPress={handleSubmit} />

      <AuthLink
        action={resendCooldown > 0 || resending ? null : 'Reenviar'}
        className="mt-3"
        disabled={resending || resendCooldown > 0}
        idPrefix="reset-password-screen-resend"
        onPress={handleResend}
        question={resending ? 'Reenviando…' : resendCooldown > 0 ? `Podés reenviar en ${resendCooldown} s` : '¿No te llegó el código?'}
      />
    </>
  );
}

export function ResetPasswordScreen() {
  const { email } = useLocalSearchParams();
  // Sin email no se pasó por el pedido del código. Va con <Redirect> y no con
  // router.replace() en un efecto: en una carga en frío corre antes de que
  // termine de montar el navegador raíz.
  if (!email) return <Redirect href="/forgot-password" />;
  return (
    <AuthShell aside="Un código y volvés a la pista" subtitle={`Lo mandamos a ${email}. Vence a los 10 minutos.`} title="Ingresá el código">
      <ResetPasswordForm email={email} />
    </AuthShell>
  );
}
