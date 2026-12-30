import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { useExercises } from '../../hooks/use-exercises.js';
import { useSessions, useSessionMutations } from '../../hooks/use-sessions.js';
import { useTrainingPlans } from '../../hooks/use-training-plans.js';
import { displayName } from '../../utils/display-name.js';
import { plansUsingSession } from '../../utils/catalog-usage.js';
import { visibleQueryError } from '../../utils/query-state.js';
import { ScreenBackButton } from '../shared/screen-back-button.jsx';
import { Button } from '../shared/button.jsx';
import { ShowMoreList } from '../shared/show-more.jsx';
import { STICKY_DETAIL } from './sticky-detail.js';
import { ErrorState } from '../shared/error-state.jsx';
import { SkeletonBlock, SkeletonPulse } from '../shared/skeleton.jsx';
import { DeleteCatalogItemModal } from './delete-catalog-item-modal.jsx';
import { RoleGlyph, RoleLegend, orderedEntries } from './exercise-line.jsx';
import { SESSION_ROLE_META, SESSION_ROLE_ORDER } from './exercise-kind-meta.js';
import { SessionDetailPanel } from './session-detail-panel.jsx';

// La sesión de un vistazo, un bloque por etapa con su color. La principal se lleva
// el ancho y nombra sus ejercicios; las otras dos van con el ícono.
function SessionBar({ session, exercisesById, idPrefix }) {
  const entries = orderedEntries(session).map((entry) => ({ entry, exercise: exercisesById.get(entry.exerciseId) })).filter((x) => x.exercise);
  const stages = SESSION_ROLE_ORDER.map((role) => ({ role, items: entries.filter((x) => x.entry.role === role) })).filter((stage) => stage.items.length);
  return (
    <View accessibilityElementsHidden aria-hidden className="flex-row gap-1" importantForAccessibility="no-hide-descendants" nativeID={idPrefix} testID={idPrefix}>
      {stages.map(({ role, items }) => {
        const meta = SESSION_ROLE_META[role];
        const named = role === 'main' || stages.length === 1;
        const id = `${idPrefix}-${role}`;
        return (
          <View className={`h-9 flex-row items-center gap-1.5 overflow-hidden rounded-lg px-2.5 ${meta.bg} ${named ? 'min-w-0 flex-1' : ''}`} key={role} nativeID={id} testID={id}>
            {(named ? items.slice(0, 1) : items).map(({ entry, exercise }) => <RoleGlyph key={entry.localKey} kind={exercise.kind} role={role} />)}
            {named ? <Text className={`min-w-0 flex-1 text-xs font-bold ${meta.text}`} nativeID={`${id}-label`} numberOfLines={1} testID={`${id}-label`}>{items.map(({ entry, exercise }) => `${entry.repeatCount > 1 ? `${entry.repeatCount} × ` : ''}${displayName(exercise.name)}`).join(', ')}</Text> : null}
          </View>
        );
      })}
    </View>
  );
}

