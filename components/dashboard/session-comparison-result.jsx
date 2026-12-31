import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { formatDelta, formatMetric } from '../../utils/dashboard-format.js';
import { comparisonHeadline, differenceBetween, leanScale } from '../../utils/dashboard-session-options.js';
import { SessionComparisonChart, useSessionSideColors } from './session-comparison-chart.jsx';

const TABULAR = { fontVariant: ['tabular-nums'] };

// Qué es "la mejor serie" depende del ejercicio: ritmo, tiempo o distancia.
function extreme(kind, point, units) {
  if (!point) return { text: '—', value: null };
  if (kind === 'velocidad_tiempo') return { text: formatMetric(point.distance_meters, units?.distance), value: point.distance_meters };
  if (kind === 'ritmo_continuo') return { text: formatMetric(point.active_duration_ms ?? point.duration_ms, units?.duration), value: point.speed_kph };
  return { text: formatMetric(point.speed_kph, units?.speed), value: point.speed_kph };
}

// Hacia qué lado y cuánto se corre la medida. Dos barras llenas casi iguales no
// decían nada: lo que se compara es la diferencia.
function LeanBar({ id, lean }) {
  const colors = useSessionSideColors();
  const reducedMotion = useReducedMotion();
  const size = Math.abs(lean);
  const p = useSharedValue(reducedMotion ? size : 0);
  useEffect(() => {
    p.value = reducedMotion ? size : withTiming(size, { duration: 520, easing: Easing.out(Easing.cubic) });
  }, [p, reducedMotion, size]);
  const toB = lean > 0;
  const fill = useAnimatedStyle(() => ({ width: `${p.value * 50}%` }));
  return (
    <View className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-light-3 dark:bg-slate-700" nativeID={id} testID={id}>
      {size > 0 ? <Animated.View nativeID={`${id}-fill`} style={[{ backgroundColor: toB ? colors.b : colors.a, bottom: 0, position: 'absolute', top: 0, ...(toB ? { left: '50%' } : { right: '50%' }) }, fill]} testID={`${id}-fill`} /> : null}
      <View className="absolute bottom-0 top-0 w-0.5 bg-on-light dark:bg-white" nativeID={`${id}-middle`} style={{ left: '50%', marginLeft: -1 }} testID={`${id}-middle`} />
    </View>
  );
}

function MetricRow({ id, label, a, b, difference, lean, first }) {
  const cell = (side, data, wins) => (
    <Text className={`w-[88px] text-[15px] text-on-light dark:text-white ${side === 'a' ? '' : 'text-right'} ${wins ? 'font-bold' : ''}`} nativeID={`${id}-${side}`} numberOfLines={1} style={TABULAR} testID={`${id}-${side}`}>{data.text}</Text>
  );
  return (
    <View className={`py-3 ${first ? '' : 'border-t border-line-light dark:border-slate-800'}`} nativeID={id} testID={id}>
      <View className="mb-1.5 flex-row items-baseline justify-center gap-2" nativeID={`${id}-head`} testID={`${id}-head`}>
        <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-label`} testID={`${id}-label`}>{label}</Text>
        <Text className="text-[13px] font-semibold text-on-light dark:text-slate-200" nativeID={`${id}-difference`} style={TABULAR} testID={`${id}-difference`}>{difference}</Text>
      </View>
      <View className="flex-row items-center gap-3" nativeID={`${id}-bars`} testID={`${id}-bars`}>
        {cell('a', a, lean < 0)}
        <LeanBar id={`${id}-lean`} lean={lean} />
        {cell('b', b, lean > 0)}
      </View>
    </View>
  );
}

// La respuesta primero, en una frase; después cada medida enfrentada y, al
// final, serie por serie.
export function SessionComparisonResult({ id, data }) {
  const { a, b, units } = data;
  const headline = comparisonHeadline(data);
  const metric = (value, unit) => ({ text: formatMetric(value, unit), value });
  const rows = [
    { key: 'speed', label: 'Velocidad media', a: metric(a.mean_speed_kph, units?.speed), b: metric(b.mean_speed_kph, units?.speed) },
    { key: 'best', label: 'Mejor serie', a: extreme(a.kind, a.best, units), b: extreme(b.kind, b.best, units) },
    { key: 'worst', label: 'Serie más floja', a: extreme(a.kind, a.worst, units), b: extreme(b.kind, b.worst, units) },
    { key: 'distance', label: 'Distancia', a: metric(a.total_distance_m, units?.distance), b: metric(b.total_distance_m, units?.distance) },
    { key: 'series', label: 'Series que cuentan', a: { text: `${a.valid_series ?? 0} de ${a.series_count ?? 0}`, value: a.valid_series }, b: { text: `${b.valid_series ?? 0} de ${b.series_count ?? 0}`, value: b.valid_series } },
    a.mean_rpe != null || b.mean_rpe != null
      ? { key: 'rpe', label: 'Esfuerzo percibido', a: { text: a.mean_rpe == null ? '—' : `${formatMetric(a.mean_rpe, '')} de 10`, value: a.mean_rpe }, b: { text: b.mean_rpe == null ? '—' : `${formatMetric(b.mean_rpe, '')} de 10`, value: b.mean_rpe } }
      : null,
  ].filter(Boolean).map((row) => ({ ...row, pct: differenceBetween(row.a.value, row.b.value) }));
  const scale = leanScale(rows.map((row) => row.pct));

  return (
    <View className="gap-5" nativeID={id} testID={id}>
      <View className="overflow-hidden rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface" nativeID={`${id}-card`} testID={`${id}-card`}>
        <View className="bg-hero p-5" nativeID={`${id}-hero`} testID={`${id}-hero`}>
          <Text accessibilityRole="header" className="text-xl font-bold leading-7 text-on-hero" nativeID={`${id}-headline`} testID={`${id}-headline`}>{headline.title}</Text>
          {headline.detail ? <Text className="mt-1 text-sm text-muted-hero" nativeID={`${id}-headline-detail`} testID={`${id}-headline-detail`}>{headline.detail}</Text> : null}
        </View>
        <View className="px-5 py-1.5" nativeID={`${id}-rows`} testID={`${id}-rows`}>
          {rows.map((row, index) => <MetricRow a={row.a} b={row.b} difference={row.pct === null ? '' : Math.abs(row.pct) < 0.05 ? 'igual' : formatDelta(row.pct, '%')} first={index === 0} id={`${id}-${row.key}`} key={row.key} label={row.label} lean={row.pct === null ? 0 : row.pct / scale} />)}
        </View>
      </View>
      <SessionComparisonChart a={a} b={b} id={`${id}-chart`} units={units} />
    </View>
  );
}
