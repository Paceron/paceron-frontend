import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { InlinePicker } from '../forms/fields.jsx';
import { useThemeColors } from '../../theme/colors.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { DashboardLoadingOverlay } from '../dashboard/dashboard-loading-overlay.jsx';
import { KpiTile } from '../dashboard/kpi-tile.jsx';
import { KpiTooltip } from '../dashboard/kpi-tooltip.jsx';
import { useTrainerHomeKpis } from '../../hooks/use-trainer-home-kpis.js';
import { resolveDashboardError } from '../../utils/dashboard-error-codes.js';
import { EMPTY_METRIC } from '../../utils/dashboard-format.js';
import {
  TRAINER_HOME_PERIOD_METRICS,
  TRAINER_HOME_PERIOD_OPTIONS,
  TRAINER_HOME_STRUCTURE_METRICS,
  formatTrainerHomeMetric,
  trainerHomePeriodTitle,
} from '../../utils/trainer-home-kpis.js';

const OPEN_TOOLTIP_CELL_Z_INDEX = 10;
const OPEN_TOOLTIP_SECTION_Z_INDEX = 100;
const OPEN_TOOLTIP_CARD_Z_INDEX = 1000;

function todayISODate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function TrainerHomeKpisCard() {
  const colors = useThemeColors();
  const wide = useContentIsWide();
  const [referenceDate] = useState(todayISODate);
  const [period, setPeriod] = useState('month');
  const [openTooltip, setOpenTooltip] = useState(null);
  const { data, loading, refreshing, failed, error, refetch } = useTrainerHomeKpis({ period, referenceDate });
  const resolvedError = failed ? resolveDashboardError(error) : null;
  const title = data ? trainerHomePeriodTitle(data) : 'Resumen del período';
  const periodOptions = TRAINER_HOME_PERIOD_OPTIONS.map((option) => ({
    id: option.period,
    name: option.label,
  }));

  const renderMetric = (metric, section) => {
    const field = `${section}-${metric.field}`;
    const cardId = `trainer-home-kpis-${field}`;
    const formattedValue = data ? formatTrainerHomeMetric(metric.field, data) : EMPTY_METRIC;
    const meta = metric.field === 'pendingAmount' && data
      ? [`Cuotas pendientes: ${data.collections.pendingCount}`]
      : [];

    return (
      <View
        className={wide ? 'w-1/4' : 'w-1/2'}
        key={field}
        nativeID={`${cardId}-cell`}
        style={{ zIndex: openTooltip === field ? OPEN_TOOLTIP_CELL_Z_INDEX : 0 }}
        testID={`${cardId}-cell`}
      >
        <KpiTooltip
          formula={metric.formula ?? (metric.field === 'activeTeams'
            ? 'Equipos del entrenador que están activos y no fueron eliminados.'
            : 'Corredores activos, contados una sola vez aunque pertenezcan a varios equipos.')}
          id={cardId}
          meta={meta}
          onOpenChange={(open) => setOpenTooltip((current) => (open ? field : current === field ? null : current))}
          showSeries={false}
          showTolerance={false}
          triggerLabel={`Ver explicación de ${metric.label}`}
          valueLabel={formattedValue}
        >
          {(hovered) => (
            <KpiTile
              formattedValue={formattedValue}
              hovered={hovered}
              icon={metric.icon}
              id={`${cardId}-tile`}
              label={metric.label}
              labelNumberOfLines={metric.field === 'sessions' || metric.field === 'presencialSessions' ? 3 : 2}
              showInfo
            />
          )}
        </KpiTooltip>
      </View>
    );
  };

  return (
    <View
      className="relative rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-800 dark:bg-surface"
      nativeID="trainer-home-kpis-card"
      style={{ position: 'relative', zIndex: openTooltip ? OPEN_TOOLTIP_CARD_Z_INDEX : 0 }}
      testID="trainer-home-kpis-card"
    >
      <View className="mb-1 flex-row items-start justify-between gap-3" nativeID="trainer-home-kpis-header" testID="trainer-home-kpis-header">
        <View className="min-w-0 flex-1" nativeID="trainer-home-kpis-header-text" testID="trainer-home-kpis-header-text">
          <Text accessibilityRole="header" className="text-base font-bold text-on-light dark:text-white" nativeID="trainer-home-kpis-heading" testID="trainer-home-kpis-heading">
            Resumen de tus equipos
          </Text>
          <Text className="mt-0.5 text-xs text-muted-light dark:text-slate-400" nativeID="trainer-home-kpis-period-title" testID="trainer-home-kpis-period-title">
            {refreshing && data ? 'Actualizando…' : title}
          </Text>
        </View>
        <View nativeID="trainer-home-kpis-period-selector" testID="trainer-home-kpis-period-selector">
          <InlinePicker
            compact
            onChange={(nextPeriod) => {
              if (nextPeriod === period) refetch();
              else setPeriod(nextPeriod);
            }}
            options={periodOptions}
            showPlaceholderOption={false}
            scope="trainer-home-kpis-period"
            textClassName="text-xs font-semibold"
            tooltipLabel="Período"
            chevronColor={colors.onSurfaceVariant}
            triggerClassName="border-line-strong-light bg-surface-light hover:bg-surface-light-2 dark:border-slate-600 dark:bg-surface dark:hover:bg-surface-2"
            value={period}
            valueClassName="text-on-light dark:text-white"
            widthClass="w-[108px]"
          />
        </View>
      </View>

      {resolvedError ? (
        <View className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-900/40 dark:bg-rose-950/20" nativeID="trainer-home-kpis-error" testID="trainer-home-kpis-error">
          <Text className="text-sm font-semibold text-rose-800 dark:text-rose-300" nativeID="trainer-home-kpis-error-title" testID="trainer-home-kpis-error-title">
            No pudimos cargar el resumen
          </Text>
          <Text className="mt-1 text-sm leading-5 text-rose-700 dark:text-rose-300" nativeID="trainer-home-kpis-error-message" testID="trainer-home-kpis-error-message">
            {resolvedError.message}
          </Text>
          {resolvedError.retryable ? (
            <Pressable accessibilityRole="button" className="mt-3 h-11 items-center justify-center self-start rounded-xl bg-primary px-5 active:bg-primary-press" nativeID="trainer-home-kpis-retry" onPress={() => refetch()} testID="trainer-home-kpis-retry">
              <Text className="text-sm font-semibold text-on-primary" nativeID="trainer-home-kpis-retry-label" testID="trainer-home-kpis-retry-label">Reintentar</Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <>
          <View
            className="-mx-3 flex-row flex-wrap"
            nativeID="trainer-home-kpis-period-metrics"
            style={{
              position: 'relative',
              zIndex: openTooltip?.startsWith('period-') ? OPEN_TOOLTIP_SECTION_Z_INDEX : 0,
            }}
            testID="trainer-home-kpis-period-metrics"
          >
            {TRAINER_HOME_PERIOD_METRICS.map((metric) => renderMetric(metric, 'period'))}
          </View>

          <View className="mb-1 mt-4 flex-row items-center gap-2" nativeID="trainer-home-kpis-structure-heading-row" testID="trainer-home-kpis-structure-heading-row">
            <Text className="text-xs font-bold text-muted-light dark:text-slate-400" nativeID="trainer-home-kpis-structure-heading" testID="trainer-home-kpis-structure-heading">
              Tu estructura actual
            </Text>
          </View>
          <View
            className="-mx-3 flex-row flex-wrap"
            nativeID="trainer-home-kpis-structure-metrics"
            style={{
              position: 'relative',
              zIndex: openTooltip?.startsWith('structure-') ? OPEN_TOOLTIP_SECTION_Z_INDEX : 0,
            }}
            testID="trainer-home-kpis-structure-metrics"
          >
            {TRAINER_HOME_STRUCTURE_METRICS.map((metric) => renderMetric(metric, 'structure'))}
          </View>
        </>
      )}

      <DashboardLoadingOverlay id="trainer-home-kpis-loading" label="Cargando resumen…" visible={loading} />
    </View>
  );
}
