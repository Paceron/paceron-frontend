import { useState } from 'react';
import { useRouter } from 'expo-router';
import Animated, { LinearTransition } from 'react-native-reanimated';
import Toast from 'react-native-toast-message';
import { AuthField } from './auth-field.jsx';
import { AuthLink } from './auth-link.jsx';
import { AuthShell, useAuthLeave } from './auth-shell.jsx';
import { AuthSubmitButton } from './auth-submit-button.jsx';
import { forgotPassword } from '../../services/password.js';
import { validateEmailFormat, isDisposableEmail } from '../../utils/email-validators.js';

function validateEmail(value) {
  if (!value) return 'El email es requerido.';
  if (!validateEmailFormat(value)) return 'El formato del email no es válido.';
  if (isDisposableEmail(value)) return 'No se permiten emails temporales o de un solo uso.';
  return null;
}

function ForgotPasswordForm() {
  const router = useRouter();
  const leave = useAuthLeave();

  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);

  const emailError = touched ? validateEmail(email) : null;
  const canSubmit = !validateEmail(email);

  const handleSubmit = async () => {
    if (loading) return;
    setTouched(true);
    if (!canSubmit) return;

    setLoading(true);
    try {
      await forgotPassword(email);
      // El backend siempre responde el mismo mensaje genérico (no revela si
      // el email existe) — cualquier 200 se trata como éxito visual.
      leave(() => router.push({ pathname: '/reset-password', params: { email } }));
    } catch {
      Toast.show({ type: 'error', text1: 'Error de conexión', text2: 'Intentá de nuevo más tarde.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AuthField
        autoCapitalize="none"
        autoComplete="email"
        className="mb-6"
        error={emailError}
        idPrefix="forgot-password-screen-email"
        keyboardType="email-address"
        label="Email"
        onBlur={() => setTouched(true)}
        onChangeText={setEmail}
        onSubmitEditing={handleSubmit}
        returnKeyType="done"
        success={touched && canSubmit}
        textContentType="emailAddress"
        value={email}
      />
      <Animated.View layout={LinearTransition.duration(200)} nativeID="forgot-password-screen-actions" testID="forgot-password-screen-actions">
        <AuthSubmitButton idPrefix="forgot-password-screen" label="Enviar código" loading={loading} onPress={handleSubmit} />
        <AuthLink action="Iniciá sesión" className="mt-3" idPrefix="forgot-password-screen-login-link" onPress={() => leave(() => router.replace('/login'))} question="¿Te acordaste?" />
      </Animated.View>
    </>
  );
}

export function ForgotPasswordScreen() {
  return (
    <AuthShell aside="Un código y volvés a la pista" subtitle="Si tu email está registrado, te mandamos un código de 6 dígitos para elegir una contraseña nueva." title="Recuperar contraseña">
      <ForgotPasswordForm />
    </AuthShell>
  );
}
