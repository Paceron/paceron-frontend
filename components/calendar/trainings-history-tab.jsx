import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { useAuthStore } from '../../store/auth-store.js';
import { useSessionReviewStore } from '../../store/session-review-store.js';
import { useTrainingsHistoryFiltersStore } from '../../store/trainings-history-filters-store.js';
import { useAdministeredTeams, useMyMemberTeams } from '../../hooks/use-teams.js';
import { useGroups } from '../../hooks/use-groups.js';
import { selectAdministeredTeams } from '../../store/team-store.js';
import { useTrainingsHistory, useDeleteWorkoutFeedbackMutation } from '../../hooks/use-trainings-history.js';
import { buildDateRangeFilters } from '../../utils/trainings-history-filters.js';
import { buildReviewSlotNavParams } from '../../utils/review-slot-nav.js';
import { completeSessionGroups, groupHistoryItemsBySession } from '../../utils/trainings-history-grouping.js';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { DateField } from '../forms/fields.jsx';
import { FilterPanel } from '../shared/filter-panel.jsx';
import { AnimatedDropdown } from '../shared/animated-dropdown.jsx';
import { historyColumns, TrainingsHistoryRow } from './trainings-history-row.jsx';
import { TrainingsHistoryRowMenu } from './trainings-history-row-menu.jsx';
import { BulkDeleteFeedbackModal } from './bulk-delete-feedback-modal.jsx';
import { TrainingsHistorySkeleton } from './trainings-history-skeleton.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { Button } from '../shared/button.jsx';

// El historial se navega por SESIÓN (ver trainings-history-grouping.js), así
// que "ordenar por serie/ejercicio" dejó de tener sentido -- el único eje
// real es la fecha de la sesión, con el toggle de orden de siempre.
const HISTORY_SORT = 'feedback_date';

