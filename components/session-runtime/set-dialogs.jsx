import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeColors } from '../../theme/colors.js';
import { notifySuccess, tickStart } from '../../utils/haptics.js';
import { formatMeters } from '../../utils/distance.js';
import { nextLabel, sessionTotals, setDone, skipChoices } from '../../utils/set-flow.js';
import { formatLapTime, formatLiveClock, livePace } from '../../utils/time.js';
import { Button } from '../shared/button.jsx';
import { TrackFinish } from '../shared/track-laps.jsx';
import { clockFontSize } from './live-parts.jsx';

const HERO = { backgroundColor: '#12402b', flex: 1 };

function SkipOption({ id, icon, title, detail, disabled, onPress }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityLabel={`${title}. ${detail}`}
      accessibilityRole="button"
      className={`flex-row items-center gap-3 rounded-xl border border-line-strong-light p-3.5 active:bg-surface-light-3 dark:border-slate-600 dark:active:bg-surface-3 ${disabled ? 'opacity-50' : ''}`}
      disabled={disabled}
      nativeID={id}
      onPress={onPress}
      testID={id}
    >
      <MaterialCommunityIcons color={colors.accent} name={icon} size={24} />
      <View className="min-w-0 flex-1" nativeID={`${id}-text`} testID={`${id}-text`}>
        <Text className="text-[15px] font-bold text-on-light dark:text-white" nativeID={`${id}-title`} testID={`${id}-title`}>{title}</Text>
        <Text className="mt-0.5 text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-detail`} testID={`${id}-detail`}>{detail}</Text>
      </View>
    </Pressable>
  );
}

// Saltear la serie, o el ejercicio entero si queda más de una. Cada opción dice
// con qué se sigue: es lo que se quiere saber antes de tocar.
export function SkipSetModal({ visible, idPrefix, sets, session, set, busy = false, onCancel, onSkipSeries, onSkipExercise }) {
  const { left, afterSet, afterExercise, canSkipExercise } = skipChoices({ sets, session, set });
  return (
    <Modal animationType="fade" nativeID={idPrefix} onRequestClose={onCancel} statusBarTranslucent testID={idPrefix} transparent visible={visible}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-4" nativeID={`${idPrefix}-backdrop`} onPress={onCancel} testID={`${idPrefix}-backdrop`}>
        <Pressable className="w-full max-w-md rounded-2xl border border-line-light bg-surface-light p-5 shadow-xl dark:border-slate-700 dark:bg-surface" nativeID={`${idPrefix}-card`} onPress={() => {}} testID={`${idPrefix}-card`}>
          <Text accessibilityRole="header" className="text-lg font-bold text-on-light dark:text-white" nativeID={`${idPrefix}-title`} testID={`${idPrefix}-title`}>¿Qué salteás?</Text>
          <Text className="mt-1 text-sm text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-subtitle`} testID={`${idPrefix}-subtitle`}>Queda registrado como salteado.</Text>
          <View className="mt-4 gap-2.5" nativeID={`${idPrefix}-options`} testID={`${idPrefix}-options`}>
            <SkipOption detail={nextLabel(afterSet)} disabled={busy} icon="debug-step-over" id={`${idPrefix}-series-button`} onPress={onSkipSeries} title="Esta serie" />
            {canSkipExercise ? <SkipOption detail={`Las ${left} series que quedan de ${set.exercise_name}. ${nextLabel(afterExercise)}`} disabled={busy} icon="skip-next" id={`${idPrefix}-exercise-button`} onPress={onSkipExercise} title="El ejercicio entero" /> : null}
          </View>
          <Button className="mt-4" idPrefix={`${idPrefix}-cancel-button`} label="Volver" onPress={onCancel} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function PopIn({ id, delay = 0, children }) {
  const reducedMotion = useReducedMotion();
  const shown = useSharedValue(reducedMotion ? 1 : 0);
  useEffect(() => {
    if (!reducedMotion) shown.value = withDelay(delay, withTiming(1, { duration: 320, easing: Easing.out(Easing.back(1.6)) }));
  }, [delay, reducedMotion, shown]);
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, shown.value), transform: [{ scale: 0.6 + shown.value * 0.4 }] }));
  return <Animated.View nativeID={id} style={style} testID={id}>{children}</Animated.View>;
}

