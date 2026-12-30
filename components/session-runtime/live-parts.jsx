import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { formatDisplayDate } from '../../utils/format-date-display.js';
import { formatMeters } from '../../utils/distance.js';

// Lo que comparten la sesión asíncrona y la presencial mientras se corre. Solo
// dibuja: el cronómetro, el GPS y los gestos viven en cada pantalla.
const SET_STYLE = {
  pending: { box: 'border-line-strong-light bg-transparent dark:border-slate-600', text: 'text-on-light dark:text-slate-200', label: 'pendiente' },
  started: { box: 'border-hero-2 bg-hero-2', text: 'text-on-hero', label: 'en curso' },
  skipped: { box: 'border-dashed border-line-strong-light bg-transparent dark:border-slate-600', text: 'text-muted-light dark:text-slate-400', label: 'salteada' },
  finished: { box: 'border-primary bg-primary', text: 'text-on-primary', label: 'completada' },
  interrupted: { box: 'border-amber-400 bg-amber-100 dark:bg-amber-500/15', text: 'text-amber-800 dark:text-amber-400', label: 'interrumpida' },
};

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function SetChip({ set, idPrefix }) {
  const style = SET_STYLE[set.status] ?? SET_STYLE.pending;
  const id = `${idPrefix}-set-${set.id}`;
  return (
    <View accessibilityLabel={`Serie ${set.set_number + 1}, ${style.label}`} className={`h-8 w-8 items-center justify-center rounded-lg border ${style.box}`} nativeID={id} testID={id}>
      <Text className={`text-[13px] font-bold ${style.text}`} nativeID={`${id}-number`} testID={`${id}-number`}>{set.set_number + 1}</Text>
    </View>
  );
}

