import { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useAuthStore } from '../../store/auth-store.js';
import { useDashboardSeries } from '../../hooks/use-dashboard-series.js';
import { useDashboardGroupAthletes, useDashboardSessionComparison } from '../../hooks/use-dashboard-session-comparison.js';
import { DASHBOARD_MAX_PAGE_SIZE } from '../../services/dashboard.js';
import { formatKind } from '../../utils/dashboard-format.js';
import { resolveDashboardError } from '../../utils/dashboard-error-codes.js';
import { defaultDashboardDateRange } from '../../utils/date-field-format.js';
import { buildDashboardSessionOptions, dashboardSessionExercises, defaultSessionPair, reconcileDashboardSessionId } from '../../utils/dashboard-session-options.js';
import { SearchablePickerField } from '../forms/searchable-picker-field.jsx';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { IconButton } from '../shared/icon-button.jsx';
import { SegmentedControl } from '../shared/segmented-control.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { UpdatingRegion } from './updating-region.jsx';
import { DashboardState } from './state-shell.jsx';
import { StateError } from './state-error.jsx';
import { StateForbidden } from './state-forbidden.jsx';
import { StateInvalidRequest } from './state-invalid-request.jsx';
import { SessionComparisonResult } from './session-comparison-result.jsx';
import { useSessionSideColors } from './session-comparison-chart.jsx';

const NO_SESSIONS = { a: '', b: '' };
const fullName = (athlete) => [athlete?.name, athlete?.surname].filter(Boolean).join(' ') || String(athlete?.id ?? '');

// Las sesiones de un corredor con un ejercicio, todas las páginas.
function useSideSessions({ teamId, groupId, athleteId, exerciseId, from, to }) {
  const query = useDashboardSeries({
    teamId,
    groupId: groupId || null,
    athleteUserId: athleteId || null,
    exerciseId: exerciseId || null,
    from,
    to,
    pageSize: DASHBOARD_MAX_PAGE_SIZE,
    enabled: Boolean(groupId && athleteId && exerciseId && from && to),
  });
  const { hasMore, loadMore, loadingMore, failed } = query;
  useEffect(() => {
    if (hasMore && !loadingMore && !failed) loadMore();
  }, [failed, hasMore, loadMore, loadingMore]);
  const options = useMemo(() => buildDashboardSessionOptions(query.series), [query.series]);
  return { failed, error: query.error, loading: query.loading || query.refreshing || loadingMore || hasMore, options, refetch: query.refetch };
}

function SideBadge({ side, id }) {
  const color = useSessionSideColors()[side];
  return (
    <View className="h-6 w-6 items-center justify-center rounded-md" nativeID={id} style={{ backgroundColor: color }} testID={id}>
      <Text className="text-xs font-bold text-white dark:text-on-primary" nativeID={`${id}-text`} testID={`${id}-text`}>{side.toUpperCase()}</Text>
    </View>
  );
}

