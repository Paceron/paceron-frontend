import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/auth-store.js';
import { SegmentedControl } from '../shared/segmented-control.jsx';
import { useDashboardPeriodComparison } from '../../hooks/use-dashboard-comparisons.js';
import { useDashboardFilters } from '../../hooks/use-dashboard-filters.js';
import { useDashboardLeaderboard } from '../../hooks/use-dashboard-leaderboard.js';
import { useDashboardSeries } from '../../hooks/use-dashboard-series.js';
import { useDashboardSummary } from '../../hooks/use-dashboard-summary.js';
import { useDashboardTimeseries } from '../../hooks/use-dashboard-timeseries.js';
import { useIsNarrowWeb } from '../../hooks/use-is-narrow-web.js';
import {
  DASHBOARD_LEADERBOARD_SORTS,
  DASHBOARD_MAX_PAGE_SIZE,
  DASHBOARD_ORDERS,
} from '../../services/dashboard.js';
// SIN extensión: en web tiene que cargar `dashboard-capture.web.js`.
import { captureDashboardView } from '../../services/dashboard-capture';
import { PERIOD_COMPARISON_ENABLED, canCompareSessions, canReadPeriodComparison, canReadTeamRanking } from '../../utils/dashboard-capabilities.js';
import { resolveDashboardError } from '../../utils/dashboard-error-codes.js';
import {
  DEFAULT_TOLERANCE,
  consistencyPercent,
  formatDelta,
  formatBestTimeMetSource,
  formatKind,
  formatMetric,
  normalizeBestTimeMs,
} from '../../utils/dashboard-format.js';
import { defaultDashboardDateRange } from '../../utils/date-field-format.js';
import { defaultGranularity, rangeText } from '../../utils/dashboard-filter-bar.js';
import { availableMetricKinds } from '../../utils/dashboard-filter-cascade.js';
import { isSameId } from '../../utils/id-match.js';
import { resolveDashboardRange } from '../../utils/dashboard-range.js';
import { ComparisonStrip } from './comparison-strip.jsx';
import { DashboardBody } from './dashboard-body.jsx';
import { LowComplianceCard } from './low-compliance-card.jsx';
import { DashboardMetricsPanel } from './dashboard-metrics-panel.jsx';
import { ExportActions } from './export-actions.jsx';
import { FilterToolbar } from './filter-toolbar.jsx';
import { LeaderboardTable } from './leaderboard-table.jsx';
import { SessionExerciseComparison } from './session-exercise-comparison.jsx';
import { StateEmpty } from './state-empty.jsx';
import { StateError } from './state-error.jsx';
import { StateForbidden } from './state-forbidden.jsx';
import { StateInvalidRequest } from './state-invalid-request.jsx';
import { StateNotFound } from './state-not-found.jsx';
import { StateOnboarding } from './state-onboarding.jsx';
import { StateSkeleton } from './state-skeleton.jsx';
import { UpdatingRegion } from './updating-region.jsx';

// Valor de los filtros sin nada puesto. Se usa para el estado "aplicado" (el
// que alimenta las queries) y como base del reset; las fechas las completa el
// `date_range` real de `/dashboard/filters`.
const EMPTY_FILTERS = {
  groupId: '',
  athleteUserId: '',
  exerciseId: '',
  kind: '',
  distanceFrom: '',
  distanceTo: '',
  timeFrom: '',
  timeTo: '',
  from: '',
  to: '',
};

// Tope de espera para que el PDF no quede bloqueado si la sección de ranking no
// avisa que terminó de cargar (ver captureDashboardReport).
const RANKING_READY_TIMEOUT_MS = 5000;
// La pestaña de Gráficos es lazy: si se exporta el PDF desde KPIs, el timeseries
// todavía no está. Se pide antes de rasterizar, con tope para no colgar el export.
const CHARTS_READY_TIMEOUT_MS = 8000;

