import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getMemberCalendar, getAdministeredCalendar } from '../services/calendar.js';
import { toAggregatedAssignmentModel } from '../services/normalizers.js';
import { adjacentMonths, monthRange } from '../utils/calendar-month-range.js';

// Vista agregada de calendario (Gap 11, pieza 2) — solo lectura. Cualquier
// escritura sigue pasando por hooks/use-group-calendar.js vía la pantalla
// de un grupo puntual (group-calendar-day-screen.jsx).

function memberCalendarQueryKey(userId, from, to) {
  return ['member-calendar', userId, from, to];
}

function administeredCalendarQueryKey(userId, from, to) {
  return ['administered-calendar', userId, from, to];
}

export function memberCalendarQueryOptions(userId, from, to) {
  return {
    queryKey: memberCalendarQueryKey(userId, from, to),
    queryFn: () => getMemberCalendar(userId, from, to).then((dtos) => dtos.map(toAggregatedAssignmentModel)),
    enabled: Boolean(userId && from && to),
  };
}

export function administeredCalendarQueryOptions(userId, from, to) {
  return {
    queryKey: administeredCalendarQueryKey(userId, from, to),
    queryFn: () => getAdministeredCalendar(userId, from, to).then((dtos) => dtos.map(toAggregatedAssignmentModel)),
    enabled: Boolean(userId && from && to),
  };
}

export function useMemberCalendar(userId, from, to) {
  const query = useQuery(memberCalendarQueryOptions(userId, from, to));
  return { days: query.data ?? [], loading: query.isLoading, isFetching: query.isFetching, error: query.error ?? null, refetch: query.refetch };
}

export function useAdministeredCalendar(userId, from, to) {
  const query = useQuery(administeredCalendarQueryOptions(userId, from, to));
  return { days: query.data ?? [], loading: query.isLoading, isFetching: query.isFetching, error: query.error ?? null, refetch: query.refetch };
}

// Precarga el mes anterior y siguiente al visible, mismas queryKey/queryFn
// que el hook real de arriba (para que TanStack Query las trate como el
// mismo cache) — navegar con flechas o con los selects de mes/año llega
// con el mes vecino ya tibio la mayoría de las veces.
export function usePrefetchAdjacentCalendars(kind, userId, year, month, { enabled = true } = {}) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!enabled || !userId || !year || !month) return;
    const { prev, next } = adjacentMonths(year, month);
    const queryOptions = kind === 'member' ? memberCalendarQueryOptions : administeredCalendarQueryOptions;
    for (const target of [prev, next]) {
      const { from, to } = monthRange(target.year, target.month);
      queryClient.prefetchQuery(queryOptions(userId, from, to));
    }
  }, [enabled, kind, userId, year, month, queryClient]);
}
