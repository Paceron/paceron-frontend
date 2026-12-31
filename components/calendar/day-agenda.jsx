import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { assignmentTimeRange, assignmentTitle, collisionText, sortAssignments } from '../../utils/calendar-board.js';
import { formatWeekdayLabel } from '../../utils/format-date-display.js';
import { groupColorIndex } from '../../utils/group-color.js';
import { shortPlaceLabel } from '../../utils/location-address-format.js';
import { Button } from '../shared/button.jsx';
import { GroupLabel } from '../shared/group-label.jsx';
import { StatusTag } from '../shared/status-tag.jsx';
import { StartSessionButton } from './start-session-button.jsx';

// Lo que hay un día, con lo que se puede hacer con cada cosa. Tocar el título
// abre el detalle completo.
export function DayAgenda({ date, assignments, groups, role, onSelect, loading }) {
  const router = useRouter();
  const colors = useThemeColors();
  const list = sortAssignments(assignments);
  return (
    <View className="rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-800 dark:bg-surface" nativeID="day-agenda" testID="day-agenda">
      <View className="mb-1 flex-row items-baseline justify-between gap-3" nativeID="day-agenda-header" testID="day-agenda-header">
        <Text accessibilityRole="header" className="text-base font-bold text-on-light dark:text-white" nativeID="day-agenda-title" testID="day-agenda-title">{formatWeekdayLabel(date)} {Number(date.slice(8, 10))}</Text>
        {list.length ? <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID="day-agenda-count" testID="day-agenda-count">{list.length} {list.length === 1 ? 'sesión' : 'sesiones'}</Text> : null}
      </View>
      {list.length === 0 ? <Text className="py-3 text-sm text-muted-light dark:text-slate-400" nativeID="day-agenda-empty" testID="day-agenda-empty">{loading ? 'Cargando…' : 'Sin sesiones este día.'}</Text> : null}
      {list.map((a, index) => {
        const id = `day-agenda-${a.id}`;
        const conflict = collisionText(a);
        const cancelled = a.kind === 'cancelled';
        return (
          <View className={`py-3.5 ${index ? 'border-t border-line-light dark:border-slate-800' : ''}`} key={a.id} nativeID={id} testID={id}>
            <Pressable accessibilityHint="Abre el detalle" accessibilityRole="button" className="gap-1 hover:opacity-80 active:opacity-70" nativeID={`${id}-open`} onPress={() => onSelect(a)} testID={`${id}-open`}>
              <Text className="text-[13px] font-semibold text-muted-light dark:text-slate-400" nativeID={`${id}-time`} testID={`${id}-time`}>{assignmentTimeRange(a)}</Text>
              <Text className={`text-[15px] font-bold text-on-light dark:text-white ${cancelled ? 'line-through' : ''}`} nativeID={`${id}-title`} testID={`${id}-title`}>{assignmentTitle(a)}</Text>
              <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1" nativeID={`${id}-meta`} testID={`${id}-meta`}>
                {a.groupName ? <GroupLabel colorIndex={groupColorIndex(a.groupId, groups)} idPrefix={`${id}-group`} name={role === 'runner' && a.teamName ? a.teamName : a.groupName} /> : null}
                {cancelled ? <StatusTag idPrefix={`${id}-status`} label="Cancelada" tone="danger" /> : <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-mode`} testID={`${id}-mode`}>{a.isPresencial ? 'Presencial' : a.kind === 'other' ? 'Otra actividad' : 'Asíncrona'}</Text>}
              </View>
              {a.isPresencial && a.location?.label ? <View className="flex-row items-center gap-1" nativeID={`${id}-place`} testID={`${id}-place`}><MaterialCommunityIcons color={colors.onSurfaceVariant} name="map-marker-outline" size={15} /><Text className="shrink text-[13px] text-on-light dark:text-slate-200" nativeID={`${id}-place-label`} testID={`${id}-place-label`}>{shortPlaceLabel(a.location.label)}</Text></View> : null}
              {conflict ? <View className="flex-row items-start gap-1" nativeID={`${id}-conflict`} testID={`${id}-conflict`}><MaterialCommunityIcons color={colors.warn} name="alert-outline" size={15} /><Text className="shrink text-[13px] font-semibold text-amber-800 dark:text-amber-400" nativeID={`${id}-conflict-label`} testID={`${id}-conflict-label`}>{conflict}</Text></View> : null}
            </Pressable>
            <View className="mt-2.5 flex-row flex-wrap gap-2" nativeID={`${id}-actions`} testID={`${id}-actions`}>
              {cancelled ? null : <StartSessionButton assignment={a} role={role} teamId={a.teamId} />}
              {role === 'trainer' ? <Button idPrefix={`${id}-group-link`} label="Abrir en el grupo" onPress={() => router.push(`/teams/${a.teamId}/groups/${a.groupId}/calendar`)} size="sm" /> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}
