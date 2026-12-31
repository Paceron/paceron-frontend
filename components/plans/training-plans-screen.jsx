import { useState } from 'react';
import { RefreshControl, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useThemeColors } from '../../theme/colors.js';
import { isMobile } from '../../utils/platform.js';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/auth-store.js';
import { useUser } from '../../hooks/use-user.js';
import { useTrainingPlans } from '../../hooks/use-training-plans.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { Reveal, RevealProvider } from '../shared/reveal.jsx';
import { usePageReveal } from '../../hooks/use-page-reveal.js';
import { TabBar } from '../shared/tab-bar.jsx';
import { RequireAuth } from '../guards/require-auth.jsx';
import { TabPanel } from '../shared/tab-panel.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';
import { useExercises } from '../../hooks/use-exercises.js';
import { useSessions } from '../../hooks/use-sessions.js';
import { PlansCatalogTab } from './plans-catalog-tab.jsx';
import { SessionsCatalogTab } from './sessions-catalog-tab.jsx';
import { ExercisesCatalogTab } from './exercises-catalog-tab.jsx';
import { Button } from '../shared/button.jsx';

// Planes / Sesiones / Ejercicios — a diferencia de TeamDetailScreen
// (pestañas solo en web), acá van en ambas plataformas: cada pestaña es
// un catálogo independiente que puede crecer, apilar los 3 en mobile
// sería un scroll larguísimo. Ver docs/superpowers/specs/2026-09-03-exercises-sessions-catalog-design.md.
const TABS = [
  { id: 'planes', label: 'Planes', create: 'Crear plan' },
  { id: 'sesiones', label: 'Sesiones', create: 'Crear sesión' },
  { id: 'ejercicios', label: 'Ejercicios', create: 'Crear ejercicio' },
];

function TrainingPlansScreenContent() {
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
  const router = useRouter();
  const [creatingExercise, setCreatingExercise] = useState(false);
  const plans = useTrainingPlans(user?.userId);
  const sessions = useSessions(user?.userId);
  const exercises = useExercises(user?.userId);
  // Sin dato todavía no se muestra un 0.
  const counts = {
    planes: plans.loading ? null : plans.plans.length,
    sesiones: sessions.loading ? null : sessions.sessions.length,
    ejercicios: exercises.loading ? null : exercises.exercises.length,
  };
  const handleCreate = () => {
    if (activeTab === 'ejercicios') setCreatingExercise(true);
    else router.push(activeTab === 'planes' ? '/training-plans/create' : '/training-plans/sessions/create');
  };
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
      refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.accent} /> : undefined}
      showsVerticalScrollIndicator={false}
      testID="training-plans-screen-scroll"
    >
      <ScreenCard maxWidthClassName="max-w-[1280px]" nativeID="training-plans-screen-container" testID="training-plans-screen-container">
        <Reveal idPrefix="training-plans-header-reveal">
        <ScreenHeader
          actions={<Button icon="plus" idPrefix="training-plans-create-button" label={TABS.find((t) => t.id === activeTab).create} level="primary" onPress={handleCreate} />}
          idPrefix="training-plans-screen"
          title="Catálogo"
        />
        </Reveal>

        <Reveal delay={40} idPrefix="training-plans-tabs-reveal">
          <TabBar active={activeTab} onChange={setActiveTab} scope="training-plans-tab-bar" tabs={TABS.map((tab) => ({ ...tab, count: counts[tab.id] }))} />
        </Reveal>

        <Reveal delay={80} idPrefix="training-plans-content-reveal">
          <TabPanel idPrefix="training-plans-screen-panel" panelKey={activeTab}>
          {activeTab === 'planes' && <PlansCatalogTab />}
          {activeTab === 'sesiones' && <SessionsCatalogTab />}
          {activeTab === 'ejercicios' && <ExercisesCatalogTab creating={creatingExercise} onCloseCreate={() => setCreatingExercise(false)} />}
          </TabPanel>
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
