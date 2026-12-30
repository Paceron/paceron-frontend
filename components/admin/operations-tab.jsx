import { useState } from 'react';
import { Text } from 'react-native';
import { useOnlineUsers } from '../../hooks/use-admin-operations.js';
import { ErrorState } from '../shared/error-state.jsx';
import { ListRow } from '../shared/list-row.jsx';
import { Pager } from '../shared/pager.jsx';
import { PersonAvatar } from '../shared/person-avatar.jsx';
import { SectionCard } from '../forms/section-card.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { formatLastSeen } from '../../utils/last-seen.js';

// Supervisión operativa (submódulo 4): usuarios conectados ahora
// (last_seen_at dentro de la ventana vigente, se refresca solo cada 30s --
// ver hooks/use-admin-operations.js). "Sesiones en vivo activas ahora" ya
// se ve como tile en el Panel principal -- acá el foco es la LISTA de
// usuarios, que es lo que el panel principal no puede mostrar en un tile.
export function OperationsTab() {
  const [page, setPage] = useState(1);
  const { users, total, pageSize, windowMinutes, loading, refreshing, error, refetch } = useOnlineUsers(page);

  if (loading) return <SkeletonBlock height={220} nativeID="admin-operations-loading" rounded="rounded-2xl" testID="admin-operations-loading" width="100%" />;
  if (error) return <ErrorState idPrefix="admin-operations-error" message="No pudimos cargar los usuarios conectados." onRetry={refetch} />;
  return (
    <SectionCard scope="admin-operations" title={`Conectados ahora: ${total}`}>
      <Text className="-mt-2 mb-2 text-[13px] text-muted-light dark:text-slate-400" nativeID="admin-operations-description" testID="admin-operations-description">Con actividad en los últimos {windowMinutes} minutos. Se actualiza solo.</Text>
      {users.length ? users.map((user, index) => {
        const name = `${user.name} ${user.surname}`.trim();
        const id = `admin-operations-online-row-${user.userId}`;
        return (
          <ListRow
            detail={`${user.email}, ${formatLastSeen(user.lastSeenAt).toLowerCase()}`}
            first={index === 0}
            idPrefix={id}
            key={user.userId}
            leading={<PersonAvatar idPrefix={`${id}-avatar`} name={name} size={32} />}
            title={name}
          />
        );
      }) : <Text className="py-2 text-sm text-muted-light dark:text-slate-400" nativeID="admin-operations-empty" testID="admin-operations-empty">No hay nadie conectado ahora.</Text>}
      <Pager idPrefix="admin-operations-pagination" loading={refreshing} onChange={setPage} page={page} pageSize={pageSize} total={total} />
    </SectionCard>
  );
}
