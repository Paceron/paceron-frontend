import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getGroupCalendar as getGroupCalendarService,
  createAssignment as createAssignmentService,
  updateAssignment as updateAssignmentService,
  deleteAssignment as deleteAssignmentService,
  clearCalendarDay as clearCalendarDayService,
  stampPlan as stampPlanService,
  bulkAssignDays as bulkAssignDaysService,
  bulkClearDays as bulkClearDaysService,
  shiftCalendar as shiftCalendarService,
} from '../services/calendar.js';
import { toGroupAssignmentModel, toAssignmentPayload, toStampPayload, toBulkAssignPayload } from '../services/normalizers.js';
import { adjacentMonths, monthRange } from '../utils/calendar-month-range.js';

// Calendario de un grupo — TanStack Query, mismo criterio que
// hooks/use-sessions.js. Se pide por rango (mes visible) — GroupAssignment
// (antes GroupCalendarDay) es una tabla dispersa del lado del backend, sin
// fila = día vacío, y desde el change multi-assignment-per-day
// (2026-11-21) puede haber N asignaciones con la misma fecha.
export function useGroupCalendar(groupId, from, to) {
  const query = useQuery({
    queryKey: ['group-calendar', groupId, from, to],
    queryFn: () => getGroupCalendarService(groupId, from, to).then((dtos) => dtos.map(toGroupAssignmentModel)),
    enabled: Boolean(groupId && from && to),
  });
  return { assignments: query.data ?? [], loading: query.isLoading, isFetching: query.isFetching, error: query.error, refetch: query.refetch };
}

// Mismo criterio que usePrefetchAdjacentCalendars (hooks/use-aggregated-calendar.js)
// pero para el calendario de un único grupo.
export function usePrefetchAdjacentGroupCalendar(groupId, year, month) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!groupId || !year || !month) return;
    const { prev, next } = adjacentMonths(year, month);
    for (const target of [prev, next]) {
      const { from, to } = monthRange(target.year, target.month);
      queryClient.prefetchQuery({
        queryKey: ['group-calendar', groupId, from, to],
        queryFn: () => getGroupCalendarService(groupId, from, to).then((dtos) => dtos.map(toGroupAssignmentModel)),
      });
    }
  }, [groupId, year, month, queryClient]);
}