// Compara dos sesiones con el mismo ejercicio. Arranca con las dos últimas ya
// enfrentadas: elegir viene después de ver algo, no antes. Grupo, corredor y
// ejercicio valen para los dos lados salvo en "Dos corredores".
export function SessionExerciseComparison({ id = 'dashboard-session-comparison', teamId, availableDateRange, groups = [], athletes = [], exercises = [], isTrainer, isNarrow }) {
  const userId = useAuthStore((state) => state.userId);
  const options = useMemo(() => dashboardSessionExercises(exercises), [exercises]);
  const [mode, setMode] = useState('same');
  const [sides, setSides] = useState({ a: { groupId: '', athleteId: '' }, b: { groupId: '', athleteId: '' } });
  const [exercise, setExercise] = useState({ id: '', chosen: false });
  const [picked, setPicked] = useState(NO_SESSIONS);
  const same = !isTrainer || mode === 'same';

  const range = useMemo(() => defaultDashboardDateRange({ min: availableDateRange?.min, max: availableDateRange?.max }), [availableDateRange?.min, availableDateRange?.max]);
  const exerciseId = exercise.id || (options[0] ? String(options[0].id) : '');
  const firstGroup = groups[0] ? String(groups[0].id) : '';
  const groupA = sides.a.groupId || firstGroup;
  const groupB = same ? groupA : sides.b.groupId || firstGroup;

  const rosterA = useDashboardGroupAthletes({ teamId, groupId: groupA, enabled: isTrainer });
  const rosterB = useDashboardGroupAthletes({ teamId, groupId: groupB, enabled: isTrainer });
  const inRoster = (roster) => {
    const ids = new Set((roster.athleteIds ?? []).map(String));
    return athletes.filter((athlete) => ids.has(String(athlete.id)));
  };
  const athletesA = inRoster(rosterA);
  const athletesB = inRoster(rosterB);
  // El elegido, si sigue en el grupo; si no, el primero. En "Dos corredores" el
  // lado B arranca con otro, para no comparar a alguien consigo mismo.
  const resolve = (list, wanted, avoid) => String((list.find((x) => String(x.id) === wanted) ?? list.find((x) => String(x.id) !== avoid) ?? list[0])?.id ?? '');
  const athleteA = isTrainer ? resolve(athletesA, sides.a.athleteId) : String(userId ?? '');
  const athleteB = same ? athleteA : resolve(athletesB, sides.b.athleteId, athleteA);

  const common = { teamId, exerciseId, from: range.from, to: range.to };
  const sessionsA = useSideSessions({ ...common, athleteId: athleteA, groupId: groupA });
  const sessionsB = useSideSessions({ ...common, athleteId: athleteB, groupId: groupB });
  const loadingSessions = sessionsA.loading || sessionsB.loading;
  const fallback = defaultSessionPair({ same, optionsA: sessionsA.options, optionsB: sessionsB.options });
  const session = {
    a: reconcileDashboardSessionId(sessionsA.options, picked.a) || fallback.a,
    b: reconcileDashboardSessionId(sessionsB.options, picked.b) || fallback.b,
  };
  const ready = Boolean(session.a && session.b) && !loadingSessions && !(same && session.a === session.b);

  // Si el ejercicio con el que abre no tiene dos sesiones, prueba el siguiente:
  // entrar y ver "no hay datos" cuando sí los hay en otro no ayuda.
  const enough = Boolean(fallback.a && fallback.b);
  const settled = !loadingSessions && !sessionsA.failed && !sessionsB.failed && !rosterA.loading && !rosterB.loading && Boolean(athleteA && athleteB && range.from);
  useEffect(() => {
    if (exercise.chosen || !settled || enough) return;
    const next = options[options.findIndex((option) => String(option.id) === exerciseId) + 1];
    setExercise(next ? { id: String(next.id), chosen: false } : { id: String(options[0]?.id ?? ''), chosen: true });
  }, [enough, exercise.chosen, exerciseId, options, settled]);
  const searching = !exercise.chosen && !enough && options.length > 1;

  const comparison = useDashboardSessionComparison({
    teamId,
    from: range.from,
    to: range.to,
    a: { groupId: groupA, athleteUserId: athleteA, sessionInstanceId: session.a, exerciseId },
    b: { groupId: groupB, athleteUserId: athleteB, sessionInstanceId: session.b, exerciseId },
    enabled: ready,
  });

  const changeSide = (side, patch) => {
    setPicked(NO_SESSIONS);
    setSides((current) => ({ ...current, [side]: { ...current[side], ...patch } }));
  };
  const groupOptions = groups.map((group) => ({ id: String(group.id), name: group.name }));
  const row = isNarrow ? 'gap-3' : 'flex-row gap-3';
  const slot = isNarrow ? '' : 'min-w-0 flex-1';

  const people = (side, list, groupId, athleteId, roster) => (
    <View className={isNarrow ? 'gap-3' : same ? 'min-w-0 flex-[2] flex-row gap-3' : 'min-w-0 flex-1 gap-3'} key={side} nativeID={`${id}-people-${side}`} testID={`${id}-people-${side}`}>
      {groupOptions.length > 1 ? (
        <View className={slot} nativeID={`${id}-group-${side}-slot`} testID={`${id}-group-${side}-slot`}>
          <ResponsiveSelectField className="mb-0" hideErrorRow idPrefix={`${id}-group-${side}`} label="Grupo" onChange={(value) => changeSide(side, { athleteId: '', groupId: value ?? '' })} options={groupOptions} placeholder="Elegí un grupo" showChevron value={groupId} />
        </View>
      ) : null}
      <View className={slot} nativeID={`${id}-athlete-${side}-slot`} testID={`${id}-athlete-${side}-slot`}>
        <SearchablePickerField className="mb-0" emptyMessage="Este grupo no tiene corredores." idPrefix={`${id}-athlete-${side}`} label="Corredor" loading={roster.loading} onChange={(value) => changeSide(side, { athleteId: String(value ?? '') })} options={list.map((athlete) => ({ id: String(athlete.id), name: fullName(athlete) }))} placeholder="Elegí un corredor" value={athleteId} />
      </View>
    </View>
  );

  const sessionPicker = (side, sideSessions) => (
    <View className={slot} nativeID={`${id}-session-${side}-slot`} testID={`${id}-session-${side}-slot`}>
      <View className="mb-1.5 flex-row items-center gap-2" nativeID={`${id}-session-${side}-head`} testID={`${id}-session-${side}-head`}>
        <SideBadge id={`${id}-session-${side}-badge`} side={side} />
        <Text className="min-w-0 flex-1 text-sm font-semibold text-on-light dark:text-slate-200" nativeID={`${id}-session-${side}-title`} numberOfLines={1} testID={`${id}-session-${side}-title`}>{same ? (side === 'a' ? 'Primera sesión' : 'Segunda sesión') : fullName((side === 'a' ? athletesA : athletesB).find((x) => String(x.id) === (side === 'a' ? athleteA : athleteB)))}</Text>
      </View>
      <SearchablePickerField className="mb-0" emptyMessage="Sin sesiones con este ejercicio." hideLabel idPrefix={`${id}-session-${side}`} label={`Sesión ${side.toUpperCase()}`} loading={sideSessions.loading} onChange={(value) => setPicked((current) => ({ ...session, ...current, [side]: String(value ?? '') }))} options={sideSessions.options} placeholder="Elegí una sesión" renderOptionMeta={(option) => `${option.seriesCount} ${option.seriesCount === 1 ? 'serie' : 'series'}`} value={session[side]} />
    </View>
  );

  const failure = [rosterA, rosterB, sessionsA, sessionsB].find((query) => query.failed);

  return (
    <View className="gap-5" nativeID={id} testID={id}>
      <View className="gap-4 rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-800 dark:bg-surface" nativeID={`${id}-setup`} testID={`${id}-setup`}>
        {isTrainer ? <SegmentedControl idPrefix={`${id}-mode`} onChange={(next) => { setMode(next); setPicked(NO_SESSIONS); }} options={[{ id: 'same', label: 'Mismo corredor' }, { id: 'different', label: 'Dos corredores' }]} stretch={isNarrow} value={mode} /> : null}
        <View className={row} nativeID={`${id}-context`} testID={`${id}-context`}>
          {isTrainer ? people('a', athletesA, groupA, athleteA, rosterA) : null}
          {isTrainer && !same ? people('b', athletesB, groupB, athleteB, rosterB) : null}
          <View className={slot} nativeID={`${id}-exercise-slot`} testID={`${id}-exercise-slot`}>
            <SearchablePickerField className="mb-0" emptyMessage="No hay ejercicios para comparar." idPrefix={`${id}-exercise`} label="Ejercicio" onChange={(value) => { setPicked(NO_SESSIONS); setExercise({ id: String(value ?? ''), chosen: true }); }} options={options.map((option) => ({ id: String(option.id), kind: option.kind, name: option.name }))} placeholder="Elegí un ejercicio" renderOptionMeta={(option) => formatKind(option.kind)} value={exerciseId} />
          </View>
        </View>
        <View className={isNarrow ? 'gap-3' : 'flex-row items-end gap-3'} nativeID={`${id}-sessions`} testID={`${id}-sessions`}>
          {sessionPicker('a', sessionsA)}
          {same && !isNarrow ? <IconButton disabled={!ready} icon="swap-horizontal" idPrefix={`${id}-swap`} label="Invertir A y B" onPress={() => setPicked({ a: session.b, b: session.a })} size={48} /> : null}
          {sessionPicker('b', sessionsB)}
        </View>
      </View>

      {failure ? <ComparisonError error={failure.error} id={`${id}-sources-error`} onRetry={failure.refetch} />
        : comparison.failed ? <ComparisonError error={comparison.error} id={`${id}-error`} onClear={() => setPicked(NO_SESSIONS)} onRetry={comparison.refetch} />
          : comparison.data && ready ? (
            <UpdatingRegion id={`${id}-updating`} label="Comparando" updating={comparison.fetching}>
              <SessionComparisonResult data={comparison.data} id={`${id}-result`} />
            </UpdatingRegion>
          ) : settled && !searching && !ready ? (
            <DashboardState icon="calendar-search" id={`${id}-empty`} message={same ? 'Hacen falta al menos dos sesiones con este ejercicio. Probá con otro.' : 'Alguno de los dos no tiene sesiones con este ejercicio. Probá con otro.'} title="Todavía no hay qué comparar" />
          ) : (
            <View className="gap-4" nativeID={`${id}-loading`} testID={`${id}-loading`}>
              <SkeletonBlock height={96} nativeID={`${id}-loading-hero`} rounded="rounded-2xl" testID={`${id}-loading-hero`} width="100%" />
              <SkeletonBlock height={260} nativeID={`${id}-loading-rows`} rounded="rounded-2xl" testID={`${id}-loading-rows`} width="100%" />
            </View>
          )}
    </View>
  );
}

function ComparisonError({ id, error, onRetry, onClear }) {
  const resolved = resolveDashboardError(error);
  if (resolved.kind === 'forbidden') return <StateForbidden error={error} id={id} />;
  if (resolved.kind === 'invalid') return <StateInvalidRequest error={error} id={id} onFix={onClear ?? onRetry} />;
  return <StateError error={error} id={id} onRetry={onRetry} />;
}
