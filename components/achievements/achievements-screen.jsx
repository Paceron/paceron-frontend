import { useEffect, useRef } from 'react';
import { RefreshControl, ScrollView } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { TabBar } from '../shared/tab-bar.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';
import { TabPanel } from '../shared/tab-panel.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { Reveal, RevealProvider } from '../shared/reveal.jsx';
import { usePageReveal } from '../../hooks/use-page-reveal.js';
import { ProgressTab } from './progress-tab.jsx';
import { AchievementsTab } from './achievements-tab.jsx';
import { TrophyCaseTab } from './trophy-case-tab.jsx';
import { MyCompetitionsTab } from './my-competitions-tab.jsx';
import { useGamificationBadge } from '../../hooks/use-gamification-badge.js';
import { useAchievementsTabStore } from '../../store/achievements-tab-store.js';
import { useAuthStore } from '../../store/auth-store.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { isMobile } from '../../utils/platform.js';
import { useThemeColors } from '../../theme/colors.js';

// Todo lo que el corredor va juntando. 'achievements' y 'trophies' son la misma
// sección para el punto de novedad.
const TABS = [
  { id: 'progress', label: 'Progreso', icon: 'chart-line' },
  { id: 'achievements', label: 'Medallas', icon: 'medal-outline' },
  { id: 'trophies', label: 'Vitrina', icon: 'trophy' },
  { id: 'competitions', label: 'Competencias', icon: 'sword-cross' },
];

export function AchievementsScreen() {
  const colors = useThemeColors();
  const userId = useAuthStore((s) => s.userId);
  const queryClient = useQueryClient();
  const activeTab = useAchievementsTabStore((s) => s.activeTab);
  const setActiveTab = useAchievementsTabStore((s) => s.setActiveTab);
  const { ackSection } = useGamificationBadge();
  const ackedSections = useRef(new Set());
  const pageReveal = usePageReveal({ loading: false });

  // Las consultas de todas las pestañas, sin importar cuál está
  // activa -- barato, mismo criterio que el pull-to-refresh del Home.
  const { refreshing, onRefresh } = usePullToRefresh(() => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['streaks', userId] }),
    queryClient.invalidateQueries({ queryKey: ['achievements', userId] }),
    queryClient.invalidateQueries({ queryKey: ['runner-progress', userId] }),
    queryClient.invalidateQueries({ queryKey: ['stamps', userId] }),
    queryClient.invalidateQueries({ queryKey: ['teams-mine', userId] }),
    queryClient.invalidateQueries({ queryKey: ['competitions'] }),
  ]));

  // Marca cada sección como vista la primera vez que se entra a su pestaña.
  useEffect(() => {
    if (ackedSections.current.has(activeTab)) return;
    ackedSections.current.add(activeTab);
    const section = activeTab === 'progress' ? 'streaks' : activeTab === 'competitions' ? 'competitions' : 'achievements';
    ackSection(section);
  }, [activeTab]);

  return (
    <RevealProvider phase={pageReveal.phase} revealKey={pageReveal.revealKey}>
    <ScrollView
      className="flex-1 bg-paper dark:bg-ink"
      contentContainerClassName="px-4 py-6"
      nativeID="achievements-screen-root"
      refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.accent} /> : undefined}
      testID="achievements-screen-root"
    >
      <ScreenCard maxWidthClassName="max-w-[1280px]" nativeID="achievements-screen-container" testID="achievements-screen-container">
        <Reveal idPrefix="achievements-header-reveal">
          <ScreenHeader className="mb-2" idPrefix="achievements-screen" title="Mi progreso" />
        </Reveal>
        <Reveal delay={40} idPrefix="achievements-tabs-reveal">
          <TabBar active={activeTab} onChange={setActiveTab} scope="achievements-tab-bar" tabs={TABS} />
        </Reveal>
        <Reveal delay={80} idPrefix="achievements-content-reveal">
          <TabPanel idPrefix="achievements-screen-panel" panelKey={activeTab}>
          {activeTab === 'progress' && <ProgressTab />}
          {activeTab === 'achievements' && <AchievementsTab />}
          {activeTab === 'competitions' && <MyCompetitionsTab />}
          {activeTab === 'trophies' && <TrophyCaseTab />}
          </TabPanel>
        </Reveal>
      </ScreenCard>
    </ScrollView>
    </RevealProvider>
  );
}
