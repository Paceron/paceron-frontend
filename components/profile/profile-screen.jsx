import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import Toast from 'react-native-toast-message';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/auth-store.js';
import { useUser, usePermissions, useUserMutations } from '../../hooks/use-user.js';
import { useTierSubscription } from '../../hooks/use-tier-subscription.js';
import { formatTierName } from '../../utils/tier-name.js';
import { createPreference } from '../../services/payments.js';
import { toCreatePreferencePayload, toPreferenceResponseModel } from '../../services/normalizers.js';
import { CheckoutFlow } from '../payments/checkout-flow';
import { useThemeColors } from '../../theme/colors.js';
import { isMobile } from '../../utils/platform.js';
import { getUserInitials } from '../../utils/user-initials.js';
import { getCountryName, getProvinceName } from '../../data/locations.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { PAYMENT_HISTORY_KEYS } from '../../hooks/use-payment-history.js';
import { SkeletonBlock, SkeletonCircle } from '../shared/skeleton.jsx';
import { AvatarPicker } from '../shared/avatar-picker.jsx';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { ScreenHeader } from '../shared/screen-header.jsx';
import { LeaveActions, ProfileData, TrainerAccountStrip } from './profile-account.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { DeactivateAccountModal } from './deactivate-account-modal.jsx';
import { DeactivateTrainerModal } from './deactivate-trainer-modal.jsx';
import { RoleSwitchToggle } from './role-switch-toggle.jsx';
import { FormScreenError } from '../shared/form-screen-skeleton.jsx';
import { Button } from '../shared/button.jsx';

const DASH = '—';

// Muestra el valor o un guion si está vacío/ausente (respuestas sparse del backend).
function display(value) {
  return value && String(value).trim() ? String(value) : DASH;
}

const STATUS_LABEL = { active: 'Activo', inactive: 'Inactivo', pause: 'En pausa', blocked: 'Bloqueado', suspended: 'Suspendido' };

// El bloque verde de la pantalla: quién sos y con qué rol estás mirando la app.
function HeaderPanel({ user, fullName, roleLine, onEdit, photoUploading, onPickPhoto, onRemovePhoto }) {
  const wide = useContentIsWide();
  // Una cuenta activa es lo normal: solo se nombra el estado si es otro.
  const status = user.status && user.status !== 'active' ? (STATUS_LABEL[user.status] ?? user.status) : null;
  return (
    <View className={`mb-4 gap-4 rounded-2xl bg-hero p-5 ${wide ? 'flex-row items-center' : ''}`} nativeID="profile-screen-header-panel" testID="profile-screen-header-panel">
      <View className="min-w-0 flex-1 flex-row items-center gap-4" nativeID="profile-screen-identity" testID="profile-screen-identity">
        <AvatarPicker accessibilityLabel="Foto de perfil" fallbackIcon="account" idPrefix="profile-screen-avatar" initials={getUserInitials(user)} loading={photoUploading} onPick={onPickPhoto} onRemove={onRemovePhoto} size={72} uri={user.photoUrl} />
        <View className="min-w-0 flex-1" nativeID="profile-screen-identity-text" testID="profile-screen-identity-text">
          <Text className="text-[22px] font-bold leading-7 text-on-hero" nativeID="profile-screen-full-name" testID="profile-screen-full-name">{display(fullName)}</Text>
          <Text className="mt-0.5 text-sm text-on-hero" nativeID="profile-screen-email" numberOfLines={1} testID="profile-screen-email">{display(user.email)}</Text>
          <Text className="mt-0.5 text-sm text-muted-hero" nativeID="profile-screen-role" testID="profile-screen-role">{[roleLine, status ? `cuenta en estado ${status.toLowerCase()}` : null].filter(Boolean).join(', ')}</Text>
        </View>
      </View>
      <Button icon="pencil-outline" idPrefix="profile-screen-edit-button" label="Editar datos" level="onHero" onPress={onEdit} />
    </View>
  );
}

