import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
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
import { SectionCard } from '../forms/section-card.jsx';
import { LocationPicker } from '../shared/location-picker';
import { AuthCardShell } from './auth-card-shell.jsx';
import { AuthSubmitButton } from './auth-submit-button.jsx';
import { StrengthBar, PasswordRequirementsList } from '../forms/password-strength.jsx';
import { CheckboxField } from '../forms/checkbox-field.jsx';
import { TermsModal } from '../legal/terms-modal.jsx';

export function RegisterScreen() {
  const router = useRouter();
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

  const [openSection, setOpenSection] = useState('personal');

  const toggleSection = (id) => {
    setOpenSection((prev) => (prev === id ? null : id));
  };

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

  const personalOk =
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    !validateDNI(dni) &&
    !validateBirthDate(birthDate) &&
    validateEmailFormat(email) &&
    !isDisposableEmail(email);
  const formValid = personalOk && passwordValid && passwordsMatch && termsAccepted;

  const termsError =
    touched.terms && !termsAccepted
      ? 'Debe aceptar los términos y condiciones para continuar.'
      : null;

  const handleSubmit = async () => {
    if (loading) return;
    touch('firstName');
    touch('lastName');
    touch('dni');
    touch('birthDate');
    touch('email');
    touch('password');
    touch('confirm');
    touch('terms');

    if (!formValid) {
      if (!personalOk) setOpenSection('personal');
      else if (!passwordValid || !passwordsMatch) setOpenSection('password');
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
        router.replace(returnTo);
        void prefetchHomeCriticalQueries(queryClient, { role: nextRole, userId: nextUserId });
        setTimeout(() => {
          Toast.show({ type: 'success', text1: '¡Cuenta creada!', text2: 'Bienvenido a Paceron.' });
        }, 0);
      } else {
        Toast.show({ type: 'error', text1: 'Error', text2: result.error || 'Error al crear la cuenta.' });
      }
    } catch {
      Toast.show({ type: 'error', text1: 'Error de conexión', text2: 'Intentá de nuevo más tarde.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCardShell cardClassName={isWeb ? 'max-w-4xl py-8 px-6' : 'max-w-md py-8 px-6'}>
      <Text style={{ fontFamily: 'Orbitron_700Bold' }} className="mb-1 text-center text-2xl text-on-light dark:text-white" nativeID="register-screen-title" testID="register-screen-title">Crear cuenta</Text>
      <Text className="mb-8 text-center text-sm text-muted-light dark:text-slate-400" nativeID="register-screen-subtitle" testID="register-screen-subtitle">
        Completá tus datos para registrarte en Paceron.
      </Text>

      <SectionCard collapsible collapsed={openSection !== 'personal'} icon="account-details" onToggle={() => toggleSection('personal')} scope="register-personal-section" title="Datos personales">
        <Row>
          <Col>
            <InputField
              autoCapitalize="words"
              autoComplete="given-name"
              error={touched.firstName && !firstName.trim() ? 'El nombre es requerido.' : null}
              label="Nombre *"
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
              label="Apellidos *"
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

        <InputField
          autoCapitalize="none"
          autoComplete="email"
          error={emailError}
          keyboardType="email-address"
          label="Email *"
          onBlur={() => touch('email')}
          onChange={setEmail}
          placeholder="tu@email.com"
          returnKeyType="next"
          textContentType="emailAddress"
          touched={touched.email}
          value={email}
        />

        <Row>
          <Col flex={1.3}>
            <DateField
              error={typeof dateError === 'string' ? dateError : null}
              label="Fecha de nacimiento *"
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
              label="DNI *"
              onBlur={() => touch('dni')}
              onChange={(v) => setDni(v.replace(/\D/g, ''))}
              placeholder="Solo números"
              returnKeyType="next"
              touched={touched.dni}
              value={dni}
            />
          </Col>
        </Row>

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
      </SectionCard>

      <SectionCard collapsible collapsed={openSection !== 'address'} icon="map-marker" onToggle={() => toggleSection('address')} scope="register-address-section" title="Dirección">
        <LocationPicker onChange={setLocationValue} value={locationValue} variant="card" />
      </SectionCard>

      <SectionCard collapsible collapsed={openSection !== 'password'} icon="lock-outline" onToggle={() => toggleSection('password')} scope="register-password-section" title="Contraseña">
        <Row>
          <Col>
            <InputField
              autoComplete="new-password"
              label="Contraseña *"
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
              label="Confirmar contraseña *"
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
      </SectionCard>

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

      <TermsModal onClose={() => setShowTerms(false)} visible={showTerms} />

      <AuthSubmitButton className="mt-8" idPrefix="register-screen" label="Crear cuenta" loading={loading} onPress={handleSubmit} />

      <Pressable className="mt-6 items-center py-1 hover:opacity-70" onPress={() => router.push(returnTo === '/' ? '/login' : { pathname: '/login', params: { returnTo } })} nativeID="register-screen-login-link-button" testID="register-screen-login-link-button">
        <Text className="text-sm text-muted-light dark:text-slate-400" nativeID="register-screen-login-link-label" testID="register-screen-login-link-label">
          ¿Ya tenés cuenta?{' '}
          <Text className="font-semibold text-accent-deep dark:text-primary" nativeID="register-screen-login-link-emphasis" testID="register-screen-login-link-emphasis">Iniciá sesión</Text>
        </Text>
      </Pressable>
    </AuthCardShell>
  );
}
