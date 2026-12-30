import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { InlinePicker } from '../forms/fields.jsx';
import { useThemeColors } from '../../theme/colors.js';
import { DashboardLoadingOverlay } from '../dashboard/dashboard-loading-overlay.jsx';
import { KpiTile } from '../dashboard/kpi-tile.jsx';
import { KpiTooltip } from '../dashboard/kpi-tooltip.jsx';
import { MetricHelpSheet } from '../dashboard/metric-help-sheet.jsx';
import { RunnerKpisInfoTooltip } from './runner-kpis-info-tooltip.jsx';
import { useRunnerKpis } from '../../hooks/use-runner-kpis.js';
import { isWeb } from '../../utils/platform.js';
import { resolveDashboardError } from '../../utils/dashboard-error-codes.js';
import { EMPTY_METRIC } from '../../utils/dashboard-format.js';
import {
  PERIOD_OPTIONS,
  RUNNER_KPI_ROWS,
  RUNNER_KPI_TABS,
  buildPeriodTitle,
  formatRunnerKpiValue,
} from '../../utils/runner-kpis.js';
import { Button } from '../shared/button.jsx';

// Fecha local del dispositivo en ISO. Se calcula una sola vez al montar: si el
// Home cruza la medianoche, el período cambia recién en el próximo montaje o
// refresh (design.md D3), a propósito, sin un timer que nadie necesita.
function todayISODate() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// Tarjeta aditiva del Home del corredor. Consume una pestaña por vez: el estado
// local elige período y tab, y la query key los incluye a los dos. No hay
// prefetch ni sondeo, y no se usa `keepPreviousData` para no mostrar los
// números de otra pestaña mientras llega la nueva.
//
// Cada métrica es una card reutilizada del dashboard (KpiTile + KpiTooltip):
// mismo tamaño de fuentes, misma interacción de tooltip por hover/foco/tap y la
// misma semántica de "el número se explica con su fórmula". La grilla es de 2
// columnas en mobile y 3 en desktop; `openTooltip` sube la celda (y la grilla)
// para que el bubble no quede debajo de la card vecina, igual que la paleta del
// dashboard.
// Altura de la card cuando hay un tooltip abierto. En react-native-web cada
// View es su propio stacking context (`position: relative; z-index: 0`), así
// que subir solo la celda o la grilla no alcanza: el bubble se dibuja dentro
// de la card y las cards hermanas del Home (banner, resumen, etc.) la tapan.
const OPEN_TOOLTIP_CARD_Z_INDEX = 10;