// La sesión entera: cuánto va y qué sigue. Solo se abre el ejercicio que toca.
export function SetsOverview({ idPrefix, run, sets, activeSetId = null, onOpenSet }) {
  const colors = useThemeColors();
  const groups = new Map();
  for (const set of sets) {
    if (!groups.has(set.exercise_instance_id)) groups.set(set.exercise_instance_id, []);
    groups.get(set.exercise_instance_id).push(set);
  }
  const count = (status) => sets.filter((set) => set.status === status).length;
  const next = sets.find((set) => set.status === 'pending');
  const skipped = count('skipped');
  return (
    <>
      <View className="mb-4 rounded-2xl bg-hero p-5" nativeID={`${idPrefix}-header`} testID={`${idPrefix}-header`}>
        <Text className="text-[22px] font-bold leading-7 text-on-hero" nativeID={`${idPrefix}-title`} testID={`${idPrefix}-title`}>{run.session_name}</Text>
        <Text className="mt-0.5 text-[13px] text-muted-hero" nativeID={`${idPrefix}-date`} testID={`${idPrefix}-date`}>{formatDisplayDate(run.session_date)}</Text>
        <Text className="mt-3 text-sm text-on-hero" nativeID={`${idPrefix}-counts`} testID={`${idPrefix}-counts`}>
          <Text className="text-3xl font-extrabold" nativeID={`${idPrefix}-done`} testID={`${idPrefix}-done`}>{count('finished')}/{sets.length}</Text>{'  '}series completadas{skipped ? `, ${plural(skipped, 'salteada', 'salteadas')}` : ''}
        </Text>
      </View>
      <View className="gap-3" nativeID={`${idPrefix}-exercises`} testID={`${idPrefix}-exercises`}>
        {[...groups].map(([exerciseId, items]) => {
          const active = items.find((set) => set.id === activeSetId);
          const target = active ?? (next && String(exerciseId) === String(next.exercise_instance_id) ? items.find((set) => set.status === 'pending') : null);
          const waiting = !target && items.some((set) => set.status === 'pending');
          const id = `${idPrefix}-exercise-${exerciseId}`;
          return (
            <Pressable
              accessibilityHint={target ? 'Abre la serie' : undefined}
              accessibilityLabel={items[0].exercise_name}
              className={`rounded-2xl border bg-surface-light p-4 active:opacity-80 dark:bg-surface ${active || (target && activeSetId == null) ? 'border-accent-deep dark:border-primary' : 'border-line-light dark:border-slate-800'}`}
              disabled={!target}
              key={exerciseId}
              nativeID={`${id}-card`}
              onPress={() => onOpenSet(target)}
              testID={`${id}-card`}
            >
              <View className="flex-row items-center justify-between gap-3" nativeID={`${id}-header`} testID={`${id}-header`}>
                <Text className="min-w-0 flex-1 text-base font-bold text-on-light dark:text-white" nativeID={`${id}-name`} testID={`${id}-name`}>{items[0].exercise_name}</Text>
                {target ? (
                  <View className="flex-row items-center gap-1" nativeID={`${id}-open`} testID={`${id}-open`}>
                    <Text className="text-[13px] font-bold text-accent-deep dark:text-primary" nativeID={`${id}-open-label`} testID={`${id}-open-label`}>{active ? 'En curso' : 'Sigue'}</Text>
                    <MaterialCommunityIcons color={colors.accent} name="chevron-right" size={20} />
                  </View>
                ) : null}
              </View>
              <View className="mt-3 flex-row flex-wrap items-center gap-2" nativeID={`${id}-chips`} testID={`${id}-chips`}>
                {items.map((set) => <SetChip idPrefix={id} key={set.id} set={set} />)}
              </View>
              {waiting ? <Text className="mt-2 text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-locked-note`} testID={`${id}-locked-note`}>Se habilita cuando termines los anteriores.</Text> : null}
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

// La serie que se está corriendo. El tiempo manda: se tiene que leer en
// movimiento y al sol.
export function SeriesReadout({ idPrefix, exerciseName, number, total, phase, timer, target = null, distance = null, warning = null, hint = null }) {
  return (
    <View className="flex-1 rounded-2xl bg-hero p-5" nativeID={`${idPrefix}-readout`} testID={`${idPrefix}-readout`}>
      <View className="flex-row items-center justify-between gap-3" nativeID={`${idPrefix}-context`} testID={`${idPrefix}-context`}>
        <Text className="text-sm font-semibold text-on-hero" nativeID={`${idPrefix}-series-count`} testID={`${idPrefix}-series-count`}>Serie {number} de {total}</Text>
        <Text accessibilityLiveRegion="polite" className="text-sm font-semibold text-on-hero" nativeID={`${idPrefix}-phase-label`} testID={`${idPrefix}-phase-label`}>{phase}</Text>
      </View>
      <Text className="mt-1 text-[22px] font-bold leading-7 text-on-hero" nativeID={`${idPrefix}-exercise-name`} numberOfLines={2} testID={`${idPrefix}-exercise-name`}>{exerciseName}</Text>
      {target ? <Text className="mt-0.5 text-[17px] font-semibold text-muted-hero" nativeID={`${idPrefix}-target`} testID={`${idPrefix}-target`}>{target}</Text> : null}
      <View className="flex-1 items-center justify-center" nativeID={`${idPrefix}-timer-area`} testID={`${idPrefix}-timer-area`}>
        <Text adjustsFontSizeToFit className="text-[56px] font-extrabold leading-[64px] text-on-hero" nativeID={`${idPrefix}-timer`} numberOfLines={1} style={{ fontVariant: ['tabular-nums'] }} testID={`${idPrefix}-timer`}>{timer}</Text>
        {distance != null ? <Text className="text-[34px] font-bold leading-[42px] text-on-hero" nativeID={`${idPrefix}-gps-label`} style={{ fontVariant: ['tabular-nums'] }} testID={`${idPrefix}-gps-label`}>{formatMeters(distance)}</Text> : null}
        {warning ? <Text className="mt-2 text-center text-sm font-semibold text-amber-400" nativeID={`${idPrefix}-gps-warning`} testID={`${idPrefix}-gps-warning`}>{warning}</Text> : null}
        {hint ? <Text className="mt-1 text-center text-[13px] text-muted-hero" nativeID={`${idPrefix}-timer-hint`} testID={`${idPrefix}-timer-hint`}>{hint}</Text> : null}
      </View>
    </View>
  );
}