// Orquesta las dos pestañas principales de Rendimiento. Métricas deportivas
// conserva el cuerpo compartido por roles; Comparación contiene sesiones A/B y,
// cuando la capacidad lo permite, el submodo de períodos.
export function DashboardScreen({ teamId }) {
  const isNarrow = useIsNarrowWeb();
  const activeRole = useAuthStore((state) => state.activeRole);
  const isTrainer = activeRole === 'trainer';
  const userId = useAuthStore((state) => state.userId);
  const [activeDashboardTab, setActiveDashboardTab] = useState('metrics');
  // Sub-pestaña de Métricas (KPIs | Gráficos). Vive acá y no solo dentro del
  // panel porque decide qué queries se habilitan: los KPIs se cargan al entrar,
  // el timeseries de Gráficos recién al abrir esa pestaña (ver más abajo).
  const [pdfReportMode, setPdfReportMode] = useState(false);
  useEffect(() => {
    setActiveDashboardTab('metrics');
  }, [teamId, activeRole]);
  // Región que se rasteriza para el PDF (ver DashboardBody).
  const comparisonCaptureRef = useRef(null);
  const capturePageRefs = useRef({});
  const reportRenderResolver = useRef(null);
  const rankingReadyResolver = useRef(null);
  const rankingIsReady = useRef(false);

  // Los filtros que se están viendo. Lo que se escribe a medias (rangos, fechas)
  // vive en FilterToolbar y llega acá recién al aplicarlo.
  const [applied, setApplied] = useState(EMPTY_FILTERS);
  const dashboardTabs = [
    { id: 'metrics', label: 'Métricas' },
    ...(canCompareSessions(activeRole) ? [{ id: 'comparison', label: 'Comparación' }] : []),
  ];
  const currentDashboardTab = dashboardTabs.some((tab) => tab.id === activeDashboardTab)
    ? activeDashboardTab
    : 'metrics';
  // `granularity`, `sort` y `order` no son filtros: reconfiguran gráficos ya
  // filtrados. Sin elegir, la granularidad sale de cuánto abarca el rango.
  const [chosenGranularity, setChosenGranularity] = useState(null);
  const granularity = chosenGranularity ?? defaultGranularity(applied);
  const [sort, setSort] = useState(DASHBOARD_LEADERBOARD_SORTS[0]);
  const [order, setOrder] = useState(DASHBOARD_ORDERS[0]);
  // El rango se siembra con el `date_range` REAL que devuelve /dashboard/filters,
  // y solo la primera vez: después manda lo que eligió la persona. Sin este flag,
  // cada refetch de filtros le borraría el rango a quien lo tocó.
  const rangeSeeded = useRef(false);

  const filtersQuery = useDashboardFilters({ teamId });
  const filtersData = filtersQuery.data;
  const exercises = useMemo(() => filtersData?.exercises ?? [], [filtersData]);

  useEffect(() => {
    if (rangeSeeded.current) return;
    const range = filtersData?.date_range;
    if (!range?.min) return;
    rangeSeeded.current = true;
    setApplied({ ...EMPTY_FILTERS, ...defaultDashboardDateRange(range) });
  }, [filtersData]);

  // Los rangos se eligen en km y minutos; lo que viaja va en metros y minutos.
  const appliedRange = useMemo(() => resolveDashboardRange(applied), [applied]);

  // Un tipo que se quedó sin ejercicios en el catálogo haría responder 404.
  useEffect(() => {
    if (!filtersData || !applied.kind || availableMetricKinds(exercises).includes(applied.kind)) return;
    setApplied((current) => ({ ...current, kind: '' }));
  }, [applied.kind, exercises, filtersData]);

  // El corredor ve sus series. Quien administra el equipo y está mirando como
  // corredor no figura entre los corredores: ahí no hay series propias que pedir.
  const ownAthleteId = (filtersData?.athletes ?? []).some((athlete) => isSameId(athlete.id, userId)) ? userId : null;
  const scope = useMemo(
    () => ({
      teamId,
      groupId: applied.groupId || null,
      athleteUserId: isTrainer ? applied.athleteUserId || null : ownAthleteId,
      exerciseId: applied.exerciseId || null,
      // `kind` y `exercise_id` son excluyentes en el backend
      // (resolveExerciseFilter): con un ejercicio elegido, el tipo ya viene
      // implícito en él y mandarlo sería un 400.
      kind: applied.exerciseId ? null : applied.kind || null,
      distanceFromM: appliedRange.distanceFromM,
      distanceToM: appliedRange.distanceToM,
      timeFromMin: appliedRange.timeFromMin,
      timeToMin: appliedRange.timeToMin,
      from: applied.from,
      to: applied.to,
      tolerance: DEFAULT_TOLERANCE,
    }),
    [teamId, applied, appliedRange, isTrainer, ownAthleteId],
  );

  // `from` es obligatorio en los cinco GET de métricas (MISSING_FROM es uno de los
  // estados que hay que saber pintar), así que las queries no corren hasta que el
  // rango real existe. Con `enabled: false`, `isPending` sigue en true pero
  // `isFetching` en false, y por eso el `loading` de los hooks queda en false.
  const hasRange = Boolean(applied.from);
  // La pestaña de Gráficos es lazy. El summary alcanza para pintar KPIs (y para
  // decidir la paleta); el timeseries —evolución y bandas de cumplimiento— es
  // grande y solo se pide al abrir Gráficos. Así el primer render no espera dos
  // requests juntos.
  const summaryQuery = useDashboardSummary({ ...scope, enabled: hasRange });
  const timeseriesQuery = useDashboardTimeseries({ ...scope, granularity, enabled: hasRange });

  const summary = summaryQuery.data;
  const timeseries = timeseriesQuery.data;
  const refetchTimeseries = timeseriesQuery.refetch;
  // El skeleton de la pantalla espera SOLO el summary: los gráficos no bloquean
  // la primera pintura de los KPIs.
  const metricsLoading = hasRange && summaryQuery.loading;
  const chartsLoading = hasRange && timeseriesQuery.loading;
  const metricsError = summaryQuery.failed ? summaryQuery.error : null;
  const chartsError = timeseriesQuery.failed ? timeseriesQuery.error : null;

  // Mientras llega lo del filtro nuevo se sigue viendo lo anterior, atenuado. El
  // sondeo de 90 s no cuenta: ahí los datos en pantalla son los correctos.
  const updating = summaryQuery.stale || timeseriesQuery.stale;
  // Lo que muestra el header/PDF y lo que describe el scope sale de lo aplicado.
  const selectedExercise = exercises.find((exercise) => String(exercise.id) === String(applied.exerciseId));
  const effectiveKind = applied.kind || selectedExercise?.kind || null;

  // Detalle serie por serie: es la fuente del box/dot plot y del CSV. Se pide
  // en cuanto hay un ejercicio elegido, NO al presionar exportar: en web la
  // descarga tiene que dispararse en el mismo tick del click, sin un fetch en el
  // medio. Con `page_size` máximo son pocas requests, y las páginas restantes se
  // piden solas — el CSV tiene que incluir TODAS las series, no la primera.
  const seriesQuery = useDashboardSeries({
    ...scope,
    enabled: hasRange && Boolean(applied.exerciseId),
    pageSize: DASHBOARD_MAX_PAGE_SIZE,
  });
  const {
    hasMore: hasMoreSeries,
    loadMore: loadMoreSeries,
    loadingMore: loadingMoreSeries,
    failed: seriesFailed,
  } = seriesQuery;
  const series = seriesQuery.series;

  // Las páginas se encadenan solas hasta cerrar el total. Los dos guards son
  // contra un `loadMore` que no avanza, que en un `useEffect` es un loop de
  // requests: `seriesFailed` ya true cuando falla cualquier página, y una
  // página repetida (un backend que ignorara `page`) también corta.
  const seriesPages = seriesQuery.data?.pages ?? [];
  const lastSeriesPage = seriesPages[seriesPages.length - 1];
  const seriesPageRepeated = seriesPages.some((page) => page !== lastSeriesPage && page?.page === lastSeriesPage?.page);
  useEffect(() => {
    if (!hasMoreSeries || loadingMoreSeries || seriesFailed || seriesPageRepeated) return;
    loadMoreSeries();
  }, [hasMoreSeries, loadingMoreSeries, seriesFailed, seriesPageRepeated, loadMoreSeries]);

  // Las dos formas que consumen las paletas: el box plot quiere solo las
  // velocidades; el dot plot, el par tiempo/velocidad. Se derivan acá (y no en
  // cada paleta) para que un cambio de campo del contrato se corrija en un solo
  // lugar.
  const seriesSamples = useMemo(
    () => series.map((row) => row.speed_kph).filter((value) => Number.isFinite(value)),
    [series]
  );
  const seriesPoints = useMemo(
    () => series
      .filter((row) => Number.isFinite(row.duration_ms) && Number.isFinite(row.speed_kph))
      .map((row) => ({ time_ms: row.duration_ms, speed_kph: row.speed_kph })),
    [series]
  );

  // Modelo del PDF: solo texto ya formateado, para que el builder del documento
  // no conozca ni el contrato de la API ni los formateadores de la pantalla.
  const pdfModel = useMemo(() => {
    if (!summary) return null;
    const units = summary.units ?? {};
    const totals = summary.totals ?? {};
    const group = applied.groupId
      ? (filtersData?.groups ?? []).find((candidate) => String(candidate.id) === String(applied.groupId))
      : null;
    const groupLabel = group?.name ?? (isTrainer ? 'Todo el equipo' : 'Tus series');
    const athlete = applied.athleteUserId
      ? (filtersData?.athletes ?? []).find((candidate) => String(candidate.id) === String(applied.athleteUserId))
      : null;
    const bestTimeMet = normalizeBestTimeMs(summary.has_target ? totals.best_time_met_ms : totals.best_time_ms);
    const bestTimeMetSource = summary.has_target && bestTimeMet !== null
      ? formatBestTimeMetSource(totals.best_time_met_source)
      : null;

    // Lista explícita de lo que recorta el documento. Solo lo que está puesto:
    // un "Grupo: Todo el equipo" en "Filtros aplicados" no filtra nada y hace
    // dudar de si hay un filtro activo o no. El período sí va siempre (es
    // obligatorio) porque el PDF circula solo y tiene que decir su alcance.
    const filters = [
      athlete ? { label: 'Corredor', value: `${athlete.name} ${athlete.surname ?? ''}`.trim() } : null,
      applied.groupId ? { label: 'Grupo', value: groupLabel } : null,
      selectedExercise ? { label: 'Ejercicio', value: selectedExercise.name } : null,
      !selectedExercise && effectiveKind ? { label: 'Tipo', value: formatKind(effectiveKind) } : null,
      applied.distanceFrom || applied.distanceTo
        ? { label: 'Distancia', value: rangeText(applied.distanceFrom, applied.distanceTo, 'km') }
        : null,
      applied.timeFrom || applied.timeTo
        ? { label: 'Duración', value: rangeText(applied.timeFrom, applied.timeTo, 'min') }
        : null,
      applied.from || applied.to
        ? { label: 'Período', value: `${applied.from} a ${applied.to}` }
        : null,
    ].filter(Boolean);

    return {
      title: selectedExercise?.name ? `Rendimiento, ${selectedExercise.name}` : 'Rendimiento del período',
      subtitle: describeScope(isTrainer, selectedExercise, effectiveKind),
      filters,
      meta: [
        // Sin ejercicio ni tipo no hay "Ejercicio —": `formatKind(null)` da
        // "—" y una fila con guion no es contexto, es ruido.
        selectedExercise?.name || effectiveKind
          ? { label: 'Ejercicio', value: selectedExercise?.name ?? formatKind(effectiveKind) }
          : null,
        { label: 'Grupo', value: groupLabel },
        { label: 'Rango', value: applied.from && applied.to ? `${applied.from} → ${applied.to}` : '' },
        { label: 'Tolerancia', value: `${Math.round((summary.tolerance_applied ?? DEFAULT_TOLERANCE) * 100)} %` },
      ].filter(Boolean),
      kpis: [
        { label: 'Sesiones', value: String(totals.sessions ?? '—') },
        { label: 'Series válidas', value: String(summary.series_count ?? '—') },
        { label: 'Ritmo promedio', value: formatMetric(totals.achieved_speed_kph, units.speed) },
        { label: 'Velocidad esperada', value: formatMetric(totals.target_speed_kph, units.speed) },
        { label: 'Delta contra objetivo', value: formatDelta(totals.delta_pct, units.delta) },
        { label: 'Cumplimiento', value: formatMetric(totals.compliance_rate, units.compliance) },
        { label: 'Variación entre series', value: formatMetric(consistencyPercent(summary.consistency?.cv), '%') },
        // Con objetivo (gap 43, 2026-11-12): el PDF reporta la MISMA cifra
        // que la paleta que de verdad se mostró para este scope -- cumplido
        // con objetivo, cualquier serie válida sin él (mismo criterio que
        // palette-with-target.jsx/palette-without-target.jsx).
        {
          label: summary.has_target ? 'Mejor tiempo cumplido' : 'Mejor tiempo',
          value: [formatMetric(bestTimeMet, units.best_time), bestTimeMetSource].filter(Boolean).join(' · '),
        },
        { label: 'Distancia total', value: formatMetric(totals.distance_m, units.distance) },
      ],
      series,
      units: seriesQuery.units ?? units,
    };
  }, [summary, selectedExercise, effectiveKind, applied, filtersData, isTrainer, series, seriesQuery.units]);

  // Se pasa como callback (no el ref) para que ExportActions no sepa de
  // `react-native-view-shot` ni de la estructura del dashboard.
  const capturePageRefFor = useCallback((key) => (node) => {
    if (node) capturePageRefs.current[key] = node;
    else delete capturePageRefs.current[key];
  }, []);
  const notifyRankingReady = useCallback(() => {
    rankingIsReady.current = true;
    rankingReadyResolver.current?.();
  }, []);

  useEffect(() => {
    if (!pdfReportMode) return undefined;
    const frame = setTimeout(() => reportRenderResolver.current?.(), 500);
    return () => clearTimeout(frame);
  }, [pdfReportMode]);

  const captureDashboardReport = useCallback(async () => {
    if (currentDashboardTab === 'comparison') {
      return captureDashboardView(comparisonCaptureRef);
    }

    // El PDF incluye la página de gráficos aunque el usuario esté en KPIs. Como
    // esa data es lazy, se pide antes de montar el staging para no capturar una
    // página vacía. Best-effort con tope: si falla, el PDF sale igual.
    if (hasRange && !timeseries) {
      try {
        await Promise.race([
          refetchTimeseries(),
          new Promise((resolve) => { setTimeout(resolve, CHARTS_READY_TIMEOUT_MS); }),
        ]);
      } catch {
        // La página de gráficos se captura con lo que haya.
      }
    }

    rankingIsReady.current = false;
    setPdfReportMode(true);
    try {
      await new Promise((resolve) => { reportRenderResolver.current = resolve; });
      if (canReadTeamRanking(activeRole) && !rankingIsReady.current) {
        // La espera por el ranking no puede colgar el PDF para siempre: si la
        // sección no avisa (por ejemplo, porque no llegó a montarse), a los
        // pocos segundos se captura lo que haya.
        await Promise.race([
          new Promise((resolve) => { rankingReadyResolver.current = resolve; }),
          new Promise((resolve) => { setTimeout(resolve, RANKING_READY_TIMEOUT_MS); }),
        ]);
      }
      const pageKeys = [
        'dashboard-report-kpis-page',
        'dashboard-report-profile-page',
        'dashboard-report-charts-page',
        ...(canReadTeamRanking(activeRole) ? ['dashboard-report-ranking-page'] : []),
      ];
      const pages = [];
      for (const key of pageKeys) {
        const target = capturePageRefs.current[key];
        if (!target) continue;
        try {
          const page = await captureDashboardView(target);
          if (page) pages.push(page);
        } catch {
          // Una sección que no se pudo rasterizar no bloquea las demás.
        }
      }
      return pages;
    } finally {
      setPdfReportMode(false);
      reportRenderResolver.current = null;
      rankingReadyResolver.current = null;
      rankingIsReady.current = false;
    }
  }, [activeRole, currentDashboardTab, hasRange, timeseries, refetchTimeseries]);

  const defaultRange = useMemo(() => defaultDashboardDateRange(filtersData?.date_range), [filtersData]);
  const applyFilters = useCallback((patch) => setApplied((current) => ({ ...current, ...patch })), []);

  // Todo sin filtrar, con el rango real de los datos.
  const resetFilters = useCallback(() => {
    const range = filtersData?.date_range;
    if (!range?.min || !range?.max) return;
    setChosenGranularity(null);
    setApplied({ ...EMPTY_FILTERS, ...defaultDashboardDateRange(range) });
  }, [filtersData]);

  const toggleSort = useCallback((column) => {
    if (column === sort) {
      setOrder((current) => (current === 'asc' ? 'desc' : 'asc'));
      return;
    }
    // Al cambiar de columna se elige el sentido con el que ESA columna ordena
    // bien, no el que estaba puesto antes: `best_time_ms` y `compliance_rate`
    // arrancan ascendente (menor tiempo es mejor) y las otras dos descendente.
    setSort(column);
    setOrder(column === 'mean_speed_kph' || column === 'total_distance_m' ? 'desc' : 'asc');
  }, [sort]);

  // Exportar vive en el header del SectionCard (headerRight) y no en el panel
  // de filtros: son acciones sobre TODO lo que se ve, no un filtro más.
  // Aparecen recién con datos cargados (un botón que exporta un esqueleto no
  // existe).
  const exportActions = (summary?.series_count || currentDashboardTab === 'comparison') ? (
    <ExportActions
      exerciseName={selectedExercise?.name ?? ''}
      from={applied.from}
      id="dashboard-export"
      onCapture={captureDashboardReport}
      pdfModel={currentDashboardTab === 'comparison' ? {
        title: 'Comparación de rendimiento',
        subtitle: 'Comparación de sesiones o períodos',
        meta: [
          { label: 'Grupo', value: applied.groupId ? filtersData?.groups?.find((item) => String(item.id) === String(applied.groupId))?.name : (isTrainer ? 'Todo el equipo' : 'Tus series') },
          { label: 'Rango principal', value: applied.from && applied.to ? `${applied.from} → ${applied.to}` : '' },
        ],
        kpis: [],
        series: [],
        units: {},
      } : pdfModel}
      preparing={seriesQuery.loading || loadingMoreSeries || hasMoreSeries}
      series={series}
      seriesFailed={seriesFailed}
      showCsv={currentDashboardTab === 'metrics'}
      units={seriesQuery.units ?? summary?.units}
      to={applied.to}
    />
  ) : null;

  return (
    // Sin `flex-1`: la pantalla se monta dentro del ScrollView del detalle de
    // equipo, y un hijo con flex-grow dentro del contentContainer de un
    // ScrollView queda con alto cero en nativo.
    <View nativeID="dashboard-screen" testID="dashboard-screen">
      <View nativeID="dashboard-screen-container" testID="dashboard-screen-container">
        <View className={isNarrow ? '' : 'flex-row items-start justify-between gap-x-3'} nativeID="dashboard-screen-header" testID="dashboard-screen-header">
        <View className={isNarrow ? 'w-full' : 'min-w-0 flex-1'} nativeID="dashboard-screen-tabs" testID="dashboard-screen-tabs">
        {/* Va dentro de una pestaña del equipo: otra barra subrayada igual
            debajo de la primera no dejaba ver cuál manda. */}
        <SegmentedControl
          className="mb-4"
          idPrefix="dashboard-main-tabs"
          onChange={setActiveDashboardTab}
          options={dashboardTabs}
          stretch={isNarrow}
          value={currentDashboardTab}
        />
        </View>
        {exportActions && !isNarrow ? <View className="mb-3" nativeID="dashboard-screen-export" testID="dashboard-screen-export">{exportActions}</View> : null}
        </View>

        <View
          aria-labelledby={`dashboard-main-tabs-${currentDashboardTab}`}
          nativeID={`dashboard-main-tabpanel-${currentDashboardTab}`}
          role="tabpanel"
          testID={`dashboard-main-tabpanel-${currentDashboardTab}`}
        >
          {currentDashboardTab === 'metrics' ? (
            <View nativeID="dashboard-metrics-tab-content" testID="dashboard-metrics-tab-content">
              {hasRange ? (
                <FilterToolbar
                  applied={applied}
                  athletes={filtersData?.athletes ?? []}
                  dateRange={filtersData?.date_range ?? null}
                  exercises={exercises}
                  groups={filtersData?.groups ?? []}
                  isNarrow={isNarrow}
                  onApply={applyFilters}
                  onClear={resetFilters}
                  showAthlete={isTrainer}
                />
              ) : null}
              <UpdatingRegion updating={updating}>
              <ScreenBody
                error={filtersQuery.failed ? filtersQuery.error : null}
                filtersLoading={filtersQuery.loading}
                hasDateRange={Boolean(filtersData?.date_range)}
                isTrainer={isTrainer}
                metricsError={metricsError}
                metricsLoading={metricsLoading}
                onRetry={filtersQuery.refetch}
                onRetryMetrics={summaryQuery.refetch}
                onResetFilters={resetFilters}
                filtered={Object.keys(EMPTY_FILTERS).some((key) => !['from', 'to'].includes(key) && applied[key]) || applied.from !== defaultRange.from || applied.to !== defaultRange.to}
                seriesCount={summary?.series_count ?? null}
                summary={summary}
              />

              {summary ? (
                <View nativeID="dashboard-content" testID="dashboard-content">
                  {/* Sin series no hay nada que medir: alcanza con los filtros y el vacío. */}
                  {summary.series_count ? <DashboardBody id={isTrainer ? 'dashboard-trainer' : 'dashboard-runner'}>
                    {/* El ranking del equipo NO va en la pantalla de métricas:
                        vive en la pestaña Leaderboard del detalle de equipo. La
                        única copia que queda en Rendimiento es la página del PDF
                        (ver el panel de staging más abajo). */}
                    <DashboardMetricsPanel
                      aside={canReadTeamRanking(activeRole) ? <LowComplianceCard scope={scope} teamId={teamId} /> : null}
                      chartsError={chartsError}
                      chartsLoading={chartsLoading}
                      granularity={granularity}
                      id={isTrainer ? 'dashboard-trainer-metrics-panel' : 'dashboard-runner-metrics-panel'}
                      kind={effectiveKind}
                      onGranularityChange={setChosenGranularity}
                      onRetryCharts={refetchTimeseries}
                      quality={summary.data_quality}
                      radarTitle={isTrainer ? 'Perfil del equipo en cinco ejes' : 'Tu perfil en cinco ejes'}
                      seriesPoints={seriesPoints}
                      seriesSamples={seriesSamples}
                      summary={summary}
                      timeseries={timeseries}
                    />
                  </DashboardBody> : null}
                </View>
              ) : null}
              </UpdatingRegion>
            </View>
          ) : (
            <View nativeID="dashboard-comparison-tab-content" testID="dashboard-comparison-tab-content">
              {filtersQuery.loading ? <StateSkeleton id="dashboard-comparison-loading" /> : null}
              {!filtersQuery.loading && filtersQuery.failed ? (
                <DashboardErrorState error={filtersQuery.error} onRetry={filtersQuery.refetch} />
              ) : null}
              {!filtersQuery.loading && !filtersQuery.failed ? (
                <View className="relative" collapsable={false} nativeID="dashboard-comparison-capture" ref={comparisonCaptureRef} testID="dashboard-comparison-capture">
                  <SessionExerciseComparison
                    athletes={filtersData?.athletes ?? []}
                    availableDateRange={filtersData?.date_range ?? null}
                    exercises={filtersData?.exercises ?? []}
                    groups={filtersData?.groups ?? []}
                    id={isTrainer ? 'dashboard-trainer-session-comparison' : 'dashboard-runner-session-comparison'}
                    isNarrow={isNarrow}
                    isTrainer={isTrainer}
                    teamId={teamId}
                  />
                  {PERIOD_COMPARISON_ENABLED && canReadPeriodComparison(activeRole) ? (
                    <PeriodComparisonSection from={applied.from} scope={scope} to={applied.to} />
                  ) : null}
                </View>
              ) : null}
            </View>
          )}
        </View>
        {/* En angosto, exportar es lo último que se hace: no empuja las cifras. */}
        {exportActions && isNarrow ? <View className="mt-2" nativeID="dashboard-screen-export" testID="dashboard-screen-export">{exportActions}</View> : null}
        {summary && pdfReportMode ? (
          <View
            collapsable={false}
            pointerEvents="none"
            style={{ position: 'absolute', left: -10000, top: 0, width: 768 }}
            nativeID="dashboard-pdf-report-staging"
            testID="dashboard-pdf-report-staging"
          >
            <DashboardMetricsPanel
              capturePageRefFor={capturePageRefFor}
              granularity={granularity}
              id="dashboard-report"
              kind={effectiveKind}
              onGranularityChange={setChosenGranularity}
              radarTitle={isTrainer ? 'Perfil del equipo en cinco ejes' : 'Tu perfil en cinco ejes'}
              renderRanking={canReadTeamRanking(activeRole) ? ({ reportMode = false, captureRef = null, onReportReady = null }) => (
                <TeamRankingSection
                  captureRef={captureRef}
                  onReportReady={onReportReady}
                  order={order}
                  reportMode={reportMode}
                  scope={scope}
                  sort={sort}
                  summaryUnits={summary?.units}
                  toggleSort={toggleSort}
                />
              ) : null}
              reportMode
              seriesPoints={seriesPoints}
              seriesSamples={seriesSamples}
              summary={summary}
              timeseries={timeseries}
              onReportReady={notifyRankingReady}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

// Los siete estados, en el orden en que se evalúan. Vive aparte del componente
// para que la cadena de `return` de la pantalla no quede enterrada en el JSX.
function ScreenBody({
  filtersLoading,
  error,
  hasDateRange,
  isTrainer,
  metricsLoading,
  metricsError,
  seriesCount,
  onRetry,
  onRetryMetrics,
  onResetFilters,
  filtered,
}) {
  if (filtersLoading) return <StateSkeleton filters />;
  if (error) return <DashboardErrorState error={error} onRetry={onRetry} />;
  // `date_range: null` es "el scope no tiene ninguna sesión registrada", que es
  // un estado distinto de "hay datos acotados" — por eso el primer uso tiene su
  // propio componente y no se muestra un rango inventado.
  if (!hasDateRange) return <StateOnboarding isTrainer={isTrainer} />;
  if (metricsLoading) return <StateSkeleton />;
  if (metricsError) return <DashboardErrorState error={metricsError} onResetFilters={onResetFilters} onRetry={onRetryMetrics} />;
  // Sin series en el período el filtro es válido pero no hay nada que mostrar.
  // `series_count` es el de las series VÁLIDAS: un período con filas que no se
  // pueden calcular tampoco tiene indicadores que enseñar.
  if (!seriesCount) return <StateEmpty filtered={filtered} isTrainer={isTrainer} onReset={onResetFilters} />;
  return null;
}

// Traduce la clasificación de utils/dashboard-error-codes.js al componente de
// estado. El botón de reintentar aparece SOLO en el transitorio: un 400/403/404
// devuelve lo mismo si se reintenta sin cambiar la request.
function DashboardErrorState({ error, onRetry, onResetFilters }) {
  const router = useRouter();
  const resolved = resolveDashboardError(error);

  if (resolved.kind === 'forbidden') return <StateForbidden error={error} />;
  if (resolved.kind === 'not_found') return <StateNotFound error={error} onBack={() => router.back()} />;
  if (resolved.kind === 'invalid') {
    return (
      <StateInvalidRequest
        error={error}
        onFix={onResetFilters}
        onResetParam={onResetFilters}
        onResetTolerance={onResetFilters}
      />
    );
  }
  return <StateError error={error} onRetry={onRetry} />;
}

// Ranking del equipo. En su propio componente para que el hook —y con él el
// request— exista solo cuando la capacidad lo habilita: no es un `enabled: false`
// colgado de un hook que se llama igual.
function TeamRankingSection({ scope, sort, order, toggleSort, summaryUnits, reportMode = false, captureRef = null, onReportReady = null }) {
  const leaderboard = useDashboardLeaderboard({ ...scope, sort, order });
  const {
    failed,
    hasMore,
    items,
    loadMore,
    loading,
    loadingMore,
    order: leaderboardOrder,
    sort: leaderboardSort,
    total,
    units: leaderboardUnits,
  } = leaderboard;
  const units = leaderboardUnits ?? summaryUnits ?? {};
  const selfPosition = items.find((item) => item.is_self)?.position ?? null;

  useEffect(() => {
    if (reportMode && hasMore && !loadingMore && !failed) {
      loadMore();
      return;
    }
    if (reportMode && (!loading && !loadingMore) && (!hasMore || failed)) {
      onReportReady?.();
    }
  }, [reportMode, hasMore, loading, loadingMore, failed, loadMore, onReportReady]);

  return (
    <LeaderboardTable
      captureRef={captureRef}
      hasMore={hasMore}
      items={items}
      loadingMore={loadingMore}
      onLoadMore={loadMore}
      onSort={toggleSort}
      order={leaderboardOrder}
      selfPosition={selfPosition}
      sort={leaderboardSort}
      total={total}
      units={units}
      hideLoadMore={reportMode}
    />
  );
}

// Comparación del período actual contra el anterior de la misma longitud. Es
// dato PROPIO del scope (no de otros corredores), pero el endpoint todavía está
// restringido a dueños del equipo: ver `MEMBER_PERIOD_COMPARISON_ENABLED` y
// `docs/BACKEND_API_GAPS.md`. Cuando abra, se prende el flag y esta sección
// aparece también para el corredor sin tocar nada más.
function PeriodComparisonSection({ scope, from, to }) {
  const periods = useDashboardPeriodComparison({ ...scope, current: { from, to } });

  return <ComparisonStrip data={periods.data} rangeLabel={rangeCaption(from, to)} />;
}

// Qué está mirando la pantalla, para el `meta` del panel de filtros. Sin filtros
// el texto depende del rol: el backend ya recorta el scope a las series propias
// de un corredor, así que "Todo el equipo" sobre ese scope es exactamente lo que
// no está mostrando.
function describeScope(isTrainer, selectedExercise, kind) {
  const parts = [];
  if (kind) parts.push(formatKind(kind));
  if (selectedExercise) parts.push(selectedExercise.name);
  if (!parts.length) parts.push(isTrainer ? 'Todo el equipo' : 'Tus series');
  return parts.join(' · ');
}

// `from`/`to` ya están en 'DD/MM/YYYY' (lo que emite DashboardDateField) y el backend los
// normaliza a ISO en el borde de la request (services/dashboard.js), así que acá
// se muestran tal cual.
function rangeCaption(from, to) {
  if (!from || !to) return '';
  return `${from} → ${to} contra el período anterior de la misma longitud`;
}
