import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Button } from '../shared/button.jsx';
import { HoldToCancelButton } from './hold-to-cancel-button.jsx';
import { useThemeColors } from '../../theme/colors.js';
import { formatDisplayDate } from '../../utils/format-date-display.js';
import { formatMeters } from '../../utils/distance.js';
import { formatLiveClock, livePace } from '../../utils/time.js';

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
      <View className="mb-3 flex-row items-center gap-4 rounded-2xl bg-hero px-5 py-4" nativeID={`${idPrefix}-header`} testID={`${idPrefix}-header`}>
        <View className="min-w-0 flex-1" nativeID={`${idPrefix}-heading`} testID={`${idPrefix}-heading`}>
          <Text className="text-[20px] font-bold leading-6 text-on-hero" nativeID={`${idPrefix}-title`} numberOfLines={2} testID={`${idPrefix}-title`}>{run.session_name}</Text>
          <Text className="mt-0.5 text-[13px] text-muted-hero" nativeID={`${idPrefix}-date`} testID={`${idPrefix}-date`}>{formatDisplayDate(run.session_date)}{skipped ? `, ${plural(skipped, 'salteada', 'salteadas')}` : ''}</Text>
        </View>
        <View accessibilityLabel={`${count('finished')} de ${sets.length} series completadas`} className="items-end" nativeID={`${idPrefix}-counts`} testID={`${idPrefix}-counts`}>
          <Text className="text-3xl font-extrabold leading-9 text-on-hero" nativeID={`${idPrefix}-done`} style={{ fontVariant: ['tabular-nums'] }} testID={`${idPrefix}-done`}>{count('finished')}/{sets.length}</Text>
          <Text className="text-[13px] font-semibold text-muted-hero" nativeID={`${idPrefix}-done-label`} testID={`${idPrefix}-done-label`}>series</Text>
        </View>
      </View>
      <View className="gap-3" nativeID={`${idPrefix}-exercises`} testID={`${idPrefix}-exercises`}>
        {[...groups].map(([exerciseId, items]) => {
          const active = items.find((set) => set.id === activeSetId);
          const target = active ?? (activeSetId == null && next && String(exerciseId) === String(next.exercise_instance_id) ? items.find((set) => set.status === 'pending') : null);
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
                    <Text className="text-[13px] font-bold text-accent-deep dark:text-primary" nativeID={`${id}-open-label`} testID={`${id}-open-label`}>{active ? 'En pausa' : 'Sigue'}</Text>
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

// Ancho en em del reloj con números de ancho fijo: cada dígito 0,64 y cada dos
// puntos 0,32. De ahí sale el tamaño, no de `adjustsFontSizeToFit`: ese achica
// también por alto, y con el mapa ocupando media pantalla lo dejaba ilegible.
const clockEm = (text) => [...text].reduce((sum, char) => sum + (char === ':' ? 0.32 : 0.64), 0);
export const clockFontSize = (text, width, max) => Math.min(max, Math.floor(width / clockEm(text)));

function Figure({ id, label, value }) {
  return (
    <View className="min-w-0 flex-1" nativeID={id} testID={id}>
      <Text className="text-[13px] font-semibold text-muted-hero" nativeID={`${id}-label`} testID={`${id}-label`}>{label}</Text>
      <Text className="text-[26px] font-bold leading-8 text-on-hero" maxFontSizeMultiplier={1.2} nativeID={`${id}-value`} numberOfLines={1} style={{ fontVariant: ['tabular-nums'] }} testID={`${id}-value`}>{value}</Text>
    </View>
  );
}

// El reloj y lo recorrido. El tiempo manda: se tiene que leer en movimiento y al
// sol. `compact` es para el mapa grande, en un solo renglón.
export function LiveFigures({ idPrefix, ms, distance = null, showDistance = distance != null, compact = false }) {
  const { width: windowWidth } = useWindowDimensions();
  const clock = formatLiveClock(ms);
  const pace = livePace(ms, distance);
  const size = compact ? 40 : clockFontSize(clock, Math.min(windowWidth, 560) - 72, 104);
  const timer = (
    <Text
      accessibilityLabel={`Tiempo ${clock}`}
      className="font-extrabold text-on-hero"
      maxFontSizeMultiplier={1}
      nativeID={`${idPrefix}-timer`}
      numberOfLines={1}
      style={{ fontSize: size, fontVariant: ['tabular-nums'], lineHeight: Math.round(size * 1.12) }}
      testID={`${idPrefix}-timer`}
    >
      {clock}
    </Text>
  );
  if (compact) {
    return (
      <View className="flex-row items-end justify-between gap-4" nativeID={`${idPrefix}-figures`} testID={`${idPrefix}-figures`}>
        {timer}
        {showDistance ? (
          <View className="items-end pb-1" nativeID={`${idPrefix}-compact-distance`} testID={`${idPrefix}-compact-distance`}>
            <Text className="text-xl font-bold text-on-hero" nativeID={`${idPrefix}-gps-label`} style={{ fontVariant: ['tabular-nums'] }} testID={`${idPrefix}-gps-label`}>{formatMeters(distance ?? 0)}</Text>
            <Text className="text-[13px] font-semibold text-muted-hero" nativeID={`${idPrefix}-compact-pace`} testID={`${idPrefix}-compact-pace`}>{pace ? `${pace} /km` : 'Sin ritmo todavía'}</Text>
          </View>
        ) : null}
      </View>
    );
  }
  return (
    <View nativeID={`${idPrefix}-figures`} testID={`${idPrefix}-figures`}>
      <View className="items-center" nativeID={`${idPrefix}-timer-area`} testID={`${idPrefix}-timer-area`}>{timer}</View>
      {showDistance ? (
        <View className="mt-1 flex-row gap-4 border-t border-line-hero pt-3" nativeID={`${idPrefix}-stats`} testID={`${idPrefix}-stats`}>
          <Figure id={`${idPrefix}-distance`} label="Distancia" value={formatMeters(distance ?? 0)} />
          <Figure id={`${idPrefix}-pace`} label="Ritmo medio" value={pace ? `${pace} /km` : '—'} />
        </View>
      ) : null}
    </View>
  );
}

// La serie que se está corriendo. Volver va en el mismo renglón que el número de
// serie para no gastar una fila entera.
export function SeriesReadout({ idPrefix, exerciseName, number, total, phase, ms, onBack = null, target = null, distance = null, showDistance, warning = null, hint = null, compact = false }) {
  if (compact) {
    return (
      <View className="rounded-2xl bg-hero px-5 py-3" nativeID={`${idPrefix}-readout`} testID={`${idPrefix}-readout`}>
        <LiveFigures compact distance={distance} idPrefix={idPrefix} ms={ms} showDistance={showDistance} />
      </View>
    );
  }
  return (
    <View className="rounded-2xl bg-hero px-5 pb-4 pt-3" nativeID={`${idPrefix}-readout`} testID={`${idPrefix}-readout`}>
      <View className="min-h-[36px] flex-row items-center justify-between gap-3" nativeID={`${idPrefix}-context`} testID={`${idPrefix}-context`}>
        {onBack ? (
          <Pressable accessibilityLabel="Volver a los ejercicios" accessibilityRole="button" className="-ml-2 min-h-[36px] flex-row items-center gap-1 rounded-lg pr-3 active:bg-hero-2" hitSlop={8} nativeID={`${idPrefix}-back`} onPress={onBack} testID={`${idPrefix}-back`}>
            <MaterialCommunityIcons color="#f3faf5" name="chevron-left" size={24} />
            <Text className="text-sm font-semibold text-on-hero" nativeID={`${idPrefix}-series-count`} testID={`${idPrefix}-series-count`}>Serie {number} de {total}</Text>
          </Pressable>
        ) : <Text className="text-sm font-semibold text-on-hero" nativeID={`${idPrefix}-series-count`} testID={`${idPrefix}-series-count`}>Serie {number} de {total}</Text>}
        <Text accessibilityLiveRegion="polite" className="text-sm font-semibold text-muted-hero" nativeID={`${idPrefix}-phase-label`} testID={`${idPrefix}-phase-label`}>{phase}</Text>
      </View>
      <Text className="text-[20px] font-bold leading-6 text-on-hero" nativeID={`${idPrefix}-exercise-name`} numberOfLines={2} testID={`${idPrefix}-exercise-name`}>
        {exerciseName}{target ? <Text className="font-semibold text-muted-hero" nativeID={`${idPrefix}-target`} testID={`${idPrefix}-target`}>{`  ${target}`}</Text> : null}
      </Text>
      <LiveFigures distance={distance} idPrefix={idPrefix} ms={ms} showDistance={showDistance} />
      {warning ? <Text className="mt-2 text-sm font-semibold text-amber-400" nativeID={`${idPrefix}-gps-warning`} testID={`${idPrefix}-gps-warning`}>{warning}</Text> : null}
      {hint ? <Text className="mt-2 text-[13px] text-muted-hero" nativeID={`${idPrefix}-timer-hint`} testID={`${idPrefix}-timer-hint`}>{hint}</Text> : null}
    </View>
  );
}

// Pie de la lista de ejercicios: cancelar y seguir en un solo renglón.
export function OverviewFooter({ idPrefix, sets, activeSetId = null, onOpenSet, onCancel }) {
  const target = sets.find((set) => set.id === activeSetId) ?? sets.find((set) => set.status === 'pending');
  const label = target?.id === activeSetId && activeSetId != null ? 'Retomar serie' : sets.some((set) => set.status !== 'pending') ? 'Seguir' : 'Empezar';
  return (
    <View className="flex-row gap-3 border-t border-line-light px-4 py-3 dark:border-slate-800" nativeID={`${idPrefix}-footer`} testID={`${idPrefix}-footer`}>
      <HoldToCancelButton className="flex-1" idPrefix={idPrefix} label="Cancelar sesión" onTrigger={onCancel} />
      {target ? <Button className="flex-1" icon="play" idPrefix={`${idPrefix}-continue-button`} label={label} level="primary" onPress={() => onOpenSet(target)} size="lg" /> : null}
    </View>
  );
}
