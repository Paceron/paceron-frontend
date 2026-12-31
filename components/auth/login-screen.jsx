import { useCallback, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, { LinearTransition } from 'react-native-reanimated';
import Toast from 'react-native-toast-message';
import { useThemeColors } from '../../theme/colors.js';
import { validateEmailFormat, isDisposableEmail } from '../../utils/email-validators.js';
import { normalizeAuthReturnTo } from '../../utils/auth-return-to.js';
import { useAuthStore } from '../../store/auth-store.js';
import { prefetchHomeCriticalQueries } from '../../utils/home-prefetch.js';
import { AuthField } from './auth-field.jsx';
import { AuthLink } from './auth-link.jsx';
import { AuthShell, useAuthLeave } from './auth-shell.jsx';
import { AuthSubmitButton } from './auth-submit-button.jsx';

// --- Login form ---

function LoginForm() {
  const router = useRouter();
  const leave = useAuthLeave();
  const passwordRef = useRef(null);
  const params = useLocalSearchParams();
  const returnTo = normalizeAuthReturnTo(params.returnTo);
  const queryClient = useQueryClient();
  const colors = useThemeColors();
  const { login } = useAuthStore();

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState(null);
  const [emailTouched, setEmailTouched] = useState(false);

  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState(null);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);

  const validateEmail = useCallback((value) => {
    if (!value) return 'El email es requerido.';
    if (!validateEmailFormat(value)) return 'El formato del email no es válido.';
    if (isDisposableEmail(value)) return 'No se permiten emails temporales o de un solo uso.';
    return null;
  }, []);

  const handleEmailChange = (value) => {
    setEmail(value);
    if (emailTouched) setEmailError(validateEmail(value));
  };

  const handleEmailBlur = () => {
    setEmailTouched(true);
    setEmailError(validateEmail(email));
  };

  const emailOk = !emailError && emailTouched && email.length > 0;

  const handlePasswordChange = (value) => {
    setPassword(value);
    if (passwordTouched) setPasswordError(value ? null : 'La contraseña es requerida.');
  };

  const handlePasswordBlur = () => {
    setPasswordTouched(true);
    setPasswordError(password ? null : 'La contraseña es requerida.');
  };

  const handleSubmit = async () => {
    if (loading) return;
    setEmailTouched(true);
    const err = validateEmail(email);
    if (err) { setEmailError(err); return; }
    setPasswordTouched(true);
    if (!password) {
      setPasswordError('La contraseña es requerida.');
      return;
    }
    setPasswordError(null);

    setLoading(true);
    try {
      const result = await login(email, password);
      if (result.success) {
        const { activeRole: nextRole, userId: nextUserId } = useAuthStore.getState();
        setLoading(false);
        leave(() => router.replace(returnTo));
        void prefetchHomeCriticalQueries(queryClient, { role: nextRole, userId: nextUserId });
        setTimeout(() => {
          Toast.show({ type: 'success', text1: '¡Bienvenido de nuevo!', text2: 'Iniciaste sesión correctamente.' });
        }, 0);
      } else {
        Toast.show({
          type: 'error',
          text1: 'No pudimos iniciar sesión',
          text2: result.error || 'El email o la contraseña son incorrectos.',
        });
      }
    } catch {
      Toast.show({
        type: 'error',
        text1: 'Error de conexión',
        text2: 'Intentá de nuevo más tarde.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Email */}
      <AuthField
        autoCapitalize="none"
        autoComplete="email"
        error={emailError}
        idPrefix="login-screen-email"
        keyboardType="email-address"
        label="Email"
        onBlur={handleEmailBlur}
        onChangeText={handleEmailChange}
        onSubmitEditing={() => passwordRef.current?.focus()}
        returnKeyType="next"
        success={emailOk}
        textContentType="emailAddress"
        value={email}
        trailing={emailTouched && (
          <View className="px-3" nativeID="login-screen-email-status-icon-wrapper" testID="login-screen-email-status-icon-wrapper">
            {emailError
              ? <MaterialCommunityIcons color={colors.error} name="alert-circle-outline" size={18} />
              : <MaterialCommunityIcons color={colors.accent} name="check-circle-outline" size={18} />
            }
          </View>
        )}
      />

      {/* Password */}
      <AuthField
        autoComplete="password"
        error={passwordError}
        idPrefix="login-screen-password"
        inputRef={passwordRef}
        label="Contraseña"
        onBlur={handlePasswordBlur}
        onChangeText={handlePasswordChange}
        onSubmitEditing={handleSubmit}
        returnKeyType="done"
        secureTextEntry={!showPassword}
        textContentType="password"
        value={password}
        className="mb-6"
        trailing={
          <Pressable accessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} accessibilityRole="button" accessibilityState={{ checked: showPassword }} className="mr-1 h-10 w-10 items-center justify-center rounded-lg hover:bg-surface-light-3 active:opacity-70 dark:hover:bg-slate-800" hitSlop={4} onPress={() => setShowPassword((v) => !v)} nativeID="login-screen-password-toggle-button" testID="login-screen-password-toggle-button">
            <MaterialCommunityIcons
              color={colors.onSurfaceVariant}
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
            />
          </Pressable>
        }
      />

      {/* Lo que sigue se desliza solo cuando un campo de arriba crece por un
          error (AuthField ya anima su propio layout) — este wrapper hace que
          el conjunto de abajo también se reacomode animado, en vez de saltar. */}
      <Animated.View layout={LinearTransition.duration(200)} nativeID="login-screen-actions" testID="login-screen-actions">
        <AuthSubmitButton idPrefix="login-screen" label="Ingresar" loading={loading} onPress={handleSubmit} />

        <AuthLink className="mt-3" idPrefix="login-screen-forgot-password" onPress={() => leave(() => router.push('/forgot-password'))} question="¿Olvidaste tu contraseña?" />
        <AuthLink action="Registrate" idPrefix="login-screen-register-link" onPress={() => leave(() => router.push(returnTo === '/' ? '/register' : { pathname: '/register', params: { returnTo } }))} question="¿No tenés cuenta?" />
      </Animated.View>
    </>
  );
}

// --- Screen ---

export function LoginScreen() {
  return (
    <AuthShell aside="La semana de tu equipo te está esperando" subtitle="Entrá con tu email y tu contraseña." title="Iniciar sesión">
      <LoginForm />
    </AuthShell>
  );
}
