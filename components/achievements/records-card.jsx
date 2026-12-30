import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { formatDelta, formatMetric } from '../../utils/dashboard-format.js';
import { dayMonth, isRecentRecord, recordValue } from '../../utils/runner-progress.js';
import { LineChart } from '../dashboard/charts/line-chart.jsx';
import { SectionCard } from '../forms/section-card.jsx';
import { Button } from '../shared/button.jsx';
import { StatusTag } from '../shared/status-tag.jsx';

const ID = 'records';
const SHOWN = 5;

function RecordRow({ record, selected, selectable, first, onPress }) {
  const colors = useThemeColors();
  const id = `${ID}-row-${record.kind}-${record.name}`.replace(/\s+/g, '-');
  const secondary = record.metric === 'distance' ? formatMetric(record.speedKph, 'km/h') : [formatMetric(record.distanceM, 'm'), formatMetric(record.timeMs, 'ms')].filter((text) => text !== '—').join(' en ');
  return (
    <Pressable accessibilityHint={selectable ? 'Muestra cómo evolucionó' : undefined} accessibilityRole={selectable ? 'button' : undefined} accessibilityState={{ selected }} className={`min-h-[60px] flex-row items-center gap-3 rounded-xl px-3 py-2.5 ${selected ? 'bg-tonal dark:bg-tonal-dark' : 'hover:bg-surface-light-2 active:bg-surface-light-3 dark:hover:bg-surface-2 dark:active:bg-surface-3'} ${first ? '' : 'mt-0.5'}`} disabled={!selectable} nativeID={id} onPress={onPress} testID={id}>
      <MaterialCommunityIcons color={colors.accent} name={record.metric === 'distance' ? 'map-marker-distance' : 'speedometer'} size={20} />
      <View className="min-w-0 flex-1" nativeID={`${id}-text`} testID={`${id}-text`}>
        <View className="flex-row items-center gap-2" nativeID={`${id}-name-row`} testID={`${id}-name-row`}>
          <Text className="shrink text-[15px] font-bold text-on-light dark:text-white" nativeID={`${id}-name`} numberOfLines={1} testID={`${id}-name`}>{record.name}</Text>
          {isRecentRecord(record) ? <StatusTag idPrefix={`${id}-new`} label="Nueva" tone="accent" /> : null}
        </View>
        <Text className="mt-0.5 text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-detail`} numberOfLines={1} testID={`${id}-detail`}>{[dayMonth(record.date), secondary].filter(Boolean).join(', ')}</Text>
      </View>
      <View className="items-end" nativeID={`${id}-value-slot`} testID={`${id}-value-slot`}>
        <Text className="text-[17px] font-extrabold text-on-light dark:text-white" nativeID={`${id}-value`} style={{ fontVariant: ['tabular-nums'] }} testID={`${id}-value`}>{recordValue(record)}</Text>
        {record.improvePct !== null ? <Text className="text-[13px] font-semibold text-accent-deep dark:text-primary" nativeID={`${id}-improve`} testID={`${id}-improve`}>{formatDelta(record.improvePct, '%')}</Text> : null}
      </View>
    </Pressable>
  );
}

// Las mejores marcas y, al tocar una, su historia sesión por sesión. El porcentaje es
// contra la marca que superó.
export function RecordsCard({ records, exercises }) {
  const [all, setAll] = useState(false);
  const curveOf = (record) => exercises.find((exercise) => exercise.name === record.name && exercise.kind === record.kind);
  const [picked, setPicked] = useState(null);
  const active = picked ?? records.find(curveOf) ?? null;
  const curve = active ? curveOf(active) : null;
  const shown = all ? records : records.slice(0, SHOWN);
  return (
    <SectionCard scope={ID} title="Tus marcas">
      {curve ? (
        <View className="mb-3" nativeID={`${ID}-curve`} testID={`${ID}-curve`}>
          <LineChart formatX={dayMonth} height={170} id={`${ID}-chart`} label={`Evolución de ${active.name} en ${curve.points.length} sesiones`} primary={curve.points.map((point) => ({ label: point.date, value: point.value }))} unit={curve.metric === 'distance' ? 'm' : 'km/h'} />
        </View>
      ) : null}
      {shown.map((record, index) => <RecordRow first={index === 0} key={`${record.kind}-${record.name}`} onPress={() => setPicked(record)} record={record} selectable={Boolean(curveOf(record))} selected={record === active} />)}
      {records.length > SHOWN ? <Button className="mt-2 self-start" idPrefix={`${ID}-more`} label={all ? 'Ver menos' : `Ver las ${records.length}`} onPress={() => setAll((value) => !value)} size="sm" /> : null}
    </SectionCard>
  );
}
