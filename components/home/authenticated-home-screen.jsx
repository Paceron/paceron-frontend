import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from '@react-navigation/native';
import { useAuthStore } from '../../store/auth-store.js';
import { useUser } from '../../hooks/use-user.js';
import { useThemeColors } from '../../theme/colors.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { isWeb, isMobile } from '../../utils/platform.js';
import { useToday } from '../../hooks/use-today.js';
import { dateOfDay } from '../../utils/calendar-today.js';
import { useNextTrainingBanner } from '../../hooks/use-next-training-banner.js';
import { useRunnerKpis } from '../../hooks/use-runner-kpis.js';
import { useTrainerHomeKpis } from '../../hooks/use-trainer-home-kpis.js';
import { NextTrainingBannerView } from './next-training-banner.jsx';
import { HomeReveal, HomeRevealProvider } from './home-reveal.jsx';
import { HomeLayoutSkeleton } from './home-layout-skeleton.jsx';
import { StreakBanner } from './streak-banner.jsx';
import { AchievementHighlightCard } from './achievement-highlight-card.jsx';
import { RunnerKpisCard } from './runner-kpis-card.jsx';
import { HomePendingCard } from './home-pending-card.jsx';
import { HomeAfterCard, HomeWeekCard } from './home-schedule-cards.jsx';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { buildHomeAfter, buildHomeWeek } from '../../utils/home-week.js';
import { formatLongDate } from '../../utils/format-long-date.js';
import { PAYMENT_HISTORY_KEYS } from '../../hooks/use-payment-history.js';
import { ACTIVITY_COMPARISON_KEYS } from '../../hooks/use-activity-comparison.js';
import { CompetitionsPreviewCard } from './competitions-preview-card.jsx';
import { RecentTrainingsCard } from './recent-trainings-card.jsx';
import { TrainerHomeKpisCard } from './trainer-home-kpis-card.jsx';
import { trainerHomeKpisPrefix } from '../../utils/trainer-home-kpis.js';

