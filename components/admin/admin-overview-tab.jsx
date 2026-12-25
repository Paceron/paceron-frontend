import { View } from 'react-native';
import { SectionCard } from '../forms/section-card.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { StatTile } from '../shared/stat-tile.jsx';
import { useOperationalSummary } from '../../hooks/use-admin-operations.js';
import { useAdminPanelTabStore } from '../../store/admin-panel-tab-store.js';

// Panel principal (tab por defecto): KPIs de salud de plataforma que YA se
// pueden calcular sin depender de Soporte (Fase 8) o Finanzas globales
// (Fase 6) -- "tickets abiertos"/"cobrado del mes" quedan afuera a
// propósito (ver GET /admin/operational-summary del backend). Mismo
// componente (`StatTile`) para los 4 tiles -- contiguos, mismo tamaño.
export function AdminOverviewTab() {
  const { summary, loading } = useOperationalSummary();
  const setActiveTab = useAdminPanelTabStore((s) => s.setActiveTab);

  return (
    <SectionCard icon="view-dashboard-outline" scope="admin-overview" title="Panel principal">
      {loading ? (
        <View className="flex-row gap-3" nativeID="admin-overview-loading" testID="admin-overview-loading">
          {[0, 1, 2, 3].map((i) => (
            <SkeletonBlock key={i} height={96} nativeID={`admin-overview-skeleton-${i}`} rounded="rounded-2xl" testID={`admin-overview-skeleton-${i}`} />
          ))}
        </View>
      ) : (
        <View className="flex-row gap-3" nativeID="admin-overview-tiles" testID="admin-overview-tiles">
          <StatTile
            actionHint="Ver"
            hint={`Ventana de ${summary?.windowMinutes ?? 5} min`}
            icon="account-check-outline"
            idPrefix="admin-overview"
            label="Conectados ahora"
            onPress={() => setActiveTab('operations')}
            value={summary?.usersOnline ?? 0}
          />
          <StatTile icon="account-plus-outline" idPrefix="admin-overview" label="Altas hoy" value={summary?.signupsToday ?? 0} />
          <StatTile icon="calendar-week" idPrefix="admin-overview" label="Altas esta semana" value={summary?.signupsThisWeek ?? 0} />
          <StatTile
            actionHint="Ver"
            icon="run-fast"
            idPrefix="admin-overview"
            label="Sesiones en vivo"
            onPress={() => setActiveTab('operations')}
            value={summary?.liveSessions ?? 0}
          />
        </View>
      )}
    </SectionCard>
  );
}