function SessionRow({ session, usedIn, exercisesById, selected, onPress, wide }) {
  const colors = useThemeColors();
  const id = `session-catalog-row-${session.id}`;
  return (
    <Pressable
      accessibilityLabel={`Ver ${session.name}`}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={`rounded-xl px-3 py-2.5 hover:bg-surface-light-2 active:bg-surface-light-3 dark:hover:bg-surface-2 dark:active:bg-surface-3 ${wide ? 'min-h-[60px] flex-row items-center gap-4' : 'gap-2'} ${selected ? 'bg-primary-tint-subtle dark:bg-primary/10' : 'bg-transparent'}`}
      nativeID={id}
      onPress={onPress}
      testID={id}
    >
      <View className={wide ? 'w-[38%]' : 'flex-row items-center gap-2'} nativeID={`${id}-info`} testID={`${id}-info`}>
        <Text className={`text-sm font-bold text-on-light dark:text-white ${wide ? '' : 'min-w-0 flex-1'}`} nativeID={`${id}-name`} numberOfLines={2} testID={`${id}-name`}>{displayName(session.name)}</Text>
        <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-usage`} testID={`${id}-usage`}>{usedIn.length ? `En ${usedIn.length} ${usedIn.length === 1 ? 'plan' : 'planes'}` : 'Sin usar'}</Text>
      </View>
      <View className={wide ? 'min-w-0 flex-1' : ''} nativeID={`${id}-bar-wrap`} testID={`${id}-bar-wrap`}><SessionBar exercisesById={exercisesById} idPrefix={`${id}-bar`} session={session} /></View>
      {wide ? <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-right" size={18} /> : null}
    </Pressable>
  );
}

export function SessionsCatalogTab() {
  const router = useRouter();
  const wide = useContentIsWide();
  const userId = useAuthStore((s) => s.userId);
  const { sessions, loading: sessionsLoading, error: sessionsError, refetch: refetchSessions } = useSessions(userId);
  const { exercises } = useExercises(userId);
  const { plans, loading: plansLoading, error: plansError, refetch: refetchPlans } = useTrainingPlans(userId);
  const { deleteSession, cloneSession } = useSessionMutations();
  const [selectedId, setSelectedId] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [cloning, setCloning] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null); // { session, usedIn }
  const closeDetail = useCallback(() => setDetailOpen(false), []);

  const error = visibleQueryError(sessions, sessionsError) ?? visibleQueryError(plans, plansError);
  const exercisesById = new Map(exercises.map((e) => [e.id, e]));
  const selected = sessions.find((s) => s.id === selectedId) ?? sessions[0] ?? null;

  const handleClone = async () => {
    setCloning(true);
    const result = await cloneSession({ ownerId: userId, sessionId: selected.id });
    setCloning(false);
    Toast.show(result.success ? { type: 'success', text1: 'Sesión clonada' } : { type: 'error', text1: 'No pudimos clonar la sesión', text2: result.error });
  };

  const handleDelete = async () => {
    const result = await deleteSession({ ownerId: userId, sessionId: deleteTarget.session.id });
    setDeleteTarget(null);
    if (!result.success) {
      Toast.show({ type: 'error', text1: 'No pudimos eliminar la sesión', text2: result.error });
      return;
    }
    setDetailOpen(false);
    Toast.show({ type: 'success', text1: 'Sesión eliminada' });
  };

  if (sessionsLoading || plansLoading) {
    return (
      <SkeletonPulse className="gap-3" nativeID="sessions-catalog-loading" testID="sessions-catalog-loading">
        {[0, 1, 2, 3].map((i) => <SkeletonBlock height={60} key={i} nativeID={`sessions-catalog-loading-row-${i}`} rounded="rounded-xl" testID={`sessions-catalog-loading-row-${i}`} width="100%" />)}
      </SkeletonPulse>
    );
  }
  if (error) return <ErrorState idPrefix="sessions-catalog-error" message="No pudimos cargar tus sesiones." onRetry={() => Promise.all([refetchSessions(), refetchPlans()])} />;
  if (!selected) {
    return (
      <View className="items-center rounded-2xl border border-line-light bg-surface-light px-4 py-10 dark:border-slate-800 dark:bg-surface" nativeID="sessions-catalog-empty" testID="sessions-catalog-empty">
        <Text className="text-center text-sm text-muted-light dark:text-slate-400" nativeID="sessions-catalog-empty-label" testID="sessions-catalog-empty-label">Todavía no creaste ninguna sesión. Una sesión junta entrada en calor, ejercicio principal y vuelta a la calma.</Text>
        <Button className="mt-3" icon="plus" idPrefix="sessions-catalog-empty-create-button" label="Crear sesión" level="tonal" onPress={() => router.push('/training-plans/sessions/create')} />
      </View>
    );
  }

  const usedIn = plansUsingSession(selected.id, plans);
  const detail = (
    <SessionDetailPanel
      cloning={cloning}
      exercisesById={exercisesById}
      onClone={handleClone}
      onDelete={() => setDeleteTarget({ session: selected, usedIn })}
      onEdit={() => router.push(`/training-plans/sessions/${selected.id}/edit`)}
      session={selected}
      usedIn={usedIn}
    />
  );
  const list = (
    <View className="rounded-2xl border border-line-light bg-surface-light p-1.5 dark:border-slate-800 dark:bg-surface" nativeID="sessions-catalog-list" testID="sessions-catalog-list">
      <RoleLegend className="px-3 pb-2 pt-2" idPrefix="sessions-catalog-legend" />
      <ShowMoreList idPrefix="sessions-catalog" items={sessions} renderItem={(session) => (
        <SessionRow exercisesById={exercisesById} key={session.id} onPress={() => { setSelectedId(session.id); setDetailOpen(true); }} selected={wide && session.id === selected.id} session={session} usedIn={plansUsingSession(session.id, plans)} wide={wide} />
      )} />
    </View>
  );

  return (
    <View nativeID="sessions-catalog-tab-root" testID="sessions-catalog-tab-root">
      {wide ? (
        <View className="flex-row items-start gap-5" nativeID="sessions-catalog-columns" testID="sessions-catalog-columns">
          <View className="min-w-0 flex-1" nativeID="sessions-catalog-column-list" testID="sessions-catalog-column-list">{list}</View>
          <View className="w-[360px]" nativeID="sessions-catalog-column-detail" style={STICKY_DETAIL} testID="sessions-catalog-column-detail">{detail}</View>
        </View>
      ) : detailOpen ? (
        <>
          <ScreenBackButton className="mb-2" handleHardwareBack idPrefix="sessions-catalog-back" label="Todas las sesiones" onPress={closeDetail} />
          {detail}
        </>
      ) : list}
      {deleteTarget ? <DeleteCatalogItemModal itemKind="sesión" itemName={deleteTarget.session.name} onCancel={() => setDeleteTarget(null)} onConfirm={handleDelete} usageLabel="planes" usedIn={deleteTarget.usedIn} visible /> : null}
    </View>
  );
}