export function TrainingsHistoryTab({ role }) {
  const wide = useContentIsWide();
  const router = useRouter();
  const userId = useAuthStore((s) => s.userId);
  const setReviewSlot = useSessionReviewStore((s) => s.setReviewSlot);
  const containerRef = useRef(null);

  const { teams: myTeams } = useMyMemberTeams(role === 'runner' ? userId : null);
  const { teams: allTeams } = useAdministeredTeams();
  const administeredTeams = role === 'trainer' ? selectAdministeredTeams(allTeams, userId) : [];
  const teamOptions = role === 'trainer' ? administeredTeams : myTeams;

  const filterTeamId = useTrainingsHistoryFiltersStore((s) => s.teamId);
  const setFilterTeamId = useTrainingsHistoryFiltersStore((s) => s.setTeamId);
  const filterGroupId = useTrainingsHistoryFiltersStore((s) => s.groupId);
  const setFilterGroupId = useTrainingsHistoryFiltersStore((s) => s.setGroupId);
  const dateFromInput = useTrainingsHistoryFiltersStore((s) => s.dateFromInput);
  const setDateFromInput = useTrainingsHistoryFiltersStore((s) => s.setDateFromInput);
  const dateToInput = useTrainingsHistoryFiltersStore((s) => s.dateToInput);
  const setDateToInput = useTrainingsHistoryFiltersStore((s) => s.setDateToInput);
  const order = useTrainingsHistoryFiltersStore((s) => s.order);
  const toggleOrder = useTrainingsHistoryFiltersStore((s) => s.toggleOrder);
  const filterExerciseId = useTrainingsHistoryFiltersStore((s) => s.exerciseId);
  const setFilterExerciseId = useTrainingsHistoryFiltersStore((s) => s.setExerciseId);
  const filterAthleteId = useTrainingsHistoryFiltersStore((s) => s.athleteId);
  const setFilterAthleteId = useTrainingsHistoryFiltersStore((s) => s.setAthleteId);
  const clearFilters = useTrainingsHistoryFiltersStore((s) => s.clearFilters);

  const { groups: groupOptions } = useGroups(role === 'trainer' ? filterTeamId : null, userId);
  const { dateFrom, dateTo, error: dateRangeError } = buildDateRangeFilters(dateFromInput, dateToInput);

  const handleTeamChange = (teamId) => {
    setFilterTeamId(teamId);
  };

  const filters = {
    teamId: filterTeamId || null,
    groupId: filterGroupId || null,
    dateFrom,
    dateTo,
    exerciseId: filterExerciseId || null,
    athleteUserId: role === 'trainer' ? (filterAthleteId || null) : null,
    sort: HISTORY_SORT,
    order,
  };

  const { items, hasMore, availableAthletes, availableExercises, loading, isFetching, error, refetch, loadMore } = useTrainingsHistory(role, userId, filters);
  const { deleteFeedback } = useDeleteWorkoutFeedbackMutation(role, userId, filters);
  const sessionGroups = completeSessionGroups(groupHistoryItemsBySession(items), hasMore);
  const showSkeleton = loading || (isFetching && sessionGroups.length === 0);
  const activeFilterCount = [filterTeamId, filterGroupId, dateFromInput, dateToInput, filterExerciseId, filterAthleteId].filter(Boolean).length;
  const showSecondaryFilters = showSkeleton || sessionGroups.length > 0;

  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [rowMenu, setRowMenu] = useState(null); // { anchor, group } | null
  const [bulkDeleteVisible, setBulkDeleteVisible] = useState(false);

  const handleOpenRowMenu = (anchor, group) => setRowMenu({ anchor, group });
  const handleCloseRowMenu = () => setRowMenu(null);

  const handleToggleSelected = (groupId) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId); else next.add(groupId);
      return next;
    });
  };

  const handleSelectFromMenu = () => {
    const groupId = rowMenu.group.id;
    handleCloseRowMenu();
    setSelectionMode(true);
    setSelectedIds(new Set([groupId]));
  };

  const handleDeleteFromMenu = () => {
    const groupId = rowMenu.group.id;
    handleCloseRowMenu();
    setSelectedIds(new Set([groupId]));
    setBulkDeleteVisible(true);
  };

  // Comparar planificado vs realizado (Gap 35), solo para el corredor: el
  // detalle de la sesión de esta fila, o el resumen del rango con los filtros
  // que ya tiene el historial (la pantalla los toma del store).
  const handleCompareFromMenu = () => {
    const { group } = rowMenu;
    handleCloseRowMenu();
    router.push({ pathname: '/training-comparison/session', params: { sessionInstanceId: group.sessionInstanceId, date: group.date } });
  };

  const handleExitSelection = () => {
    setSelectionMode(false);
    setSelectedIds(new Set());
  };

  const handleOpenReview = (group) => {
    const slot = {
      sessionInstanceId: group.sessionInstanceId,
      date: group.date,
      sessionName: group.sessionName,
      role: role === 'trainer' ? 'trainer' : 'runner',
      athleteUserId: group.athleteUserId,
      mode: 'review',
      teamId: group.teamId,
      teamName: group.teamName,
      groupName: group.groupName,
    };
    setReviewSlot(slot);
    router.push({ pathname: '/training-session-review', params: buildReviewSlotNavParams(slot) });
  };

  const handleBulkDelete = async () => {
    const selectedGroups = sessionGroups.filter((g) => selectedIds.has(g.id));
    const ids = selectedGroups.flatMap((g) => g.itemIds);
    const results = await Promise.all(ids.map((id) => deleteFeedback(id)));
    const failed = results.filter((r) => !r.success).length;
    setBulkDeleteVisible(false);
    handleExitSelection();
    if (failed > 0) {
      Toast.show({ type: 'error', text1: 'Algunas sesiones no se pudieron eliminar', text2: `${failed} de ${ids.length} registros fallaron.` });
      return;
    }
    Toast.show({ type: 'success', text1: `${selectedGroups.length} sesión${selectedGroups.length === 1 ? '' : 'es'} eliminada${selectedGroups.length === 1 ? '' : 's'}` });
  };

  return (
    <View className="relative flex-1" nativeID="trainings-history-tab-root" ref={containerRef} testID="trainings-history-tab-root">
      <FilterPanel count={activeFilterCount} idPrefix="trainings-history-tab-filter" loading={loading} onClear={clearFilters} trailing={(
        <>
          <Button icon={order === 'desc' ? 'sort-descending' : 'sort-ascending'} idPrefix="trainings-history-tab-order-toggle" accessibilityLabel={order === 'desc' ? 'Más recientes primero' : 'Más antiguas primero'} label={wide ? (order === 'desc' ? 'Más recientes primero' : 'Más antiguas primero') : null} level="outline" onPress={toggleOrder} />
          {role === 'runner' ? <Button accessibilityLabel="Comparar entrenamientos planificados y realizados" className="ml-auto" icon="scale-balance" idPrefix="trainings-history-tab-compare-button" label={wide ? 'Comparar con lo planificado' : 'Comparar'} level="tonal" onPress={() => router.push('/training-comparison')} /> : null}
        </>
      )}>
        <View className="min-w-[140px] flex-1" nativeID="trainings-history-tab-filter-team-wrapper" testID="trainings-history-tab-filter-team-wrapper">
          <ResponsiveSelectField
            dense
            disabled={teamOptions.length === 0}
            hideErrorRow
            label="Equipo"
            onChange={handleTeamChange}
            options={teamOptions.map((t) => ({ id: t.id, name: t.name }))}
            placeholder={role === 'trainer' ? 'Elegí un equipo' : 'Todos los equipos'}
            value={filterTeamId}
          />
        </View>
        {role === 'trainer' && (
          <View className="min-w-[140px] flex-1" nativeID="trainings-history-tab-filter-group-wrapper" testID="trainings-history-tab-filter-group-wrapper">
            <ResponsiveSelectField
              dense
              disabled={!filterTeamId || groupOptions.length === 0}
              hideErrorRow
              label="Grupo"
              onChange={setFilterGroupId}
              options={groupOptions.map((g) => ({ id: g.id, name: g.name }))}
              placeholder="Todos los grupos"
              value={filterGroupId}
            />
          </View>
        )}
        <View className="min-w-[280px] flex-1 flex-row gap-2" nativeID="trainings-history-tab-filter-date-range-wrapper" testID="trainings-history-tab-filter-date-range-wrapper">
          <View className="flex-1" nativeID="trainings-history-tab-filter-date-from-wrapper" testID="trainings-history-tab-filter-date-from-wrapper">
            <DateField dense hideErrorRow label="Desde" onChange={setDateFromInput} value={dateFromInput} />
          </View>
          <View className="flex-1" nativeID="trainings-history-tab-filter-date-to-wrapper" testID="trainings-history-tab-filter-date-to-wrapper">
            <DateField dense hideErrorRow label="Hasta" onChange={setDateToInput} value={dateToInput} />
          </View>
        </View>
        {showSecondaryFilters && (
          <>
            <View className="min-w-[140px] flex-1" nativeID="trainings-history-tab-filter-exercise-wrapper" testID="trainings-history-tab-filter-exercise-wrapper">
              <ResponsiveSelectField
                dense
                disabled={showSkeleton && availableExercises.length === 0}
                hideErrorRow
                label="Ejercicio"
                onChange={setFilterExerciseId}
                options={availableExercises}
                placeholder={showSkeleton && availableExercises.length === 0 ? 'Cargando…' : 'Todos'}
                value={filterExerciseId}
              />
            </View>
            {role === 'trainer' && (
              <View className="min-w-[140px] flex-1" nativeID="trainings-history-tab-filter-athlete-wrapper" testID="trainings-history-tab-filter-athlete-wrapper">
                <ResponsiveSelectField
                  dense
                  disabled={showSkeleton && availableAthletes.length === 0}
                  hideErrorRow
                  label="Corredor"
                  onChange={setFilterAthleteId}
                  options={availableAthletes}
                  placeholder={showSkeleton && availableAthletes.length === 0 ? 'Cargando…' : 'Todos'}
                  value={filterAthleteId}
                />
              </View>
            )}
          </>
        )}
      </FilterPanel>

      {dateRangeError && (
        <Text className="mb-3 text-xs text-rose-700 dark:text-rose-400" nativeID="trainings-history-tab-date-range-error" testID="trainings-history-tab-date-range-error">
          {dateRangeError}
        </Text>
      )}

      {selectionMode ? (
        <View className="mb-3 flex-row flex-wrap items-center gap-2 rounded-2xl border border-line-light bg-surface-light px-4 py-2.5 dark:border-slate-800 dark:bg-surface" nativeID="trainings-history-tab-selection-bar" testID="trainings-history-tab-selection-bar">
          <Text className="mr-auto text-sm font-bold text-on-light dark:text-white" nativeID="trainings-history-tab-selection-count" testID="trainings-history-tab-selection-count">{selectedIds.size === 1 ? '1 sesión elegida' : `${selectedIds.size} sesiones elegidas`}</Text>
          <Button disabled={selectedIds.size === 0} icon="trash-can-outline" idPrefix="trainings-history-tab-bulk-delete-button" label="Eliminar" level="dangerQuiet" onPress={() => setBulkDeleteVisible(true)} />
          <Button idPrefix="trainings-history-tab-selection-exit-button" label="Cancelar" onPress={handleExitSelection} />
        </View>
      ) : null}

      {showSkeleton ? (
        <TrainingsHistorySkeleton />
      ) : error && sessionGroups.length === 0 ? (
        <ErrorState idPrefix="trainings-history-tab-error" message="No pudimos cargar el historial." onRetry={refetch} />
      ) : sessionGroups.length === 0 ? (
        <View className="items-center rounded-2xl border border-line-light bg-surface-light p-8 dark:border-slate-700 dark:bg-surface" nativeID="trainings-history-tab-empty" testID="trainings-history-tab-empty">
          <Text className="mt-2 text-center text-sm text-muted-light dark:text-slate-400" nativeID="trainings-history-tab-empty-label" testID="trainings-history-tab-empty-label">
            {role === 'trainer' && !filterTeamId ? 'Elegí un equipo para ver su historial.' : 'Todavía no hay registros para estos filtros.'}
          </Text>
          {activeFilterCount > 0 && !(role === 'trainer' && !filterTeamId) ? <Button className="mt-3" idPrefix="trainings-history-tab-empty-clear" label="Limpiar filtros" onPress={clearFilters} size="sm" /> : null}
          {role === 'trainer' && !filterTeamId && teamOptions.length ? (
            <View className="mt-4 w-full max-w-xs" nativeID="trainings-history-tab-pick-team" testID="trainings-history-tab-pick-team">
              <ResponsiveSelectField className="mb-0" hideErrorRow hideLabel label="Equipo del historial" onChange={handleTeamChange} options={teamOptions.map((t) => ({ id: t.id, name: t.name }))} placeholder="Elegí un equipo" value="" />
            </View>
          ) : null}
        </View>
      ) : (
        <View nativeID="trainings-history-tab-list" testID="trainings-history-tab-list">
          <View className="overflow-hidden rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface" nativeID="trainings-history-tab-table" testID="trainings-history-tab-table">
          {wide ? (
            <View className="flex-row items-center gap-3 border-b border-line-light py-2.5 pl-4 pr-11 dark:border-slate-800" nativeID="trainings-history-tab-head" testID="trainings-history-tab-head">
              {historyColumns(role).map(([key, column]) => <View className={column.className} key={key} nativeID={`trainings-history-tab-head-${key}`} testID={`trainings-history-tab-head-${key}`}><Text className="text-xs font-semibold text-muted-light dark:text-slate-400" nativeID={`trainings-history-tab-head-${key}-label`} testID={`trainings-history-tab-head-${key}-label`}>{key === 'scope' && role !== 'trainer' ? 'Equipo' : column.label}</Text></View>)}
            </View>
          ) : null}
          {sessionGroups.map((group, index) => (
            <TrainingsHistoryRow
              first={index === 0}
              containerRef={containerRef}
              group={group}
              key={group.id}
              onOpenMenu={handleOpenRowMenu}
              onOpenReview={handleOpenReview}
              onToggleSelected={handleToggleSelected}
              role={role}
              selected={selectedIds.has(group.id)}
              selectionMode={selectionMode}
            />
          ))}
          </View>
          {hasMore && (
            <Button className="mt-3 self-center" idPrefix="trainings-history-tab-load-more-button" label="Cargar más" loading={isFetching} onPress={loadMore} />
          )}
        </View>
      )}

      <AnimatedDropdown anchorStyle={rowMenu ? { left: Math.max(8, rowMenu.anchor.x + rowMenu.anchor.width - 208), top: rowMenu.anchor.y + rowMenu.anchor.height + 4, width: 208 } : {}} onClose={handleCloseRowMenu} open={Boolean(rowMenu)}>
        {rowMenu && <TrainingsHistoryRowMenu onCompare={role === 'runner' ? handleCompareFromMenu : undefined} onDelete={handleDeleteFromMenu} onSelect={handleSelectFromMenu} />}
      </AnimatedDropdown>

      <BulkDeleteFeedbackModal count={selectedIds.size} onCancel={() => setBulkDeleteVisible(false)} onConfirm={handleBulkDelete} visible={bulkDeleteVisible} />
    </View>
  );
}
