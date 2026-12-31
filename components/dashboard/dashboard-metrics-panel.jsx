import { Text, View } from 'react-native';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { PaletteSwitch } from './palette-switch.jsx';
import { ProfileRadarCard } from './profile-radar-card.jsx';
import { QualityNote } from './quality-note.jsx';
import { StateError } from './state-error.jsx';

export function DashboardMetricsPanel({
  id,
  summary,
  timeseries,
  kind,
  granularity,
  onGranularityChange,
  seriesSamples,
  seriesPoints,
  radarTitle,
  aside = null,
  quality = null,
  renderRanking = null,
  reportMode = false,
  capturePageRefFor,
  onReportReady,
  // La pestaña activa puede vivir en la pantalla (ver DashboardScreen): así el
  // screen sabe cuándo habilitar la query de gráficos, que es carísima y no hace
  // falta para pintar los KPIs. Sin estas props el panel sigue funcionando solo.
  chartsLoading = false,
  chartsError = null,
  onRetryCharts = null,
}) {
  const paletteProps = {
    granularity,
    id: `${id}-palette`,
    kind,
    onGranularityChange,
    seriesPoints,
    seriesSamples,
    summary,
    timeseries,
  };

  const profile = <ProfileRadarCard id={`${id}-profile`} kind={kind} summary={summary} title={radarTitle} />;

  if (reportMode) {
    return (
      <View className="gap-5" nativeID={`${id}-report`} testID={`${id}-report`}>
        <View
          className="gap-2"
          collapsable={false}
          nativeID={`${id}-kpis-page`}
          ref={capturePageRefFor?.(`${id}-kpis-page`)}
          testID={`${id}-kpis-page`}
        >
          <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${id}-report-kpis-title`} testID={`${id}-report-kpis-title`}>
            KPIs
          </Text>
          <PaletteSwitch {...paletteProps} reportMode section="kpis" />
        </View>

        <View
          collapsable={false}
          nativeID={`${id}-profile-page`}
          ref={capturePageRefFor?.(`${id}-profile-page`)}
          testID={`${id}-profile-page`}
        >
          {profile}
        </View>

        <View
          collapsable={false}
          nativeID={`${id}-charts-page`}
          ref={capturePageRefFor?.(`${id}-charts-page`)}
          testID={`${id}-charts-page`}
        >
          <PaletteSwitch
            {...paletteProps}
            forceExpandCharts
            id={`${id}-report-charts`}
            section="charts"
          />
        </View>

        {renderRanking ? renderRanking({
          captureRef: capturePageRefFor?.(`${id}-ranking-page`),
          onReportReady,
          reportMode: true,
        }) : null}
      </View>
    );
  }

  // Los KPIs no esperan a los gráficos: son dos pedidos distintos y las cifras
  // llegan primero.
  return (
    <View nativeID={id} testID={id}>
      <PaletteSwitch {...paletteProps} section="kpis" />
      <QualityNote counted={summary?.series_count ?? 0} id={`${id}-quality`} quality={quality} />
      {chartsError && !timeseries ? (
        <StateError error={chartsError} id={`${id}-charts-error`} onRetry={onRetryCharts} title="No pudimos cargar los gráficos" />
      ) : chartsLoading || !timeseries ? (
        <ChartsSkeleton id={`${id}-charts-loading`} />
      ) : (
        <PaletteSwitch {...paletteProps} aside={aside} profile={profile} section="charts" />
      )}
    </View>
  );
}

// La pestaña de gráficos es lazy: mientras llega la primera respuesta del
// timeseries se muestra este esqueleto en vez de gráficos vacíos. Reusa el
// shimmer compartido; no bloquea los KPIs, que ya están visibles arriba.
function ChartsSkeleton({ id }) {
  return (
    <View className="gap-3" nativeID={id} testID={id}>
      <SkeletonBlock height={20} nativeID={`${id}-title`} testID={`${id}-title`} width="45%" />
      <SkeletonBlock height={196} nativeID={`${id}-chart`} testID={`${id}-chart`} />
      <SkeletonBlock height={140} nativeID={`${id}-chart-2`} testID={`${id}-chart-2`} />
    </View>
  );
}
