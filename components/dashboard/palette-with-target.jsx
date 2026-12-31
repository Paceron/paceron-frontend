import { View } from 'react-native';
import { ChartGrid, ChartGridItem, ChartGridSlot } from './chart-grid.jsx';
import { BoxPlot } from './charts/box-plot.jsx';
import { ComplianceTrendChart } from './charts/compliance-trend.jsx';
import { LineChart } from './charts/line-chart.jsx';
import { GranularitySelect } from './granularity-select.jsx';
import { PerformanceSummary } from './performance-summary.jsx';

// Paleta A COMPLETO: hay objetivo de ritmo. Ritmo como número principal, delta
// semántico, cumplimiento, consistencia, evolución y reparto de bandas.
//
// `pacePieces` es lo que separa A completo de A reducido: en false desaparecen el
// gauge y la velocidad esperada, que son las dos piezas que dependen de
// `target_speed_kph`. El resto —cumplimiento, delta, evolución, bandas— es el
// MISMO código en los dos casos: por eso el caso reducido envuelve a este
// componente en vez de duplicar el árbol, que es la vía directa a que las dos
// piezas se desincronicen (design.md D3).
export function PaletteWithTarget({
  id,
  summary,
  timeseries,
  kind,
  pacePieces = true,
  seriesSamples = null,
  granularity,
  onGranularityChange,
  section = 'all',
  aside = null,
  profile = null,
  forceExpandCharts = false,
}) {
  const units = summary?.units ?? {};
  const buckets = timeseries?.buckets ?? [];
  const speedBuckets = buckets.map((bucket) => ({ label: bucket.period_start, value: bucket.achieved_speed_kph }));
  const targetBuckets = buckets.map((bucket) => ({ label: bucket.period_start, value: bucket.target_speed_kph }));
  const periodBuckets = buckets.map((bucket) => ({ label: shortLabel(bucket.period_start), counts: bucket.band_counts }));
  // La bajada de la evolución depende de la paleta: en A reducido no hay
  // `target_speed_kph`, así que hablar de la referencia punteada sería describir
  // una línea que no existe.
  const evolutionDescription = pacePieces
    ? 'Ritmo logrado período a período, agrupado según la granularidad elegida (sesión, semana, mes o trimestre). Los períodos sin series válidas cortan la línea en vez de caer a cero, y la referencia punteada es la velocidad esperada del objetivo vigente.'
    : 'Ritmo logrado período a período, agrupado según la granularidad elegida (sesión, semana, mes o trimestre). Este ejercicio no tiene velocidad esperada cargada, así que la línea va sin referencia contra la que compararse.';

  return (
    <View nativeID={`${id}-root`} testID={`${id}-root`}>
      {section !== 'charts' ? <PerformanceSummary id={`${id}-summary`} pacePieces={pacePieces} summary={summary} timeseries={timeseries} /> : null}

      {section !== 'kpis' ? (
      <ChartGrid
        forceExpanded={forceExpandCharts}
        id={`${id}-chart-grid`}
      >
        <ChartGridItem
          action={onGranularityChange ? (
            <GranularitySelect enabled={Boolean(timeseries)} id={`${id}-granularity`} onChange={onGranularityChange} value={granularity} />
          ) : null}
          description={evolutionDescription}
          id={`${id}-evolution-card`}
          span={aside ? 'wide' : 'full'}
          title="Evolución del ritmo"
        >
          <LineChart
            formatX={shortLabel}
            id={`${id}-line`}
            label={`Evolución del ritmo en ${speedBuckets.length} ${speedBuckets.length === 1 ? 'período' : 'períodos'}`}
            primary={speedBuckets}
            secondary={pacePieces ? targetBuckets : []}
            secondaryLabel={pacePieces ? 'La línea punteada es la velocidad esperada del objetivo vigente.' : undefined}
            unit={units.speed}
          />
        </ChartGridItem>
        {aside ? <ChartGridSlot id={`${id}-aside`} span="narrow">{aside}</ChartGridSlot> : null}

        {seriesSamples && seriesSamples.length ? (
          <ChartGridItem
            description="Cómo se reparten las velocidades de las series del período: la caja abarca el 50 % central de las marcas, la línea del medio es la mediana y los bigotes llegan hasta el resto (los valores atípicos quedan marcados fuera). De esta misma dispersión sale la variación de velocidad."
            id={`${id}-box-card`}
            title="Distribución del ritmo por serie"
          >
            <BoxPlot
              id={`${id}-box`}
              label={`Distribución de ${seriesSamples.length} velocidades medidas`}
              unit={units.speed}
              values={seriesSamples}
            />
          </ChartGridItem>
        ) : null}

        <ChartGridItem
          description="El área apilada reparte cada período entre cumplió, cerca, no cumplió y sin dato sobre el total de series con objetivo de ese período y la línea que la recorre es el cumplimiento. El eje vertical está fijo en 0–100 % para que dos períodos planos se comparen de verdad, y 'sin dato' se apila contra el techo porque es lo que no se pudo evaluar."
          id={`${id}-periods-card`}
          title="Cumplimiento por período"
        >
          <ComplianceTrendChart
            buckets={periodBuckets}
            id={`${id}-trend`}
            label={`Cumplimiento por período: series que cumplieron, quedaron cerca, no cumplieron y sin dato, ${buckets.length} ${buckets.length === 1 ? 'período' : 'períodos'}`}
          />
        </ChartGridItem>
        {profile ? <ChartGridSlot id={`${id}-profile`}>{profile}</ChartGridSlot> : null}
      </ChartGrid>
      ) : null}
    </View>
  );
}

// 'YYYY-MM-DD' → 'DD/MM': los buckets llegan en ISO y mostrarlos crudos en el eje
//X suma un año de cuatro dígitos a un gráfico que tiene 180 px de ancho.
function shortLabel(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? ''));
  return match ? `${match[3]}/${match[2]}` : String(value ?? '');
}
