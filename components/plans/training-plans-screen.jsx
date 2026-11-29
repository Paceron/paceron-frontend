import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { isMobile } from '../../utils/platform.js';
import { goBackOr } from '../../utils/go-back.js';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/auth-store.js';
import { useUser } from '../../hooks/use-user.js';
import { useTrainingPlans } from '../../hooks/use-training-plans.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { SectionCard } from '../forms/section-card.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { Reveal, RevealProvider } from '../shared/reveal.jsx';
import { usePageReveal } from '../../hooks/use-page-reveal.js';
import { TabBar } from '../shared/tab-bar.jsx';
import { RequireAuth } from '../guards/require-auth.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { SessionsCatalogTab } from './sessions-catalog-tab.jsx';
import { ExercisesCatalogTab } from './exercises-catalog-tab.jsx';
import { IconTooltip } from '../shared/icon-tooltip.jsx';
import { IconButton } from '../shared/icon-button.jsx';

// Planes / Sesiones / Ejercicios — a diferencia de TeamDetailScreen
// (pestañas solo en web), acá van en ambas plataformas: cada pestaña es
// un catálogo independiente que puede crecer, apilar los 3 en mobile
// sería un scroll larguísimo. Ver docs/superpowers/specs/2026-09-03-exercises-sessions-catalog-design.md.
const TABS = [
  { id: 'planes', label: 'Planes', icon: 'clipboard-text-outline' },
  { id: 'sesiones', label: 'Sesiones', icon: 'clipboard-plus-outline' },
  { id: 'ejercicios', label: 'Ejercicios', icon: 'dumbbell' },
];

function PlanRow({ plan, onPress }) {
  // dayCount es autoritativo (§8.6) -- plan.days puede traer menos
  // entradas que eso (sequence_no sin fila = slot vacío/"Descanso").
  // La cuenta de entrenamientos mira las ACTIVIDADES de cada slot, no
  // los slots en sí -- un día puede tener más de una.
  const trainingActivitiesCount = plan.days.flatMap((d) => d.activities).filter((a) => a.kind === 'training').length;

  return (
    <Pressable
      className="flex-row items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 hover:bg-slate-100 active:opacity-80 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
      nativeID={`training-plan-row-${plan.id}`}
      onPress={onPress}
      testID={`training-plan-row-${plan.id}`}
    >
      <View className="h-10 w-10 items-center justify-center rounded-full bg-primary-tint dark:bg-primary/15" nativeID={`training-plan-row-${plan.id}-icon`} testID={`training-plan-row-${plan.id}-icon`}>
        <MaterialCommunityIcons color="#8cc63e" name="clipboard-text-outline" size={18} />
      </View>
      <View className="flex-1" nativeID={`training-plan-row-${plan.id}-info`} testID={`training-plan-row-${plan.id}-info`}>
        <Text className="text-sm font-semibold text-slate-900 dark:text-white" nativeID={`training-plan-row-${plan.id}-name`} numberOfLines={1} testID={`training-plan-row-${plan.id}-name`}>
          {plan.name}
        </Text>
        <Text className="text-xs text-slate-500 dark:text-slate-400" nativeID={`training-plan-row-${plan.id}-meta`} testID={`training-plan-row-${plan.id}-meta`}>
          {plan.dayCount} días · {trainingActivitiesCount} {trainingActivitiesCount === 1 ? 'sesión' : 'sesiones'} de entrenamiento
        </Text>
      </View>
      <MaterialCommunityIcons color="#94a3b8" name="chevron-right" size={20} />
    </Pressable>
  );
}

