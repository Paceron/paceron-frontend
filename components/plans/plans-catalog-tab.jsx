import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { useTrainingPlans } from '../../hooks/use-training-plans.js';
import { visibleQueryError } from '../../utils/query-state.js';
import { densifyPlanDays } from '../../utils/training-plan-days.js';
import { Button } from '../shared/button.jsx';
import { STICKY_DETAIL } from './sticky-detail.js';
import { ShowMoreList } from '../shared/show-more.jsx';
import { displayName } from '../../utils/display-name.js';
import { ErrorState } from '../shared/error-state.jsx';
import { SkeletonBlock, SkeletonPulse } from '../shared/skeleton.jsx';
import { PlanStrip } from './plan-days.jsx';
import { PlanDetailPanel } from './plan-detail-panel.jsx';

function PlanItem({ plan, selected, onPress, wide }) {
  const colors = useThemeColors();
  const id = `training-plan-row-${plan.id}`;
  const days = densifyPlanDays(plan.dayCount ?? 0, plan.days ?? []);
  const presencial = days.flatMap((d) => d.activities).filter((a) => a.isPresencial).length;
  return (
    <Pressable
      accessibilityLabel={`Ver ${plan.name}`}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={`flex-row items-center gap-2 rounded-xl px-3 py-3 hover:bg-surface-light-2 active:bg-surface-light-3 dark:hover:bg-surface-2 dark:active:bg-surface-3 ${selected ? 'bg-primary-tint-subtle dark:bg-primary/10' : 'bg-transparent'}`}
      nativeID={id}
      onPress={onPress}
      testID={id}
    >
      <View className="min-w-0 flex-1" nativeID={`${id}-info`} testID={`${id}-info`}>
        <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${id}-name`} numberOfLines={2} testID={`${id}-name`}>{displayName(plan.name)}</Text>
        <Text className="mt-0.5 text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-meta`} testID={`${id}-meta`}>{plan.dayCount} {plan.dayCount === 1 ? 'día' : 'días'}{presencial ? `, ${presencial} ${presencial === 1 ? 'presencial' : 'presenciales'}` : ''}</Text>
        <PlanStrip days={days} idPrefix={`${id}-strip`} />
      </View>
      {wide ? null : <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-right" size={20} />}
    </Pressable>
  );
}

export function PlansCatalogTab() {
  const router = useRouter();
  const wide = useContentIsWide();
  const userId = useAuthStore((s) => s.userId);
  const { plans, loading, error, refetch } = useTrainingPlans(userId);
  const [selectedId, setSelectedId] = useState(null);
  const selected = plans.find((p) => p.id === selectedId) ?? plans[0] ?? null;

  if (loading) {
    return (
      <SkeletonPulse className="gap-3" nativeID="training-plans-loading" testID="training-plans-loading">
        {[0, 1, 2].map((i) => <SkeletonBlock height={84} key={i} nativeID={`training-plans-loading-row-${i}`} rounded="rounded-xl" testID={`training-plans-loading-row-${i}`} width="100%" />)}
      </SkeletonPulse>
    );
  }
  if (visibleQueryError(plans, error)) return <ErrorState idPrefix="training-plans-error" message="No pudimos cargar tus planes." onRetry={refetch} />;
  if (!selected) {
    return (
      <View className="items-center rounded-2xl border border-line-light bg-surface-light px-4 py-10 dark:border-slate-800 dark:bg-surface" nativeID="training-plans-empty" testID="training-plans-empty">
        <Text className="text-center text-sm text-muted-light dark:text-slate-400" nativeID="training-plans-empty-label" testID="training-plans-empty-label">Todavía no creaste ningún plan. Un plan ordena sesiones por día para asignarlas de una vez a un grupo.</Text>
        <Button className="mt-3" icon="plus" idPrefix="training-plans-empty-create-button" label="Crear plan" level="tonal" onPress={() => router.push('/training-plans/create')} />
      </View>
    );
  }
  const list = (
    <View className="rounded-2xl border border-line-light bg-surface-light p-1.5 dark:border-slate-800 dark:bg-surface" nativeID="training-plans-list" testID="training-plans-list">
      <ShowMoreList idPrefix="training-plans" items={plans} renderItem={(plan) => <PlanItem key={plan.id} onPress={() => (wide ? setSelectedId(plan.id) : router.push(`/training-plans/${plan.id}`))} plan={plan} selected={wide && plan.id === selected.id} wide={wide} />} />
    </View>
  );
  if (!wide) return list;
  return (
    <View className="flex-row items-start gap-5" nativeID="training-plans-columns" testID="training-plans-columns">
      <View className="w-[290px]" nativeID="training-plans-column-list" testID="training-plans-column-list">{list}</View>
      <View className="min-w-0 flex-1" nativeID="training-plans-column-detail" style={STICKY_DETAIL} testID="training-plans-column-detail">
        <PlanDetailPanel key={selected.id} onCloned={(copy) => setSelectedId(copy.id)} onDeleted={() => setSelectedId(null)} plan={selected} />
      </View>
    </View>
  );
}
