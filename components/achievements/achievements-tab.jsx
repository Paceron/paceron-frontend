import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useAchievements } from '../../hooks/use-achievements.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { buildTracks, isUnlocked, nearestTrack, tierFor, withUnit } from '../../utils/achievement-tracks.js';
import { ErrorState } from '../shared/error-state.jsx';
import { ProgressBar } from '../shared/progress-bar.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { AchievementDetailModal } from './achievement-detail-modal.jsx';
import { Medal } from './medal.jsx';

const ID = 'achievements-tab';

// Un recorrido: la medida, cuánto se lleva y sus medallas en fila. La línea entre
// medallas se llena hasta donde se llegó.
function TrackCard({ track, order, onOpen }) {
  const id = `${ID}-track-${track.id}`;
  return (
    <View className="rounded-2xl border border-line-light bg-surface-light p-5 dark:border-slate-800 dark:bg-surface" nativeID={id} testID={id}>
      <View className="flex-row items-baseline justify-between gap-3" nativeID={`${id}-head`} testID={`${id}-head`}>
        <Text accessibilityRole="header" className="min-w-0 flex-1 text-base font-bold text-on-light dark:text-white" nativeID={`${id}-title`} testID={`${id}-title`}>{track.title}</Text>
        {track.value !== null ? <Text className="text-[17px] font-extrabold text-on-light dark:text-white" nativeID={`${id}-value`} style={{ fontVariant: ['tabular-nums'] }} testID={`${id}-value`}>{withUnit(track.value, track.unit)}</Text> : null}
      </View>
      <View className="mt-4 flex-row flex-wrap gap-x-2 gap-y-3" nativeID={`${id}-steps`} testID={`${id}-steps`}>
        {track.steps.map((step, index) => {
          const unlocked = isUnlocked(step);
          const stepId = `${id}-step-${step.id}`;
          return (
            <Pressable accessibilityLabel={`${step.name}. ${unlocked ? 'Ganada' : 'Sin ganar'}`} accessibilityRole="button" className="w-[68px] items-center hover:opacity-85 active:opacity-70" key={step.id} nativeID={stepId} onPress={() => onOpen(track, step)} testID={stepId}>
              <Medal delay={Math.min(order * 60 + index * 50, 500)} icon={step.iconName} id={`${stepId}-medal`} locked={!unlocked} percent={step === track.next ? track.percent : 0} size={58} tier={tierFor(track, step)} />
              <Text className={`mt-1.5 text-center text-xs ${unlocked ? 'font-bold text-on-light dark:text-white' : 'text-muted-light dark:text-slate-400'}`} nativeID={`${stepId}-threshold`} testID={`${stepId}-threshold`}>{withUnit(step.threshold, step.unit)}</Text>
            </Pressable>
          );
        })}
      </View>
      <View className="mt-4" nativeID={`${id}-progress`} testID={`${id}-progress`}>
        <ProgressBar nativeID={`${id}-bar`} percent={track.percent} testID={`${id}-bar`} tone="accent" />
        <Text className="mt-1.5 text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-next`} testID={`${id}-next`}>
          {track.next ? (track.missing ? `Te ${track.missing} para "${track.next.name}".` : `Próxima: ${track.next.name}.`) : 'Recorrido completo.'}
        </Text>
      </View>
    </View>
  );
}

export function AchievementsTab() {
  const { achievements, loading, error, refetch } = useAchievements();
  const wide = useContentIsWide();
  const tracks = useMemo(() => buildTracks(achievements), [achievements]);
  const [open, setOpen] = useState(null);

  if (loading) {
    return (
      <View className="gap-5" nativeID={`${ID}-loading`} testID={`${ID}-loading`}>
        {[120, 210, 210, 210].map((height, index) => <SkeletonBlock height={height} key={index} nativeID={`${ID}-loading-${index}`} rounded="rounded-2xl" testID={`${ID}-loading-${index}`} width="100%" />)}
      </View>
    );
  }
  if (error) return <ErrorState idPrefix={`${ID}-error`} message="No pudimos cargar tus medallas." onRetry={refetch} />;

  const earned = achievements.filter(isUnlocked).length;
  const nearest = nearestTrack(tracks);
  const columns = wide ? [tracks.filter((_, index) => index % 2 === 0), tracks.filter((_, index) => index % 2)] : [tracks];
  return (
    <View nativeID={ID} testID={ID}>
      <View className="mb-5 flex-row items-center gap-5 rounded-2xl bg-hero p-5" nativeID={`${ID}-hero`} testID={`${ID}-hero`}>
        <View nativeID={`${ID}-hero-figure`} testID={`${ID}-hero-figure`}>
          <Text className="text-sm text-on-hero" nativeID={`${ID}-hero-label`} testID={`${ID}-hero-label`}>Medallas ganadas</Text>
          <Text className="text-[40px] font-extrabold leading-[48px] text-on-hero" nativeID={`${ID}-hero-value`} style={{ fontVariant: ['tabular-nums'], letterSpacing: -1 }} testID={`${ID}-hero-value`}>{earned}<Text className="text-xl font-bold text-muted-hero" nativeID={`${ID}-hero-total`} testID={`${ID}-hero-total`}> de {achievements.length}</Text></Text>
        </View>
        {nearest ? <Text className="min-w-0 flex-1 border-l border-line-hero pl-5 text-sm leading-5 text-on-hero" nativeID={`${ID}-hero-next`} testID={`${ID}-hero-next`}>{nearest.missing ? `Te ${nearest.missing} para la próxima: ${nearest.next.name}.` : `La próxima es ${nearest.next.name}.`}</Text> : null}
      </View>
      <View className={wide ? 'flex-row items-start gap-5' : ''} nativeID={`${ID}-columns`} testID={`${ID}-columns`}>
        {columns.map((list, column) => (
          <View className={`gap-5 ${wide ? 'min-w-0 flex-1' : ''}`} key={column} nativeID={`${ID}-column-${column}`} testID={`${ID}-column-${column}`}>
            {list.map((track) => <TrackCard key={track.id} onOpen={(from, step) => setOpen({ step, track: from })} order={tracks.indexOf(track)} track={track} />)}
          </View>
        ))}
      </View>
      <AchievementDetailModal onClose={() => setOpen(null)} step={open?.step} track={open?.track} visible={Boolean(open)} />
    </View>
  );
}
