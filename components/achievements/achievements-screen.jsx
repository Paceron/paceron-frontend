import { useEffect, useRef } from 'react';
import { RefreshControl, ScrollView } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { TabBar } from '../shared/tab-bar.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { Reveal, RevealProvider } from '../shared/reveal.jsx';
import { usePageReveal } from '../../hooks/use-page-reveal.js';
import { StreaksTab } from './streaks-tab.jsx';
import { AchievementsTab } from './achievements-tab.jsx';
import { TrophyCaseTab } from './trophy-case-tab.jsx';
import { MyCompetitionsTab } from './my-competitions-tab.jsx';
import { useGamificationBadge } from '../../hooks/use-gamification-badge.js';
import { useAchievementsTabStore } from '../../store/achievements-tab-store.js';
import { useAuthStore } from '../../store/auth-store.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { isMobile } from '../../utils/platform.js';
import { useThemeColors } from '../../theme/colors.js';

// Hub de gamificación con pestañas. 'achievements'/'trophies' comparten la
// misma `section` de Gap 34 ('achievements') -- logros y vitrina son una
// sola sección a efectos del punto rojo, aunque sean 2 pestañas.
const TABS = [
  { id: 'streaks', label: 'Rachas', icon: 'fire' },
  { id: 'achievements', label: 'Logros', icon: 'medal-outline' },
  { id: 'competitions', label: 'Competencias', icon: 'sword-cross' },
  { id: 'trophies', label: 'Vitrina', icon: 'trophy' },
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
    queryClient.invalidateQueries({ queryKey: ['stamps', userId] }),
    queryClient.invalidateQueries({ queryKey: ['teams-mine', userId] }),
    queryClient.invalidateQueries({ queryKey: ['competitions'] }),
  ]));

  // Marca la sección correspondiente como vista la primera vez que se
  // entra a cada pestaña en esta sesión de pantalla (un Set, no un boolean
  // -- hay 2 secciones distintas: 'streaks' y 'achievements'). Como
  // `activeTab` arranca en 'streaks', el ack de rachas sigue disparando
  // al montar, igual que en Spec 1.
  useEffect(() => {
    if (ackedSections.current.has(activeTab)) return;
    ackedSections.current.add(activeTab);
    const section = activeTab === 'streaks' ? 'streaks' : activeTab === 'competitions' ? 'competitions' : 'achievements';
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
      <ScreenCard maxWidthClassName="max-w-[1080px]" nativeID="achievements-screen-container" testID="achievements-screen-container">
        <Reveal idPrefix="achievements-header-reveal">
          <ScreenHeader className="mb-6" idPrefix="achievements-screen" title="Logros" />
        </Reveal>
        <Reveal delay={40} idPrefix="achievements-tabs-reveal">
          <TabBar active={activeTab} onChange={setActiveTab} scope="achievements-tab-bar" tabs={TABS} />
        </Reveal>
        <Reveal delay={80} idPrefix="achievements-content-reveal">
          {activeTab === 'streaks' && <StreaksTab />}
          {activeTab === 'achievements' && <AchievementsTab />}
          {activeTab === 'competitions' && <MyCompetitionsTab />}
          {activeTab === 'trophies' && <TrophyCaseTab />}
        </Reveal>
      </ScreenCard>
    </ScrollView>
    </RevealProvider>
  );
}
