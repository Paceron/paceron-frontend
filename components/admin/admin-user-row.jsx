import { Text, View } from 'react-native';
import { IconButton } from '../shared/icon-button.jsx';
import { formatDMY } from '../../utils/datetime-parts.js';
import { userStatusMeta } from '../../utils/user-account-status.js';

const TONE_CLASSES = {
  success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  warning: 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  danger: 'bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300',
  neutral: 'bg-surface-light-2 text-muted-light dark:bg-slate-800 dark:text-slate-300',
};

function StatusBadge({ status, id }) {
  const meta = userStatusMeta(status);
  return (
    <Text className={`self-start overflow-hidden rounded-full px-2 py-0.5 text-[11px] font-semibold ${TONE_CLASSES[meta.tone]}`} nativeID={`${id}-status-badge`} testID={`${id}-status-badge`}>
      {meta.label}
    </Text>
  );
}

function RoleChips({ roles, id }) {
  if (!roles.length) {
    return <Text className="text-xs text-muted-light dark:text-slate-500" nativeID={`${id}-roles-empty`} testID={`${id}-roles-empty`}>Sin rol</Text>;
  }
  return (
    <View className="flex-row flex-wrap gap-1" nativeID={`${id}-roles`} testID={`${id}-roles`}>
      {roles.map((role) => (
        <Text key={role} className="overflow-hidden rounded-full bg-surface-light-2 px-2 py-0.5 text-[11px] font-medium text-muted-light dark:bg-slate-800 dark:text-slate-300" nativeID={`${id}-role-${role}`} testID={`${id}-role-${role}`}>
          {role}
        </Text>
      ))}
    </View>
  );
}

// Mismo size en los 3 -- la convención del módulo es que botones contiguos
// del mismo tipo de componente sean siempre del mismo tamaño.
const ROW_ACTION_SIZE = 32;

function RowActions({ user, id, onViewDetail, onChangeStatus, onToggleAdmin, isAdmin }) {
  return (
    <View className="flex-row items-center gap-1.5" nativeID={`${id}-actions`} testID={`${id}-actions`}>
      <IconButton
        accessibilityHint="Ver el detalle de este usuario"
        icon="eye-outline"
        idPrefix={`${id}-view-button`}
        label="Ver detalle"
        onPress={() => onViewDetail(user)}
        size={ROW_ACTION_SIZE}
      />
      <IconButton
        accessibilityHint="Cambiar el estado de la cuenta"
        icon="account-cog-outline"
        idPrefix={`${id}-status-button`}
        label="Cambiar estado"
        onPress={() => onChangeStatus(user)}
        size={ROW_ACTION_SIZE}
      />
      <IconButton
        accessibilityHint={isAdmin ? 'Revocar el rol de administrador' : 'Otorgar el rol de administrador'}
        icon="shield-crown-outline"
        idPrefix={`${id}-admin-toggle-button`}
        label={isAdmin ? 'Revocar admin' : 'Otorgar admin'}
        onPress={() => onToggleAdmin(user)}
        size={ROW_ACTION_SIZE}
        variant={isAdmin ? 'warning' : 'neutral'}
      />
    </View>
  );
}

export const ADMIN_USERS_COLUMNS = [
  { key: 'user', label: 'Usuario', flex: 2.4 },
  { key: 'roles', label: 'Roles', flex: 1.6 },
  { key: 'status', label: 'Estado', flex: 1 },
  { key: 'createdAt', label: 'Alta', flex: 1 },
  { key: 'actions', label: 'Acciones', flex: 1.5 },
];

export const ADMIN_USERS_COLUMNS_NARROW = [
  { key: 'user', label: 'Usuario', flex: 2.2 },
  { key: 'status', label: 'Estado', flex: 1 },
  { key: 'actions', label: 'Acciones', flex: 1.6 },
];

function Cell({ column, id, children }) {
  return (
    <View nativeID={`${id}-${column.key}`} style={{ flex: column.flex }} testID={`${id}-${column.key}`}>
      {children}
    </View>
  );
}

export function AdminUserRow({ user, isWide, onViewDetail, onChangeStatus, onToggleAdmin }) {
  const id = `admin-user-row-${user.userId}`;
  const isAdmin = user.roles.includes('admin');
  const fullName = `${user.name} ${user.surname}`.trim();
  const createdAt = user.createdAt ? formatDMY(new Date(user.createdAt)) : '—';

  const columns = isWide ? ADMIN_USERS_COLUMNS : ADMIN_USERS_COLUMNS_NARROW;

  const userCell = (
    <View nativeID={`${id}-user`} testID={`${id}-user`}>
      <Text className="text-sm font-semibold text-on-light dark:text-white" nativeID={`${id}-name`} numberOfLines={1} testID={`${id}-name`}>
        {fullName}
      </Text>
      <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-email`} numberOfLines={1} testID={`${id}-email`}>
        {user.email}
      </Text>
      {!isWide && (
        <View className="mt-1" nativeID={`${id}-user-meta`} testID={`${id}-user-meta`}>
          <RoleChips id={id} roles={user.roles} />
        </View>
      )}
    </View>
  );

  const actionsCell = (
    <RowActions id={id} isAdmin={isAdmin} onChangeStatus={onChangeStatus} onToggleAdmin={onToggleAdmin} onViewDetail={onViewDetail} user={user} />
  );

  if (isWide) {
    return (
      <View className="flex-row items-center gap-3 border-b border-line-light px-4 py-3 dark:border-slate-700/50" nativeID={id} testID={id}>
        {columns.map((column) => (
          <Cell key={column.key} column={column} id={id}>
            {column.key === 'user' && userCell}
            {column.key === 'roles' && <RoleChips id={id} roles={user.roles} />}
            {column.key === 'status' && <StatusBadge id={id} status={user.status} />}
            {column.key === 'createdAt' && <Text className="text-sm text-on-light dark:text-slate-200" nativeID={`${id}-created-at-text`} testID={`${id}-created-at-text`}>{createdAt}</Text>}
            {column.key === 'actions' && actionsCell}
          </Cell>
        ))}
      </View>
    );
  }

  return (
    <View className="flex-row items-center gap-2 border-b border-line-light px-3 py-2.5 dark:border-slate-700/50" nativeID={id} testID={id}>
      {columns.map((column) => (
        <Cell key={column.key} column={column} id={id}>
          {column.key === 'user' && userCell}
          {column.key === 'status' && <StatusBadge id={id} status={user.status} />}
          {column.key === 'actions' && actionsCell}
        </Cell>
      ))}
    </View>
  );
}
