import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeInLeft, FadeInRight, useReducedMotion } from 'react-native-reanimated';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { validateEmailFormat, isDisposableEmail } from '../../utils/email-validators.js';
import { normalizeAuthReturnTo } from '../../utils/auth-return-to.js';
import { PASSWORD_MAX_LENGTH, checkPasswordRequirements, isPasswordValid } from '../../utils/password-validators.js';
import { validateBirthDate } from '../../utils/date-validators.js';
import { validateDNI } from '../../utils/dni-validators.js';
import { toRegisterPayload } from '../../services/normalizers.js';
import { toAddressFormFields } from '../../utils/location-to-address-fields.js';
import { useAuthStore } from '../../store/auth-store.js';
import { prefetchHomeCriticalQueries } from '../../utils/home-prefetch.js';
import { isWeb } from '../../utils/platform.js';
import { Row, Col, DateField, InputField } from '../forms/fields.jsx';
import { LocationPicker } from '../shared/location-picker';
import { Button } from '../shared/button.jsx';
import { ProgressBar } from '../shared/progress-bar.jsx';
import { AuthLink } from './auth-link.jsx';
import { AuthShell, useAuthLeave } from './auth-shell.jsx';
import { AuthSubmitButton } from './auth-submit-button.jsx';
import { StrengthBar, PasswordRequirementsList } from '../forms/password-strength.jsx';
import { CheckboxField } from '../forms/checkbox-field.jsx';
import { TermsModal } from '../legal/terms-modal.jsx';

// Qué pide cada paso. `fields` son los que se marcan al intentar avanzar.
const STEPS = [
  { id: 'personal', title: 'Tus datos', fields: ['firstName', 'lastName', 'birthDate', 'dni'] },
  { id: 'contact', title: 'Contacto', fields: ['email'] },
  { id: 'password', title: 'Contraseña', fields: ['password', 'confirm', 'terms'] },
];

function StepHeader({ step }) {
  return (
    <View className="mb-6" nativeID="register-screen-steps" testID="register-screen-steps">
      <View className="flex-row gap-1.5" nativeID="register-screen-steps-bars" testID="register-screen-steps-bars">
        {STEPS.map((item, index) => (
          <View className="flex-1" key={item.id} nativeID={`register-screen-step-${item.id}`} testID={`register-screen-step-${item.id}`}>
            <ProgressBar nativeID={`register-screen-step-${item.id}-bar`} percent={index <= step ? 100 : 0} testID={`register-screen-step-${item.id}-bar`} tone="accent" />
          </View>
        ))}
      </View>
      <Text accessibilityLiveRegion="polite" className="mt-2.5 text-[13px] text-muted-light dark:text-slate-300" nativeID="register-screen-steps-label" testID="register-screen-steps-label">
        Paso {step + 1} de {STEPS.length}: <Text className="font-bold text-on-light dark:text-white" nativeID="register-screen-steps-title" testID="register-screen-steps-title">{STEPS[step].title}</Text>
      </Text>
    </View>
  );
}

