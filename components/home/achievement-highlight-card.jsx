import { View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAchievements } from '../../hooks/use-achievements.js';
import { levelMeta } from '../../utils/achievement-level-meta.js';
import { pickAchievementHighlight } from '../../utils/achievement-highlight.js';
import { resolveAchievementIconName } from '../../utils/achievement-icon.js';
import { ProgressBar } from '../shared/progress-bar.jsx';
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
  // Va directo a la pestaña Logros del hub; el detalle se abre desde ahí.
  const goToAchievementsTab = () => {
    setActiveTab('achievements');
    router.push('/achievements');
  };

  if (loading) {
    return (
      <HomeCard className={shellClass} idPrefix="achievement-highlight-card-loading" title="Logros">
        <SkeletonPulse idPrefix="achievement-highlight-card-loading-skeleton" nativeID="achievement-highlight-card-loading-skeleton" testID="achievement-highlight-card-loading-skeleton">
          <View className="gap-2" nativeID="achievement-highlight-card-loading-body" testID="achievement-highlight-card-loading-body">
            <SkeletonBlock height={24} nativeID="achievement-highlight-card-loading-title-block" testID="achievement-highlight-card-loading-title-block" width="70%" />
            <SkeletonBlock height={8} nativeID="achievement-highlight-card-loading-progress" rounded="rounded-full" testID="achievement-highlight-card-loading-progress" width="100%" />
          </View>
        </SkeletonPulse>
      </HomeCard>
    );
  }

  const highlight = pickAchievementHighlight(achievements);

  if (!highlight) {
    return (
      <HomeReveal delay={80} fill={paired} idPrefix="achievement-highlight-card-reveal">
        <HomeCard actionLabel="Ver logros" className={shellClass} idPrefix="achievement-highlight-card-empty" onAction={goToAchievementsTab} title="Logros">
          {error ? (
            <ErrorState idPrefix="achievement-highlight-card-error" message="No pudimos cargar tus logros." onRetry={refetch} />
          ) : (
            <Text className="text-sm text-muted-light dark:text-slate-400" nativeID="achievement-highlight-card-empty-label" testID="achievement-highlight-card-empty-label">
              {achievements.length ? 'Tu primer logro llega con el próximo entrenamiento.' : 'Todavía no hay logros disponibles.'}
            </Text>
          )}
        </HomeCard>
      </HomeReveal>
    );
  }

  const meta = levelMeta(highlight.currentLevel || 1);

  return (
    <HomeReveal delay={80} fill={paired} idPrefix="achievement-highlight-card-reveal">
      <HomeCard
        className={shellClass}
        idPrefix="achievement-highlight-card-root"
        onPress={goToAchievementsTab}
        title={highlight.progressPercent != null ? 'Logro más cercano' : 'Último logro'}
        titleId="achievement-highlight-card-kicker"
      >
        <View className="flex-row items-center gap-3" nativeID="achievement-highlight-card-header" testID="achievement-highlight-card-header">
          <MaterialCommunityIcons color={meta.color} name={resolveAchievementIconName(highlight.iconName)} size={26} />
          <Text className="flex-1 text-sm font-semibold text-on-light dark:text-slate-200" nativeID="achievement-highlight-card-name" testID="achievement-highlight-card-name">
            {highlight.name}
          </Text>
        </View>
        {highlight.progressPercent != null ? (
          <View className="mt-3" nativeID="achievement-highlight-card-progress" testID="achievement-highlight-card-progress">
            <ProgressBar nativeID="achievement-highlight-card-progress-bar" percent={highlight.progressPercent} testID="achievement-highlight-card-progress-bar" />
            <Text className="mt-1 text-xs text-muted-light dark:text-slate-400" nativeID="achievement-highlight-card-next-level" testID="achievement-highlight-card-next-level">
              Próximo: {highlight.nextLevelName}
            </Text>
          </View>
        ) : (
          <Text className="mt-2 text-xs text-muted-light dark:text-slate-400" nativeID="achievement-highlight-card-unlocked" testID="achievement-highlight-card-unlocked">
            Desbloqueado
          </Text>
        )}
      </HomeCard>
    </HomeReveal>
  );
}
