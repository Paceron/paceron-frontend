import { useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/auth-store.js';
import { useMyCompetitions } from '../../hooks/use-my-competitions.js';
import { useMyMemberTeams } from '../../hooks/use-teams.js';
import { sortCompetitionsForList } from '../../utils/competition-sort.js';
import { filterCompetitionsByFields, splitByLifecycle } from '../../utils/competition-filters.js';
import { buildCompetitionDatesLabel, buildCompetitionName } from '../../utils/competition-title.js';
import { DateField } from '../forms/fields.jsx';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { FilterPanel } from '../shared/filter-panel.jsx';
import { ListRow } from '../shared/list-row.jsx';
import { SegmentedControl } from '../shared/segmented-control.jsx';
import { StatusTag } from '../shared/status-tag.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { CompetitionsTabSkeleton } from './gamification-skeletons.jsx';
import { Button } from '../shared/button.jsx';

// Mismo par de tonos fijo por color que el resto de la app (ver
// docs/superpowers/specs/2026-10-31-visual-design-refresh-design.md,
// sección "Badges"), no se reusa ComplianceBadge -- ese toma un `pct`
// numérico, no un status de competencia.
const STATUS = {
  active: null,
  pending_approval: { label: 'Por aprobar', tone: 'warn' },
  finished: null,
  rejected: { label: 'Rechazada', tone: 'danger' },
};

const SUBTABS = [{ id: 'active_tab', label: 'Activas' }, { id: 'history_tab', label: 'Historial' }];

const EMPTY_MESSAGE = {
  active_tab: 'Todavía no participás de ninguna competencia activa.',
  history_tab: 'Todavía no tenés competencias en tu historial.',
};

export function MyCompetitionsTab() {
  const router = useRouter();
  const userId = useAuthStore((s) => s.userId);
  const { teams } = useMyMemberTeams(userId);
  const { competitions, loading, error, refetch } = useMyCompetitions(userId);
  const [subTab, setSubTab] = useState('active_tab');
  const [filterTeamId, setFilterTeamId] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');
  const filterCount = [filterTeamId, filterType, filterFrom, filterTo].filter(Boolean).length;

  const filtered = filterCompetitionsByFields(competitions, { teamId: filterTeamId, type: filterType, from: filterFrom, to: filterTo });
  const { active, history } = splitByLifecycle(filtered);
  const visibleList = sortCompetitionsForList(subTab === 'active_tab' ? active : history);
  const hiddenByFilters = filterCount > 0 && competitions.length > 0;
  const clearFilters = () => { setFilterTeamId(''); setFilterType(''); setFilterFrom(''); setFilterTo(''); };
  const teamOptions = teams.map((t) => ({ id: t.id, name: t.name }));

  return (
    <View nativeID="my-competitions-tab-root" testID="my-competitions-tab-root">
      <FilterPanel
        count={filterCount}
        idPrefix="my-competitions-tab-filter"
        lead={<SegmentedControl idPrefix="my-competitions-tab-subtabs" onChange={setSubTab} options={SUBTABS.map((tab) => ({ ...tab, count: loading ? null : (tab.id === 'active_tab' ? active : history).length }))} value={subTab} />}
        onClear={clearFilters}
      >
            <View className="min-w-[180px] flex-1" nativeID="my-competitions-tab-filter-equipo" testID="my-competitions-tab-filter-equipo"><ResponsiveSelectField className="mb-0" hideErrorRow label="Equipo" onChange={setFilterTeamId} options={teamOptions} placeholder="Todos los equipos" value={filterTeamId} /></View>
            <View className="min-w-[180px] flex-1" nativeID="my-competitions-tab-filter-tipo" testID="my-competitions-tab-filter-tipo"><ResponsiveSelectField className="mb-0" hideErrorRow label="Tipo" onChange={setFilterType} options={[{ id: 'metric', name: 'Por métrica' }, { id: 'route', name: 'Por trayectoria' }]} placeholder="Todos los tipos" value={filterType} /></View>
            <View className="w-full flex-row gap-3" nativeID="my-competitions-tab-date-range" testID="my-competitions-tab-date-range">
              <View className="flex-1" nativeID="my-competitions-tab-date-from" testID="my-competitions-tab-date-from">
                <DateField className="mb-0" hideErrorRow label="Desde" onChange={setFilterFrom} value={filterFrom} />
              </View>
              <View className="flex-1" nativeID="my-competitions-tab-date-to" testID="my-competitions-tab-date-to">
                <DateField className="mb-0" hideErrorRow label="Hasta" onChange={setFilterTo} value={filterTo} />
              </View>
            </View>
      </FilterPanel>
      {loading ? (
        <CompetitionsTabSkeleton />
      ) : error ? (
        <ErrorState idPrefix="my-competitions-tab-error" message="No pudimos cargar tus competencias." onRetry={refetch} />
      ) : visibleList.length === 0 ? (
        <View className="items-center gap-3 py-6" nativeID="my-competitions-tab-empty-state" testID="my-competitions-tab-empty-state">
          <Text className="text-center text-sm text-muted-light dark:text-slate-400" nativeID="my-competitions-tab-empty" testID="my-competitions-tab-empty">
            {hiddenByFilters ? 'No hay competencias con estos filtros.' : EMPTY_MESSAGE[subTab]}
          </Text>
          {hiddenByFilters ? (
            <Button icon="broom" idPrefix="my-competitions-tab-empty-clear-button" label="Limpiar filtros" level="tonal" onPress={clearFilters} />
          ) : (
            <Button
              icon="account-group-outline"
              idPrefix="my-competitions-tab-empty-teams-button"
              label="Ver mis equipos"
              level="primary"
              onPress={() => router.push('/teams')}
            />
          )}
        </View>
      ) : (
        <View className="rounded-2xl border border-line-light bg-surface-light px-4 dark:border-slate-800 dark:bg-surface" nativeID="my-competitions-tab-list" testID="my-competitions-tab-list">
          {visibleList.map((competition, index) => {
            const id = `my-competitions-tab-row-${competition.id}`;
            const status = STATUS[competition.status];
            return (
              <ListRow
                detail={[competition.teamName, buildCompetitionDatesLabel(competition)].filter(Boolean).join(', ')}
                extra={status ? <View className="mt-1.5 flex-row" nativeID={`${id}-status`} testID={`${id}-status`}><StatusTag idPrefix={`${id}-tag`} label={status.label} tone={status.tone} /></View> : null}
                first={index === 0}
                idPrefix={id}
                key={competition.id}
                onPress={() => router.push(`/teams/${competition.teamId}?tab=competencias&focus=${competition.id}`)}
                title={buildCompetitionName(competition)}
              />
            );
          })}
        </View>
      )}
    </View>
  );
}
