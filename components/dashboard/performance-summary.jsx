import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { useThemeColors } from '../../theme/colors.js';
import { BAND_LABELS, DASHBOARD_BANDS } from '../../utils/dashboard-chart.js';
import { consistencyPercent, formatBestTimeMetSource, formatDelta, formatMetric, hasMetric, normalizeBestTimeMs } from '../../utils/dashboard-format.js';
import { MetricHelpSheet } from './metric-help-sheet.jsx';

const TABULAR = { fontVariant: ['tabular-nums'] };
// Sobre el verde de la dirección, igual en los dos temas. Se distinguen por luminosidad.
const BAND_ON_HERO = { met: '#8cc63e', near: '#fcd34d', missed: '#f3faf5' };
const number = (value) => Number(value ?? 0).toLocaleString('es-AR');

function Tile({ id, label, value, detail, tone, wide, onHelp, first, lower }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityHint="Abre la explicación de este número"
      accessibilityLabel={`${label}: ${value}. ${detail ?? ''}`}
      accessibilityRole="button"
      className={`w-1/2 border-line-light px-4 py-3.5 hover:bg-surface-light-2 active:bg-surface-light-3 dark:border-slate-800 dark:hover:bg-surface-2 dark:active:bg-surface-3 ${first ? '' : 'border-l'} ${lower ? 'border-t' : ''}`}
      nativeID={id}
      onPress={onHelp}
      testID={id}
    >
      <View className="flex-row items-center justify-between gap-2" nativeID={`${id}-head`} testID={`${id}-head`}>
        <Text className="min-w-0 flex-1 text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-label`} testID={`${id}-label`}>{label}</Text>
        <MaterialCommunityIcons color={colors.onSurfaceVariant} name="information-outline" size={14} />
      </View>
      <Text className={`mt-1 font-bold text-on-light dark:text-white ${wide ? 'text-2xl' : 'text-xl'}`} nativeID={`${id}-value`} numberOfLines={1} style={TABULAR} testID={`${id}-value`}>{value}</Text>
      {detail ? <Text className={`mt-0.5 text-[13px] leading-[18px] ${tone === 'warn' ? 'font-semibold text-amber-800 dark:text-amber-400' : tone === 'ok' ? 'font-semibold text-accent-deep dark:text-primary' : 'text-muted-light dark:text-slate-400'}`} nativeID={`${id}-detail`} numberOfLines={2} testID={`${id}-detail`}>{detail}</Text> : null}
    </Pressable>
  );
}