function ProfileSkeleton() {
  const wide = useContentIsWide();
  const card = `mb-5 rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface ${wide ? 'flex-row' : ''}`;
  return (
    <ScrollView className="flex-1 bg-paper dark:bg-ink" contentContainerClassName="px-4 py-6" nativeID="profile-screen-skeleton" testID="profile-screen-skeleton">
      <ScreenCard maxWidthClassName="max-w-[1080px]" nativeID="profile-screen-skeleton-content" testID="profile-screen-skeleton-content">
        <ScreenHeader idPrefix="profile-screen-skeleton" title="Mi perfil" />
        <View className={`mb-4 gap-4 rounded-2xl bg-hero p-5 ${wide ? 'flex-row items-center' : ''}`} nativeID="profile-screen-skeleton-header" testID="profile-screen-skeleton-header">
          <View className="flex-row items-center gap-4" nativeID="profile-screen-skeleton-header-row" testID="profile-screen-skeleton-header-row">
            <SkeletonCircle nativeID="profile-screen-skeleton-avatar" size={72} testID="profile-screen-skeleton-avatar" />
            <View className="gap-2" nativeID="profile-screen-skeleton-identity" testID="profile-screen-skeleton-identity">
              <SkeletonBlock height={20} nativeID="profile-screen-skeleton-name" rounded="rounded-full" testID="profile-screen-skeleton-name" width={180} />
              <SkeletonBlock height={12} nativeID="profile-screen-skeleton-email" rounded="rounded-full" testID="profile-screen-skeleton-email" width={200} />
              <SkeletonBlock height={12} nativeID="profile-screen-skeleton-status" rounded="rounded-full" testID="profile-screen-skeleton-status" width={90} />
            </View>
          </View>
        </View>
        <SkeletonBlock className="mb-5" height={48} nativeID="profile-screen-skeleton-role" rounded="rounded-xl" testID="profile-screen-skeleton-role" width="100%" />
        <View className={card} nativeID="profile-screen-skeleton-data" testID="profile-screen-skeleton-data">
          {[0, 1, 2].map((column) => (
            <View className={`gap-3 p-4 ${wide ? 'min-w-0 flex-1' : ''}`} key={column} nativeID={`profile-screen-skeleton-card-${column}`} testID={`profile-screen-skeleton-card-${column}`}>
              <SkeletonBlock height={16} nativeID={`profile-screen-skeleton-card-${column}-title`} rounded="rounded-full" testID={`profile-screen-skeleton-card-${column}-title`} width={130} />
              <SkeletonBlock height={12} nativeID={`profile-screen-skeleton-card-${column}-line-1`} rounded="rounded-full" testID={`profile-screen-skeleton-card-${column}-line-1`} width="70%" />
              <SkeletonBlock height={12} nativeID={`profile-screen-skeleton-card-${column}-line-2`} rounded="rounded-full" testID={`profile-screen-skeleton-card-${column}-line-2`} width="50%" />
            </View>
          ))}
        </View>
      </ScreenCard>
    </ScrollView>
  );
}