// La sesión entera, una marca por serie. La recién terminada se llena a la vista.
function SetTrack({ id, sets, justDoneId }) {
  const reducedMotion = useReducedMotion();
  const fill = useSharedValue(reducedMotion ? 1 : 0);
  useEffect(() => {
    if (!reducedMotion) fill.value = withDelay(260, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }));
  }, [fill, reducedMotion]);
  const style = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));
  return (
    <View accessibilityElementsHidden className="flex-row gap-1" importantForAccessibility="no-hide-descendants" nativeID={id} testID={id}>
      {sets.map((set) => {
        const mark = `${id}-${set.id}`;
        const done = set.status === 'finished' || set.id === justDoneId;
        return (
          <View className={`h-2 flex-1 overflow-hidden rounded-full ${set.status === 'skipped' ? 'border border-dashed border-muted-hero' : 'bg-hero-3'}`} key={set.id} nativeID={mark} testID={mark}>
            {done ? <Animated.View nativeID={`${mark}-fill`} style={[{ backgroundColor: '#8cc63e', borderRadius: 4, height: '100%', width: '100%' }, set.id === justDoneId ? style : null]} testID={`${mark}-fill`} /> : null}
          </View>
        );
      })}
    </View>
  );
}

const Figure = ({ id, label, value }) => (
  <View className="min-w-0 flex-1" nativeID={id} testID={id}>
    <Text className="text-[13px] font-semibold text-muted-hero" nativeID={`${id}-label`} testID={`${id}-label`}>{label}</Text>
    <Text className="text-[26px] font-bold leading-8 text-on-hero" maxFontSizeMultiplier={1.2} nativeID={`${id}-value`} numberOfLines={1} style={{ fontVariant: ['tabular-nums'] }} testID={`${id}-value`}>{value}</Text>
  </View>
);

// Pausa entre series. Con descanso planificado cuenta para atrás y avisa con una
// vibración al terminar; si no, cuenta cuánto se lleva parado.
function RestClock({ id, restMs }) {
  const startedAt = useRef(Date.now());
  const [elapsed, setElapsed] = useState(0);
  const warned = useRef(false);
  useEffect(() => {
    const timer = setInterval(() => setElapsed(Date.now() - startedAt.current), 250);
    return () => clearInterval(timer);
  }, []);
  const left = restMs == null ? null : Math.max(0, restMs - elapsed);
  useEffect(() => {
    if (left !== 0 || warned.current) return;
    warned.current = true;
    tickStart();
  }, [left]);
  const over = left === 0;
  return (
    <View className="items-end" nativeID={id} testID={id}>
      <Text className="text-[13px] font-semibold text-muted-hero" nativeID={`${id}-label`} testID={`${id}-label`}>{over ? 'Descanso cumplido' : 'Descanso'}</Text>
      <Text className="text-[26px] font-bold leading-8 text-on-hero" maxFontSizeMultiplier={1.2} nativeID={`${id}-value`} style={{ fontVariant: ['tabular-nums'] }} testID={`${id}-value`}>
        {left == null ? formatLiveClock(elapsed) : over ? `+${formatLiveClock(elapsed - restMs)}` : formatLiveClock(left + 999)}
      </Text>
    </View>
  );
}