function PlansTab() {
  const router = useRouter();
  const userId = useAuthStore((s) => s.userId);
  const { user } = useUser(userId);
  const { plans, loading } = useTrainingPlans(user?.userId);

  return (
    <SectionCard
      headerRight={(
        <IconTooltip idPrefix="training-plans-create-button-tooltip" label="Crear plan">
          <IconButton
            icon="plus"
            iconSize={22}
            idPrefix="training-plans-create-button"
            label="Crear plan"
            onPress={() => router.push('/training-plans/create')}
          />
        </IconTooltip>
      )}
      icon="clipboard-text-outline"
      title="Tus planes"
      variant="nested"
    >
      {loading ? (
        <View className="gap-2" nativeID="training-plans-loading" testID="training-plans-loading">
          {[0, 1, 2].map((i) => <SkeletonBlock height={48} key={i} nativeID={`training-plans-loading-row-${i}`} testID={`training-plans-loading-row-${i}`} width="100%" />)}
        </View>
      ) : plans.length === 0 ? (
        <View className="items-center gap-3 py-4" nativeID="training-plans-empty-state" testID="training-plans-empty-state">
          <Text className="text-sm text-slate-500 dark:text-slate-400" nativeID="training-plans-empty" testID="training-plans-empty">
            Todavía no creaste ningún plan de entrenamiento.
          </Text>
          <Pressable
            accessibilityRole="button"
            className="h-10 flex-row items-center justify-center gap-1.5 rounded-full bg-primary px-4 active:opacity-80"
            nativeID="training-plans-empty-create-button"
            onPress={() => router.push('/training-plans/create')}
            testID="training-plans-empty-create-button"
          >
            <MaterialCommunityIcons color="#111518" name="plus" size={16} />
            <Text className="text-xs font-semibold uppercase tracking-wide text-[#111518]" nativeID="training-plans-empty-create-label" testID="training-plans-empty-create-label">
              Crear plan
            </Text>
          </Pressable>
        </View>
      ) : (
        <View className="gap-2" nativeID="training-plans-list" testID="training-plans-list">
          {plans.map((plan) => (
            <PlanRow key={plan.id} onPress={() => router.push(`/training-plans/${plan.id}`)} plan={plan} />
          ))}
        </View>
      )}
    </SectionCard>
  );
}

function TrainingPlansScreenContent() {
  const router = useRouter();
  const colors = useThemeColors();
  // `?tab=` para deep-linkear a una pestaña puntual (ej. desde el
  // calendario de un grupo) -- solo al montar, lazy initializer de
  // useState alcanza (a diferencia de team-detail-screen.jsx, el estado
  // es local, no Zustand, así que no hay riesgo de que un re-render
  // futuro lo pise).
  const params = useLocalSearchParams();
  const [activeTab, setActiveTab] = useState(() => (TABS.some((t) => t.id === params.tab) ? params.tab : 'planes'));
  const userId = useAuthStore((s) => s.userId);
  const { user } = useUser(userId);
  const pageReveal = usePageReveal({ loading: false });
  const queryClient = useQueryClient();
  const { refreshing, onRefresh } = usePullToRefresh(() => {
    if (!user?.userId) return Promise.resolve();
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: ['training-plans', user.userId] }),
      queryClient.invalidateQueries({ queryKey: ['exercises', user.userId] }),
      queryClient.invalidateQueries({ queryKey: ['sessions', user.userId] }),
    ]);
  });

  return (
    <RevealProvider phase={pageReveal.phase} revealKey={pageReveal.revealKey}>
    <ScrollView
      className="flex-1 bg-paper dark:bg-ink"
      contentContainerClassName="px-4 py-6"
      nativeID="training-plans-screen-scroll"
      refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.primary} /> : undefined}
      showsVerticalScrollIndicator={false}
      testID="training-plans-screen-scroll"
    >
      <ScreenCard nativeID="training-plans-screen-container" testID="training-plans-screen-container">
        <Reveal idPrefix="training-plans-header-reveal">
        <View className="mb-6 flex-row items-center gap-2" nativeID="training-plans-screen-header" testID="training-plans-screen-header">
          <Pressable
            className="flex-row items-center gap-1.5 py-1 pr-1 hover:opacity-70 active:opacity-70"
            nativeID="training-plans-screen-back-button"
            onPress={() => goBackOr(router)}
            testID="training-plans-screen-back-button"
          >
            <MaterialCommunityIcons color={colors.onSurfaceVariant} name="arrow-left" size={18} />
          </Pressable>
          <Text className="text-xl text-slate-900 dark:text-white" nativeID="training-plans-screen-title" style={{ fontFamily: 'Orbitron_700Bold' }} testID="training-plans-screen-title">
            Catálogo
          </Text>
        </View>
        </Reveal>

        <Reveal delay={40} idPrefix="training-plans-tabs-reveal">
          <TabBar active={activeTab} onChange={setActiveTab} scope="training-plans-tab-bar" tabs={TABS} />
        </Reveal>

        <Reveal delay={80} idPrefix="training-plans-content-reveal">
          {activeTab === 'planes' && <PlansTab />}
          {activeTab === 'sesiones' && <SessionsCatalogTab />}
          {activeTab === 'ejercicios' && <ExercisesCatalogTab />}
        </Reveal>
      </ScreenCard>
    </ScrollView>
    </RevealProvider>
  );
}

export function TrainingPlansScreen() {
  return (
    <RequireAuth>
      <TrainingPlansScreenContent />
    </RequireAuth>
  );
}
