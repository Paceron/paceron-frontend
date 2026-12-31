import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { formatDMY } from '../../utils/datetime-parts.js';
import { roleNames, userStatusMeta } from '../../utils/user-account-status.js';
import { PersonAvatar } from '../shared/person-avatar.jsx';
import { StatusTag } from '../shared/status-tag.jsx';

const TONE = { success: 'ok', warning: 'warn', danger: 'danger', neutral: 'neutral' };
const COLUMNS = [
  { key: 'user', label: 'Usuario', flex: 2.4 },
  { key: 'roles', label: 'Roles', flex: 1.6 },
  { key: 'status', label: 'Estado', flex: 1 },
  { key: 'created', label: 'Alta', flex: 1 },
];

export function AdminUsersHeader() {
  return (
    <View className="flex-row gap-3 border-b border-line-light px-4 py-2.5 pr-11 dark:border-slate-800" nativeID="admin-users-table-header" testID="admin-users-table-header">
      {COLUMNS.map(({ key, label, flex }) => <Text className="text-[13px] font-semibold text-muted-light dark:text-slate-400" key={key} nativeID={`admin-users-table-header-${key}`} style={{ flex }} testID={`admin-users-table-header-${key}`}>{label}</Text>)}
    </View>
  );
}

// Toda la fila abre a la persona; las acciones sobre su cuenta están adentro.
export function AdminUserRow({ user, isMe, first, onPress }) {
  const wide = useContentIsWide();
  const colors = useThemeColors();
  const id = `admin-user-row-${user.userId}`;
  const name = `${user.name} ${user.surname}`.trim();
  const meta = userStatusMeta(user.status);
  const status = <StatusTag idPrefix={`${id}-status`} label={meta.label} tone={TONE[meta.tone]} />;
  return (
    <Pressable
      accessibilityLabel={`${name}, ${meta.label}`}
      accessibilityRole="button"
      className={`min-h-[56px] flex-row items-center gap-3 border-line-light px-4 py-2.5 hover:bg-surface-light-2 active:bg-surface-light-3 dark:border-slate-800 dark:hover:bg-surface-2 dark:active:bg-surface-3 ${first ? '' : 'border-t'}`}
      nativeID={id}
      onPress={onPress}
      testID={id}
    >
      <View className="min-w-0 flex-row items-center gap-3" nativeID={`${id}-user`} style={{ flex: wide ? COLUMNS[0].flex : 1 }} testID={`${id}-user`}>
        <PersonAvatar idPrefix={`${id}-avatar`} name={name} size={32} />
        <View className="min-w-0 flex-1" nativeID={`${id}-user-text`} testID={`${id}-user-text`}>
          <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${id}-name`} numberOfLines={1} testID={`${id}-name`}>{name}{isMe ? ' (vos)' : ''}</Text>
          <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-email`} numberOfLines={1} testID={`${id}-email`}>{user.email}</Text>
          {wide ? null : <Text className="mt-0.5 text-xs text-on-light dark:text-slate-300" nativeID={`${id}-roles`} testID={`${id}-roles`}>{roleNames(user.roles)}</Text>}
        </View>
      </View>
      {wide ? <Text className="text-sm text-on-light dark:text-slate-200" nativeID={`${id}-roles`} style={{ flex: COLUMNS[1].flex }} testID={`${id}-roles`}>{roleNames(user.roles)}</Text> : null}
      <View className="flex-row" nativeID={`${id}-status-cell`} style={wide ? { flex: COLUMNS[2].flex } : undefined} testID={`${id}-status-cell`}>{status}</View>
      {wide ? <Text className="text-sm text-on-light dark:text-slate-200" nativeID={`${id}-created`} style={{ flex: COLUMNS[3].flex }} testID={`${id}-created`}>{user.createdAt ? formatDMY(new Date(user.createdAt)) : 'Sin fecha'}</Text> : null}
      <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-right" size={18} />
    </Pressable>
  );
}
