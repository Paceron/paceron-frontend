import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { validateEmailFormat, isDisposableEmail } from '../../utils/email-validators.js';
import { validateBirthDate } from '../../utils/date-validators.js';
import { validateDNI } from '../../utils/dni-validators.js';
import { toUpdatePayload } from '../../services/normalizers.js';
import { toAddressFormFields } from '../../utils/location-to-address-fields.js';
import { toLocationPickerValue, hasLegacyAddressWithoutCoordinates, formatLegacyAddressLabel } from '../../utils/address-fields-to-location.js';
import QRCode from 'react-native-qrcode-svg';
import { useAuthStore } from '../../store/auth-store.js';
import { useUser, useUserMutations, usePermissions } from '../../hooks/use-user.js';
import { useFormDirty } from '../../hooks/use-form-dirty.js';
import { useUnsavedChangesGuard } from '../../hooks/use-unsaved-changes-guard.js';
import { useTotpStatus, useEnrollTotp, useVerifyTotp } from '../../hooks/use-totp.js';
import { Row, Col, InputField, DateField } from '../forms/fields.jsx';
import { SectionCard } from '../forms/section-card.jsx';
import { OtpInput } from '../forms/otp-input.jsx';
import { validateOtpCode } from '../../utils/otp-validators.js';
import { LocationPicker } from '../shared/location-picker';
import { ScreenCard } from '../shared/screen-card.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { FormScreenError, FormScreenSkeleton } from '../shared/form-screen-skeleton.jsx';
import { ScreenBackButton } from '../shared/screen-back-button.jsx';
import { DiscardChangesModal } from '../shared/discard-changes-modal.jsx';
import { PasswordRequirementsList, StrengthBar } from '../forms/password-strength.jsx';
import { PASSWORD_MAX_LENGTH, checkPasswordRequirements, isPasswordValid } from '../../utils/password-validators.js';
import { notifySuccess, notifyError } from '../../utils/haptics.js';
import { changePassword } from '../../services/user.js';

// Pestañas full-width — variante de TabBar de team-detail-screen.jsx (misma
// paleta bg-primary-tint-subtle/text-primary cuando está activa), pero acá
// en las dos plataformas (a diferencia de team-detail, que solo usa tabs en
// web): con únicamente 2 secciones cortas, apiladas quedaba mal también en
// mobile. "Seguridad" (2FA) se agrega condicionalmente en EditProfileForm
// (solo con rol admin) -- irrelevante para corredor/entrenador sin ese rol.
const BASE_TABS = [
  { id: 'personal', label: 'Datos personales', icon: 'account-details' },
  { id: 'password', label: 'Contraseña', icon: 'lock' },
];

