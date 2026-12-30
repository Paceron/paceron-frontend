import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useOnlineUsers } from '../../hooks/use-admin-operations.js';
import { SectionCard } from '../forms/section-card.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { formatLastSeen } from '../../utils/last-seen.js';

function OnlineUserRow({ user }) {
  const id = `admin-operations-online-row-${user.userId}`;
  return (
    <View className="flex-row items-center justify-between gap-3 border-b border-line-light py-2.5 dark:border-slate-800/60" nativeID={id} testID={id}>
      <View className="flex-1" nativeID={`${id}-info`} testID={`${id}-info`}>
        <Text className="text-sm font-semibold text-on-light dark:text-white" nativeID={`${id}-name`} numberOfLines={1} testID={`${id}-name`}>
          {user.name} {user.surname}
        </Text>
        <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-email`} numberOfLines={1} testID={`${id}-email`}>
          {user.email}
        </Text>
      </View>
      <View className="flex-row items-center gap-1.5" nativeID={`${id}-last-seen`} testID={`${id}-last-seen`}>
        <View className="h-2 w-2 rounded-full bg-emerald-500" nativeID={`${id}-last-seen-dot`} testID={`${id}-last-seen-dot`} />
        <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-last-seen-text`} testID={`${id}-last-seen-text`}>
          {formatLastSeen(user.lastSeenAt)}
        </Text>
      </View>
    </View>
  );
}

// Supervisión operativa (submódulo 4): usuarios conectados ahora
// (last_seen_at dentro de la ventana vigente, se refresca solo cada 30s --
// ver hooks/use-admin-operations.js). "Sesiones en vivo activas ahora" ya
// se ve como tile en el Panel principal -- acá el foco es la LISTA de
// usuarios, que es lo que el panel principal no puede mostrar en un tile.
export function OperationsTab() {
  const colors = useThemeColors();
  const [page, setPage] = useState(1);
  const { users, total, pageSize, windowMinutes, loading, refreshing, error } = useOnlineUsers(page);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <SectionCard icon="monitor-eye" scope="admin-operations" title="Supervisión operativa">
      <View className="mb-4 flex-row items-center gap-2" nativeID="admin-operations-header" testID="admin-operations-header">
        <Text className="flex-1 text-sm text-muted-light dark:text-slate-400" nativeID="admin-operations-description" testID="admin-operations-description">
          Usuarios con actividad en los últimos {windowMinutes} minutos.
        </Text>
        {refreshing && !loading && <ActivityIndicator color={colors.accent} size="small" />}
      </View>

      {loading ? (
        <View className="gap-2" nativeID="admin-operations-loading" testID="admin-operations-loading">
          {[0, 1, 2].map((i) => (
            <SkeletonBlock key={i} height={44} nativeID={`admin-operations-skeleton-${i}`} rounded="rounded-lg" testID={`admin-operations-skeleton-${i}`} />
          ))}
        </View>
      ) : error ? (
        <Text className="py-4 text-sm text-rose-600 dark:text-rose-400" nativeID="admin-operations-error" testID="admin-operations-error">
          No pudimos cargar los usuarios conectados.
        </Text>
      ) : !users.length ? (
        <Text className="py-4 text-sm text-muted-light dark:text-slate-400" nativeID="admin-operations-empty" testID="admin-operations-empty">
          No hay nadie conectado ahora mismo.
        </Text>
      ) : (
        <View nativeID="admin-operations-list" testID="admin-operations-list">
          {users.map((user) => (
            <OnlineUserRow key={user.userId} user={user} />
          ))}
        </View>
      )}

      {totalPages > 1 && (
        <View className="mt-3 flex-row items-center justify-center gap-3" nativeID="admin-operations-pagination" testID="admin-operations-pagination">
          <Pressable
            className="h-9 w-9 items-center justify-center rounded-full border border-line-light hover:bg-surface-light-3 active:opacity-70 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
            disabled={page <= 1}
            nativeID="admin-operations-page-prev"
            onPress={() => setPage((p) => Math.max(1, p - 1))}
            testID="admin-operations-page-prev"
          >
            <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-left" size={20} />
          </Pressable>
          <Text className="text-sm text-muted-light dark:text-slate-300" nativeID="admin-operations-page-label" testID="admin-operations-page-label">
            Página {page} de {totalPages}
          </Text>
          <Pressable
            className="h-9 w-9 items-center justify-center rounded-full border border-line-light hover:bg-surface-light-3 active:opacity-70 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
            disabled={page >= totalPages}
            nativeID="admin-operations-page-next"
            onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
            testID="admin-operations-page-next"
          >
            <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-right" size={20} />
          </Pressable>
        </View>
      )}
    </SectionCard>
  );
}
