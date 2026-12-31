import { useRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { groupColorIndex } from '../../utils/group-color.js';
import { formatRelativeTime } from '../../utils/relative-time.js';
import { formatKm, formatPct, LOW_COMPLIANCE, sortRoster } from '../../utils/roster-view.js';
import { GroupLabel } from '../shared/group-label.jsx';
import { IconButton } from '../shared/icon-button.jsx';
import { IconTooltip } from '../shared/icon-tooltip.jsx';
import { PersonAvatar } from '../shared/person-avatar.jsx';
import { ProgressBar } from '../shared/progress-bar.jsx';
import { StatusTag } from '../shared/status-tag.jsx';

export const SUBSCRIPTION_META = {
  activo: { label: 'Activo', tone: 'ok' },
  vencido: { label: 'Vencido', tone: 'warn', icon: 'alert-outline' },
  en_prueba: { label: 'En prueba', tone: 'neutral', icon: 'clock-outline' },
};

const RUNNER_MENU_ITEMS = [
  { key: 'detail', icon: 'information-outline', label: 'Ver detalle' },
  { key: 'move', icon: 'account-switch-outline', label: 'Mover de grupo' },
  { key: 'remove', icon: 'account-remove-outline', label: 'Sacar del equipo', danger: true },
];

// El menú se monta una sola vez en la pantalla y se ancla midiendo contra su
// contenedor, no contra la ventana (ver CLAUDE.md, `AnimatedDropdown`).
function RunnerMenu({ member, onOpenMenu, containerRef }) {
  const ref = useRef(null);
  const handlePress = () => {
    if (!containerRef.current || !ref.current) return;
    containerRef.current.measureInWindow((containerX, containerY) => {
      ref.current?.measureInWindow((x, y, width, height) => {
        onOpenMenu({ x: x - containerX, y: y - containerY, width, height }, member);
      });
    });
  };
  const id = `team-detail-runner-${member.id}-menu-toggle`;
  return (
    <IconTooltip idPrefix={`${id}-tooltip`} label="Más opciones">
      <IconButton icon="dots-horizontal" iconSize={20} idPrefix={id} label={`Más opciones de ${member.name}`} onPress={handlePress} ref={ref} variant="ghost" />
    </IconTooltip>
  );
}

export function RunnerActionsMenu({ member, onExpel, onMove, onDetail }) {
  const colors = useThemeColors();
  const actions = { detail: onDetail, move: onMove, remove: onExpel };
  return (
    <View className="w-52 overflow-hidden rounded-xl border border-line-light bg-surface-light py-1 shadow-2xl dark:border-slate-700 dark:bg-surface-2" nativeID="team-detail-runner-menu" testID="team-detail-runner-menu">
      {RUNNER_MENU_ITEMS.map((item) => {
        const id = `team-detail-runner-menu-${item.key}`;
        return (
          <Pressable accessibilityRole="menuitem" className="min-h-[44px] flex-row items-center gap-2.5 px-3 hover:bg-surface-light-2 active:bg-surface-light-3 dark:hover:bg-surface-3 dark:active:bg-surface-3" key={item.key} nativeID={id} onPress={() => actions[item.key](member)} testID={id}>
            <MaterialCommunityIcons color={item.danger ? colors.error : colors.onSurfaceVariant} name={item.icon} size={18} />
            <Text className={`text-sm font-semibold ${item.danger ? 'text-rose-700 dark:text-rose-400' : 'text-on-light dark:text-slate-200'}`} nativeID={`${id}-label`} testID={`${id}-label`}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ComplianceCell({ value, idPrefix }) {
  if (value == null) return <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={idPrefix} testID={idPrefix}>Sin datos</Text>;
  const low = value < LOW_COMPLIANCE;
  return (
    <View className="flex-row items-center gap-2.5" nativeID={idPrefix} testID={idPrefix}>
      <View className="w-20" nativeID={`${idPrefix}-bar-wrap`} testID={`${idPrefix}-bar-wrap`}>
        <ProgressBar nativeID={`${idPrefix}-bar`} percent={value} testID={`${idPrefix}-bar`} tone={low ? 'warn' : 'accent'} />
      </View>
      <Text className="text-[13px] font-bold text-on-light dark:text-white" nativeID={`${idPrefix}-value`} style={{ fontVariant: ['tabular-nums'] }} testID={`${idPrefix}-value`}>{formatPct(value)}</Text>
    </View>
  );
}

const COLUMNS = [
  { key: 'name', label: 'Corredor', flex: 2.4 },
  { key: 'group', label: 'Grupo', flex: 1.3 },
  { key: 'fee', label: 'Cuota', flex: 1.1 },
  { key: 'sessions', label: 'Sesiones', flex: 0.7, right: true },
  { key: 'distance', label: 'Distancia', flex: 0.9, right: true },
  { key: 'rate', label: 'Cumplimiento', flex: 1.5 },
  { key: 'since', label: 'En el equipo', flex: 1.1 },
];
const cell = (key) => {
  const column = COLUMNS.find((c) => c.key === key);
  return { alignItems: column.right ? 'flex-end' : 'flex-start', flex: column.flex, minWidth: 0 };
};
const since = (member) => formatRelativeTime(member.joinedAt).replace(/^hace /i, '');

// Lo que ve el entrenador: cuota y actividad de cada uno, primero quien debe.
export function TrainerRoster({ members, groups, activity, onOpenMenu, onOpenDetail, containerRef }) {
  const wide = useContentIsWide();
  const rows = sortRoster(members);

  return (
    <View className="overflow-hidden rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface" nativeID="team-detail-runners-list" testID="team-detail-runners-list">
      {wide ? (
        <View className="min-h-[44px] flex-row items-center gap-4 px-4" nativeID="team-detail-runners-head" testID="team-detail-runners-head">
          {COLUMNS.map((c) => (
            <View key={c.key} nativeID={`team-detail-runners-head-${c.key}`} style={cell(c.key)} testID={`team-detail-runners-head-${c.key}`}>
              <Text className="text-xs font-semibold text-muted-light dark:text-slate-400" nativeID={`team-detail-runners-head-${c.key}-label`} testID={`team-detail-runners-head-${c.key}-label`}>{c.label}</Text>
            </View>
          ))}
          <View className="w-9" nativeID="team-detail-runners-head-menu" testID="team-detail-runners-head-menu" />
        </View>
      ) : null}
      {rows.map((member, index) => {
        const id = `team-detail-runner-${member.id}`;
        const group = groups.find((g) => g.id === member.groupId);
        const color = groupColorIndex(member.groupId, groups);
        const fee = SUBSCRIPTION_META[member.subscriptionStatus];
        const stats = activity.get(String(member.userId));
        const divider = wide || index ? 'border-t border-line-light dark:border-slate-800' : '';
        const person = (
          <>
            <PersonAvatar colorIndex={color} idPrefix={`${id}-avatar`} name={member.name} uri={member.photoUrl} />
            <View className="min-w-0 flex-1" nativeID={`${id}-identity`} testID={`${id}-identity`}>
              <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${id}-name`} numberOfLines={1} testID={`${id}-name`}>{member.name}</Text>
              <Text className="mt-0.5 text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-meta`} numberOfLines={1} testID={`${id}-meta`}>
                {wide ? member.email : [group?.name, stats ? `${stats.sessions} ses.` : 'sin actividad', formatPct(stats?.compliance)].filter(Boolean).join(' · ')}
              </Text>
            </View>
          </>
        );
        const status = fee ? <StatusTag icon={fee.icon} idPrefix={`${id}-subscription-tag`} label={fee.label} tone={fee.tone} /> : null;
        return (
          <View className={`min-h-[60px] flex-row items-center hover:bg-surface-light-2 dark:hover:bg-surface-2 ${wide ? 'gap-4 px-4' : 'gap-3 pl-3.5 pr-2'} ${divider}`} key={member.id} nativeID={id} testID={id}>
            <Pressable
              accessibilityLabel={`Ver detalle de ${member.name}`}
              accessibilityRole="button"
              className="min-h-[56px] flex-row items-center gap-3 active:opacity-70"
              nativeID={`${id}-toggle`}
              onPress={() => onOpenDetail(member)}
              style={wide ? cell('name') && { ...cell('name'), alignItems: 'center' } : { flex: 1 }}
              testID={`${id}-toggle`}
            >
              {person}
            </Pressable>
            {wide ? (
              <>
                <View nativeID={`${id}-group`} style={cell('group')} testID={`${id}-group`}><GroupLabel colorIndex={color} idPrefix={`${id}-group-tag`} name={group?.name ?? '—'} /></View>
                <View nativeID={`${id}-fee`} style={cell('fee')} testID={`${id}-fee`}>{status}</View>
                {[['sessions', stats?.sessions], ['distance', formatKm(stats?.distanceKm)]].map(([key, value]) => (
                  <View key={key} nativeID={`${id}-${key}`} style={cell(key)} testID={`${id}-${key}`}>
                    <Text className="text-[13px] text-on-light dark:text-slate-200" nativeID={`${id}-${key}-value`} style={{ fontVariant: ['tabular-nums'] }} testID={`${id}-${key}-value`}>{value ?? '–'}</Text>
                  </View>
                ))}
                <View nativeID={`${id}-rate`} style={cell('rate')} testID={`${id}-rate`}><ComplianceCell idPrefix={`${id}-compliance`} value={stats?.compliance ?? null} /></View>
                <View nativeID={`${id}-since`} style={cell('since')} testID={`${id}-since`}><Text className="text-[13px] text-on-light dark:text-slate-200" nativeID={`${id}-since-value`} numberOfLines={1} testID={`${id}-since-value`}>{since(member)}</Text></View>
              </>
            ) : status}
            <RunnerMenu containerRef={containerRef} member={member} onOpenMenu={onOpenMenu} />
          </View>
        );
      })}
    </View>
  );
}

// Lo que ve un corredor de sus compañeros: nombre, antigüedad y, si el equipo lo
// habilita, el grupo. Ni cuota ni actividad.
export function RunnerRoster({ members, groups, showGroups, onOpenDetail, currentUserId }) {
  const wide = useContentIsWide();
  return (
    <View className="flex-row flex-wrap rounded-2xl border border-line-light bg-surface-light px-2 py-1.5 dark:border-slate-800 dark:bg-surface" nativeID="team-detail-runners-list" testID="team-detail-runners-list">
      {members.map((member) => {
        const id = `team-detail-runner-${member.id}`;
        const group = showGroups ? groups.find((g) => g.id === member.groupId) : null;
        const isSelf = String(member.userId) === String(currentUserId);
        const Container = showGroups ? Pressable : View;
        const props = showGroups ? { accessibilityLabel: `Ver detalle de ${member.name}`, accessibilityRole: 'button', onPress: () => onOpenDetail(member) } : {};
        return (
          <Container className={`min-h-[60px] flex-row items-center gap-3 rounded-lg px-2 hover:bg-surface-light-2 active:bg-surface-light-3 dark:hover:bg-surface-2 dark:active:bg-surface-3 ${wide ? 'w-1/3' : 'w-full'}`} key={member.id} nativeID={id} testID={id} {...props}>
            <PersonAvatar colorIndex={showGroups ? groupColorIndex(member.groupId, groups) : null} idPrefix={`${id}-avatar`} name={member.name} uri={member.photoUrl} />
            <View className="min-w-0 flex-1" nativeID={`${id}-identity`} testID={`${id}-identity`}>
              <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${id}-name`} numberOfLines={1} testID={`${id}-name`}>{member.name}{isSelf ? ' (vos)' : ''}</Text>
              <Text className="mt-0.5 text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-meta`} numberOfLines={1} testID={`${id}-meta`}>{[`${since(member)} en el equipo`, group?.name].filter(Boolean).join(' · ')}</Text>
            </View>
          </Container>
        );
      })}
    </View>
  );
}
