import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useThemeColors } from '../../theme/colors.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { useTrainingPlan } from '../../hooks/use-training-plans.js';
import { goBackOr } from '../../utils/go-back.js';
import { isMobile } from '../../utils/platform.js';
import { RequireAuth } from '../guards/require-auth.jsx';
import { Button } from '../shared/button.jsx';
import { FormScreenError, FormScreenSkeleton } from '../shared/form-screen-skeleton.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { ScreenBackButton } from '../shared/screen-back-button.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { PlanDetailPanel } from './plan-detail-panel.jsx';

function TrainingPlanDetailScreenContent({ planId }) {
  const router = useRouter();
  const colors = useThemeColors();
  const { plan, loading, error, refetch } = useTrainingPlan(planId);
  const queryClient = useQueryClient();
  const { refreshing, onRefresh } = usePullToRefresh(() => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['training-plan', planId] }),
    plan?.ownerId ? Promise.all([
      queryClient.invalidateQueries({ queryKey: ['sessions', plan.ownerId] }),
      queryClient.invalidateQueries({ queryKey: ['exercises', plan.ownerId] }),
    ]) : Promise.resolve(),
  ]));
  const goBack = () => goBackOr(router, '/training-plans');

  if (loading) return <FormScreenSkeleton idPrefix="training-plan-detail" onBack={goBack} />;
  if (!plan && error) return <FormScreenError idPrefix="training-plan-detail" message="No pudimos cargar este plan." onBack={goBack} onRetry={refetch} title="Plan de entrenamiento" />;
  if (!plan) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-paper px-6 dark:bg-ink" nativeID="training-plan-detail-not-found" testID="training-plan-detail-not-found">
        <Text className="text-center text-sm text-muted-light dark:text-slate-400" nativeID="training-plan-detail-not-found-label" testID="training-plan-detail-not-found-label">No encontramos este plan.</Text>
        <Button idPrefix="training-plan-detail-not-found-back-button" label="Volver al catálogo" level="primary" onPress={goBack} />
      </View>
    );
  }

  return (
    <PageReveal idPrefix="training-plan-detail-screen-page-reveal">
      <ScrollView
        className="flex-1 bg-paper dark:bg-ink"
        contentContainerClassName="px-4 py-6"
        nativeID="training-plan-detail-screen-scroll"
        refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.accent} /> : undefined}
        showsVerticalScrollIndicator={false}
        testID="training-plan-detail-screen-scroll"
      >
        <ScreenCard maxWidthClassName="max-w-[1080px]" nativeID="training-plan-detail-screen-container" testID="training-plan-detail-screen-container">
          <ScreenBackButton className="mb-3" idPrefix="training-plan-detail-back" label="Catálogo" onPress={goBack} />
          <PlanDetailPanel onCloned={(copy) => router.push(`/training-plans/${copy.id}`)} onDeleted={goBack} plan={plan} />
        </ScreenCard>
      </ScrollView>
    </PageReveal>
  );
}

export function TrainingPlanDetailScreen({ planId }) {
  return (
    <RequireAuth>
      <TrainingPlanDetailScreenContent planId={planId} />
    </RequireAuth>
  );
}
