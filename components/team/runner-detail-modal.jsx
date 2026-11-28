import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { IconButton } from '../shared/icon-button.jsx';
import { useUser } from '../../hooks/use-user.js';
import { calculateAge } from '../../utils/age.js';
import { formatRelativeTime } from '../../utils/relative-time.js';
import { colorForUserId } from '../../utils/participant-color.js';
import { ParticipantAvatar } from '../session-runtime/participant-avatar.jsx';

const DASH = '—';
function display(value) {
  return value && String(value).trim() ? String(value) : DASH;
}

function DetailField({ icon, iconColor, label, value, idPrefix }) {
  return (
    <View className="mb-3 flex-row items-start gap-2.5" nativeID={idPrefix} testID={idPrefix}>
      <View className="mt-0.5 h-7 w-7 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800" nativeID={`${idPrefix}-icon-wrapper`} testID={`${idPrefix}-icon-wrapper`}>
        <MaterialCommunityIcons color={iconColor} name={icon} size={15} />
      </View>
      <View className="min-w-0 flex-1" nativeID={`${idPrefix}-content`} testID={`${idPrefix}-content`}>
        <Text className="mb-0.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400" nativeID={`${idPrefix}-label`} testID={`${idPrefix}-label`}>
          {label}
        </Text>
        <Text className="text-sm leading-5 text-slate-700 dark:text-slate-200" nativeID={`${idPrefix}-value`} testID={`${idPrefix}-value`}>
          {value}
        </Text>
      </View>
    </View>
  );
}

function InfoBadge({ colors, icon, label, idPrefix, tone = 'neutral' }) {
  const toneClass = tone === 'success'
    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300'
    : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200';
  return (
    <View className={`flex-row items-center gap-1 rounded-full px-2.5 py-1 ${toneClass}`} nativeID={idPrefix} testID={idPrefix}>
      <MaterialCommunityIcons color={tone === 'success' ? '#059669' : colors.onSurfaceVariant} name={icon} size={13} />
      <Text className="text-[11px] font-semibold" nativeID={`${idPrefix}-label`} testID={`${idPrefix}-label`}>
        {label}
      </Text>
    </View>
  );
}

