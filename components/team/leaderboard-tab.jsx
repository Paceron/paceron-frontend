import { useRef, useState } from 'react';
import { View, Text } from 'react-native';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { LeaderboardDateRangeModal } from './leaderboard-date-range-modal.jsx';
import { useTeamLeaderboard } from '../../hooks/use-team-leaderboard.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useUser } from '../../hooks/use-user.js';
import { formatMetricValue } from '../../utils/leaderboard-metric-format.js';
import { toISODate } from '../../utils/date-field-format.js';
import { METRIC_OPTIONS } from '../../utils/gamification-metric-options.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { withLeaderboardGaps } from '../../utils/leaderboard-rows.js';
import { Button } from '../shared/button.jsx';
import { PersonAvatar } from '../shared/person-avatar.jsx';
import { ProgressBar } from '../shared/progress-bar.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { SkeletonBlock, SkeletonPulse } from '../shared/skeleton.jsx';
import { visibleQueryError } from '../../utils/query-state.js';

const PERIOD_OPTIONS = [
  { id: 'week', name: 'Última semana' },
  { id: 'month', name: 'Último mes' },
  { id: 'year', name: 'Último año' },
  { id: 'custom', name: 'Rango personalizado' },
  { id: 'all', name: 'Histórico' },
];

// `isRecord`: en Histórico, el puesto 1 es también el récord del equipo.
function LeaderboardRow({ row, metric, idPrefix, first, isSelf = false, isRecord = false, wide }) {
  const bar = <ProgressBar nativeID={`${idPrefix}-bar`} percent={row.share} testID={`${idPrefix}-bar`} tone="accent" />;
  return (
    <View
      className={`min-h-[60px] flex-row items-center gap-3 ${isSelf ? '-mx-2.5 rounded-xl bg-primary-tint-subtle px-2.5 dark:bg-primary/10' : ''} ${first || isSelf ? '' : 'border-t border-line-light dark:border-slate-800'}`}
      nativeID={idPrefix}
      testID={idPrefix}
    >
      <Text className={`w-8 font-extrabold ${row.rank === 1 ? 'text-[25px] text-on-light dark:text-white' : 'text-[17px] text-muted-light dark:text-slate-400'}`} nativeID={`${idPrefix}-rank`} testID={`${idPrefix}-rank`}>{row.rank}</Text>
      <PersonAvatar idPrefix={`${idPrefix}-avatar`} name={row.name} size={36} uri={row.avatarUrl} />
      <View className={wide ? 'w-52' : 'min-w-0 flex-1 gap-1.5'} nativeID={`${idPrefix}-text`} testID={`${idPrefix}-text`}>
        <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${idPrefix}-name`} numberOfLines={1} testID={`${idPrefix}-name`}>{row.name}{isSelf ? ' (vos)' : ''}</Text>
        {isRecord ? <Text className="text-xs font-semibold text-accent-deep dark:text-primary" nativeID={`${idPrefix}-record-label`} testID={`${idPrefix}-record-label`}>Récord del equipo</Text> : null}
        {wide ? null : bar}
      </View>
      {wide ? <View className="min-w-0 flex-1" nativeID={`${idPrefix}-bar-wrap`} testID={`${idPrefix}-bar-wrap`}>{bar}</View> : null}
      <View className="min-w-[88px] items-end" nativeID={`${idPrefix}-result`} testID={`${idPrefix}-result`}>
        <Text className="text-[15px] font-bold text-on-light dark:text-white" nativeID={`${idPrefix}-value`} style={{ fontVariant: ['tabular-nums'] }} testID={`${idPrefix}-value`}>{formatMetricValue(metric, row.value)}</Text>
        {row.gap ? <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-gap`} testID={`${idPrefix}-gap`}>{`a ${formatMetricValue(metric, row.gap)}`}</Text> : null}
      </View>
    </View>
  );
}

