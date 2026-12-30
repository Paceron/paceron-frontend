import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/auth-store.js';
import { useMyCompetitions } from '../../hooks/use-my-competitions.js';
import { competitionWindow } from '../../utils/competition-ranking.js';
import { sortCompetitionsForPreview } from '../../utils/competition-sort.js';
import { buildCompetitionName, COMPETITION_TYPE_ICON } from '../../utils/competition-title.js';
import { useThemeColors } from '../../theme/colors.js';
import { useAchievementsTabStore } from '../../store/achievements-tab-store.js';
import { HomeReveal } from './home-reveal.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { HomeCard } from './home-card.jsx';
import { SkeletonBlock, SkeletonPulse } from '../shared/skeleton.jsx';

function statusLabel(competition) {
  return competition.endAt ? competitionWindow(competition).label : 'Abierta';
}

function PreviewRow({ competition, onPress, first }) {
  const colors = useThemeColors();
  const idPrefix = `competitions-preview-box-${competition.id}`;
  const name = competition.name ?? buildCompetitionName(competition);
  return (
    <Pressable
      accessibilityLabel={`Ver ${name}, ${statusLabel(competition)}`}
      accessibilityRole="button"
      className={`-mx-2 min-h-[56px] flex-row items-center gap-3 rounded-lg px-2 py-2 hover:bg-surface-light-2 active:bg-surface-light-3 dark:hover:bg-surface-2 dark:active:bg-surface-3 ${first ? '' : 'border-t border-line-light dark:border-slate-800'}`}
      nativeID={idPrefix}
      onPress={onPress}
      testID={idPrefix}
    >
      <View className="h-9 w-9 items-center justify-center rounded-lg bg-tonal dark:bg-tonal-dark" nativeID={`${idPrefix}-icon`} testID={`${idPrefix}-icon`}>
        <MaterialCommunityIcons color={colors.accent} name={COMPETITION_TYPE_ICON[competition.type] ?? 'trophy-variant'} size={18} />
      </View>
      <View className="min-w-0 flex-1" nativeID={`${idPrefix}-text`} testID={`${idPrefix}-text`}>
        <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${idPrefix}-title`} numberOfLines={2} testID={`${idPrefix}-title`}>{name}</Text>
        <Text className="mt-0.5 text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-status`} testID={`${idPrefix}-status`}>
          {[statusLabel(competition), competition.teamName].filter(Boolean).join(' · ')}
        </Text>
      </View>
      <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-right" size={18} />
    </Pressable>
  );
}

export function CompetitionsPreviewCard() {
  const router = useRouter();
  const userId = useAuthStore((s) => s.userId);
  const setAchievementsTab = useAchievementsTabStore((s) => s.setActiveTab);
  const { competitions, loading, error, refetch } = useMyCompetitions(userId, { status: 'active' });

  if (loading) {
    return (
      <HomeCard idPrefix="competitions-preview-card-loading" title="Tus competencias" titleId="competitions-preview-card-loading-kicker">
        <SkeletonPulse idPrefix="competitions-preview-card-loading-skeleton" nativeID="competitions-preview-card-loading-skeleton" testID="competitions-preview-card-loading-skeleton">
          <View className="gap-2" nativeID="competitions-preview-card-loading-body" testID="competitions-preview-card-loading-body">
            <SkeletonBlock height={56} nativeID="competitions-preview-card-loading-box-1" rounded="rounded-lg" testID="competitions-preview-card-loading-box-1" width="100%" />
            <SkeletonBlock height={56} nativeID="competitions-preview-card-loading-box-2" rounded="rounded-lg" testID="competitions-preview-card-loading-box-2" width="100%" />
          </View>
        </SkeletonPulse>
      </HomeCard>
    );
  }

  if (error) {
    return (
      <HomeCard idPrefix="competitions-preview-card" title="Tus competencias" titleId="competitions-preview-card-kicker">
        <ErrorState
          idPrefix="competitions-preview-card-error"
          message="No pudimos cargar tus competencias."
          onRetry={refetch}
        />
      </HomeCard>
    );
  }

  if (competitions.length === 0) {
    return (
      <HomeCard actionLabel="Ver equipos" idPrefix="competitions-preview-card-empty" onAction={() => router.push('/teams')} title="Tus competencias" titleId="competitions-preview-card-empty-kicker">
        <Text className="text-sm text-muted-light dark:text-slate-400" nativeID="competitions-preview-card-empty-label" testID="competitions-preview-card-empty-label">
          No participás de ninguna competencia activa.
        </Text>
      </HomeCard>
    );
  }

  const preview = sortCompetitionsForPreview(competitions).slice(0, 3);

  const goToAllCompetitions = () => {
    setAchievementsTab('competitions');
    router.push('/achievements');
  };

  return (
    <HomeReveal delay={120} idPrefix="competitions-preview-card-reveal">
      <HomeCard actionLabel="Ver todas" idPrefix="competitions-preview-card" onAction={goToAllCompetitions} title="Tus competencias">
        {preview.map((competition, index) => (
          <PreviewRow
            competition={competition}
            first={index === 0}
            key={competition.id}
            onPress={() => router.push(`/teams/${competition.teamId}?tab=competencias&focus=${competition.id}`)}
          />
        ))}
      </HomeCard>
    </HomeReveal>
  );
}
