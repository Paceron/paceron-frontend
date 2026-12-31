import { useQueries } from '@tanstack/react-query';
import { toTeamSubscriptionModel, toTeamSubscriptionsListModel } from '../services/normalizers.js';
import { getTeamSubscription, getTeamSubscriptions } from '../services/team-subscriptions.js';
import { selectAdministeredTeams } from '../store/team-store.js';
import { runnerSubscription, sortSubscriptions, teamSubscribers } from '../utils/subscriptions.js';
import { useUpcomingPayments } from './use-payment-history.js';
import { useMyMemberTeams, useAdministeredTeams } from './use-teams.js';

const stateOf = (teams, queries) => ({
  loading: teams.loading || queries.some((query) => query.isLoading),
  failed: Boolean(teams.error) || queries.some((query) => query.isError),
  refetch: () => Promise.all([teams.refetch(), ...queries.map((query) => query.refetch())]),
});

// Los equipos que paga un corredor. Comparte la caché con la pantalla de cada cuota.
export function useRunnerSubscriptions(userId) {
  const teams = useMyMemberTeams(userId);
  const upcoming = useUpcomingPayments();
  const queries = useQueries({
    queries: teams.teams.map((team) => ({
      queryKey: ['team-subscription', userId, team.id],
      queryFn: () => getTeamSubscription(userId, team.id).then(toTeamSubscriptionModel),
    })),
  });
  const state = stateOf(teams, queries);
  return {
    ...state,
    loading: state.loading || upcoming.loading,
    items: sortSubscriptions(teams.teams.map((team, index) => runnerSubscription({
      team,
      subscription: queries[index]?.data ?? null,
      due: upcoming.items.find((item) => String(item.teamId) === team.id) ?? null,
    }))),
  };
}

// Los equipos de un entrenador, con cuántos pagan y cuántos deben.
export function useTrainerSubscriptions(userId) {
  const all = useAdministeredTeams();
  const teams = selectAdministeredTeams(all.teams, userId);
  const queries = useQueries({
    queries: teams.map((team) => ({
      queryKey: ['team-subscriptions', team.id],
      queryFn: () => getTeamSubscriptions(team.id).then(toTeamSubscriptionsListModel),
    })),
  });
  return {
    ...stateOf(all, queries),
    items: teams.map((team, index) => ({ team, ...teamSubscribers(queries[index]?.data?.members, team.maxMembers) })),
  };
}
