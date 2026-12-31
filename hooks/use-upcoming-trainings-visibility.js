import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';
import { runnerSessionQueryOptions } from './use-runner-session.js';
import { filterUpcomingTrainingsByStatus, mayHaveStarted } from '../utils/upcoming-trainings.js';
import { useToday } from './use-today.js';

// Solo se pregunta por las sesiones que pudieron empezar: con las de los
// próximos 90 días eran un pedido por sesión, y todos contestaban "no existe".
export function useUpcomingTrainingsVisibility(trainings, userId) {
  const today = useToday();
  const sessionInstanceIds = useMemo(() => {
    const ids = new Set();
    for (const training of trainings) {
      const id = training.sessionInstance?.id;
      if (id != null && mayHaveStarted(training, today)) ids.add(String(id));
    }
    return [...ids];
  }, [today, trainings]);

  const queries = useQueries({
    queries: sessionInstanceIds.map((id) => ({
      ...runnerSessionQueryOptions(id, userId),
      enabled: Boolean(userId),
    })),
  });

  const statusBySessionId = {};
  sessionInstanceIds.forEach((id, index) => {
    const status = queries[index]?.data?.status;
    if (status) statusBySessionId[id] = status;
  });

  return {
    trainings: filterUpcomingTrainingsByStatus(trainings, statusBySessionId),
    loading: Boolean(userId) && queries.some((query) => query.isLoading),
  };
}