export function ProfileScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const userId = useAuthStore((s) => s.userId);
  const activeRole = useAuthStore((s) => s.activeRole);
  const queryClient = useQueryClient();
  const { user, error: userError, fetching: userFetching, refetch: refetchUserQuery } = useUser(userId);
  const refreshUser = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['user', userId] }),
      queryClient.invalidateQueries({ queryKey: PAYMENT_HISTORY_KEYS.summary(userId) }),
      queryClient.invalidateQueries({ queryKey: ['mp-connect-status', userId] }),
    ]);
  const { deactivateAccount, deactivateTrainerRole, uploadPhoto, deletePhoto } = useUserMutations();
  const { roles, loading: rolesLoading } = usePermissions(userId);
  const hasTrainerRole = roles.some((r) => r.name === 'entrenador');
  const trainerRoleId = roles.find((r) => r.name === 'entrenador')?.id;
  // `includeNext: false`: el perfil solo usa la sub activa, no el pendiente de
  // cambio de tier — evita una request extra en la carga de la pantalla.
  const { subscription, refetchSubscription, isLoading: subscriptionLoading } = useTierSubscription(userId, trainerRoleId, { includeNext: false });
  // Mientras permisos o la suscripción resuelven, el panel de membresía se
  // dibuja igual con esqueletos (no aparece de golpe al final).
  const membershipLoading = rolesLoading || subscriptionLoading;

  // El resumen de cobros depende del rol ACTIVO, no solo de tenerlo: como
  // corredor se ve la tarjeta del historial de pagos, igual que cualquier usuario.
  const trainerTier = roles.find((r) => r.name === 'entrenador')?.tier;
  const showPayments = hasTrainerRole && activeRole === 'trainer';
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmTrainerOpen, setConfirmTrainerOpen] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  // Checkout de renovación: `checkoutData` es la preferencia ya creada (el
  // brick solo se monta si tiene preferenceId + publicKey), `processingPayment`
  // es la espera del POST /payments/preference y `confirming` la ventana
  // post-aprobación mientras el backend refleja la cuota paga.
  const [checkoutData, setCheckoutData] = useState(null);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const startCheckout = (renewal) => {
    if (!renewal || processingPayment) return;
    setProcessingPayment(true);
    createPreference(toCreatePreferencePayload({
      concept: 'subscription',
      description: 'Cuota de suscripción del plan',
      items: [{ title: 'Cuota mensual del plan', quantity: 1, unitPrice: renewal.installmentAmount }],
      installmentId: renewal.installmentId,
    }))
      .then((dto) => {
        const preference = toPreferenceResponseModel(dto);
        if (!preference?.preferenceId || !preference?.publicKey) {
          throw new Error('La preferencia de pago vino incompleta.');
        }
        setCheckoutData({
          amount: renewal.installmentAmount,
          installmentId: renewal.installmentId,
          paidBefore: renewal.paidInstallments ?? 0,
          preferenceId: preference.preferenceId,
          publicKey: preference.publicKey,
        });
      })
      // Sin `console.error`: en web dispara el LogBox de Expo, que en este
      // proyecto rompe con "Cannot read properties of undefined (reading
      // 'map')" en LogContext. El error se informa con Toast, igual que
      // tier-upgrade-screen.
      .catch((error) => {
        Toast.show({ type: 'error', text1: 'No pudimos iniciar el pago', text2: error?.message });
      })
      .finally(() => setProcessingPayment(false));
  };

  // La cuota de renovación no cambia el tier ni el estado de la suscripción:
  // se confirma recién cuando sube paidInstallments. Mismo criterio que
  // handleRenewalApproved en tier-upgrade-screen.jsx.
  const handleApproved = async () => {
    const paidBefore = checkoutData?.paidBefore ?? 0;
    setCheckoutData(null);
    setConfirming(true);
    try {
      let reflected = null;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 5000));
        const { data } = await refetchSubscription();
        if ((data?.paidInstallments ?? 0) > paidBefore) {
          reflected = data;
          break;
        }
      }
      if (reflected) {
        Toast.show({ type: 'success', text1: 'Cuota pagada', text2: 'Tu suscripción sigue activa.' });
      } else {
        Toast.show({ type: 'info', text1: 'Tu pago fue recibido', text2: 'Puede tardar unos minutos en reflejarse.' });
      }
    } finally {
      setConfirming(false);
      queryClient.invalidateQueries({ queryKey: PAYMENT_HISTORY_KEYS.upcoming(userId) });
      queryClient.invalidateQueries({ queryKey: PAYMENT_HISTORY_KEYS.history(userId) });
      refreshUser();
    }
  };

  const handleCheckoutPending = () => {
    queryClient.invalidateQueries({ queryKey: PAYMENT_HISTORY_KEYS.history(userId) });
  };

  const handleCheckoutError = (error) => {
    setCheckoutData(null);
    Toast.show({ type: 'error', text1: 'Error en el checkout', text2: error?.message });
  };

  const handleCheckoutCancel = () => setCheckoutData(null);

  // userId (sesión), no user (perfil, todavía cargando en el momento del
  // mount) — con user habría un redirect espurio a /login mientras
  // useUser resuelve, mismo riesgo que components/guards/require-auth.jsx.
  useEffect(() => {
    if (!userId) router.replace('/login');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const { refreshing, onRefresh } = usePullToRefresh(refreshUser);

  // La pantalla se dibuja de inmediato con esqueletos en vez de quedar en
  // blanco mientras llega GET /users/{id} (con Render free el cold start
  // puede tardar 20-25 s — ver use-mp-connect.js).
  if (!user && userError) {
    return <FormScreenError idPrefix="profile-screen" message="No pudimos cargar tu perfil." onRetry={refetchUserQuery} retrying={userFetching} title="Mi perfil" />;
  }
  if (!user) return <ProfileSkeleton />;

  const fullName = `${user.name ?? ''} ${user.surname ?? ''}`.trim();

  const handleEdit = () => router.push('/profile/edit');

  const handleConfirmDeactivate = async () => {
    const result = await deactivateAccount();
    if (result.success) {
      setConfirmOpen(false);
      Toast.show({ type: 'success', text1: 'Cuenta borrada', text2: 'Tu cuenta se borró correctamente.' });
      router.replace('/');
    } else {
      Toast.show({ type: 'error', text1: 'Error', text2: result.error || 'No se pudo borrar la cuenta.' });
    }
  };

  const handleConfirmDeactivateTrainer = async () => {
    const result = await deactivateTrainerRole();
    if (result.success) {
      setConfirmTrainerOpen(false);
      Toast.show({ type: 'success', text1: 'Perfil de entrenador dado de baja', text2: 'Podés reactivarlo cuando quieras.' });
    } else {
      Toast.show({ type: 'error', text1: 'Error', text2: result.error || 'No se pudo dar de baja el perfil de entrenador.' });
    }
  };

  const handlePickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Toast.show({ type: 'error', text1: 'Permiso necesario', text2: 'Habilitá el acceso a tus fotos para elegir una imagen.' });
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
      Toast.show({ type: 'error', text1: 'La imagen es muy grande', text2: 'El máximo es 5MB.' });
      return;
    }
    setPhotoUploading(true);
    const uploadResult = await uploadPhoto({ uri: asset.uri, mimeType: asset.mimeType });
    setPhotoUploading(false);
    if (!uploadResult.success) {
      Toast.show({ type: 'error', text1: 'No pudimos subir la foto', text2: uploadResult.error });
    }
  };

  const handleRemovePhoto = async () => {
    setPhotoUploading(true);
    const result = await deletePhoto();
    setPhotoUploading(false);
    if (!result.success) {
      Toast.show({ type: 'error', text1: 'No pudimos borrar la foto', text2: result.error });
    }
  };

  return (
    <PageReveal idPrefix="profile-screen-page-reveal">
    <ScrollView className="flex-1 bg-paper dark:bg-ink" contentContainerClassName="px-4 py-6" nativeID="profile-screen" refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.accent} /> : undefined} testID="profile-screen">
      <ScreenCard maxWidthClassName="max-w-[1080px]" nativeID="profile-screen-content" testID="profile-screen-content">
        <ScreenHeader idPrefix="profile-screen" title="Mi perfil" />

        <HeaderPanel fullName={fullName} onEdit={handleEdit} onPickPhoto={handlePickPhoto} onRemovePhoto={handleRemovePhoto} photoUploading={photoUploading} roleLine={showPayments ? `Entrenador, plan ${formatTierName(trainerTier, 'Base')}` : 'Corredor'} user={user} />

        <View className="mb-5" nativeID="profile-screen-role-switch-row" testID="profile-screen-role-switch-row"><RoleSwitchToggle wide /></View>

        {showPayments ? <TrainerAccountStrip confirming={confirming} loading={membershipLoading} onPay={startCheckout} paying={processingPayment} subscription={subscription} trainerTier={trainerTier} /> : null}

        {checkoutData && (
          <CheckoutFlow
            amount={checkoutData.amount}
            installmentId={checkoutData.installmentId}
            key={checkoutData.preferenceId}
            onApproved={handleApproved}
            onCancel={handleCheckoutCancel}
            onError={handleCheckoutError}
            onPending={handleCheckoutPending}
            preferenceId={checkoutData.preferenceId}
            publicKey={checkoutData.publicKey}
          />
        )}

        <ProfileData
          sections={[
            { id: 'personal', title: 'Datos personales', fields: [['Nombre', display(user.name)], ['Apellido', display(user.surname)], ['Email', display(user.email)], ['DNI', display(user.dni)], ['Fecha de nacimiento', display(user.birthDate)]] },
            { id: 'contact', title: 'Contacto', fields: [['Teléfono', display(user.phone)], ['Teléfono de contacto', display(user.phoneContact)]] },
            { id: 'address', title: 'Dirección', fields: [['País', display(user.country && getCountryName(user.country))], ['Provincia', display(user.province && getProvinceName(user.country, user.province))], ['Localidad', display(user.city)], ['Calle', display(user.street)], ['Altura', display(user.number)]] },
          ]}
        />

        {showPayments ? null : <Button className="mb-5 self-start" icon="receipt-text-outline" idPrefix="profile-payments-history-card-see-all" label="Ver mis pagos y comprobantes" onPress={() => router.push('/profile/payments?from=profile')} />}

        <LeaveActions hasTrainerRole={hasTrainerRole} onDeactivateTrainer={() => setConfirmTrainerOpen(true)} onDelete={() => setConfirmOpen(true)} />

        <DeactivateAccountModal
          onCancel={() => setConfirmOpen(false)}
          onConfirm={handleConfirmDeactivate}
          userEmail={user.email}
          visible={confirmOpen}
        />

        <DeactivateTrainerModal
          onCancel={() => setConfirmTrainerOpen(false)}
          onConfirm={handleConfirmDeactivateTrainer}
          visible={confirmTrainerOpen}
        />
      </ScreenCard>
    </ScrollView>
    </PageReveal>
  );
}
