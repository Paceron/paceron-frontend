import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { isMobile, isWeb } from '../../utils/platform.js';
import { useIsNarrowWeb } from '../../hooks/use-is-narrow-web.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useTrainingsHistoryFiltersStore } from '../../store/trainings-history-filters-store.js';
import { useMyMemberTeams } from '../../hooks/use-teams.js';
import { EXERCISE_KIND_OPTIONS } from '../../hooks/use-exercises.js';
import { useComparisonList } from '../../hooks/use-activity-comparison.js';
import { buildComparisonRange, defaultComparisonRange } from '../../utils/comparison-range.js';
import { averageBasisLabel, averageValueLabel, EMPTY_COMPARISON_MESSAGE, formatComparisonDate, formatCompliance, PENDING_AVERAGE_LABEL, sessionStatusLabel, totalsDistanceLabel, totalsDurationLabel } from '../../utils/comparison-format.js';
import { buildRangeComparisonCsv, rangeComparisonFileName } from '../../utils/comparison-csv.js';
import { buildRangeComparisonHtml } from '../../utils/comparison-pdf-html.js';
import { RequireAuth } from '../guards/require-auth.jsx';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { DateField } from '../forms/fields.jsx';
import { FilterPanel } from '../shared/filter-panel.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';
import { SkeletonBlock, SkeletonPulse } from '../shared/skeleton.jsx';
import { ComplianceBadge } from './compliance-badge.jsx';
import { ComplianceChart } from './compliance-chart.jsx';
import { ComparisonExportButtons } from './comparison-export-buttons.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { Button } from '../shared/button.jsx';
import { FigureStrip } from '../shared/figure-strip.jsx';

// Resumen de "Comparar entrenamientos" (HU planificado vs realizado, Gap 35):
// cumplimiento de cada sesión del rango, un gráfico y la exportación. Arranca
// con el equipo y el rango que tenía el historial; sin rango, los últimos 30
// días. Ver docs/superpowers/specs/2026-10-13-training-comparison-design.md.

function initialRange() {
  const { dateFromInput, dateToInput } = useTrainingsHistoryFiltersStore.getState();
  if (dateFromInput && dateToInput && !buildComparisonRange(dateFromInput, dateToInput).error) {
    return { fromInput: dateFromInput, toInput: dateToInput };
  }
  return defaultComparisonRange();
}

