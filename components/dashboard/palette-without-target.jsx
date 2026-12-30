import { useState } from 'react';
import { Text, View } from 'react-native';
import { formatDelta, hasMetric, normalizeBestTimeMs } from '../../utils/dashboard-format.js';
import { describePalette } from '../../utils/dashboard-palette.js';
import { useIsNarrowWeb } from '../../hooks/use-is-narrow-web.js';
import { ChartGrid, ChartGridItem, ChartGridSlot } from './chart-grid.jsx';
import { DotPlot } from './charts/dot-plot.jsx';
import { LineChart } from './charts/line-chart.jsx';
import { GranularitySelect } from './granularity-select.jsx';
import { KpiStrip } from './kpi-strip.jsx';
import { KpiTile } from './kpi-tile.jsx';
import { KpiTooltip } from './kpi-tooltip.jsx';
import { MetricHelpSheet } from './metric-help-sheet.jsx';

// Paleta B: NO hay objetivo cargado. El mejor tiempo es el número grande, y
// alrededor van la dispersión de las marcas y la evolución de la mejor marca.
//
// Acá NO se pintan delta, cumplimiento ni ritmo esperado — la spec lo pide
// explícitamente: mostrarlos sería mostrar un cero como si fuera un resultado.
// El `has_target: false` puede venir de un tipo sin objetivo, de una fila previa
// a la migración de tipos o de un ejercicio que el entrenador dejó incompleto, y
// la decisión se toma por el dato, no por el tipo.
export function PaletteWithoutTarget({
  id,
  summary,
  timeseries,
  seriesPoints = null,
  granularity,
  onGranularityChange,
  section = 'all',
  reportMode = false,
  aside = null,
  profile = null,
  forceExpandCharts = false,
}) {
  const palette = describePalette(summary);
  const isNarrow = useIsNarrowWeb();
  const units = summary?.units ?? {};
  const totals = summary?.totals ?? {};
  const primary = palette.primary;
  const buckets = timeseries?.buckets ?? [];
  // Un bucket sin marca (null) o con 0 fantasma corta la línea en vez de caer
  // al piso del gráfico; `LineChart` trata `null` como hueco.
  const bestBuckets = buckets.map((bucket) => ({ label: bucket.period_start, value: normalizeBestTimeMs(bucket.best_time_ms) }));
  // Mismo criterio que la paleta con objetivo: sube la CELDA abierta (y la fila)
  // porque react-native-web hace stacking context de cada `View` y un z-index
  // alto en el bubble no sale de su celda.
  const [openTooltip, setOpenTooltip] = useState(null);
  // Métrica cuya documentación larga está abierta (ver MetricHelpSheet).
  const [helpMetric, setHelpMetric] = useState(null);

  return (
    <View nativeID={`${id}-root`} style={{ position: 'relative', zIndex: openTooltip ? 10 : 0 }} testID={`${id}-root`}>
      {section !== 'charts' ? (
        <>
      {/* Las SEIS cifras, mismo tamaño, dos filas de tres — igual que la paleta
          con objetivo. En esta paleta no hay velocidad esperada que mostrar, y
          en su lugar aparece la diferencia contra el objetivo: sin objetivo no
          hay contra qué comparar, así que el número que contesta "cuánto me
          falta" es la brecha.

          `relative` + `zIndex`: el tooltip vive acá adentro y la card siguiente
          es su HERMANA, que se pinta después. Sin los dos queda tapado — y en
          web el `z-index` no cuenta si no hay `position`, por eso van juntos. */}
      <KpiStrip
        active={openTooltip}
        emphasisKey="best_time"
        id={`${id}-kpis`}
        items={[
          {
            key: 'best_time',
            label: primary.label,
            value: normalizeBestTimeMs(totals.best_time_ms),
            unit: units.best_time,
          },
          {
            key: 'volume',
            label: 'Volumen',
            value: totals.distance_m,
            unit: units.distance,
          },
          {
            key: 'sessions',
            label: 'Entrenamientos',
            value: totals.sessions,
          },
          {
            key: 'series',
            label: 'Series',
            value: totals.series,
          },
          {
            key: 'total_time',
            label: 'Tiempo total',
            value: totals.time_ms,
            unit: units.time,
          },
          {
            key: 'no_target',
            label: 'Distancia al objetivo',
            // En esta paleta el objetivo no está cargado, así que no hay una
            // "diferencia" calculable: se muestra el guion y el tooltip explica
            // por qué. Un número inventado sería peor que un hueco honesto.
            value: null,
            hint: 'Este ejercicio no tiene objetivo cargado, así que no hay contra qué comparar.',
            // No hay cálculo detrás de este guion: "Series usadas" no explica
            // nada acá.
            showSeries: false,
          },
        ]}
        renderItem={(kpi) => {
          const metricKey = KPI_FORMULA_KEYS[kpi.key] ?? kpi.key;

          return (
          <KpiTooltip
            onDark={kpi.key === 'best_time'}
            definition={DEFINITIONS[metricKey]}
            formula={FORMULAS[metricKey]}
            hint={kpi.hint}
            id={`${id}-kpi-${kpi.key}-tooltip`}
            onHelp={() => setHelpMetric(metricKey)}
            onOpenChange={(open) =>
              setOpenTooltip((current) => (open ? kpi.key : current === kpi.key ? null : current))
            }
            // Sin objetivo cargado no hay tolerancia de cumplimiento que
            // explicar: mostrarla como "—" solo suma ruido.
            seriesCount={summary?.series_count ?? null}
            showSeries={kpi.showSeries}
            showTolerance={false}
            triggerLabel={`Ver explicación de ${kpi.label}`}
          >
            {(hovered) => (
              <KpiTile
                emphasis={kpi.key === 'best_time'}
                hovered={hovered}
                icon={kpi.icon}
                id={`${id}-kpi-${kpi.key}`}
                label={kpi.label}
                labelNumberOfLines={isNarrow ? 2 : 1}
                showInfo
                unit={kpi.unit}
                value={kpi.value}
              />
            )}
          </KpiTooltip>
          );
        }}
        report={reportMode}
      />

      <Text className="text-[11px] text-muted-light dark:text-slate-400" nativeID={`${id}-footnote`} testID={`${id}-footnote`}>
        {hasMetric(totals.delta_pct)
          ? `Delta ${formatDelta(totals.delta_pct, units.delta)}.`
          : 'Sin objetivo cargado: no se calculan delta, cumplimiento ni ritmo esperado.'}
      </Text>

      <MetricHelpSheet
        id={`${id}-metric-help`}
        metricId={helpMetric}
        onClose={() => setHelpMetric(null)}
      />
        </>
      ) : null}

      {section !== 'kpis' ? (
      <ChartGrid
        forceExpanded={forceExpandCharts}
        id={`${id}-chart-grid`}
      >
        <ChartGridItem
          action={onGranularityChange ? (
            <GranularitySelect enabled={Boolean(timeseries)} id={`${id}-granularity`} onChange={onGranularityChange} value={granularity} />
          ) : null}
          description="Mejor marca de cada período (el menor tiempo alcanzado entre las series válidas), agrupada según la granularidad elegida. En esta paleta el ejercicio no tiene objetivo cargado, así que la línea va sola: se lee contra los otros períodos, no contra una referencia."
          id={`${id}-evolution-card`}
          span={aside ? 'wide' : 'full'}
          title="Evolución de la mejor marca"
        >
          <LineChart
            formatX={shortLabel}
            id={`${id}-line`}
            label={`Evolución de la mejor marca en ${bestBuckets.length} ${bestBuckets.length === 1 ? 'período' : 'períodos'}`}
            primary={bestBuckets}
            unit={units.best_time}
          />
        </ChartGridItem>
        {aside ? <ChartGridSlot id={`${id}-aside`} span="narrow">{aside}</ChartGridSlot> : null}

        {seriesPoints && seriesPoints.length > 1 ? (
          <ChartGridItem
            description="Cada punto es una serie del período: horizontal, el tiempo alcanzado (más a la izquierda, mejor); vertical, la velocidad. Muestra la dispersión y las marcas atípicas que un promedio esconde."
            id={`${id}-dot-card`}
            title="Dispersión de marcas"
          >
            <DotPlot
              id={`${id}-dot`}
              label={`Dispersión de ${seriesPoints.length} marcas medidas`}
              pointLabel="Cada punto es una serie registrada."
              xUnit={units.time}
              xCaption="Tiempo (menor es mejor)"
              yUnit={units.speed}
              yCaption="Velocidad"
              points={seriesPoints.map((sample) => ({ x: sample.time_ms, y: sample.speed_kph }))}
            />
          </ChartGridItem>
        ) : null}
        {profile ? <ChartGridSlot id={`${id}-profile`}>{profile}</ChartGridSlot> : null}
      </ChartGrid>
      ) : null}
    </View>
  );
}

