import { Text, View } from 'react-native';
import { useAchievements } from '../../hooks/use-achievements.js';
import { useRunnerProgress } from '../../hooks/use-runner-progress.js';
import { useStreaks } from '../../hooks/use-streaks.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { useAchievementsTabStore } from '../../store/achievements-tab-store.js';
import { buildTracks, nearestTrack } from '../../utils/achievement-tracks.js';
import { formatMetric } from '../../utils/dashboard-format.js';
import { formatDisplayDate } from '../../utils/format-date-display.js';
import { ErrorState } from '../shared/error-state.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { NextMedalCard } from './next-medal-card.jsx';
import { RecordsCard } from './records-card.jsx';
import { StreakCard } from './streak-card.jsx';
import { WeeklyVolumeCard } from './weekly-volume-card.jsx';

const ID = 'progress-tab';

function Totals({ totals }) {
  const figures = [
    { id: 'sessions', value: String(totals.sessions), label: totals.sessions === 1 ? 'sesión' : 'sesiones' },
    { id: 'distance', value: formatMetric(totals.distanceM, 'm'), label: 'recorridos' },
    { id: 'time', value: `${Math.round(totals.timeMs / 3_600_000).toLocaleString('es-AR')} h`, label: 'entrenando' },
  ];
  return (
    <View className="mb-5 rounded-2xl border border-line-light bg-surface-light px-5 py-4 dark:border-slate-800 dark:bg-surface" nativeID={`${ID}-totals`} testID={`${ID}-totals`}>
      <Text className="mb-1.5 text-[13px] text-muted-light dark:text-slate-400" nativeID={`${ID}-totals-since`} testID={`${ID}-totals-since`}>Desde el {formatDisplayDate(totals.since)}</Text>
      <View className="flex-row flex-wrap gap-x-7 gap-y-2" nativeID={`${ID}-totals-figures`} testID={`${ID}-totals-figures`}>
        {figures.map((figure) => (
          <Text className="text-sm text-muted-light dark:text-slate-400" key={figure.id} nativeID={`${ID}-total-${figure.id}`} testID={`${ID}-total-${figure.id}`}>
            <Text className="text-[22px] font-extrabold text-on-light dark:text-white" nativeID={`${ID}-total-${figure.id}-value`} style={{ fontVariant: ['tabular-nums'] }} testID={`${ID}-total-${figure.id}-value`}>{figure.value}</Text> {figure.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const Loading = ({ id, height }) => <SkeletonBlock className="mb-5" height={height} nativeID={`${ID}-${id}-loading`} rounded="rounded-2xl" testID={`${ID}-${id}-loading`} width="100%" />;

// Cómo viene el corredor: la racha, cuánto entrena por semana, sus marcas y la
// próxima medalla. Cada bloque llega y falla por su cuenta.
export function ProgressTab() {
  const wide = useContentIsWide();
  const streaks = useStreaks();
  const progress = useRunnerProgress();
  const { achievements } = useAchievements();
  const setActiveTab = useAchievementsTabStore((state) => state.setActiveTab);
  const next = nearestTrack(buildTracks(achievements));
  const data = progress.data;

  return (
    <View nativeID={ID} testID={ID}>
      <View className="mb-5" nativeID={`${ID}-streak`} testID={`${ID}-streak`}>
        {streaks.loading ? <SkeletonBlock height={wide ? 210 : 360} nativeID={`${ID}-streak-loading`} rounded="rounded-2xl" testID={`${ID}-streak-loading`} width="100%" />
          : streaks.error || !streaks.streaks ? <ErrorState idPrefix={`${ID}-streak-error`} message="No pudimos cargar tu racha." onRetry={streaks.refetch} />
            : <StreakCard streaks={streaks.streaks} />}
      </View>
      <View className={wide ? 'flex-row items-start gap-5' : ''} nativeID={`${ID}-columns`} testID={`${ID}-columns`}>
        <View className="min-w-0" nativeID={`${ID}-main`} style={wide ? { flex: 6 } : undefined} testID={`${ID}-main`}>
          {progress.loading ? <><Loading height={270} id="volume" /><Loading height={90} id="totals" /></>
            : progress.failed ? <View className="mb-5" nativeID={`${ID}-progress-error-slot`} testID={`${ID}-progress-error-slot`}><ErrorState idPrefix={`${ID}-progress-error`} message="No pudimos cargar tu progreso." onRetry={progress.refetch} /></View>
              : data?.hasData ? <><WeeklyVolumeCard weeks={data.weeks} /><Totals totals={data.totals} /></>
                : (
                  <View className="mb-5 rounded-2xl border border-line-light bg-surface-light p-5 dark:border-slate-800 dark:bg-surface" nativeID={`${ID}-empty`} testID={`${ID}-empty`}>
                    <Text className="text-[15px] font-bold text-on-light dark:text-white" nativeID={`${ID}-empty-title`} testID={`${ID}-empty-title`}>Tu progreso empieza con la primera sesión</Text>
                    <Text className="mt-1 text-sm text-muted-light dark:text-slate-400" nativeID={`${ID}-empty-text`} testID={`${ID}-empty-text`}>Acá vas a ver cuánto entrenás por semana y tus mejores marcas.</Text>
                  </View>
                )}
          {next ? <NextMedalCard onPress={() => setActiveTab('achievements')} track={next} /> : null}
        </View>
        {progress.loading || data?.records.length ? (
          <View className="min-w-0" nativeID={`${ID}-side`} style={wide ? { flex: 5 } : undefined} testID={`${ID}-side`}>
            {progress.loading ? <Loading height={380} id="records" /> : <RecordsCard exercises={data.exercises} records={data.records} />}
          </View>
        ) : null}
      </View>
    </View>
  );
}