function SetDoneContent({ idPrefix, summary, sets, session, set, target, onNext }) {
  const { width } = useWindowDimensions();
  const { next, restMs } = setDone({ sets, session, set });
  const time = formatLapTime(summary.wallMs);
  const size = clockFontSize(time, Math.min(width, 560) - 48, 92);
  const pace = livePace(summary.wallMs, summary.distanceMeters);
  const series = sets.filter((other) => String(other.exercise_instance_id) === String(set.exercise_instance_id)).length;
  useEffect(() => { notifySuccess(); }, []);
  return (
    <SafeAreaView edges={['top', 'bottom']} nativeID={`${idPrefix}-root`} style={HERO} testID={`${idPrefix}-root`}>
      <View className="px-6 pt-8" nativeID={`${idPrefix}-heading`} testID={`${idPrefix}-heading`}>
        <Text className="text-sm font-semibold text-muted-hero" nativeID={`${idPrefix}-context`} testID={`${idPrefix}-context`}>{series > 1 ? `Serie ${set.set_number + 1} de ${series}, terminada` : 'Ejercicio terminado'}</Text>
        <Text accessibilityRole="header" className="mt-1 text-[26px] font-extrabold leading-8 text-on-hero" nativeID={`${idPrefix}-title`} numberOfLines={2} testID={`${idPrefix}-title`}>{set.exercise_name}</Text>
        {target ? <Text className="mt-1 text-base font-semibold text-muted-hero" nativeID={`${idPrefix}-target`} testID={`${idPrefix}-target`}>Objetivo: {target}</Text> : null}
      </View>

      <View className="flex-1 items-center justify-center gap-6 px-6" nativeID={`${idPrefix}-result`} testID={`${idPrefix}-result`}>
        <TrackFinish height={86} id={`${idPrefix}-track`} width={150}>
          <PopIn delay={620} id={`${idPrefix}-check`}><MaterialCommunityIcons color="#8cc63e" name="check-bold" size={34} /></PopIn>
        </TrackFinish>
        <Text accessibilityLabel={`Tiempo ${time}`} className="font-extrabold text-on-hero" maxFontSizeMultiplier={1} nativeID={`${idPrefix}-time`} numberOfLines={1} style={{ fontSize: size, fontVariant: ['tabular-nums'], lineHeight: Math.round(size * 1.12) }} testID={`${idPrefix}-time`}>{time}</Text>
        {summary.distanceMeters != null ? (
          <View className="w-full flex-row gap-4 border-t border-line-hero pt-4" nativeID={`${idPrefix}-stats`} testID={`${idPrefix}-stats`}>
            <Figure id={`${idPrefix}-distance`} label="Distancia" value={formatMeters(summary.distanceMeters)} />
            <Figure id={`${idPrefix}-pace`} label="Ritmo medio" value={pace ? `${pace} /km` : '—'} />
          </View>
        ) : null}
      </View>

      <View className="gap-4 px-6 pb-6" nativeID={`${idPrefix}-next`} testID={`${idPrefix}-next`}>
        <SetTrack id={`${idPrefix}-progress`} justDoneId={set.id} sets={sets} />
        {next ? (
          <View className="flex-row items-center gap-4 rounded-2xl bg-hero-2 p-4" nativeID={`${idPrefix}-next-card`} testID={`${idPrefix}-next-card`}>
            <View className="min-w-0 flex-1" nativeID={`${idPrefix}-next-text`} testID={`${idPrefix}-next-text`}>
              <Text className="text-[13px] font-semibold text-muted-hero" nativeID={`${idPrefix}-next-label`} testID={`${idPrefix}-next-label`}>Sigue</Text>
              <Text className="mt-0.5 text-[17px] font-bold leading-[22px] text-on-hero" nativeID={`${idPrefix}-next-name`} numberOfLines={2} testID={`${idPrefix}-next-name`}>{next.sameExercise ? `Serie ${next.number} de ${next.total}` : next.name}</Text>
              {next.target ? <Text className="mt-0.5 text-sm text-muted-hero" nativeID={`${idPrefix}-next-target`} testID={`${idPrefix}-next-target`}>{next.target}</Text> : null}
            </View>
            <RestClock id={`${idPrefix}-rest`} restMs={restMs} />
          </View>
        ) : null}
        <Button icon={next ? 'arrow-right' : 'flag-checkered'} idPrefix={`${idPrefix}-next-button`} label={next ? 'Seguir' : 'Terminar'} level="primary" onPress={onNext} size="lg" />
      </View>
    </SafeAreaView>
  );
}

// Una serie terminada: el resultado grande, qué sigue y cuánto se lleva
// descansando. A pantalla completa, como la cuenta regresiva que la abrió.
export function SetDoneModal({ visible, idPrefix, onNext, ...content }) {
  return (
    <Modal animationType="fade" backdropColor="#12402b" nativeID={idPrefix} navigationBarTranslucent onRequestClose={onNext} statusBarTranslucent testID={idPrefix} visible={visible}>
      {visible ? <SetDoneContent idPrefix={idPrefix} onNext={onNext} {...content} /> : null}
    </Modal>
  );
}

const SYNC = {
  syncing: { icon: 'cloud-upload-outline', text: 'Subiendo el registro…' },
  ok: { icon: 'cloud-check-outline', text: 'El registro ya está subido' },
  error: { icon: 'cloud-alert-outline', text: 'Falta subir una parte. Está guardada en el teléfono.' },
};