// Qué mide y cómo se calcula cada cifra de esta paleta. Sin objetivo cargado
// no hay delta, cumplimiento ni tolerancia: los tooltips explican volumen,
// conteos y mejor marca, y NO muestran una tolerancia que no aplica.
const DEFINITIONS = {
  best_time_ms: 'Tu mejor marca del período, sin compararla contra un objetivo porque este ejercicio no tiene uno cargado.',
  distance_m: 'Cuánto sumaste en distancia en todas las series válidas del período.',
  sessions: 'Cuántas sesiones distintas aportaron datos al período.',
  series: 'Cuántas series se registraron en el período, incluidas las que no se pueden medir.',
  time_ms: 'Cuánto tiempo total sumaste en las series válidas del período.',
};

const FORMULAS = {
  best_time_ms: 'El menor tiempo logrado entre las series válidas del período.',
  distance_m: 'Suma de la distancia de las series válidas del período.',
  sessions: 'Cantidad de sesiones distintas con series en el período.',
  series: 'Cantidad de series registradas en el período, válidas o no.',
  time_ms: 'Suma del tiempo alcanzado de las series válidas del período.',
};

// Mismo puente que en la paleta A: los ids cortos de las tarjetas
// (`best_time`, `volume`, `total_time`) no son los nombres de campo del
// backend que usan DEFINITIONS/FORMULAS. `no_target` no tiene fórmula (la
// tarjeta muestra «—»), pero sí una entrada en el catálogo de ayuda, así que se
// mapea explícito para que no dependa del fallback.
const KPI_FORMULA_KEYS = {
  best_time: 'best_time_ms',
  volume: 'distance_m',
  sessions: 'sessions',
  series: 'series',
  total_time: 'time_ms',
  no_target: 'no_target',
};

// Misma lista que usa la paleta A: el dot plot entra solo cuando hay más de
// una marca, porque con una sola no hay dispersión que dibujar.
function shortLabel(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? ''));
  return match ? `${match[3]}/${match[2]}` : String(value ?? '');
}