export function RunnerKpisCard() {
  const colors = useThemeColors();
  const [referenceDate] = useState(todayISODate);
  const [period, setPeriod] = useState('month');
  const [tab, setTab] = useState('general');
  const [openTooltip, setOpenTooltip] = useState(null);
  const [infoTooltipOpen, setInfoTooltipOpen] = useState(false);
  // Campo cuya guía larga está abierta ("Más información" del tooltip). Es la
  // misma clave que `row.field`, resuelta contra `utils/metric-help.js`.
  const [helpMetric, setHelpMetric] = useState(null);

  useFocusEffect(useCallback(() => () => {
    setOpenTooltip(null);
    setInfoTooltipOpen(false);
    setHelpMetric(null);
  }, []));

  const { data, loading, refreshing, failed, error, refetch } = useRunnerKpis({ period, referenceDate, tab });

  const emptyPeriod = Boolean(data) && data.has_data === false;
  const periodLabel = PERIOD_OPTIONS.find((option) => option.period === period)?.label ?? '';
  const title = data
    ? buildPeriodTitle({
      period,
      from: data.from,
      to: data.to,
      // Sin datos no hay días que considerar.
      daysConsidered: emptyPeriod ? null : data.days_considered,
    })
    : periodLabel;

  const periodOptions = PERIOD_OPTIONS.map((option) => ({
    id: option.period,
    name: option.label,
  }));
  const metricOptions = RUNNER_KPI_TABS.map((option) => ({
    id: option.tab,
    name: option.label,
  }));

  // Cada selección ejecuta su consulta: si la pestaña ya era la activa, no hay
  // cambio de key y hace falta el refetch explícito (design.md D4).
  const handleTabChange = (nextTab) => {
    if (nextTab === tab) {
      refetch();
      return;
    }
    setTab(nextTab);
  };

  const handlePeriodChange = (nextPeriod) => {
    if (nextPeriod !== period) setPeriod(nextPeriod);
  };

  const rows = RUNNER_KPI_ROWS[tab] ?? RUNNER_KPI_ROWS.general;
  // La cantidad de cards manda en desktop: 4 van 2×2 (sin dejar una huérfana en
  // una segunda fila), 3 van en una línea y 5/6 quedan 3+2/3. En mobile siempre
  // son 2 columnas: con 3, los valores como "10,8 km/h" no entran.
  const desktopColumns = rows.length === 4 ? 2 : 3;
  const cellClass = desktopColumns === 2 ? 'w-1/2 lg:w-1/4' : 'w-1/2 lg:w-1/3';
  const metrics = data?.metrics ?? null;
  const resolvedError = failed ? resolveDashboardError(error) : null;
  const showRefreshing = refreshing && !loading && Boolean(data) && !failed;
  // Contexto de la pestaña para el tooltip: cuántas series entraron al cálculo y
  // cuántas sesiones distintas las aportaron. Con el período vacío no se
  // muestran: "Series usadas: 0" se leería como un resultado, no como ausencia.
  const tooltipMeta = data && !emptyPeriod
    ? [`Series usadas: ${data.valid_series}`, `Sesiones: ${data.sessions}`]
    : [];

  // Algunas cards tienen un detalle que no merece card propia: la fecha del
  // mejor día vive en el tooltip de "Mayor distancia en un día". Se formatea con
  // el mismo helper y se omite si el backend no la devolvió.
  const rowTooltipMeta = (row) => {
    const detailValue = row.detail && !emptyPeriod ? metrics?.[row.detail.field] : null;
    if (!row.detail || detailValue === null || detailValue === undefined || detailValue === '') {
      return tooltipMeta;
    }
    return [
      `${row.detail.label}: ${formatRunnerKpiValue(row.detail.field, detailValue)}`,
      ...tooltipMeta,
    ];
  };

  // Sin `overflow-hidden`: los tooltips de las cards se dibujan fuera de la
  // tarjeta y quedarían recortados. El overlay de carga compensa con su propio
  // `rounded-2xl` (ver `DashboardLoadingOverlay`).
  return (
    <View
      className="relative rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-800 dark:bg-surface"
      nativeID="runner-kpis-card"
      style={{
        zIndex: openTooltip || infoTooltipOpen ? OPEN_TOOLTIP_CARD_Z_INDEX : 0,
        position: 'relative',
        overflow: loading && !openTooltip && !infoTooltipOpen ? 'hidden' : 'visible',
      }}
      testID="runner-kpis-card"
    >
      <View
        className="gap-3"
        nativeID="runner-kpis-header"
        style={{ zIndex: infoTooltipOpen ? 1 : 0 }}
        testID="runner-kpis-header"
      >
        <View
          className="min-w-0 flex-1"
          nativeID="runner-kpis-header-text"
          style={{ zIndex: infoTooltipOpen ? 1 : 0 }}
          testID="runner-kpis-header-text"
        >
          <RunnerKpisInfoTooltip onOpenChange={setInfoTooltipOpen} />
          <Text
            className="mt-1 text-lg font-bold text-on-light dark:text-white"
            nativeID="runner-kpis-title"
            testID="runner-kpis-title"
          >
            {title}
          </Text>
          {showRefreshing ? (
            <Text
              accessibilityLiveRegion="polite"
              className="mt-1 text-xs text-muted-light dark:text-slate-400"
              nativeID="runner-kpis-refreshing"
              testID="runner-kpis-refreshing"
            >
              Actualizando…
            </Text>
          ) : null}
        </View>

        <View className="mb-2 flex-row flex-wrap items-center gap-2" nativeID="runner-kpis-selectors" testID="runner-kpis-selectors">
          <View nativeID="runner-kpis-period-selector" testID="runner-kpis-period-selector">
            <InlinePicker
              compact
              onChange={handlePeriodChange}
              options={periodOptions}
              showPlaceholderOption={false}
              scope="runner-kpis-period"
              textClassName="text-xs font-semibold"
              tooltipLabel="Período"
              chevronColor={colors.onSurfaceVariant}
              triggerClassName="border-line-strong-light bg-surface-light hover:bg-surface-light-2 dark:border-slate-600 dark:bg-surface dark:hover:bg-surface-2"
              value={period}
              valueClassName="text-on-light dark:text-white"
              widthClass="w-[96px]"
            />
          </View>
          <View nativeID="runner-kpis-type-selector" testID="runner-kpis-type-selector">
            <InlinePicker
              compact
              onChange={handleTabChange}
              options={metricOptions}
              showPlaceholderOption={false}
              scope="runner-kpis-type"
              textClassName="text-xs font-semibold"
              tooltipLabel="Tipo de ejercicio"
              chevronColor={colors.onSurfaceVariant}
              triggerClassName="border-line-strong-light bg-surface-light hover:bg-surface-light-2 dark:border-slate-600 dark:bg-surface dark:hover:bg-surface-2"
              value={tab}
              valueClassName="text-on-light dark:text-white"
              widthClass="w-[184px]"
            />
          </View>
        </View>
      </View>

      <View
        nativeID="runner-kpis-content"
        role={isWeb ? 'tabpanel' : undefined}
        testID="runner-kpis-content"
      >
        {resolvedError ? (
          <View
            className="mt-2 rounded-xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-900/40 dark:bg-rose-950/20"
            nativeID="runner-kpis-error"
            testID="runner-kpis-error"
          >
            <Text
              className="text-sm font-semibold text-rose-800 dark:text-rose-300"
              nativeID="runner-kpis-error-title"
              testID="runner-kpis-error-title"
            >
              No pudimos cargar tus números
            </Text>
            <Text
              className="mt-1 text-sm leading-5 text-rose-700 dark:text-rose-300"
              nativeID="runner-kpis-error-message"
              testID="runner-kpis-error-message"
            >
              {resolvedError.message}
            </Text>
            {resolvedError.retryable ? (
              <Button className="mt-3 self-start" idPrefix="runner-kpis-retry" label="Reintentar" level="primary" onPress={() => refetch()} />
            ) : null}
          </View>
        ) : emptyPeriod ? (
          // Cuatro guiones no dicen nada: una sola línea que explica qué falta.
          <View className="mt-1 flex-row items-center gap-3 rounded-xl bg-surface-light-2 px-4 py-3.5 dark:bg-surface-2" nativeID="runner-kpis-empty" testID="runner-kpis-empty">
            <MaterialCommunityIcons color={colors.accent} name="run-fast" size={22} />
            <Text className="min-w-0 flex-1 text-sm text-on-light dark:text-slate-200" nativeID="runner-kpis-empty-text" testID="runner-kpis-empty-text">
              Todavía no hay entrenamientos registrados en este período. Tus números aparecen al completar el primero.
            </Text>
          </View>
        ) : (
          <View
            className="-mx-3 flex-row flex-wrap"
            nativeID="runner-kpis-cards"
            style={{ position: 'relative', zIndex: openTooltip ? 1 : 0 }}
            testID="runner-kpis-cards"
          >
            {rows.map((row) => {
              const cardID = `runner-kpis-${row.field}`;
              const value = metrics && !emptyPeriod ? formatRunnerKpiValue(row.field, metrics[row.field]) : EMPTY_METRIC;

              return (
                // La celda sube para que el bubble del tooltip no quede debajo
                // de la card hermana que se pinta después (misma razón que en
                // la paleta del dashboard: cada View de react-native-web es un
                // stacking context propio).
                <View
                  className={cellClass}
                  key={row.field}
                  nativeID={`${cardID}-cell`}
                  style={{ zIndex: openTooltip === row.field ? 1 : 0 }}
                  testID={`${cardID}-cell`}
                >
                  <KpiTooltip
                    definition={row.definition}
                    formula={row.formula}
                    id={cardID}
                    meta={rowTooltipMeta(row)}
                    onHelp={() => setHelpMetric(row.field)}
                    onOpenChange={(open) =>
                      setOpenTooltip((current) => (open ? row.field : current === row.field ? null : current))
                    }
                    showSeries={false}
                    showTolerance={false}
                    triggerLabel={`Ver explicación de ${row.label}`}
                    valueLabel={value}
                  >
                    {(hovered) => (
                      <KpiTile
                        formattedValue={value}
                        hovered={hovered}
                        icon={row.icon}
                        id={`${cardID}-tile`}
                        label={row.label}
                        labelNumberOfLines={2}
                        showInfo
                      />
                    )}
                  </KpiTooltip>
                </View>
              );
            })}
          </View>
        )}

      </View>

      <DashboardLoadingOverlay visible={loading} />

      <MetricHelpSheet
        id="runner-kpis-metric-help"
        metricId={helpMetric}
        onClose={() => setHelpMetric(null)}
      />
    </View>
  );
}