// La sesión completa. `sync` es syncing, ok o error; sin él no se dice nada.
export function SessionDoneModal({ visible, idPrefix, name, sets, sync = null, onRetry, onCompare, comparing = false, onClose }) {
  const totals = sessionTotals(sets);
  const status = SYNC[sync];
  const pace = livePace(totals.runMs, totals.meters);
  return (
    <Modal animationType="fade" backdropColor="#12402b" nativeID={idPrefix} navigationBarTranslucent onRequestClose={onClose} statusBarTranslucent testID={idPrefix} visible={visible}>
      <SafeAreaView edges={['top', 'bottom']} nativeID={`${idPrefix}-root`} style={HERO} testID={`${idPrefix}-root`}>
        <View className="flex-1 items-center justify-center px-6" nativeID={`${idPrefix}-body`} testID={`${idPrefix}-body`}>
          <TrackFinish height={150} id={`${idPrefix}-track`} lanes={3} width={250}>
            <PopIn delay={760} id={`${idPrefix}-check`}><MaterialCommunityIcons color="#8cc63e" name="flag-checkered" size={52} /></PopIn>
          </TrackFinish>
          <Text accessibilityRole="header" className="mt-7 text-center text-[28px] font-extrabold leading-[34px] text-on-hero" nativeID={`${idPrefix}-title`} testID={`${idPrefix}-title`}>¡Sesión completada!</Text>
          <Text className="mt-1 text-center text-base font-semibold text-muted-hero" nativeID={`${idPrefix}-name`} numberOfLines={2} testID={`${idPrefix}-name`}>{name}</Text>
          <View className="mt-7 w-full max-w-md gap-4 border-t border-line-hero pt-5" nativeID={`${idPrefix}-figures`} testID={`${idPrefix}-figures`}>
            <View className="flex-row gap-4" nativeID={`${idPrefix}-row-1`} testID={`${idPrefix}-row-1`}>
              <Figure id={`${idPrefix}-series`} label={totals.skipped ? `Series, ${totals.skipped} ${totals.skipped === 1 ? 'salteada' : 'salteadas'}` : 'Series'} value={`${totals.finished} de ${totals.total}`} />
              <Figure id={`${idPrefix}-time`} label="Tiempo" value={formatLiveClock(totals.ms)} />
            </View>
            {totals.meters ? (
              <View className="flex-row gap-4" nativeID={`${idPrefix}-row-2`} testID={`${idPrefix}-row-2`}>
                <Figure id={`${idPrefix}-distance`} label="Distancia" value={formatMeters(totals.meters)} />
                <Figure id={`${idPrefix}-pace`} label="Ritmo medio" value={pace ? `${pace} /km` : '—'} />
              </View>
            ) : null}
          </View>
        </View>
        <View className="gap-3 px-6 pb-6" nativeID={`${idPrefix}-actions`} testID={`${idPrefix}-actions`}>
          {status ? (
            <View className="flex-row items-center justify-center gap-2 pb-1" nativeID={`${idPrefix}-sync`} testID={`${idPrefix}-sync`}>
              <MaterialCommunityIcons color={sync === 'error' ? '#fcd34d' : '#cfe3d6'} name={status.icon} size={18} />
              <Text accessibilityLiveRegion="polite" className={`shrink text-[13px] font-semibold ${sync === 'error' ? 'text-amber-300' : 'text-muted-hero'}`} nativeID={`${idPrefix}-sync-label`} testID={`${idPrefix}-sync-label`}>{status.text}</Text>
            </View>
          ) : null}
          {sync === 'error' && onRetry ? <Button icon="refresh" idPrefix={`${idPrefix}-retry-button`} label="Reintentar" level="onHero" onPress={onRetry} size="lg" /> : null}
          {onCompare && sync !== 'error' ? <Button disabled={sync === 'syncing'} icon="scale-balance" idPrefix={`${idPrefix}-compare-button`} label="Comparar con lo planificado" level="onHero" loading={comparing} onPress={onCompare} size="lg" /> : null}
          <Button idPrefix={`${idPrefix}-close-button`} label={sync === 'error' ? 'Salir igual' : 'Ver mi registro'} level="primary" onPress={onClose} size="lg" />
        </View>
      </SafeAreaView>
    </Modal>
  );
}
