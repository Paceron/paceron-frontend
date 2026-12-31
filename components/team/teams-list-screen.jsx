import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { isMobile } from '../../utils/platform.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useUser, usePermissions } from '../../hooks/use-user.js';
import { selectAdministeredTeams } from '../../store/team-store.js';
import { useAdministeredTeams, useMyMemberTeams } from '../../hooks/use-teams.js';
import { useTeamsJoinRequestsMap } from '../../hooks/use-join-requests.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { AvatarPicker } from '../shared/avatar-picker.jsx';
import { RequireAuth } from '../guards/require-auth.jsx';
import { getProvinceName } from '../../data/locations.js';
import { Button } from '../shared/button.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';
import { StatusTag } from '../shared/status-tag.jsx';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { ScreenCard } from '../shared/screen-card.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';

function TeamCard({ team, onPress, pendingCount, wide }) {
  const colors = useThemeColors();
  const id = `teams-list-team-${team.id}`;
  const place = [team.city, team.province ? getProvinceName(team.country, team.province) : null].filter(Boolean).join(', ');
  return (
    <View className={wide ? 'w-1/2 p-2' : 'w-full py-1.5'} nativeID={`${id}-slot`} testID={`${id}-slot`}>
      <Pressable
        accessibilityLabel={`Ver ${team.name}`}
        accessibilityRole="button"
        className="min-h-[84px] flex-row items-center gap-4 rounded-2xl border border-line-light bg-surface-light p-4 hover:bg-surface-light-2 active:bg-surface-light-3 dark:border-slate-800 dark:bg-surface dark:hover:bg-surface-2 dark:active:bg-surface-3"
        nativeID={id}
        onPress={onPress}
        testID={id}
      >
        <AvatarPicker idPrefix={`${id}-avatar`} placeholder="team" size={48} uri={team.iconUrl} />
        <View className="min-w-0 flex-1" nativeID={`${id}-text`} testID={`${id}-text`}>
          <Text className="text-base font-bold text-on-light dark:text-white" nativeID={`${id}-name`} numberOfLines={1} testID={`${id}-name`}>{team.name}</Text>
          {place ? <Text className="mt-0.5 text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-place`} numberOfLines={1} testID={`${id}-place`}>{place}</Text> : null}
        </View>
        {pendingCount > 0 ? <StatusTag idPrefix={`${id}-pending`} label={pendingCount === 1 ? '1 solicitud' : `${pendingCount} solicitudes`} tone="warn" /> : null}
        <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-right" size={20} />
      </Pressable>
    </View>
  );
}

function TeamsListScreenContent() {
  const router = useRouter();
  const colors = useThemeColors();
  const wide = useContentIsWide();
  const userId = useAuthStore((s) => s.userId);
  const { user } = useUser(userId);
  const { roles } = usePermissions(userId);
  const hasTrainerRole = roles.some((r) => r.name === 'entrenador');
  const activeRole = useAuthStore((s) => s.activeRole);
  const canCreateTeam = hasTrainerRole && activeRole === 'trainer';
  const { teams, loading: loadingTeams, error: teamsError, refetch: refetchTeams, fetching: fetchingTeams } = useAdministeredTeams();
  const { teams: myMemberTeams, loading: loadingMyMemberTeams, error: myTeamsError, refetch: refetchMyTeams, fetching: fetchingMyTeams } = useMyMemberTeams(activeRole === 'runner' ? user?.userId : null);
  const administeredTeams = selectAdministeredTeams(teams, user?.userId);
  // Como entrenador ve los equipos que administra; como corredor, los que
  // integra — dos fuentes distintas (ver hooks/use-teams.js#useMyMemberTeams).
  const myTeams = activeRole === 'trainer' ? administeredTeams : myMemberTeams;
  const { byTeamId: pendingRequestsByTeamId } = useTeamsJoinRequestsMap(activeRole === 'trainer' ? administeredTeams.map((t) => t.id) : []);
  const loading = activeRole === 'trainer' ? loadingTeams : loadingMyMemberTeams;
  const loadError = activeRole === 'trainer' ? teamsError : myTeamsError;

  const queryClient = useQueryClient();
  const { refreshing, onRefresh } = usePullToRefresh(() => Promise.all([
    queryClient.invalidateQueries({ queryKey: activeRole === 'trainer' ? ['teams'] : ['teams-mine', user?.userId] }),
    queryClient.invalidateQueries({ queryKey: ['join-requests-team'] }),
  ]));

  return (
    <PageReveal idPrefix="teams-list-screen-page-reveal">
    <ScrollView
      className="flex-1 bg-paper dark:bg-ink"
      contentContainerClassName="px-4 py-6"
      nativeID="teams-list-screen-scroll"
      refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.accent} /> : undefined}
      showsVerticalScrollIndicator={false}
      testID="teams-list-screen-scroll"
    >
      <ScreenCard maxWidthClassName="max-w-[1280px]" nativeID="teams-list-screen-container" testID="teams-list-screen-container">
        <ScreenHeader
          actions={canCreateTeam ? (
            <Button icon="plus" idPrefix="teams-list-create-button" label="Crear equipo" level="primary" onPress={() => router.push('/teams/create')} />
          ) : activeRole === 'runner' ? (
            <Button icon="magnify" idPrefix="teams-list-search-button" label="Buscar equipos" level="primary" onPress={() => router.push('/teams/search')} />
          ) : null}
          idPrefix="teams-list-screen"
          subtitle={activeRole === 'trainer' ? 'Los que administrás' : 'En los que participás'}
          title="Mis equipos"
        />
        {loading ? (
          <View className={wide ? '-m-2 flex-row flex-wrap' : ''} nativeID="teams-list-loading" testID="teams-list-loading">
            {[0, 1, 2].map((i) => (
              <View className={wide ? 'w-1/2 p-2' : 'py-1.5'} key={i} nativeID={`teams-list-loading-row-${i}`} testID={`teams-list-loading-row-${i}`}>
                <SkeletonBlock height={84} nativeID={`teams-list-loading-row-${i}-card`} rounded="rounded-2xl" testID={`teams-list-loading-row-${i}-card`} width="100%" />
              </View>
            ))}
          </View>
        ) : loadError && myTeams.length === 0 ? (
          <ErrorState
            idPrefix="teams-list-error"
            message="No pudimos cargar tus equipos."
            onRetry={activeRole === 'trainer' ? refetchTeams : refetchMyTeams}
            retrying={activeRole === 'trainer' ? fetchingTeams : fetchingMyTeams}
          />
        ) : myTeams.length === 0 ? (
          <View className="items-center gap-3 rounded-2xl border border-line-light bg-surface-light px-4 py-10 dark:border-slate-800 dark:bg-surface" nativeID="teams-list-empty" testID="teams-list-empty">
            <Text className="text-center text-sm text-muted-light dark:text-slate-400" nativeID="teams-list-empty-label" testID="teams-list-empty-label">
              {activeRole === 'trainer' ? 'Todavía no administrás ningún equipo.' : 'Todavía no participás de ningún equipo.'}
            </Text>
            <Button
              idPrefix="teams-list-empty-action"
              label={canCreateTeam ? 'Crear el primero' : 'Buscar equipos'}
              level="tonal"
              onPress={() => router.push(canCreateTeam ? '/teams/create' : '/teams/search')}
            />
          </View>
        ) : (
          <View className={wide ? '-m-2 flex-row flex-wrap' : '-my-1.5'} nativeID="teams-list-list" testID="teams-list-list">
            {myTeams.map((team) => (
              <TeamCard
                key={team.id}
                onPress={() => router.push(`/teams/${team.id}`)}
                pendingCount={(pendingRequestsByTeamId.get(team.id) ?? []).length}
                team={team}
                wide={wide}
              />
            ))}
          </View>
        )}
      </ScreenCard>
    </ScrollView>
    </PageReveal>
  );
}

export function TeamsListScreen() {
  return (
    <RequireAuth>
      <TeamsListScreenContent />
    </RequireAuth>
  );
}