export function AuthenticatedHomeScreen() {
  const colors = useThemeColors();
  const userId = useAuthStore((s) => s.userId);
  const activeRole = useAuthStore((s) => s.activeRole);
  const { user, loading: userLoading } = useUser(userId);
  const firstName = user?.name || '';
  const today = useToday();
  const nextTrainingState = useNextTrainingBanner(activeRole, userId);
  const runnerKpis = useRunnerKpis({
    enabled: activeRole === 'runner' && Boolean(userId),
    period: 'month',
    referenceDate: today,
    tab: 'general',
  });
  const trainerKpis = useTrainerHomeKpis({
    enabled: activeRole === 'trainer' && Boolean(userId),
    period: 'month',
    referenceDate: today,
  });
  const kpiLoading = activeRole === 'trainer' ? trainerKpis.loading : runnerKpis.loading;
  // El estado de `runner_session` por sesión (una consulta por cada
  // entrenamiento de los próximos 90 días) NO bloquea el Home: lo resuelve
  // el banner con su propio spinner. Mientras estuvo acá, el Home quedaba
  // tapado por el overlay hasta que terminaban decenas de GET, y las cards
  // de racha/logros/cuotas/competencias no se veían ni con sus datos listos.
  // Ver el riesgo documentado en
  // docs/superpowers/specs/2026-11-20-home-loading-and-entry-reveal-design.md.
  const criticalLoading = Boolean(userId) && (userLoading || nextTrainingState.calendarLoading || kpiLoading);
  const [revealState, setRevealState] = useState({ phase: 'hidden', revealKey: 0 });
  const criticalLoadingRef = useRef(criticalLoading);
  criticalLoadingRef.current = criticalLoading;

  useEffect(() => {
    if (criticalLoading) {
      setRevealState((current) => (current.phase === 'hidden' ? current : { ...current, phase: 'hidden' }));
      return undefined;
    }

    const timer = setTimeout(() => {
      setRevealState((current) => (
        current.phase === 'hidden'
          ? { phase: 'load', revealKey: current.revealKey + 1 }
          : current
      ));
    }, 200);

    return () => clearTimeout(timer);
  }, [criticalLoading]);

  const loadingVisible = revealState.phase === 'hidden';

  const wide = useContentIsWide();
  const agendaDays = nextTrainingState.days;
  const week = useMemo(() => buildHomeWeek(agendaDays), [agendaDays]);
  const after = useMemo(
    () => buildHomeAfter(agendaDays, nextTrainingState.nextTrainings.map((t) => t.id)),
    [agendaDays, nextTrainingState.nextTrainings],
  );
  // Dos tercios y un tercio; en angosto, una debajo de la otra.
  const columns = (main, side) => (
    <View className={wide ? 'flex-row gap-4' : 'gap-4'} nativeID="authenticated-home-screen-columns" testID="authenticated-home-screen-columns">
      <View className="min-w-0" nativeID="authenticated-home-screen-column-main" style={wide ? { flex: 2 } : undefined} testID="authenticated-home-screen-column-main">{main}</View>
      <View className="min-w-0" nativeID="authenticated-home-screen-column-side" style={wide ? { flex: 1 } : undefined} testID="authenticated-home-screen-column-side">{side}</View>
    </View>
  );

  const queryClient = useQueryClient();
  // Invalida calendario/user siempre; streaks/achievements solo tienen
  // sentido si la card de gamificación está montada (ver guard de
  // `activeRole === 'runner'` más abajo) -- invalidar esas queries para un
  // entrenador sería trabajo sin efecto visible, nadie las lee.
  const { refreshing, onRefresh } = usePullToRefresh(() => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['member-calendar'] }),
    queryClient.invalidateQueries({ queryKey: ['administered-calendar'] }),
    queryClient.invalidateQueries({ queryKey: ['user', userId] }),
    queryClient.invalidateQueries({ queryKey: PAYMENT_HISTORY_KEYS.upcoming(userId) }),
    ...(activeRole === 'runner' ? [
      queryClient.invalidateQueries({ queryKey: ['streaks', userId] }),
      queryClient.invalidateQueries({ queryKey: ['achievements', userId] }),
      queryClient.invalidateQueries({ queryKey: ['runner-kpis'] }),
      // Bug real reportado 2026-11-08: CompetitionsPreviewCard/RecentTrainingsCard
      // (los dos últimos widgets agregados a este Home) nunca se habían
      // sumado acá -- pull-to-refresh los dejaba con datos viejos (ej. una
      // competencia nueva donde recién lo agregaron no aparecía hasta
      // recargar la app entera).
      queryClient.invalidateQueries({ queryKey: ['competitions'] }),
      queryClient.invalidateQueries({ queryKey: ACTIVITY_COMPARISON_KEYS.list(userId) }),
    ] : []),
    ...(activeRole === 'trainer' ? [
      queryClient.invalidateQueries({ queryKey: trainerHomeKpisPrefix(userId) }),
    ] : []),
  ]));

  const refreshGamification = useCallback(() => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['streaks', userId] }),
    queryClient.invalidateQueries({ queryKey: ['achievements', userId] }),
    queryClient.invalidateQueries({ queryKey: ['achievements-catalog'] }),
  ]), [queryClient, userId]);

  const hasFocusedOnce = useRef(false);
  useFocusEffect(useCallback(() => {
    if (!hasFocusedOnce.current) {
      hasFocusedOnce.current = true;
      return;
    }
    if (criticalLoadingRef.current) return;
    setRevealState((current) => ({ phase: 'return', revealKey: current.revealKey + 1 }));
    if (activeRole === 'runner') {
      refreshGamification();
    }
  }, [activeRole, refreshGamification]));

  return (
    <View className="flex-1" nativeID="authenticated-home-screen-shell" testID="authenticated-home-screen-shell">
      <ScrollView
        className="flex-1 bg-paper dark:bg-ink"
        contentContainerClassName="px-4 py-6"
        nativeID="authenticated-home-screen-root"
        refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.accent} /> : undefined}
        testID="authenticated-home-screen-root"
      >
        <HomeRevealProvider phase={revealState.phase} revealKey={revealState.revealKey}>
          <View
            accessibilityElementsHidden={loadingVisible}
            className={`w-full gap-4 self-center ${isWeb ? 'max-w-[1280px]' : ''}`}
            importantForAccessibility={loadingVisible ? 'no-hide-descendants' : 'auto'}
            nativeID="authenticated-home-screen-container"
            testID="authenticated-home-screen-container"
          >
            <HomeReveal idPrefix="authenticated-home-greeting-reveal">
              <View className="flex-row flex-wrap items-baseline justify-between gap-x-4 gap-y-1" nativeID="authenticated-home-screen-heading" testID="authenticated-home-screen-heading">
                <Text
                  accessibilityRole="header"
                  className="text-2xl text-on-light dark:text-white"
                  nativeID="authenticated-home-screen-greeting"
                  style={{ fontFamily: 'Orbitron_700Bold' }}
                  testID="authenticated-home-screen-greeting"
                >
                  {firstName ? `Hola, ${firstName}` : 'Bienvenido a Paceron'}
                </Text>
                <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID="authenticated-home-screen-date" testID="authenticated-home-screen-date">{formatLongDate(dateOfDay(today))}</Text>
              </View>
            </HomeReveal>
            <NextTrainingBannerView state={nextTrainingState} />
            <HomePendingCard days={nextTrainingState.days} />
            {activeRole === 'trainer' ? (
              <>
                {/* Sin calendario, la semana diría "Libre": el aviso del error va en el banner. */}
                {nextTrainingState.error ? null : (
                  <HomeReveal delay={60} idPrefix="authenticated-home-agenda-reveal">
                    {columns(<HomeWeekCard week={week} />, <HomeAfterCard items={after} />)}
                  </HomeReveal>
                )}
                <HomeReveal delay={80} idPrefix="authenticated-home-trainer-kpis-reveal">
                  <TrainerHomeKpisCard />
                </HomeReveal>
              </>
            ) : null}
            {/* Gamificación es un módulo pensado para corredores -- oculto
                para entrenador a propósito (pedido real, 2026-10-15),
                reversible: solo este guard de `activeRole`. */}
            {activeRole === 'runner' && columns(
              <View className="gap-4" nativeID="authenticated-home-screen-main" testID="authenticated-home-screen-main">
                <HomeReveal delay={60} idPrefix="authenticated-home-runner-kpis-reveal"><RunnerKpisCard /></HomeReveal>
                {nextTrainingState.error ? null : <HomeReveal delay={80} idPrefix="authenticated-home-agenda-reveal"><HomeWeekCard week={week} /></HomeReveal>}
                <RecentTrainingsCard />
              </View>,
              <View className="gap-4" nativeID="authenticated-home-screen-side" testID="authenticated-home-screen-side">
                <StreakBanner daysCount={7} />
                <AchievementHighlightCard />
                <CompetitionsPreviewCard />
              </View>,
            )}
          </View>
        </HomeRevealProvider>
      </ScrollView>
      <HomeLayoutSkeleton role={activeRole} visible={loadingVisible} />
    </View>
  );
}
