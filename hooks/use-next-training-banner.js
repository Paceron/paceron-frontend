import { useEffect, useMemo, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { useMemberCalendar, useAdministeredCalendar } from './use-aggregated-calendar.js';
import { runnerSessionQueryOptions } from './use-runner-session.js';
import { isClosedRunnerStatus, mayHaveStarted, upcomingTrainingsRange } from '../utils/upcoming-trainings.js';
import { useToday } from './use-today.js';
import {
  selectCancelledBefore,
  selectNextTrainingGroup,
  selectNextTrainingCandidates,
} from '../utils/next-training-banner.js';

// Cuántos días con asignaciones se consultan en el primer pase. Pedir el
// estado de `runner_session` de TODAS las candidatas de los próximos 90 días
// eran ~39 GET por carga del Home (y con `staleTime: 0`, en cada montaje),
// cuando alcanza con saber si las sesiones del primer día ya se completaron.
// Si todas lo están, se suma el día siguiente; y así hasta encontrar el día
// que de verdad es el próximo. En el caso normal es un día (1-3 sesiones).
const INITIAL_STATUS_DATE_GROUPS = 1;

export function useNextTrainingBanner(role, userId) {
  const today = useToday();
  const { from, to } = useMemo(() => upcomingTrainingsRange(), []);
  const memberQuery = useMemberCalendar(role === 'runner' ? userId : null, from, to);
  const administeredQuery = useAdministeredCalendar(role === 'trainer' ? userId : null, from, to);
  const { days, loading, isFetching, error, refetch } = role === 'trainer' ? administeredQuery : memberQuery;

  const candidates = useMemo(
    () => selectNextTrainingCandidates(days, { presencialOnly: role === 'trainer' }),
    [days, role],
  );

  const candidateDates = useMemo(() => {
    const dates = [];
    for (const day of candidates) {
      if (!dates.includes(day.date)) dates.push(day.date);
    }
    return dates;
  }, [candidates]);

  const candidateDateKey = candidateDates.join('|');
  const [dateGroups, setDateGroups] = useState(INITIAL_STATUS_DATE_GROUPS);

  useEffect(() => {
    setDateGroups(INITIAL_STATUS_DATE_GROUPS);
  }, [candidateDateKey]);

  const windowDates = useMemo(
    () => new Set(candidateDates.slice(0, dateGroups)),
    [candidateDates, dateGroups],
  );

  const sessionInstanceIds = useMemo(() => {
    if (role !== 'runner') return [];
    const ids = new Set();
    for (const day of candidates) {
      if (!windowDates.has(day.date) || !mayHaveStarted(day, today)) continue;
      const id = day.sessionInstance?.id;
      if (id != null) ids.add(String(id));
    }
    return [...ids];
  }, [candidates, role, today, windowDates]);

  const statusQueries = useQueries({
    queries: sessionInstanceIds.map((id) => runnerSessionQueryOptions(id, userId)),
  });

  const statusLoading = role === 'runner' && statusQueries.some((query) => query.isLoading);

  const statusBySessionId = useMemo(() => {
    const map = {};
    if (role === 'runner') {
      sessionInstanceIds.forEach((id, index) => {
        const status = statusQueries[index]?.data?.status;
        if (status) map[id] = status;
      });
    }
    return map;
  }, [role, sessionInstanceIds, statusQueries]);

  // Un día con todas sus sesiones cerradas no es "el próximo": se amplía la
  // ventana al día siguiente. Sin esto, acotar los estados al primer día
  // dejaría el banner vacío hasta el siguiente refetch.
  useEffect(() => {
    if (role !== 'runner' || statusLoading) return;
    if (dateGroups >= candidateDates.length) return;
    if (sessionInstanceIds.length === 0) return;
    if (!sessionInstanceIds.every((id) => isClosedRunnerStatus(statusBySessionId[id]))) return;
    setDateGroups((current) => current + 1);
  }, [candidateDates.length, dateGroups, role, sessionInstanceIds, statusBySessionId, statusLoading]);

  const nextTrainings = useMemo(
    () => selectNextTrainingGroup(candidates, statusBySessionId),
    [candidates, statusBySessionId],
  );

  const nextTraining = nextTrainings[0] ?? null;

  const cancelledSessions = useMemo(
    () => (nextTraining ? selectCancelledBefore(days, nextTraining.date) : []),
    [days, nextTraining],
  );

  // `calendarLoading` es lo único que amerita bloquear el Home: el estado por
  // sesión lo resuelve el banner con su propio spinner (ver
  // authenticated-home-screen.jsx).
  return {
    // Todo el rango pedido (90 días), para la agenda del Inicio.
    days,
    nextTraining,
    nextTrainings,
    cancelledSessions,
    loading: loading || statusLoading,
    calendarLoading: loading,
    isFetching,
    // Con datos en caché, un refresco fallido no tapa lo que ya se ve.
    error: error && days.length === 0 ? error : null,
    refetch,
  };
}