function SessionRow({ session, isWide, onPress, first }) {
  const colors = useThemeColors();
  const id = `training-comparison-session-${session.sessionInstanceId}`;
  const { totals } = session;
  const cell = (key, label, value) => (
    <View className={isWide ? 'w-36' : 'min-w-0 flex-1'} key={key} nativeID={`${id}-${key}`} testID={`${id}-${key}`}>
      <Text className="text-[11px] text-muted-light dark:text-slate-400" nativeID={`${id}-${key}-label`} testID={`${id}-${key}-label`}>{label}</Text>
      <Text className="text-[13px] text-on-light dark:text-slate-100" nativeID={`${id}-${key}-value`} testID={`${id}-${key}-value`}>{value}</Text>
    </View>
  );
  return (
    <Pressable
      accessibilityLabel={`${session.sessionName}, ${formatComparisonDate(session.date)}, cumplimiento ${formatCompliance(session.compliancePct)}`}
      accessibilityRole="button"
      className={`gap-3 px-4 py-3.5 hover:bg-surface-light-2 active:bg-surface-light-3 dark:hover:bg-surface-2 dark:active:bg-surface-3 ${isWide ? 'flex-row items-center' : ''} ${first ? '' : 'border-t border-line-light dark:border-slate-800'}`}
      nativeID={id}
      onPress={onPress}
      testID={id}
    >
      <View className={`flex-row items-center gap-3 ${isWide ? 'min-w-0 flex-1' : ''}`} nativeID={`${id}-main`} testID={`${id}-main`}>
        <View className="min-w-0 flex-1" nativeID={`${id}-text`} testID={`${id}-text`}>
          <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-date`} testID={`${id}-date`}>{formatComparisonDate(session.date)}, {sessionStatusLabel(session.status).toLowerCase()}</Text>
          <Text className="mt-0.5 text-[15px] font-bold text-on-light dark:text-white" nativeID={`${id}-name`} numberOfLines={1} testID={`${id}-name`}>{session.sessionName}</Text>
          <Text className="mt-0.5 text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-meta`} numberOfLines={1} testID={`${id}-meta`}>{[session.teamName, session.groupName].filter(Boolean).join(', ')}</Text>
          {session.countsForAverage === false ? <Text className="mt-0.5 text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-pending-average`} testID={`${id}-pending-average`}>{PENDING_AVERAGE_LABEL}</Text> : null}
        </View>
        {isWide ? null : <ComplianceBadge idPrefix={id} pct={session.compliancePct} />}
      </View>
      <View className={`flex-row ${isWide ? '' : 'gap-3'}`} nativeID={`${id}-totals`} testID={`${id}-totals`}>
        {cell('sets', 'Series', `${totals.completedSets} de ${totals.plannedSets}`)}
        {cell('duration', 'Duración', totalsDurationLabel(totals))}
        {cell('distance', 'Distancia', totals.plannedDistanceM != null || totals.actualDistanceM > 0 ? totalsDistanceLabel(totals) : '—')}
      </View>
      {isWide ? <View className="w-20 items-end" nativeID={`${id}-pct`} testID={`${id}-pct`}><ComplianceBadge idPrefix={id} pct={session.compliancePct} /></View> : null}
      {isWide ? <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-right" size={18} /> : null}
    </Pressable>
  );
}

function TrainingComparisonContent() {
  const router = useRouter();
  const colors = useThemeColors();
  const isNarrowWeb = useIsNarrowWeb();
  const isWide = isWeb && !isNarrowWeb;
  const userId = useAuthStore((s) => s.userId);
  const historyTeamId = useTrainingsHistoryFiltersStore((s) => s.teamId);
  const { teams } = useMyMemberTeams(userId);

  const [range, setRange] = useState(initialRange);
  const [teamId, setTeamId] = useState(historyTeamId || '');
  const [kind, setKind] = useState('');
  const { dateFrom, dateTo, error: rangeError } = buildComparisonRange(range.fromInput, range.toInput);

  const { list, loading, fetching, error, refetch } = useComparisonList({ dateFrom, dateTo, teamId: teamId || undefined, kind: kind || undefined });
  const { refreshing, onRefresh } = usePullToRefresh(() => refetch());

  const openSession = (session) => router.push({ pathname: '/training-comparison/session', params: { sessionInstanceId: session.sessionInstanceId, date: session.date } });
  const sessions = list?.sessions ?? [];
  const clearFilters = () => {
    setTeamId('');
    setKind('');
    setRange(defaultComparisonRange());
  };
  const defaultRange = defaultComparisonRange();
  const hasFilters = Boolean(teamId || kind) || range.fromInput !== defaultRange.fromInput || range.toInput !== defaultRange.toInput;

  return (
    <PageReveal idPrefix="training-comparison-page-reveal">
    <ScrollView
      className="flex-1 bg-paper dark:bg-ink"
      contentContainerClassName="px-4 py-6"
      nativeID="training-comparison-scroll"
      refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.accent} /> : undefined}
      showsVerticalScrollIndicator={false}
      testID="training-comparison-scroll"
    >
      <ScreenCard maxWidthClassName="max-w-[1280px]" nativeID="training-comparison-container" testID="training-comparison-container">
        <ScreenHeader
          backLabel="Entrenamientos"
          idPrefix="training-comparison"
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/calendar'))}
          subtitle="Lo que hiciste contra lo planificado."
          title="Comparación"
        />

        <FilterPanel count={[teamId, kind].filter(Boolean).length} idPrefix="training-comparison-filter" loading={fetching} onClear={clearFilters} trailing={<Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID="training-comparison-range" testID="training-comparison-range">{`Del ${range.fromInput} al ${range.toInput}`}</Text>}>
          <View className="min-w-[280px] flex-1 flex-row gap-2" nativeID="training-comparison-filter-range" testID="training-comparison-filter-range">
            <View className="flex-1" nativeID="training-comparison-filter-from" testID="training-comparison-filter-from">
              <DateField dense hideErrorRow label="Desde" onChange={(v) => setRange((r) => ({ ...r, fromInput: v }))} value={range.fromInput} />
            </View>
            <View className="flex-1" nativeID="training-comparison-filter-to" testID="training-comparison-filter-to">
              <DateField dense hideErrorRow label="Hasta" onChange={(v) => setRange((r) => ({ ...r, toInput: v }))} value={range.toInput} />
            </View>
          </View>
          <View className="min-w-[140px] flex-1" nativeID="training-comparison-filter-kind" testID="training-comparison-filter-kind">
            <ResponsiveSelectField dense hideErrorRow label="Tipo" onChange={setKind} options={EXERCISE_KIND_OPTIONS} placeholder="Todos los tipos" value={kind} />
          </View>
          <View className="min-w-[140px] flex-1" nativeID="training-comparison-filter-team" testID="training-comparison-filter-team">
            <ResponsiveSelectField
              dense
              disabled={teams.length === 0}
              hideErrorRow
              label="Equipo"
              onChange={setTeamId}
              options={teams.map((t) => ({ id: t.id, name: t.name }))}
              placeholder="Todos los equipos"
              value={teamId}
            />
          </View>
        </FilterPanel>

        {rangeError ? (
          <Text className="mb-3 text-xs text-rose-700 dark:text-rose-400" nativeID="training-comparison-range-error" testID="training-comparison-range-error">
            {rangeError}
          </Text>
        ) : null}

        {loading && !list ? (
          <SkeletonPulse className="gap-4" nativeID="training-comparison-loading" testID="training-comparison-loading">
            <View className="flex-row gap-3" nativeID="training-comparison-loading-tiles" testID="training-comparison-loading-tiles">
              {[0, 1, 2].map((index) => (
                <View className="flex-1 rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-700 dark:bg-surface" key={index} nativeID={`training-comparison-loading-tile-${index}`} testID={`training-comparison-loading-tile-${index}`}>
                  <SkeletonBlock height={12} width="58%" />
                  <SkeletonBlock className="mt-2" height={28} width="42%" />
                  <SkeletonBlock className="mt-2" height={10} width="78%" />
                </View>
              ))}
            </View>
            <View className="rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-700 dark:bg-surface" nativeID="training-comparison-loading-chart" testID="training-comparison-loading-chart">
              <SkeletonBlock height={16} width={180} />
              <SkeletonBlock className="mt-3" height={150} />
            </View>
            <View className="gap-3" nativeID="training-comparison-loading-rows" testID="training-comparison-loading-rows">
              {[0, 1, 2].map((index) => (
                <View className="rounded-xl border border-line-light bg-surface-light-2 p-3 dark:border-slate-700 dark:bg-surface-2" key={index} nativeID={`training-comparison-loading-row-${index}`} testID={`training-comparison-loading-row-${index}`}>
                  <SkeletonBlock height={14} width="52%" />
                  <SkeletonBlock className="mt-2" height={11} width="76%" />
                </View>
              ))}
            </View>
          </SkeletonPulse>
        ) : error ? (
          <ErrorState idPrefix="training-comparison-error" message="No pudimos armar la comparación. Revisá tu conexión y reintentá." onRetry={() => refetch()} />
        ) : list && sessions.length === 0 ? (
          <View className="items-center rounded-2xl border border-line-light bg-surface-light p-8 dark:border-slate-800 dark:bg-surface" nativeID="training-comparison-empty" testID="training-comparison-empty">
            <MaterialCommunityIcons color={colors.onSurfaceVariant} name="scale-balance" size={32} />
            <Text className="mt-2 text-center text-sm text-muted-light dark:text-slate-400" nativeID="training-comparison-empty-label" testID="training-comparison-empty-label">
              {EMPTY_COMPARISON_MESSAGE}
            </Text>
            {hasFilters ? <Button className="mt-3" idPrefix="training-comparison-empty-clear" label="Limpiar filtros" onPress={clearFilters} size="sm" /> : null}
          </View>
        ) : list ? (
          <View className="gap-4" nativeID="training-comparison-results" testID="training-comparison-results">
            <FigureStrip
              className=""
              emphasis
              idPrefix="training-comparison-figures"
              items={[
                { id: 'average', label: 'Cumplimiento promedio', value: averageValueLabel(list.summary), detail: averageBasisLabel(list.summary) },
                { id: 'planned', label: 'Sesiones planificadas', value: String(list.summary.sessionsPlanned) },
                { id: 'active', label: 'Con actividad', value: String(list.summary.sessionsWithActivity) },
              ]}
            />

            <View className="rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-800 dark:bg-surface" nativeID="training-comparison-chart-card" testID="training-comparison-chart-card">
              <View className="mb-3 flex-row items-center justify-between gap-2" nativeID="training-comparison-chart-header" testID="training-comparison-chart-header">
                <Text className="min-w-0 shrink text-base font-bold text-on-light dark:text-white" nativeID="training-comparison-chart-title" testID="training-comparison-chart-title">
                  Cumplimiento por sesión
                </Text>
                <ComparisonExportButtons
                  buildCsv={() => buildRangeComparisonCsv(list)}
                  buildPdfHtml={() => buildRangeComparisonHtml(list)}
                  fileBaseName={rangeComparisonFileName(list, '').replace(/\.$/, '')}
                  idPrefix="training-comparison-export"
                />
              </View>
              <ComplianceChart onSelectSession={(id) => openSession(sessions.find((s) => s.sessionInstanceId === id))} sessions={sessions} />
            </View>

            <View className="overflow-hidden rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface" nativeID="training-comparison-list" testID="training-comparison-list">
              {sessions.map((session, index) => (
                <SessionRow first={index === 0} isWide={isWide} key={session.sessionInstanceId} onPress={() => openSession(session)} session={session} />
              ))}
            </View>
          </View>
        ) : null}
      </ScreenCard>
    </ScrollView>
    </PageReveal>
  );
}

export function TrainingComparisonScreen() {
  return (
    <RequireAuth>
      <TrainingComparisonContent />
    </RequireAuth>
  );
}
