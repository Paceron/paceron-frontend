import { Text, View } from 'react-native';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { groupColorIndex } from '../../utils/group-color.js';
import { formatKm, formatPct, LOW_COMPLIANCE, sortByCompliance, summarizeGroup } from '../../utils/roster-view.js';
import { Button } from '../shared/button.jsx';
import { GroupLabel } from '../shared/group-label.jsx';
import { IconButton } from '../shared/icon-button.jsx';
import { IconTooltip } from '../shared/icon-tooltip.jsx';
import { PersonAvatar } from '../shared/person-avatar.jsx';

// Un grupo por tarjeta, a lo ancho: cómo viene y quiénes son, del que menos
// cumple al que más.
function GroupCard({ group, groups, members, activity, canManage, deleting, onCalendar, onEdit, onDelete }) {
  const wide = useContentIsWide();
  const id = `team-detail-group-${group.id}`;
  const summary = summarizeGroup(members, activity);
  // Sin actividad no se repite "Sin datos" en cada cifra y en cada corredor: se dice una vez.
  const active = summary.compliance != null || summary.distanceKm != null;
  const figures = active ? [
    { key: 'members', label: members.length === 1 ? 'Corredor' : 'Corredores', value: members.length },
    { key: 'rate', label: 'Cumplimiento promedio', value: formatPct(summary.compliance) ?? 'Sin datos' },
    { key: 'low', label: `Bajo ${LOW_COMPLIANCE} %`, value: summary.low, warn: summary.low > 0 },
    { key: 'distance', label: 'Distancia, 30 días', value: formatKm(summary.distanceKm, 0) ?? 'Sin datos' },
  ] : [];
  const idle = members.length === 0 ? 'Todavía no tiene corredores.' : `${members.length} ${members.length === 1 ? 'corredor' : 'corredores'}, sin actividad en los últimos 30 días.`;

  return (
    <View className="rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-800 dark:bg-surface" nativeID={id} testID={id}>
      <View className="flex-row flex-wrap items-center justify-between gap-3" nativeID={`${id}-header`} testID={`${id}-header`}>
        <View className="min-w-0 shrink" nativeID={`${id}-info`} testID={`${id}-info`}>
          <View className="flex-row items-center gap-2.5" nativeID={`${id}-title-row`} testID={`${id}-title-row`}>
            <GroupLabel colorIndex={groupColorIndex(group.id, groups)} idPrefix={`${id}-name`} name={group.name} textClassName="text-[17px] font-bold text-on-light dark:text-white" />
            {group.isDefault ? <Text className="text-xs font-semibold text-muted-light dark:text-slate-400" nativeID={`${id}-default`} testID={`${id}-default`}>Grupo principal</Text> : null}
          </View>
          {group.description ? <Text className="mt-1 text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-description`} numberOfLines={2} testID={`${id}-description`}>{group.description}</Text> : null}
        </View>
        {canManage ? (
          <View className="flex-row items-center gap-2" nativeID={`${id}-actions`} testID={`${id}-actions`}>
            <Button accessibilityLabel={`Ver calendario de ${group.name}`} icon="calendar-month-outline" idPrefix={`${id}-calendar-button`} label="Calendario" level="tonal" onPress={onCalendar} size="sm" />
            <Button accessibilityLabel={`Editar grupo ${group.name}`} idPrefix={`${id}-edit-button`} label="Editar" onPress={onEdit} size="sm" />
            {group.isDefault ? null : (
              <IconTooltip align="end" idPrefix={`${id}-delete-button-tooltip`} label={`Eliminar grupo ${group.name}`}>
                <IconButton icon="trash-can-outline" iconSize={18} idPrefix={`${id}-delete-button`} label={`Eliminar grupo ${group.name}`} loading={deleting} onPress={onDelete} variant="danger" />
              </IconTooltip>
            )}
          </View>
        ) : null}
      </View>

      {active ? null : <Text className="mt-2 text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-idle`} testID={`${id}-idle`}>{idle}</Text>}
      {active ? <View className="mt-3 flex-row flex-wrap" nativeID={`${id}-figures`} testID={`${id}-figures`}>
        {figures.map((f) => (
          <View className={`py-1.5 pr-3 ${wide ? 'w-1/4' : 'w-1/2'}`} key={f.key} nativeID={`${id}-figure-${f.key}`} testID={`${id}-figure-${f.key}`}>
            <Text className="text-xs font-semibold text-muted-light dark:text-slate-400" nativeID={`${id}-figure-${f.key}-label`} testID={`${id}-figure-${f.key}-label`}>{f.label}</Text>
            <Text className={`mt-0.5 text-[21px] font-bold ${f.warn ? 'text-amber-700 dark:text-amber-400' : 'text-on-light dark:text-white'}`} nativeID={`${id}-figure-${f.key}-value`} testID={`${id}-figure-${f.key}-value`}>{f.value}</Text>
          </View>
        ))}
      </View> : null}

      {members.length ? (
        <View className="mt-3 flex-row flex-wrap border-t border-line-light pt-1.5 dark:border-slate-800" nativeID={`${id}-members`} testID={`${id}-members`}>
          {sortByCompliance(members, activity).map((member) => {
            const memberId = `team-detail-group-member-${member.id}`;
            const rate = activity.get(String(member.userId))?.compliance ?? null;
            return (
              <View className={`min-h-[46px] flex-row items-center gap-2.5 pr-6 ${wide ? 'w-1/4' : 'w-full'}`} key={member.id} nativeID={memberId} testID={memberId}>
                <PersonAvatar colorIndex={groupColorIndex(group.id, groups)} idPrefix={`${memberId}-avatar`} name={member.name} size={32} uri={member.photoUrl} />
                <Text className="min-w-0 flex-1 text-[13px] text-on-light dark:text-slate-200" nativeID={`${memberId}-name`} numberOfLines={1} testID={`${memberId}-name`}>{member.name}</Text>
                {active ? <Text className={`text-[13px] font-bold ${rate != null && rate < LOW_COMPLIANCE ? 'text-amber-700 dark:text-amber-400' : rate == null ? 'text-muted-light dark:text-slate-400' : 'text-on-light dark:text-white'}`} nativeID={`${memberId}-rate`} testID={`${memberId}-rate`}>{formatPct(rate) ?? 'Sin datos'}</Text> : null}
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

export function TeamGroups({ groups, members, activity, canManage, deletingGroupId, onAdd, onCalendar, onEdit, onDelete }) {
  const sorted = [...groups].sort((a, b) => (b.isDefault ? 1 : 0) - (a.isDefault ? 1 : 0));
  return (
    <View className="gap-4" nativeID="team-detail-groups-list" testID="team-detail-groups-list">
      {sorted.map((group) => (
        <GroupCard
          activity={activity}
          canManage={canManage}
          deleting={deletingGroupId === group.id}
          group={group}
          groups={groups}
          key={group.id}
          members={members.filter((m) => m.groupId === group.id)}
          onCalendar={() => onCalendar(group)}
          onDelete={() => onDelete(group)}
          onEdit={() => onEdit(group)}
        />
      ))}
      {canManage ? <Button className="self-start" icon="plus" idPrefix="team-detail-add-group-button" label="Agregar grupo" level="outline" onPress={onAdd} /> : null}
    </View>
  );
}