// Lo primero que se mira: cuántas series cumplieron y cómo se reparte el resto
// (las que no se pudieron evaluar no entran: están en la nota de abajo).
// Al lado, lo que lo explica: a qué ritmo, qué tan parejo, la mejor marca y
// cuánto se corrió. El ritmo esperado y la diferencia van dentro del ritmo: los
// tres números sueltos había que juntarlos mentalmente.
export function PerformanceSummary({ summary, timeseries, pacePieces = true, id = 'performance-summary' }) {
  const wide = useContentIsWide();
  const [helpMetric, setHelpMetric] = useState(null);
  const units = summary?.units ?? {};
  const totals = summary?.totals ?? {};
  const buckets = timeseries?.buckets ?? [];
  const counts = DASHBOARD_BANDS.filter((band) => band !== 'unknown').map((band) => ({ band, count: buckets.reduce((sum, bucket) => sum + (Number(bucket?.band_counts?.[band]) || 0), 0) }));
  const judged = counts.reduce((sum, item) => sum + item.count, 0);
  const bestTime = normalizeBestTimeMs(totals.best_time_met_ms);
  const delta = totals.delta_pct;
  const pace = pacePieces && hasMetric(totals.target_speed_kph)
    ? { detail: `${formatDelta(delta, units.delta)} contra ${formatMetric(totals.target_speed_kph, units.speed)} esperados`, tone: !hasMetric(delta) ? null : delta < -3 ? 'warn' : delta >= 0 ? 'ok' : null }
    : { detail: 'Sin velocidad esperada cargada' };
  const tolerance = Math.round((summary?.tolerance_applied ?? 0) * 100);

  return (
    <View className={`mb-3 overflow-hidden rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface ${wide ? 'flex-row' : ''}`} nativeID={id} testID={id}>
      <Pressable
        accessibilityHint="Abre la explicación de este número"
        accessibilityLabel={`Cumplieron el objetivo: ${formatMetric(totals.compliance_rate, units.compliance)}`}
        accessibilityRole="button"
        className="justify-between gap-4 bg-hero p-5 active:opacity-90"
        nativeID={`${id}-hero`}
        onPress={() => setHelpMetric('compliance_rate')}
        style={wide ? { flex: 5 } : undefined}
        testID={`${id}-hero`}
      >
        <View nativeID={`${id}-hero-figure`} testID={`${id}-hero-figure`}>
          <Text className="text-sm text-on-hero" nativeID={`${id}-hero-label`} testID={`${id}-hero-label`}>Cumplieron el objetivo</Text>
          <View className="mt-0.5 flex-row flex-wrap items-baseline gap-x-3" nativeID={`${id}-hero-row`} testID={`${id}-hero-row`}>
            <Text className="text-[46px] font-extrabold leading-[54px] text-on-hero" nativeID={`${id}-hero-value`} style={[TABULAR, { letterSpacing: -1 }]} testID={`${id}-hero-value`}>{formatMetric(totals.compliance_rate, units.compliance)}</Text>
            <Text className="text-[13px] text-muted-hero" nativeID={`${id}-hero-detail`} testID={`${id}-hero-detail`}>{judged ? `de ${number(judged)} series${tolerance ? `, con ${tolerance} % de margen` : ''}` : ' '}</Text>
          </View>
        </View>
        <View nativeID={`${id}-split`} testID={`${id}-split`}>
          <View className="h-3 flex-row gap-0.5 overflow-hidden rounded-full bg-hero-2" nativeID={`${id}-split-bar`} testID={`${id}-split-bar`}>
            {counts.filter((item) => item.count > 0).map((item) => <View key={item.band} nativeID={`${id}-split-${item.band}`} style={{ backgroundColor: BAND_ON_HERO[item.band], flex: item.count }} testID={`${id}-split-${item.band}`} />)}
          </View>
          <View className="mt-2.5 flex-row flex-wrap gap-x-4 gap-y-1" nativeID={`${id}-split-legend`} testID={`${id}-split-legend`}>
            {counts.filter((item) => item.count > 0).map((item) => (
              <View className="flex-row items-center gap-1.5" key={item.band} nativeID={`${id}-legend-${item.band}`} testID={`${id}-legend-${item.band}`}>
                <View className="h-2.5 w-2.5 rounded-sm" nativeID={`${id}-legend-${item.band}-dot`} style={{ backgroundColor: BAND_ON_HERO[item.band] }} testID={`${id}-legend-${item.band}-dot`} />
                <Text className="text-[13px] text-on-hero" nativeID={`${id}-legend-${item.band}-text`} style={TABULAR} testID={`${id}-legend-${item.band}-text`}>{BAND_LABELS[item.band]} {number(item.count)}</Text>
              </View>
            ))}
          </View>
        </View>
      </Pressable>

      <View className="flex-row flex-wrap" nativeID={`${id}-tiles`} style={wide ? { flex: 6 } : undefined} testID={`${id}-tiles`}>
        <Tile detail={pace.detail} first={!wide} id={`${id}-pace`} label="Ritmo promedio" onHelp={() => setHelpMetric('achieved_speed_kph')} tone={pace.tone} value={formatMetric(totals.achieved_speed_kph, units.speed)} wide={wide} />
        <Tile detail={`${number(totals.sessions)} ${totals.sessions === 1 ? 'sesión' : 'sesiones'}, ${number(summary?.series_count)} series`} id={`${id}-volume`} label="Distancia corrida" onHelp={() => setHelpMetric('distance_m')} value={formatMetric(totals.distance_m, units.distance)} wide={wide} />
        <Tile detail={formatBestTimeMetSource(bestTime === null ? null : totals.best_time_met_source) ?? 'Ninguna serie cumplió todavía'} first={!wide} id={`${id}-best`} label="Mejor tiempo cumpliendo" lower onHelp={() => setHelpMetric('best_time_met_ms')} value={formatMetric(bestTime, units.best_time)} wide={wide} />
        <Tile detail="Cuanto más bajo, más parejo" id={`${id}-consistency`} label="Variación entre series" lower onHelp={() => setHelpMetric('cv')} value={formatMetric(consistencyPercent(summary?.consistency?.cv), '%')} wide={wide} />
      </View>
      <MetricHelpSheet id={`${id}-help`} metricId={helpMetric} onClose={() => setHelpMetric(null)} />
    </View>
  );
}