export function useGroupCalendarMutations(groupId) {
  const queryClient = useQueryClient();

  // Invalida por prefijo (sin from/to) — cualquier mes cacheado de este
  // grupo queda desactualizado, mismo criterio que ['sessions', ownerId].
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['group-calendar', groupId] });

  // create/update/delete por `assignmentId` en vez de `date` (§8.1/§8.2) —
  // reemplazan a upsertDay/deleteDay, sin shim de compatibilidad (ver
  // Ruling A del brief de esta tarea: los call sites de componentes que
  // todavía llamen a los exports viejos rompen a propósito, los arreglan
  // las Tareas 6/8).
  // Igual que stampPlanMutation más abajo: el 409 de colisión presencial
  // intra-grupo (Tarea 14, dejado escapar desde services/calendar.js como
  // { conflict: true, ... } en vez de lanzar, Tarea 15) se reenvía
  // estructurado en vez de colapsarlo en `{ success: false, error }` — el
  // caller (group-calendar-day-screen.jsx) necesita `conflicts` con el
  // horario de cada uno, no un string pelado.
  const createAssignmentMutation = useMutation({
    mutationFn: async ({ assignment }) => {
      try {
        const result = await createAssignmentService(groupId, toAssignmentPayload(assignment));
        if (result.conflict) {
          return { success: false, conflict: true, presencialCollision: result.presencialCollision, message: result.message, conflicts: result.conflicts };
        }
        return { success: true, assignment: toGroupAssignmentModel(result), sameTeamWarnings: result.same_team_warnings ?? [] };
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
    onSuccess: (result) => { if (result.success) invalidate(); },
  });

  const updateAssignmentMutation = useMutation({
    mutationFn: async ({ assignmentId, assignment }) => {
      try {
        const result = await updateAssignmentService(groupId, assignmentId, toAssignmentPayload(assignment));
        if (result.conflict) {
          return { success: false, conflict: true, presencialCollision: result.presencialCollision, message: result.message, conflicts: result.conflicts };
        }
        return { success: true, assignment: toGroupAssignmentModel(result), sameTeamWarnings: result.same_team_warnings ?? [] };
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
    onSuccess: (result) => { if (result.success) invalidate(); },
  });

  const deleteAssignmentMutation = useMutation({
    mutationFn: async ({ assignmentId }) => {
      try {
        await deleteAssignmentService(groupId, assignmentId);
        return { success: true };
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
    onSuccess: (result) => { if (result.success) invalidate(); },
  });

  // Vacía TODAS las asignaciones de la fecha — ruta sin cambios (§8.1).
  const clearDayMutation = useMutation({
    mutationFn: async ({ date }) => {
      try {
        await clearCalendarDayService(groupId, date);
        return { success: true };
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
    onSuccess: (result) => { if (result.success) invalidate(); },
  });

  const stampPlanMutation = useMutation({
    mutationFn: async ({ planId, startDate, force, excludeDates }) => {
      try {
        const result = await stampPlanService(groupId, toStampPayload({ planId, startDate, force, excludeDates }));
        if (result.conflict) {
          return { success: false, conflict: true, presencialCollision: result.presencialCollision, message: result.message, dates: result.dates, conflicts: result.conflicts };
        }
        return { success: true, assignments: result.days.map(toGroupAssignmentModel), sameTeamWarnings: result.sameTeamWarnings };
      } catch (error) {
        return { success: false, conflict: false, error: error.message };
      }
    },
    onSuccess: (result) => { if (result.success) invalidate(); },
  });

  const bulkAssignMutation = useMutation({
    mutationFn: async ({ dates, day }) => {
      try {
        const result = await bulkAssignDaysService(groupId, toBulkAssignPayload({ dates, day }));
        return { success: true, assignments: result.days.map(toGroupAssignmentModel), sameTeamWarnings: result.sameTeamWarnings };
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
    onSuccess: (result) => { if (result.success) invalidate(); },
  });

  const bulkClearMutation = useMutation({
    mutationFn: async ({ dates }) => {
      try {
        await bulkClearDaysService(groupId, dates);
        return { success: true };
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
    onSuccess: (result) => { if (result.success) invalidate(); },
  });

  const shiftCalendarMutation = useMutation({
    mutationFn: async ({ fromDate, days }) => {
      try {
        const result = await shiftCalendarService(groupId, { from_date: fromDate, days });
        if (result.conflict) return { success: false, conflict: true, message: result.message };
        return { success: true, assignments: result.days.map(toGroupAssignmentModel), sameTeamWarnings: result.sameTeamWarnings };
      } catch (error) {
        return { success: false, conflict: false, error: error.message };
      }
    },
    onSuccess: (result) => { if (result.success) invalidate(); },
  });

  return {
    createAssignment: createAssignmentMutation.mutateAsync,
    isCreating: createAssignmentMutation.isPending,
    updateAssignment: updateAssignmentMutation.mutateAsync,
    isUpdating: updateAssignmentMutation.isPending,
    deleteAssignment: deleteAssignmentMutation.mutateAsync,
    isDeleting: deleteAssignmentMutation.isPending,
    clearDay: clearDayMutation.mutateAsync,
    isClearingDay: clearDayMutation.isPending,
    stampPlan: stampPlanMutation.mutateAsync,
    isStamping: stampPlanMutation.isPending,
    bulkAssign: bulkAssignMutation.mutateAsync,
    isBulkAssigning: bulkAssignMutation.isPending,
    bulkClear: bulkClearMutation.mutateAsync,
    isBulkClearing: bulkClearMutation.isPending,
    shiftCalendar: shiftCalendarMutation.mutateAsync,
    isShifting: shiftCalendarMutation.isPending,
  };
}
