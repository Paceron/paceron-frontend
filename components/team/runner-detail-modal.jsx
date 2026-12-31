import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useThemeColors } from '../../theme/colors.js';
import { useUser } from '../../hooks/use-user.js';
import { calculateAge } from '../../utils/age.js';
import { formatRelativeTime } from '../../utils/relative-time.js';
import { formatKm, formatPct } from '../../utils/roster-view.js';
import { DetailField } from '../shared/detail-field.jsx';
import { GroupLabel } from '../shared/group-label.jsx';
import { IconButton } from '../shared/icon-button.jsx';
import { PhotoViewerModal } from '../shared/photo-viewer-modal.jsx';
import { PersonAvatar } from '../shared/person-avatar.jsx';
import { StatusTag } from '../shared/status-tag.jsx';

const ID = 'runner-detail-modal';

// Lo que hizo en el último mes. Solo lo recibe el entrenador.
function ActivityFigures({ stats }) {
  const figures = [
    { key: 'sessions', label: 'Sesiones', value: stats?.sessions ?? '–' },
    { key: 'distance', label: 'Distancia', value: formatKm(stats?.distanceKm) ?? '–' },
    { key: 'compliance', label: 'Cumplimiento', value: formatPct(stats?.compliance) ?? '–' },
  ];
  return (
    <View className="mb-4 rounded-xl bg-surface-light-2 px-4 py-3 dark:bg-surface-2" nativeID={`${ID}-activity`} testID={`${ID}-activity`}>
      <Text className="mb-2 text-xs text-muted-light dark:text-slate-400" nativeID={`${ID}-activity-title`} testID={`${ID}-activity-title`}>Últimos 30 días</Text>
      <View className="flex-row gap-3" nativeID={`${ID}-activity-figures`} testID={`${ID}-activity-figures`}>
        {figures.map((figure) => (
          <View className="min-w-0 flex-1" key={figure.key} nativeID={`${ID}-activity-${figure.key}`} testID={`${ID}-activity-${figure.key}`}>
            <Text className="text-lg font-bold text-on-light dark:text-white" nativeID={`${ID}-activity-${figure.key}-value`} numberOfLines={1} style={{ fontVariant: ['tabular-nums'] }} testID={`${ID}-activity-${figure.key}-value`}>{figure.value}</Text>
            <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${ID}-activity-${figure.key}-label`} testID={`${ID}-activity-${figure.key}-label`}>{figure.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// Ficha de un corredor del equipo. La abre el entrenador siempre, y otro
// corredor solo si el equipo muestra los grupos (lo decide el caller).
// Solo datos seguros: nunca DNI ni dirección exacta. El teléfono es el propio
// (`phone`), no el de emergencia. `fee` es la entrada de SUBSCRIPTION_META.
export function RunnerDetailModal({ visible, onClose, userId, name, joinedAt, groupName, groupColorIndex = null, fee = null, stats, showActivity = false }) {
  const colors = useThemeColors();
  const [photoOpen, setPhotoOpen] = useState(false);
  const { user, loading } = useUser(visible ? userId : null);
  const fullName = user ? [user.name, user.surname].filter(Boolean).join(' ').replace(/\s+/g, ' ') : name;
  const age = user ? calculateAge(user.birthDate) : null;
  const location = user ? [user.city, user.province, user.country].filter(Boolean).join(', ') : null;

  return (
    <Modal animationType="fade" nativeID={ID} onRequestClose={onClose} testID={ID} transparent visible={visible}>
      <View className="relative flex-1 items-center justify-center px-4" nativeID={`${ID}-overlay`} testID={`${ID}-overlay`}>
        <Pressable accessibilityLabel="Cerrar" className="absolute inset-0 bg-black/50" nativeID={`${ID}-backdrop`} onPress={onClose} testID={`${ID}-backdrop`} />
        <View className="relative max-h-[88%] w-full max-w-md overflow-hidden rounded-2xl border border-line-light bg-surface-light shadow-xl dark:border-slate-700 dark:bg-surface" nativeID={`${ID}-card`} testID={`${ID}-card`}>
          <View className="flex-row items-center gap-3.5 border-b border-line-light p-5 pr-3 dark:border-slate-800" nativeID={`${ID}-identity`} testID={`${ID}-identity`}>
            <Pressable accessibilityLabel={`Ver la foto de ${fullName}`} accessibilityRole="button" className="rounded-full hover:opacity-90 active:opacity-70" disabled={!user?.photoUrl} nativeID={`${ID}-photo`} onPress={() => setPhotoOpen(true)} testID={`${ID}-photo`}>
              <PersonAvatar colorIndex={groupColorIndex} idPrefix={`${ID}-avatar`} name={fullName} size={64} uri={user?.photoUrl} />
            </Pressable>
            <PhotoViewerModal accessibilityLabel={`Foto de ${fullName}`} idPrefix={`${ID}-viewer`} onClose={() => setPhotoOpen(false)} title={fullName} uri={user?.photoUrl} visible={photoOpen} />
            <View className="min-w-0 flex-1" nativeID={`${ID}-identity-text`} testID={`${ID}-identity-text`}>
              <Text accessibilityRole="header" className="text-lg font-bold text-on-light dark:text-white" nativeID={`${ID}-name`} numberOfLines={2} testID={`${ID}-name`}>{fullName || '—'}</Text>
              <View className="mt-1 flex-row flex-wrap items-center gap-x-3 gap-y-1" nativeID={`${ID}-tags`} testID={`${ID}-tags`}>
                {groupName ? <GroupLabel colorIndex={groupColorIndex} idPrefix={`${ID}-group`} name={groupName} /> : null}
                {fee ? <StatusTag icon={fee.icon} idPrefix={`${ID}-status`} label={fee.label} tone={fee.tone} /> : null}
              </View>
            </View>
            <IconButton icon="close" iconSize={18} idPrefix={`${ID}-close-button`} label="Cerrar" onPress={onClose} size={44} />
          </View>

          <ScrollView contentContainerClassName="px-5 pb-1.5 pt-4" nativeID={`${ID}-scroll`} style={{ flexGrow: 0, flexShrink: 1 }} testID={`${ID}-scroll`}>
            {showActivity ? <ActivityFigures stats={stats} /> : null}
            {loading || !user ? (
              <View className="items-center py-6" nativeID={`${ID}-loading`} testID={`${ID}-loading`}><ActivityIndicator color={colors.accent} /></View>
            ) : (
              <>
                <DetailField idPrefix={`${ID}-email`} label="Email" value={user.email} />
                <View className="flex-row flex-wrap" nativeID={`${ID}-fields`} testID={`${ID}-fields`}>
                  <DetailField className="mb-3.5 w-1/2 pr-3" idPrefix={`${ID}-phone`} label="Teléfono" value={user.phone} />
                  <DetailField className="mb-3.5 w-1/2" idPrefix={`${ID}-seniority`} label="En el equipo" value={joinedAt ? formatRelativeTime(joinedAt).replace(/^hace /i, 'Desde hace ') : null} />
                  <DetailField className="mb-3.5 w-1/2 pr-3" idPrefix={`${ID}-birthdate`} label="Nacimiento" value={user.birthDate ? `${user.birthDate}${age != null ? ` (${age} años)` : ''}` : null} />
                  <DetailField className="mb-3.5 w-1/2" idPrefix={`${ID}-location`} label="Ubicación" value={location} />
                </View>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