// Perfil de un corredor del equipo, a pedido -- gateado por el caller
// (entrenador siempre, corredor-a-corredor solo si team.showGroupsToRunners).
// Solo campos "seguros": nunca DNI ni dirección exacta (calle/altura/lat/lng)
// -- ver docs/superpowers/specs para el detalle de esa decisión. Teléfono es
// SOLO `phone` (el propio del corredor), no `phoneContact` (contacto de
// emergencia) -- decisión explícita del usuario, 2026-11-07.
export function RunnerDetailModal({ visible, onClose, userId, joinedAt, groupName, subscriptionLabel }) {
  const colors = useThemeColors();
  const { user, loading } = useUser(visible ? userId : null);
  const fullName = user ? `${user.name ?? ''} ${user.surname ?? ''}`.trim() : null;
  const age = user ? calculateAge(user.birthDate) : null;
  const location = user ? [user.city, user.province, user.country].filter(Boolean).join(', ') : null;
  const subscriptionConfigured = subscriptionLabel && subscriptionLabel !== 'Sin datos';

  return (
    <Modal animationType="fade" nativeID="runner-detail-modal" onRequestClose={onClose} testID="runner-detail-modal" transparent visible={visible}>
      <View className="relative flex-1 items-center justify-center px-4" nativeID="runner-detail-modal-overlay" testID="runner-detail-modal-overlay">
        <Pressable className="absolute inset-0 bg-black/50" nativeID="runner-detail-modal-backdrop" onPress={onClose} testID="runner-detail-modal-backdrop" />
        <View className="relative max-h-[88%] w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-surface" nativeID="runner-detail-modal-card" testID="runner-detail-modal-card">
          <View className="bg-primary-tint-subtle p-4 dark:bg-primary/10" nativeID="runner-detail-modal-banner" testID="runner-detail-modal-banner">
            <View className="flex-row items-center gap-3" nativeID="runner-detail-modal-identity" testID="runner-detail-modal-identity">
              <ParticipantAvatar color={colorForUserId(userId)} idPrefix="runner-detail-modal-avatar" name={fullName} photoUrl={user?.photoUrl} size={72} />
              <View className="min-w-0 flex-1" nativeID="runner-detail-modal-identity-text" testID="runner-detail-modal-identity-text">
                <Text className="text-[10px] font-bold uppercase tracking-wide text-[#3c6b12] dark:text-primary" nativeID="runner-detail-modal-kicker" testID="runner-detail-modal-kicker">
                  Corredor
                </Text>
                <Text className="text-lg font-bold text-slate-900 dark:text-white" nativeID="runner-detail-modal-name" numberOfLines={2} testID="runner-detail-modal-name">
                  {display(fullName)}
                </Text>
                <Text className="text-xs text-slate-500 dark:text-slate-400" nativeID="runner-detail-modal-email" numberOfLines={1} testID="runner-detail-modal-email">
                  {display(user?.email)}
                </Text>
              </View>
              <IconButton icon="close" iconSize={18} idPrefix="runner-detail-modal-close-button" label="Cerrar" onPress={onClose} size={32} variant="neutral" />
            </View>
            <View className="mt-3 flex-row flex-wrap gap-1.5" nativeID="runner-detail-modal-badges" testID="runner-detail-modal-badges">
              <InfoBadge colors={colors} icon="account-group-outline" idPrefix="runner-detail-modal-group-badge" label={display(groupName)} />
              <InfoBadge colors={colors} icon="credit-card-check-outline" idPrefix="runner-detail-modal-status-badge" label={display(subscriptionLabel)} tone={subscriptionConfigured ? 'success' : 'neutral'} />
              {joinedAt ? (
                <InfoBadge colors={colors} icon="calendar-clock" idPrefix="runner-detail-modal-seniority-badge" label={formatRelativeTime(joinedAt)} />
              ) : null}
            </View>
          </View>

          <ScrollView contentContainerClassName="p-4" nativeID="runner-detail-modal-scroll" testID="runner-detail-modal-scroll">
            {loading || !user ? (
              <View className="items-center py-6" nativeID="runner-detail-modal-loading" testID="runner-detail-modal-loading">
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : (
              <>
                <Text className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400" nativeID="runner-detail-modal-team-title" testID="runner-detail-modal-team-title">
                  En el equipo
                </Text>
                <DetailField icon="account-group-outline" iconColor={colors.onSurfaceVariant} idPrefix="runner-detail-modal-group" label="Grupo" value={display(groupName)} />
                <DetailField icon="credit-card-check-outline" iconColor={colors.onSurfaceVariant} idPrefix="runner-detail-modal-status" label="Estado de membresía" value={display(subscriptionLabel)} />
                <DetailField icon="calendar-clock" iconColor={colors.onSurfaceVariant} idPrefix="runner-detail-modal-seniority" label="Antigüedad en el equipo" value={joinedAt ? `${formatRelativeTime(joinedAt)} en el equipo` : DASH} />

                <Text className="mb-2 mt-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400" nativeID="runner-detail-modal-personal-title" testID="runner-detail-modal-personal-title">
                  Datos personales
                </Text>
                <DetailField icon="cake-variant-outline" iconColor={colors.onSurfaceVariant} idPrefix="runner-detail-modal-birthdate" label="Fecha de nacimiento" value={user.birthDate ? `${display(user.birthDate)}${age != null ? ` (${age} años)` : ''}` : DASH} />
                <DetailField icon="map-marker-outline" iconColor={colors.onSurfaceVariant} idPrefix="runner-detail-modal-location" label="Ubicación" value={display(location)} />
                <DetailField icon="phone-outline" iconColor={colors.onSurfaceVariant} idPrefix="runner-detail-modal-phone" label="Teléfono" value={display(user.phone)} />
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
