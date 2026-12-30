import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { InputField, Row, Col } from '../forms/fields.jsx';
import { OtpInput } from '../forms/otp-input.jsx';
import { useThemeColors } from '../../theme/colors.js';
import { AuthCardShell } from './auth-card-shell.jsx';
import { AuthSubmitButton } from './auth-submit-button.jsx';
import { PasswordRequirementsList, StrengthBar } from '../forms/password-strength.jsx';
import { forgotPassword, resetPassword } from '../../services/password.js';
import { validateOtpCode } from '../../utils/otp-validators.js';
import { isWeb } from '../../utils/platform.js';
import { PASSWORD_MAX_LENGTH, checkPasswordRequirements, isPasswordValid } from '../../utils/password-validators.js';

export function ResetPasswordScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const { email } = useLocalSearchParams();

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

  // Deep-link directo a /reset-password sin pasar por /forgot-password (sin
  // email en los params) — no hay contexto para mostrar nada, se redirige.
  // <Redirect> (no router.replace() en un useEffect) porque esto puede
  // ejecutarse en el primer render de una carga en frío, antes de que el
  // root navigator termine de montar — Redirect maneja esa espera
  // internamente, un router.replace() imperativo ahí tira "Attempted to
  // navigate before mounting the Root Layout component".
  if (!email) return <Redirect href="/forgot-password" />;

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
      router.replace('/login');
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Error', text2: error.message || 'No se pudo restablecer la contraseña.' });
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
    <AuthCardShell cardClassName={isWeb ? 'max-w-4xl py-8 px-6' : 'max-w-md py-8 px-6'}>
      <Text
        style={{ fontFamily: 'Orbitron_700Bold' }}
        className="mb-1 text-center text-2xl text-on-light dark:text-white"
        nativeID="reset-password-screen-title"
        testID="reset-password-screen-title"
      >
        Ingresá el código
      </Text>
      <Text
        className="mb-8 pt-1 text-center text-sm text-muted-light dark:text-slate-400"
        nativeID="reset-password-screen-subtitle"
        testID="reset-password-screen-subtitle"
      >
        Ingresá el código de 6 dígitos que enviamos a{' '}
        <Text className="font-semibold text-on-light dark:text-slate-200" nativeID="reset-password-screen-subtitle-email" testID="reset-password-screen-subtitle-email">
          {email}
        </Text>
        {' '}junto con tu nueva contraseña. El código vence a los 10 minutos.
      </Text>

      <OtpInput error={codeError} label="Código" onChange={(v) => { setCode(v); touch('code'); }} value={code} />

      <Row>
        <Col>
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
        </Col>
        <Col>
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
        </Col>
      </Row>

      <PasswordRequirementsList reqs={passwordReqs} />
      <StrengthBar password={password} />

      <AuthSubmitButton className="mt-8" idPrefix="reset-password-screen" label="Restablecer contraseña" loading={loading} onPress={handleSubmit} />

      <Pressable
        accessibilityState={{ busy: resending, disabled: resending || resendCooldown > 0 }}
        className="mt-6 flex-row items-center justify-center gap-2 py-1 hover:opacity-70 active:opacity-70"
        disabled={resending || resendCooldown > 0}
        onPress={handleResend}
        nativeID="reset-password-screen-resend-button"
        testID="reset-password-screen-resend-button"
      >
        {resending ? <ActivityIndicator color={colors.accent} size="small" /> : null}
        <Text className="text-sm text-muted-light dark:text-slate-400" nativeID="reset-password-screen-resend-label" testID="reset-password-screen-resend-label">
          {resending
            ? 'Reenviando…'
            : resendCooldown > 0
              ? `Podés reenviar en ${resendCooldown}s`
              : '¿No recibiste el código? Reenviar'}
        </Text>
      </Pressable>
    </AuthCardShell>
  );
}