function RegisterForm() {
  const router = useRouter();
  const leave = useAuthLeave();
  const reducedMotion = useReducedMotion();
  const params = useLocalSearchParams();
  const returnTo = normalizeAuthReturnTo(params.returnTo);
  const queryClient = useQueryClient();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dni, setDni] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneContact, setPhoneContact] = useState('');

  // `forward` decide de qué lado entra el paso.
  const [{ step, forward }, setPosition] = useState({ step: 0, forward: true });

  const [locationValue, setLocationValue] = useState(null);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(false);

  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showTerms, setShowTerms] = useState(false);

  const [touched, setTouched] = useState({});
  const touch = (field) => setTouched((prev) => ({ ...prev, [field]: true }));

  const emailError = touched.email && !email
    ? 'El email es requerido.'
    : touched.email && !validateEmailFormat(email)
    ? 'El formato del email no es válido.'
    : touched.email && isDisposableEmail(email)
    ? 'No se permiten emails temporales o de un solo uso.'
    : null;

  const dniError = touched.dni && validateDNI(dni);
  const dateError = touched.birthDate && validateBirthDate(birthDate);

  const passwordReqs = checkPasswordRequirements(password);
  const passwordValid = isPasswordValid(password);
  const passwordsMatch = password === confirmPassword && confirmPassword.length > 0;

  const stepOk = [
    firstName.trim().length > 0 && lastName.trim().length > 0 && !validateDNI(dni) && !validateBirthDate(birthDate),
    validateEmailFormat(email) && !isDisposableEmail(email),
    passwordValid && passwordsMatch && termsAccepted,
  ];

  const termsError =
    touched.terms && !termsAccepted
      ? 'Tenés que aceptar los términos para crear la cuenta.'
      : null;

  const goTo = (next) => setPosition({ step: next, forward: next > step });
  const touchStep = (index) => setTouched((prev) => ({ ...prev, ...Object.fromEntries(STEPS[index].fields.map((field) => [field, true])) }));

  const handleNext = () => {
    touchStep(step);
    if (stepOk[step]) goTo(step + 1);
  };

  const handleSubmit = async () => {
    if (loading) return;
    touchStep(step);
    const pending = stepOk.indexOf(false);
    if (pending !== -1) {
      if (pending !== step) {
        touchStep(pending);
        goTo(pending);
      }
      return;
    }

    setLoading(true);
    try {
      const { register } = useAuthStore.getState();
      const result = await register(
        toRegisterPayload({
          firstName,
          lastName,
          dni,
          birthDate,
          email,
          phone,
          phoneContact,
          ...toAddressFormFields(locationValue),
          password,
        }),
      );
      if (result.success) {
        const { activeRole: nextRole, userId: nextUserId } = useAuthStore.getState();
        setLoading(false);
        leave(() => router.replace(returnTo));
        void prefetchHomeCriticalQueries(queryClient, { role: nextRole, userId: nextUserId });
        setTimeout(() => {
          Toast.show({ type: 'success', text1: '¡Cuenta creada!', text2: 'Bienvenido a Paceron.' });
        }, 0);
      } else {
        Toast.show({ type: 'error', text1: 'No pudimos crear tu cuenta', text2: result.error || 'Revisá los datos y probá de nuevo.' });
        // El backend no dice qué campo falló: si nombra el email, se vuelve a ese paso.
        if (/email|correo/i.test(result.error ?? '')) goTo(1);
      }
    } catch {
      Toast.show({ type: 'error', text1: 'Error de conexión', text2: 'Intentá de nuevo más tarde.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <StepHeader step={step} />
      <Animated.View entering={reducedMotion ? undefined : (forward ? FadeInRight : FadeInLeft).duration(260)} key={step} nativeID="register-screen-step-body" testID="register-screen-step-body">
        {step === 0 ? (
          <>
        <Row>
          <Col>
            <InputField
              autoCapitalize="words"
              autoComplete="given-name"
              error={touched.firstName && !firstName.trim() ? 'El nombre es requerido.' : null}
              label="Nombre"
              required
              onBlur={() => touch('firstName')}
              onChange={setFirstName}
              placeholder="Tu nombre"
              returnKeyType="next"
              textContentType="givenName"
              touched={touched.firstName}
              value={firstName}
            />
          </Col>
          <Col>
            <InputField
              autoCapitalize="words"
              autoComplete="family-name"
              error={touched.lastName && !lastName.trim() ? 'Los apellidos son requeridos.' : null}
              label="Apellidos"
              required
              onBlur={() => touch('lastName')}
              onChange={setLastName}
              placeholder="Tus apellidos"
              returnKeyType="next"
              textContentType="familyName"
              touched={touched.lastName}
              value={lastName}
            />
          </Col>
        </Row>
        <Row>
          <Col flex={1.3}>
            <DateField
              error={typeof dateError === 'string' ? dateError : null}
              label="Fecha de nacimiento"
              required
              onBlur={() => touch('birthDate')}
              onChange={setBirthDate}
              touched={touched.birthDate}
              value={birthDate}
            />
          </Col>
          <Col>
            <InputField
              autoCapitalize="none"
              autoComplete="off"
              error={typeof dniError === 'string' ? dniError : null}
              keyboardType="number-pad"
              label="DNI"
              required
              onBlur={() => touch('dni')}
              onChange={(v) => setDni(v.replace(/\D/g, ''))}
              placeholder="Solo números"
              returnKeyType="next"
              touched={touched.dni}
              value={dni}
            />
          </Col>
        </Row>
          </>
        ) : null}
        {step === 1 ? (
          <>
        <InputField
          autoCapitalize="none"
          autoComplete="email"
          error={emailError}
          keyboardType="email-address"
          label="Email"
              required
          onBlur={() => touch('email')}
          onChange={setEmail}
          placeholder="tu@email.com"
          returnKeyType="next"
          textContentType="emailAddress"
          touched={touched.email}
          value={email}
        />
        <Row>
          <Col>
            {/* keyboardType="default", no "phone-pad": se espera +54XXXXXXXXX
                (ver placeholder) y el teclado numérico/dialer de "phone-pad"
                no tiene tecla "+" accesible de forma confiable en todos los
                dispositivos/teclados — bug real reportado, "+" no se podía
                escribir. El teclado default sí lo tiene siempre. */}
            <InputField
              autoCapitalize="none"
              autoComplete="tel"
              keyboardType="default"
              label="Teléfono"
              onChange={setPhone}
              placeholder="+54 11 1234 5678"
              returnKeyType="next"
              textContentType="telephoneNumber"
              value={phone}
            />
          </Col>
          <Col>
            {/* keyboardType="default" — mismo motivo que el campo "Teléfono" de arriba. */}
            <InputField
              autoCapitalize="none"
              autoComplete="tel"
              keyboardType="default"
              label="Teléfono de contacto"
              onChange={setPhoneContact}
              placeholder="Otro número de contacto"
              returnKeyType="next"
              textContentType="telephoneNumber"
              value={phoneContact}
            />
          </Col>
        </Row>
            <Text className="mb-1.5 text-sm font-semibold text-on-light dark:text-slate-200" nativeID="register-screen-address-label" testID="register-screen-address-label">Dirección (opcional)</Text>
            <LocationPicker onChange={setLocationValue} value={locationValue} variant="card" />
          </>
        ) : null}
        {step === 2 ? (
          <>
        <Row>
          <Col>
            <InputField
              autoComplete="new-password"
              label="Contraseña"
              required
              onBlur={() => touch('password')}
              onChange={(v) => { if (v.length <= PASSWORD_MAX_LENGTH) setPassword(v); }}
              onToggleSecure={() => setShowPassword((v) => !v)}
              placeholder="Tu contraseña"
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
              required
              onBlur={() => touch('confirm')}
              onChange={setConfirmPassword}
              onToggleSecure={() => setShowConfirm((v) => !v)}
              placeholder="Repetí tu contraseña"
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
      <CheckboxField
        checked={termsAccepted}
        error={termsError}
        idPrefix="register-screen-terms"
        onChange={setTermsAccepted}
      >
        <View
          className="flex-row flex-wrap items-center gap-1"
          nativeID="register-screen-terms-row"
          testID="register-screen-terms-row"
        >
          <Text
            className="text-sm text-muted-light dark:text-slate-300"
            nativeID="register-screen-terms-text"
            testID="register-screen-terms-text"
          >
            Acepto los
          </Text>
          <Pressable
            accessibilityLabel="Abrir Términos y Condiciones"
            accessibilityRole="link"
            className="py-1 active:opacity-70"
            nativeID="register-screen-terms-link"
            onKeyDown={
              isWeb
                ? (event) => {
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    event.preventDefault();
                    setShowTerms(true);
                  }
                : undefined
            }
            onPress={(event) => {
              event?.stopPropagation?.();
              setShowTerms(true);
            }}
            testID="register-screen-terms-link"
          >
            <Text
              className="text-sm font-semibold text-accent-deep dark:text-primary"
              nativeID="register-screen-terms-link-label"
              testID="register-screen-terms-link-label"
            >
              Términos y Condiciones
            </Text>
          </Pressable>
        </View>
      </CheckboxField>
          </>
        ) : null}
      </Animated.View>

      <TermsModal onClose={() => setShowTerms(false)} visible={showTerms} />

      <View className="mt-6 flex-row gap-3" nativeID="register-screen-actions" testID="register-screen-actions">
        {step > 0 ? <Button disabled={loading} icon="arrow-left" idPrefix="register-screen-back-step" label="Atrás" level="quiet" onPress={() => goTo(step - 1)} size="lg" /> : null}
        {step < STEPS.length - 1
          ? <Button className="flex-1" iconRight="arrow-right" idPrefix="register-screen-next-step" label="Siguiente" level="primary" onPress={handleNext} size="lg" />
          : <AuthSubmitButton className="flex-1" idPrefix="register-screen" label="Crear cuenta" loading={loading} onPress={handleSubmit} />}
      </View>
      <AuthLink action="Iniciá sesión" className="mt-3" idPrefix="register-screen-login-link" onPress={() => leave(() => router.push(returnTo === '/' ? '/login' : { pathname: '/login', params: { returnTo } }))} question="¿Ya tenés cuenta?" />
    </>
  );
}

export function RegisterScreen() {
  return (
    <AuthShell aside="Tres pasos y salís a correr" maxWidth={540} subtitle="Sirve para entrenar y para armar tu equipo." title="Crear cuenta">
      <RegisterForm />
    </AuthShell>
  );
}