function TabBar({ active, onChange, tabs }) {
  const colors = useThemeColors();

  return (
    <View className="mb-6 flex-row gap-2" nativeID="edit-profile-screen-tab-bar" testID="edit-profile-screen-tab-bar">
      {tabs.map((tab) => {
        const isActive = tab.id === active;
        return (
          <Pressable
            key={tab.id}
            className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 ${
              isActive ? 'bg-primary-tint-subtle dark:bg-primary/10' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            nativeID={`edit-profile-screen-tab-${tab.id}`}
            onPress={() => onChange(tab.id)}
            testID={`edit-profile-screen-tab-${tab.id}`}
          >
            <MaterialCommunityIcons name={tab.icon} size={16} color={isActive ? colors.primary : colors.onSurfaceVariant} />
            <Text
              className={`text-sm ${isActive ? 'font-semibold text-[#3c6b12] dark:text-primary' : 'font-medium text-slate-700 dark:text-slate-200'}`}
              nativeID={`edit-profile-screen-tab-${tab.id}-label`}
              testID={`edit-profile-screen-tab-${tab.id}-label`}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// Guard: TabsLayout ya asegura que la sesión esté hidratada antes de montar
// esta pantalla. El form vive en un componente hijo que solo se monta con
// `user` presente, para que los useState pre-carguen con los valores reales.
export function EditProfileScreen() {
  const router = useRouter();
  const userId = useAuthStore((s) => s.userId);
  const { user, loading: userLoading, fetching: userFetching, error: userError, refetch: refetchUser } = useUser(userId);

  // userId (sesión), no user (perfil, todavía cargando en el momento del
  // mount) — mismo criterio que components/guards/require-auth.jsx.
  useEffect(() => {
    if (!userId) router.replace('/login');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  if (userLoading) return <FormScreenSkeleton idPrefix="edit-profile" onBack={() => router.back()} />;

  if (!user) {
    return (
      <FormScreenError
        idPrefix="edit-profile"
        message={userError ? 'No pudimos cargar tu perfil.' : 'No encontramos tu perfil.'}
        onBack={() => router.back()}
        onRetry={userError ? refetchUser : undefined}
        retrying={userFetching}
        title="Editar perfil"
      />
    );
  }

  return <EditProfileForm user={user} />;
}

function EditProfileForm({ user }) {
  const router = useRouter();
  const colors = useThemeColors();
  const { updateUser } = useUserMutations();
  const { roles } = usePermissions(user.userId);
  const hasPlatformAdminRole = roles.some((r) => r.name === 'admin');
  const visibleTabs = hasPlatformAdminRole
    ? [...BASE_TABS, { id: 'security', label: 'Seguridad', icon: 'shield-key-outline' }]
    : BASE_TABS;

  const [firstName, setFirstName] = useState(user.name ?? '');
  const [lastName, setLastName] = useState(user.surname ?? '');
  const [dni, setDni] = useState(user.dni ?? '');
  // Ya no hace falta distinguir plataforma acá: DateField emite 'DD/MM/YYYY'
  // en cualquiera (antes web necesitaba 'YYYY-MM-DD', el formato que exige
  // el <input type="date"> nativo del navegador — ver components/forms/fields.jsx).
  const [birthDate, setBirthDate] = useState(user.birthDate ?? '');
  const [email, setEmail] = useState(user.email ?? '');
  const [phone, setPhone] = useState(user.phone ?? '');
  const [phoneContact, setPhoneContact] = useState(user.phoneContact ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [touched, setTouched] = useState({});
  const [activeTab, setActiveTab] = useState('personal');
  const touch = (field) => setTouched((prev) => ({ ...prev, [field]: true }));

  const [locationValue, setLocationValue] = useState(() => toLocationPickerValue({
    lat: user.lat, lng: user.lng, country: user.country, province: user.province, city: user.city, street: user.street, number: user.number,
  }));
  // Distinto de `locationValue === null` -- eso también pasa si el usuario
  // usa el botón "Quitar ubicación" a propósito (ver location-picker.jsx),
  // y ahí SÍ hay que mandar los campos vacíos/null. Sin tocar nada (caso
  // legacy sin lat/lng, el picker arranca vacío porque no hay punto real
  // que mostrar), hay que preservar lo que ya estaba guardado.
  const [locationTouched, setLocationTouched] = useState(false);
  const handleLocationChange = (value) => { setLocationValue(value); setLocationTouched(true); };
  const isLegacyAddress = hasLegacyAddressWithoutCoordinates({
    lat: user.lat, lng: user.lng, country: user.country, province: user.province, city: user.city,
  });
  const legacyAddressLabel = isLegacyAddress
    ? formatLegacyAddressLabel({ country: user.country, province: user.province, city: user.city })
    : null;
  // toUpdatePayload manda el set completo (a diferencia de toAddressPayload
  // de equipos, que omite lo vacío) -- sin tocar el picker hay que seguir
  // mandando lo que YA estaba guardado, o un simple "guardar cambios" en
  // otro campo (nombre, teléfono) borraría la dirección existente sin que
  // el usuario lo haya pedido.
  const addressFieldsToSubmit = locationTouched
    ? toAddressFormFields(locationValue)
    : { country: user.country, province: user.province, city: user.city, street: user.street, number: user.number, lat: user.lat, lng: user.lng };

  const isDirty = useFormDirty({
    firstName, lastName, dni, birthDate, email, phone, phoneContact, locationValue,
  });
  const { confirmVisible, guardedClose, confirmDiscard, cancelDiscard, bypassGuard } = useUnsavedChangesGuard(isDirty);

  const emailChanged = email.trim().toLowerCase() !== (user.email ?? '').toLowerCase();

  const emailError = touched.email && !email
    ? 'El email es requerido.'
    : touched.email && !validateEmailFormat(email)
    ? 'El formato del email no es válido.'
    : touched.email && isDisposableEmail(email)
    ? 'No se permiten emails temporales o de un solo uso.'
    : null;
  const dniError = touched.dni && validateDNI(dni);
  const dateError = touched.birthDate && validateBirthDate(birthDate);
  const currentPasswordError = emailChanged && touched.currentPassword && !currentPassword
    ? 'Ingresá tu contraseña actual para cambiar el email.'
    : null;
  const personalOk =
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    !validateDNI(dni) &&
    !validateBirthDate(birthDate) &&
    validateEmailFormat(email) &&
    !isDisposableEmail(email);
  const canSubmit = personalOk && (!emailChanged || currentPassword.length > 0);

  const handleSubmit = async () => {
    if (loading) return;
    touch('firstName');
    touch('lastName');
    touch('dni');
    touch('birthDate');
    touch('email');
    if (emailChanged) touch('currentPassword');

    if (!personalOk) return;
    if (emailChanged && !currentPassword) return;

    setLoading(true);
    try {
      const payload = toUpdatePayload({
        firstName,
        lastName,
        dni,
        birthDate,
        email,
        phone,
        phoneContact,
        ...addressFieldsToSubmit,
      });
      const result = await updateUser({
        id: user.userId,
        payload,
        currentPassword: emailChanged ? currentPassword : undefined,
      });
      if (result.success) {
        notifySuccess();
        Toast.show({ type: 'success', text1: 'Datos actualizados', text2: 'Tu perfil se guardó correctamente.' });
        bypassGuard(() => router.replace('/profile'));
      } else {
        notifyError();
        Toast.show({ type: 'error', text1: 'Error', text2: result.error || 'No se pudieron guardar los cambios.' });
      }
    } catch {
      notifyError();
      Toast.show({ type: 'error', text1: 'Error de conexión', text2: 'Intentá de nuevo más tarde.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
    <PageReveal idPrefix="edit-profile-screen-page-reveal">
    <KeyboardAwareScrollView
      nativeID="edit-profile-screen-scroll"
      testID="edit-profile-screen-scroll"
      className="flex-1 bg-paper dark:bg-ink"
      contentContainerClassName="px-4 py-6"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      enableOnAndroid
      extraScrollHeight={24}
    >
      <ScreenCard nativeID="edit-profile-screen-container" testID="edit-profile-screen-container">
        <View nativeID="edit-profile-screen-header" testID="edit-profile-screen-header" className="mb-6 flex-row items-center gap-2">
          <ScreenBackButton idPrefix="edit-profile-screen-back" onPress={() => guardedClose(() => router.replace('/profile'))} />
          <Text nativeID="edit-profile-screen-title" testID="edit-profile-screen-title" style={{ fontFamily: 'Orbitron_700Bold' }} className="text-xl text-slate-900 dark:text-white">
            Editar datos
          </Text>
        </View>

        <TabBar active={activeTab} onChange={setActiveTab} tabs={visibleTabs} />

        {activeTab === 'personal' && (
        <>
        <SectionCard icon="account-details" title="Datos personales">
        <Row>
          <Col>
            <InputField
              autoCapitalize="words"
              error={touched.firstName && !firstName.trim() ? 'El nombre es requerido.' : null}
              label="Nombre *"
              onBlur={() => touch('firstName')}
              onChange={setFirstName}
              placeholder="Tu nombre"
              touched={touched.firstName}
              value={firstName}
            />
          </Col>
          <Col>
            <InputField
              autoCapitalize="words"
              error={touched.lastName && !lastName.trim() ? 'Los apellidos son requeridos.' : null}
              label="Apellidos *"
              onBlur={() => touch('lastName')}
              onChange={setLastName}
              placeholder="Tus apellidos"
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
          textContentType="emailAddress"
          touched={touched.email}
          value={email}
        />

        {emailChanged && (
          <InputField
            autoComplete="current-password"
            error={currentPasswordError}
            label="Contraseña actual *"
            onBlur={() => touch('currentPassword')}
            onChange={setCurrentPassword}
            onToggleSecure={() => setShowCurrent((v) => !v)}
            placeholder="Requerida para cambiar el email"
            secureTextEntry={!showCurrent}
            showSecure={showCurrent}
            textContentType="password"
            touched={touched.currentPassword}
            value={currentPassword}
          />
        )}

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
              error={typeof dniError === 'string' ? dniError : null}
              keyboardType="number-pad"
              label="DNI *"
              onBlur={() => touch('dni')}
              onChange={(v) => setDni(v.replace(/\D/g, ''))}
              placeholder="Solo números"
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
              keyboardType="default"
              label="Teléfono"
              onChange={setPhone}
              placeholder="+54 11 1234 5678"
              value={phone}
            />
          </Col>
          <Col>
            {/* keyboardType="default" — mismo motivo que el campo "Teléfono" de arriba. */}
            <InputField
              autoCapitalize="none"
              keyboardType="default"
              label="Teléfono de contacto"
              onChange={setPhoneContact}
              placeholder="Otro número de contacto"
              value={phoneContact}
            />
          </Col>
        </Row>
        </SectionCard>

        <SectionCard icon="map-marker" title="Dirección">
        {isLegacyAddress && (
          <Text className="mb-3 text-xs text-slate-500 dark:text-slate-400" nativeID="edit-profile-screen-legacy-address-hint" testID="edit-profile-screen-legacy-address-hint">
            Dirección actual: {legacyAddressLabel}. Elegí un punto en el mapa para actualizarla con mayor precisión.
          </Text>
        )}
        <LocationPicker onChange={handleLocationChange} value={locationValue} variant="card" />
        </SectionCard>

        <Pressable
          nativeID="edit-profile-screen-submit-button"
          testID="edit-profile-screen-submit-button"
          className={`mt-4 h-12 flex-row items-center justify-center gap-2 rounded-full ${canSubmit ? 'bg-primary hover:opacity-90' : 'bg-slate-100 dark:bg-slate-800'} active:opacity-80`}
          disabled={loading}
          onPress={handleSubmit}
        >
          {loading ? (
            <ActivityIndicator color="#111518" size="small" />
          ) : (
            <>
              <MaterialCommunityIcons color={canSubmit ? colors.onPrimary : colors.onSurfaceVariant} name="content-save" size={18} />
              <Text nativeID="edit-profile-screen-submit-label" testID="edit-profile-screen-submit-label" className={`text-sm font-semibold uppercase tracking-wide ${canSubmit ? 'text-[#111518]' : 'text-slate-500 dark:text-slate-400'}`}>
                Guardar cambios
              </Text>
            </>
          )}
        </Pressable>
        </>
        )}

        {activeTab === 'password' && <ChangePasswordSection userId={user.userId} />}

        {activeTab === 'security' && <TotpSection userId={user.userId} />}
      </ScreenCard>
    </KeyboardAwareScrollView>
    </PageReveal>
    <DiscardChangesModal onCancel={cancelDiscard} onConfirm={confirmDiscard} visible={confirmVisible} />
    </>
  );
}

// Form independiente del de datos personales de arriba — propio endpoint
// (PATCH /users/{id}/password, distinto del PUT /users/{id} de arriba),
// propio botón de guardar, no redirige al confirmar (solo limpia los
// campos), a diferencia del form de datos personales.
function ChangePasswordSection({ userId }) {
  const colors = useThemeColors();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);
  const touch = (field) => setTouched((prev) => ({ ...prev, [field]: true }));

  const passwordReqs = checkPasswordRequirements(newPassword);
  const newPasswordValid = isPasswordValid(newPassword);
  const passwordsMatch = newPassword === confirmNewPassword && confirmNewPassword.length > 0;
  const canSubmit = currentPassword.length > 0 && newPasswordValid && passwordsMatch;

  const handleSubmit = async () => {
    if (loading) return;
    touch('currentPassword');
    touch('newPassword');
    touch('confirmNewPassword');
    if (!canSubmit) return;

    setLoading(true);
    try {
      await changePassword(userId, { currentPassword, newPassword, confirmPassword: confirmNewPassword });
      Toast.show({ type: 'success', text1: 'Contraseña actualizada', text2: 'Tu contraseña se cambió correctamente.' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setTouched({});
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Error', text2: error.message || 'No se pudo cambiar la contraseña.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <SectionCard icon="lock" title="Cambiar contraseña">
      <InputField
        autoComplete="current-password"
        label="Contraseña actual *"
        onBlur={() => touch('currentPassword')}
        onChange={setCurrentPassword}
        onToggleSecure={() => setShowCurrent((v) => !v)}
        placeholder="Tu contraseña actual"
        secureTextEntry={!showCurrent}
        showSecure={showCurrent}
        textContentType="password"
        touched={touched.currentPassword}
        value={currentPassword}
      />

      <Row>
        <Col>
          <InputField
            autoComplete="new-password"
            label="Nueva contraseña *"
            onBlur={() => touch('newPassword')}
            onChange={(v) => { if (v.length <= PASSWORD_MAX_LENGTH) setNewPassword(v); }}
            onToggleSecure={() => setShowNew((v) => !v)}
            placeholder="Tu nueva contraseña"
            secureTextEntry={!showNew}
            showSecure={showNew}
            textContentType="newPassword"
            value={newPassword}
          />
        </Col>
        <Col>
          <InputField
            autoComplete="new-password"
            error={touched.confirmNewPassword && !passwordsMatch && confirmNewPassword.length > 0 ? 'Las contraseñas no coinciden.' : null}
            label="Confirmar nueva contraseña *"
            onBlur={() => touch('confirmNewPassword')}
            onChange={setConfirmNewPassword}
            onToggleSecure={() => setShowConfirm((v) => !v)}
            placeholder="Repetí tu nueva contraseña"
            secureTextEntry={!showConfirm}
            showSecure={showConfirm}
            textContentType="newPassword"
            value={confirmNewPassword}
          />
        </Col>
      </Row>

      <PasswordRequirementsList reqs={passwordReqs} />
      <StrengthBar password={newPassword} />

      <Pressable
        nativeID="edit-profile-screen-change-password-submit-button"
        testID="edit-profile-screen-change-password-submit-button"
        className={`mt-4 h-12 flex-row items-center justify-center gap-2 rounded-full ${canSubmit ? 'bg-primary hover:opacity-90' : 'bg-slate-100 dark:bg-slate-800'} active:opacity-80`}
        disabled={loading}
        onPress={handleSubmit}
      >
        {loading ? (
          <ActivityIndicator color="#111518" size="small" />
        ) : (
          <>
            <MaterialCommunityIcons color={canSubmit ? colors.onPrimary : colors.onSurfaceVariant} name="lock-reset" size={18} />
            <Text nativeID="edit-profile-screen-change-password-submit-label" testID="edit-profile-screen-change-password-submit-label" className={`text-sm font-semibold uppercase tracking-wide ${canSubmit ? 'text-[#111518]' : 'text-slate-500 dark:text-slate-400'}`}>
              Guardar contraseña
            </Text>
          </>
        )}
      </Pressable>
    </SectionCard>
  );
}

// Segundo factor (TOTP, D9 de modulo-administrador-sistema) para entrar al
// modo admin -- solo visible con rol admin (gateado en EditProfileForm, no
// acá). Estado local de 3 momentos: sin alta (botón "Activar"), alta en
// curso (QR + secreto + código a confirmar, `enrollment` no-null) y ya
// activo (badge + botón "Reconfigurar", que vuelve a generar un secreto
// pendiente -- mismo flujo que un alta desde cero).
function TotpSection({ userId }) {
  const colors = useThemeColors();
  const { active, loading } = useTotpStatus(userId);
  const enrollMutation = useEnrollTotp(userId);
  const verifyMutation = useVerifyTotp(userId);
  const [enrollment, setEnrollment] = useState(null);
  const [code, setCode] = useState('');
  const [touched, setTouched] = useState(false);

  const codeError = touched ? validateOtpCode(code) : null;

  const handleStartEnroll = async () => {
    try {
      const result = await enrollMutation.mutateAsync();
      setEnrollment(result);
      setCode('');
      setTouched(false);
    } catch (error) {
      notifyError();
      Toast.show({ type: 'error', text1: 'Error', text2: error.message || 'No se pudo generar el segundo factor.' });
    }
  };

  const handleVerify = async () => {
    setTouched(true);
    if (validateOtpCode(code)) return;

    try {
      await verifyMutation.mutateAsync(code);
      notifySuccess();
      Toast.show({ type: 'success', text1: 'Verificación en dos pasos activada', text2: 'Te vamos a pedir un código cada vez que entres al modo administración.' });
      setEnrollment(null);
      setCode('');
      setTouched(false);
    } catch (error) {
      notifyError();
      Toast.show({ type: 'error', text1: 'Código inválido', text2: error.message || 'Revisá el código e intentá de nuevo.' });
    }
  };

  return (
    <SectionCard icon="shield-key-outline" title="Verificación en dos pasos">
      <Text className="mb-4 text-sm text-slate-500 dark:text-slate-400" nativeID="edit-profile-screen-totp-description" testID="edit-profile-screen-totp-description">
        Protegé el ingreso al modo administración con un código de 6 dígitos que
        genera una app autenticadora en tu teléfono (Google Authenticator, Authy,
        1Password, etc.).
      </Text>

      {loading && (
        <View className="items-center py-4" nativeID="edit-profile-screen-totp-loading" testID="edit-profile-screen-totp-loading">
          <ActivityIndicator color={colors.primary} size="small" />
        </View>
      )}

      {!loading && !enrollment && (
        <View nativeID="edit-profile-screen-totp-status" testID="edit-profile-screen-totp-status">
          <View className="mb-4 flex-row items-center gap-2" nativeID="edit-profile-screen-totp-status-badge-row" testID="edit-profile-screen-totp-status-badge-row">
            <MaterialCommunityIcons
              color={active ? '#16a34a' : colors.onSurfaceVariant}
              name={active ? 'shield-check' : 'shield-off-outline'}
              size={18}
            />
            <Text className="text-sm font-semibold text-slate-700 dark:text-slate-200" nativeID="edit-profile-screen-totp-status-label" testID="edit-profile-screen-totp-status-label">
              {active ? 'Activada' : 'No activada'}
            </Text>
          </View>

          <Pressable
            className="h-12 flex-row items-center justify-center gap-2 rounded-full bg-primary active:opacity-80 hover:opacity-90"
            disabled={enrollMutation.isPending}
            nativeID="edit-profile-screen-totp-start-button"
            onPress={handleStartEnroll}
            testID="edit-profile-screen-totp-start-button"
          >
            {enrollMutation.isPending ? (
              <ActivityIndicator color={colors.onPrimary} size="small" />
            ) : (
              <>
                <MaterialCommunityIcons color={colors.onPrimary} name="qrcode" size={18} />
                <Text className="text-sm font-semibold uppercase tracking-wide text-[#111518]" nativeID="edit-profile-screen-totp-start-label" testID="edit-profile-screen-totp-start-label">
                  {active ? 'Reconfigurar' : 'Activar verificación en dos pasos'}
                </Text>
              </>
            )}
          </Pressable>
        </View>
      )}

      {enrollment && (
        <View nativeID="edit-profile-screen-totp-enrollment" testID="edit-profile-screen-totp-enrollment">
          <Text className="mb-3 text-sm text-slate-700 dark:text-slate-200" nativeID="edit-profile-screen-totp-enrollment-instructions" testID="edit-profile-screen-totp-enrollment-instructions">
            Escaneá este código con tu app autenticadora y confirmá con el código de 6 dígitos que te muestre.
          </Text>

          {enrollment.otpauthUrl && (
            // Fondo blanco fijo (sin dark:) a propósito -- un QR lo lee la
            // cámara del teléfono, no el tema de la app, y el contraste
            // negro-sobre-blanco es el que mejor garantiza una lectura
            // confiable en cualquier luz.
            <View className="mb-3 items-center justify-center self-center rounded-xl bg-white p-3" nativeID="edit-profile-screen-totp-qr-wrapper" testID="edit-profile-screen-totp-qr-wrapper">
              <QRCode size={180} value={enrollment.otpauthUrl} />
            </View>
          )}

          {enrollment.secret && (
            <View className="mb-4 items-center" nativeID="edit-profile-screen-totp-manual-secret-row" testID="edit-profile-screen-totp-manual-secret-row">
              <Text className="text-xs text-slate-500 dark:text-slate-400" nativeID="edit-profile-screen-totp-manual-secret-label" testID="edit-profile-screen-totp-manual-secret-label">
                ¿No podés escanear? Cargá este código manualmente:
              </Text>
              <Text className="mt-1 text-sm font-semibold tracking-widest text-slate-900 dark:text-white" nativeID="edit-profile-screen-totp-manual-secret-value" testID="edit-profile-screen-totp-manual-secret-value">
                {enrollment.secret}
              </Text>
            </View>
          )}

          <OtpInput error={codeError} label="Código de verificación" onChange={(v) => { setCode(v); setTouched(true); }} value={code} />

          <View className="flex-row gap-3" nativeID="edit-profile-screen-totp-enrollment-actions" testID="edit-profile-screen-totp-enrollment-actions">
            <Pressable
              className="h-12 flex-1 flex-row items-center justify-center rounded-full bg-slate-100 active:opacity-80 hover:opacity-90 dark:bg-slate-800"
              disabled={verifyMutation.isPending}
              nativeID="edit-profile-screen-totp-cancel-button"
              onPress={() => { setEnrollment(null); setCode(''); setTouched(false); }}
              testID="edit-profile-screen-totp-cancel-button"
            >
              <Text className="text-sm font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-200" nativeID="edit-profile-screen-totp-cancel-label" testID="edit-profile-screen-totp-cancel-label">
                Cancelar
              </Text>
            </Pressable>
            <Pressable
              className={`h-12 flex-1 flex-row items-center justify-center gap-2 rounded-full ${!validateOtpCode(code) ? 'bg-primary hover:opacity-90' : 'bg-slate-100 dark:bg-slate-800'} active:opacity-80`}
              disabled={verifyMutation.isPending}
              nativeID="edit-profile-screen-totp-confirm-button"
              onPress={handleVerify}
              testID="edit-profile-screen-totp-confirm-button"
            >
              {verifyMutation.isPending ? (
                <ActivityIndicator color={colors.onPrimary} size="small" />
              ) : (
                <Text
                  className={`text-sm font-semibold uppercase tracking-wide ${!validateOtpCode(code) ? 'text-[#111518]' : 'text-slate-500 dark:text-slate-400'}`}
                  nativeID="edit-profile-screen-totp-confirm-label"
                  testID="edit-profile-screen-totp-confirm-label"
                >
                  Confirmar
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      )}
    </SectionCard>
  );
}