export function LeaderboardTab({ teamId }) {
  const userId = useAuthStore((s) => s.userId);
  const { user } = useUser(userId);
  const viewerName = `${user?.name ?? ''} ${user?.surname ?? ''}`.trim() || 'Vos';

  const [activeMetric, setActiveMetric] = useState(METRIC_OPTIONS[0].id);
  const [period, setPeriod] = useState('month');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [rangeModalVisible, setRangeModalVisible] = useState(false);
  // Período justo antes de abrir el modal de rango -- si el usuario
  // cancela sin aplicar, se restaura este valor. Cuando se abre desde el
  // lápiz del chip (ya en 'custom') esto es un no-op: cancelar deja
  // `period` como estaba. Cuando se abre por elegir 'custom' en el select
  // desde otro período, cancelar vuelve a ese período anterior -- así
  // nunca queda trabado en 'custom' sin rango confirmado.
  const periodBeforeCustomRef = useRef('month');

  const handlePeriodChange = (next) => {
    if (next === 'custom') {
      periodBeforeCustomRef.current = period;
      setRangeModalVisible(true);
    }
    setPeriod(next);
  };

  const openRangeModal = () => {
    periodBeforeCustomRef.current = period;
    setRangeModalVisible(true);
  };

  const cancelRangeModal = () => {
    setRangeModalVisible(false);
    setPeriod(periodBeforeCustomRef.current);
  };

  const applyRangeModal = (from, to) => {
    setFromDate(from);
    setToDate(to);
    setRangeModalVisible(false);
  };

  const from = period === 'custom' && fromDate ? toISODate(fromDate) : undefined;
  const to = period === 'custom' && toDate ? toISODate(toDate) : undefined;
  const hasConfirmedRange = period === 'custom' && Boolean(fromDate) && Boolean(toDate);
  const wide = useContentIsWide();

  const { leaderboard, loading, fetching, error, refetch } = useTeamLeaderboard(teamId, { metric: activeMetric, period, from, to });
  const visibleError = visibleQueryError(leaderboard, error);
  const showLoading = loading && !leaderboard;

  const viewerInTop = Boolean(leaderboard?.rows?.some((row) => String(row.userId) === String(leaderboard?.viewerRank?.userId)));
  const isHistoric = period === 'all';
  // Histórico: mismas 5 filas de siempre + la posición propia si no está
  // en el top 5 -- el puesto 1 pasa a ser el récord del equipo (mismo dato,
  // no uno aparte) con estilo ámbar. Mismo criterio que antes de esta
  // reestructura (CLAUDE.md, pedido real 2026-10-15), sin cambios de
  // comportamiento -- solo se movió de "una vez por sección" a "una vez
  // para la métrica activa".
  const visibleRows = isHistoric && leaderboard?.record
    ? [
        { userId: leaderboard.record.userId, name: leaderboard.record.name, avatarUrl: null, value: leaderboard.record.value, rank: 1 },
        ...(leaderboard?.rows ?? []).filter((row) => row.rank !== 1),
      ]
    : (leaderboard?.rows ?? []);
  // La propia posición va al final si no está entre las que se muestran. Si
  // además hay puestos en el medio, se dice cuántos, no se saltean en silencio.
  const showViewer = Boolean(leaderboard?.viewerRank) && !viewerInTop;
  const rows = withLeaderboardGaps(showViewer ? [...visibleRows, { ...leaderboard.viewerRank, name: viewerName }] : visibleRows, activeMetric);
  const skipped = showViewer ? leaderboard.viewerRank.rank - (visibleRows[visibleRows.length - 1]?.rank ?? 0) - 1 : 0;

  return (
    <View className="gap-4" nativeID="leaderboard-tab-root" testID="leaderboard-tab-root">
      <View className="flex-row items-end gap-3" nativeID="leaderboard-tab-header" testID="leaderboard-tab-header">
        <View className={wide ? 'w-64' : 'min-w-0 flex-1'} nativeID="leaderboard-tab-metric-wrap" testID="leaderboard-tab-metric-wrap">
          <ResponsiveSelectField className="mb-0" hideErrorRow label="Métrica" onChange={setActiveMetric} options={METRIC_OPTIONS} required value={activeMetric} />
        </View>
        <View className={wide ? 'w-64' : 'min-w-0 flex-1'} nativeID="leaderboard-tab-period-wrap" testID="leaderboard-tab-period-wrap">
          <ResponsiveSelectField className="mb-0" hideErrorRow label="Período" onChange={handlePeriodChange} options={PERIOD_OPTIONS} required value={period} />
        </View>
      </View>

      {hasConfirmedRange ? (
        <View className="flex-row items-center gap-2" nativeID="leaderboard-tab-range-chip" testID="leaderboard-tab-range-chip">
          <Text className="text-sm text-muted-light dark:text-slate-400" nativeID="leaderboard-tab-range-chip-label" testID="leaderboard-tab-range-chip-label">{`Del ${fromDate} al ${toDate}`}</Text>
          <Button icon="pencil-outline" idPrefix="leaderboard-tab-range-edit-button" label="Cambiar" onPress={openRangeModal} size="sm" />
        </View>
      ) : null}

      <View className="rounded-2xl border border-line-light bg-surface-light px-5 py-2 dark:border-slate-800 dark:bg-surface" nativeID="leaderboard-tab-body" testID="leaderboard-tab-body">
        {showLoading ? (
          <SkeletonPulse className="gap-2 py-2" nativeID="leaderboard-tab-loading" testID="leaderboard-tab-loading">
            {[0, 1, 2, 3, 4].map((index) => (
              <SkeletonBlock className="rounded-xl" height={52} key={index} nativeID={`leaderboard-tab-loading-row-${index}`} testID={`leaderboard-tab-loading-row-${index}`} width="100%" />
            ))}
          </SkeletonPulse>
        ) : visibleError ? (
          <ErrorState idPrefix="leaderboard-tab-error" message="No pudimos cargar el leaderboard." onRetry={refetch} retrying={fetching} />
        ) : rows.length === 0 ? (
          <Text className="py-8 text-center text-sm text-muted-light dark:text-slate-400" nativeID="leaderboard-tab-empty" testID="leaderboard-tab-empty">
            Todavía no hay datos para esta métrica en este período.
          </Text>
        ) : rows.map((row, index) => {
          const isViewerRow = showViewer && index === rows.length - 1;
          return (
            <View key={row.userId} nativeID={`leaderboard-tab-slot-${row.userId}`} testID={`leaderboard-tab-slot-${row.userId}`}>
              {isViewerRow && skipped > 0 ? (
                <Text className="border-t border-line-light py-2 pl-11 text-xs text-muted-light dark:border-slate-800 dark:text-slate-400" nativeID="leaderboard-tab-rank-gap" testID="leaderboard-tab-rank-gap">{skipped === 1 ? '1 puesto más' : `${skipped} puestos más`}</Text>
              ) : null}
              <LeaderboardRow
                first={index === 0}
                idPrefix={isViewerRow ? 'leaderboard-tab-viewer-row' : `leaderboard-tab-row-${row.userId}`}
                isRecord={isHistoric && row.rank === 1}
                isSelf={isViewerRow || String(row.userId) === String(leaderboard.viewerRank?.userId ?? userId)}
                metric={activeMetric}
                row={row}
                wide={wide}
              />
            </View>
          );
        })}
      </View>

      <LeaderboardDateRangeModal initialFrom={fromDate} initialTo={toDate} onCancel={cancelRangeModal} onConfirm={applyRangeModal} visible={rangeModalVisible} />
    </View>
  );
}
