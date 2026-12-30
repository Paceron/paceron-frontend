import { View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useAchievements } from '../../hooks/use-achievements.js';
import { buildTracks, lastUnlocked, nearestTrack, tierFor, withUnit } from '../../utils/achievement-tracks.js';
import { Medal } from '../achievements/medal.jsx';
import { useAchievementsTabStore } from '../../store/achievements-tab-store.js';
import { HomeReveal } from './home-reveal.jsx';
import { HomeCard } from './home-card.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { SkeletonBlock, SkeletonPulse } from '../shared/skeleton.jsx';

// `paired`: `flex-1` para igualar la altura de StreakBanner en la misma fila.
// Sin pareja, `flex-1` colapsaría a 0 dentro de un padre sin altura propia.
export function AchievementHighlightCard({ paired = false }) {
  const router = useRouter();
  const { achievements, loading, error, refetch } = useAchievements();
  const setActiveTab = useAchievementsTabStore((s) => s.setActiveTab);
  const shellClass = paired ? 'flex-1' : '';
  const goToAchievementsTab = () => {
    setActiveTab('achievements');
    router.push('/achievements');
  };

  if (loading) {
    return (
      <HomeCard className={shellClass} idPrefix="achievement-highlight-card-loading" title="Medallas">
        <SkeletonPulse idPrefix="achievement-highlight-card-loading-skeleton" nativeID="achievement-highlight-card-loading-skeleton" testID="achievement-highlight-card-loading-skeleton">
          <View className="gap-2" nativeID="achievement-highlight-card-loading-body" testID="achievement-highlight-card-loading-body">
            <SkeletonBlock height={24} nativeID="achievement-highlight-card-loading-title-block" testID="achievement-highlight-card-loading-title-block" width="70%" />
            <SkeletonBlock height={8} nativeID="achievement-highlight-card-loading-progress" rounded="rounded-full" testID="achievement-highlight-card-loading-progress" width="100%" />
          </View>
        </SkeletonPulse>
      </HomeCard>
    );
  }

  const tracks = buildTracks(achievements);
  const track = nearestTrack(tracks);
  const last = lastUnlocked(achievements);
  const highlight = track?.next ?? last;

  if (!highlight) {
    return (
      <HomeReveal delay={80} fill={paired} idPrefix="achievement-highlight-card-reveal">
        <HomeCard actionLabel="Ver medallas" className={shellClass} idPrefix="achievement-highlight-card-empty" onAction={goToAchievementsTab} title="Medallas">
          {error ? (
            <ErrorState idPrefix="achievement-highlight-card-error" message="No pudimos cargar tus medallas." onRetry={refetch} />
          ) : (
            <Text className="text-sm text-muted-light dark:text-slate-400" nativeID="achievement-highlight-card-empty-label" testID="achievement-highlight-card-empty-label">
              {achievements.length ? 'La primera llega con el próximo entrenamiento.' : 'Todavía no hay medallas disponibles.'}
            </Text>
          )}
        </HomeCard>
      </HomeReveal>
    );
  }

  const lastTrack = last ? tracks.find((item) => item.steps.includes(last)) : null;
  return (
    <HomeReveal delay={80} fill={paired} idPrefix="achievement-highlight-card-reveal">
      <HomeCard className={shellClass} idPrefix="achievement-highlight-card-root" onPress={goToAchievementsTab} title={track ? 'Tu próxima medalla' : 'Tu última medalla'} titleId="achievement-highlight-card-kicker">
        <View className="flex-row items-center gap-3.5" nativeID="achievement-highlight-card-header" testID="achievement-highlight-card-header">
          {track ? <Medal icon={highlight.iconName} id="achievement-highlight-card-medal" locked percent={track.percent} size={54} /> : <Medal icon={highlight.iconName} id="achievement-highlight-card-medal" size={54} tier={lastTrack ? tierFor(lastTrack, highlight) : 'gold'} />}
          <View className="min-w-0 flex-1" nativeID="achievement-highlight-card-text" testID="achievement-highlight-card-text">
            <Text className="text-[15px] font-bold text-on-light dark:text-white" nativeID="achievement-highlight-card-name" testID="achievement-highlight-card-name">{highlight.name}</Text>
            <Text className="mt-0.5 text-[13px] text-muted-light dark:text-slate-400" nativeID="achievement-highlight-card-detail" testID="achievement-highlight-card-detail">{track ? (track.missing ? `Te ${track.missing}` : `La meta es ${withUnit(highlight.threshold, highlight.unit)}`) : 'Ya las tenés todas.'}</Text>
          </View>
        </View>
      </HomeCard>
    </HomeReveal>
  );
}
