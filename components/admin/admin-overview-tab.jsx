import { SkeletonBlock } from '../shared/skeleton.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { FigureStrip } from '../shared/figure-strip.jsx';
import { useOperationalSummary } from '../../hooks/use-admin-operations.js';
import { useAdminPanelTabStore } from '../../store/admin-panel-tab-store.js';

// Salud de la plataforma, con lo que ya devuelve GET /admin/operational-summary.
export function AdminOverviewTab() {
  const { summary, loading, error, refetch } = useOperationalSummary();
  const setActiveTab = useAdminPanelTabStore((s) => s.setActiveTab);
  if (loading) return <SkeletonBlock height={104} nativeID="admin-overview-loading" rounded="rounded-2xl" testID="admin-overview-loading" width="100%" />;
  if (error || !summary) return <ErrorState idPrefix="admin-overview-error" message="No pudimos cargar el resumen." onRetry={refetch} />;
  return (
    <FigureStrip
      emphasis
      idPrefix="admin-overview"
      items={[
        { id: 'online', label: 'Conectados ahora', value: summary.usersOnline, detail: `En los últimos ${summary.windowMinutes} min`, onPress: () => setActiveTab('operations') },
        { id: 'live', label: 'Sesiones en vivo', value: summary.liveSessions },
        { id: 'signups-week', label: 'Altas esta semana', value: summary.signupsThisWeek, detail: `${summary.signupsToday} hoy` },
      ]}
    />
  );
}
