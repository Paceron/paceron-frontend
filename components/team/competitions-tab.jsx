import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, Text, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { isWeb } from '../../utils/platform.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { useCompetitions, useCompetitionMutations, useSeedDynamicRouteCompetition } from '../../hooks/use-competitions.js';
import { useGamificationBadge } from '../../hooks/use-gamification-badge.js';
import { useSessionRuntimeStore } from '../../store/session-runtime-store.js';
import { useCompetitionsUiStore } from '../../store/competitions-ui-store.js';
import { filterCompetitionsByFields } from '../../utils/competition-filters.js';
import { competitionWindow } from '../../utils/competition-ranking.js';
import { sortCompetitionsForList } from '../../utils/competition-sort.js';
import { buildCompetitionDatesLabel, buildCompetitionName, COMPETITION_TYPE_ICON } from '../../utils/competition-title.js';
import { resolveCompetitionWinner } from '../../utils/competition-winner.js';
import { notifySuccess, notifyError, notifyWarning } from '../../utils/haptics.js';
import { DateField } from '../forms/fields.jsx';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { Button } from '../shared/button.jsx';
import { Collapsible } from '../shared/collapsible.jsx';
import { ConfirmDestructiveModal } from '../shared/confirm-destructive-modal.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { Reveal } from '../shared/reveal.jsx';
import { SegmentedControl } from '../shared/segmented-control.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { CompetitionDetailPanel } from './competition-detail-panel.jsx';
import { RejectCompetitionModal } from './reject-competition-modal.jsx';

const STATES = [
  { id: 'active', label: 'Activas', empty: 'No hay competencias activas en este equipo.' },
  { id: 'pending', label: 'Pendientes', empty: 'No hay propuestas esperando aprobación.' },
  { id: 'history', label: 'Finalizadas', empty: 'Todavía no hay competencias finalizadas.' },
];
const TYPE_OPTIONS = [{ id: 'metric', name: 'Por métrica' }, { id: 'route', name: 'Por trayectoria' }];

// Las rechazadas van con las finalizadas.
function stateOf(competition) {
  if (competition.status === 'pending_approval') return 'pending';
  return competition.status === 'active' ? 'active' : 'history';
}

function ListItem({ competition, members, selected, onPress }) {
  const colors = useThemeColors();
  const id = `competitions-tab-row-${competition.id}`;
  const winner = competition.status === 'finished' ? resolveCompetitionWinner({ winnerUserIds: competition.winnerUserIds, members }) : null;
  const status = competition.status === 'rejected' ? 'Rechazada'
    : winner ? (winner.kind === 'winner' ? `Ganó ${winner.text}` : winner.text)
      : competition.status === 'pending_approval' ? 'Por aprobar'
        : competitionWindow(competition).label;
  return (
    <Pressable
      accessibilityLabel={`${buildCompetitionName(competition)}, ${status}`}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={`min-h-[72px] flex-row items-center gap-3 rounded-xl px-2.5 py-2.5 hover:bg-surface-light-2 active:bg-surface-light-3 dark:hover:bg-surface-2 dark:active:bg-surface-3 ${selected ? 'bg-primary-tint-subtle dark:bg-primary/10' : 'bg-transparent'}`}
      nativeID={id}
      onPress={onPress}
      testID={id}
    >
      <View className="h-11 w-11 items-center justify-center rounded-xl bg-tonal dark:bg-tonal-dark" nativeID={`${id}-icon`} testID={`${id}-icon`}>
        <MaterialCommunityIcons color={colors.accent} name={COMPETITION_TYPE_ICON[competition.type] ?? 'trophy-variant'} size={21} />
      </View>
      <View className="min-w-0 flex-1" nativeID={`${id}-text`} testID={`${id}-text`}>
        <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${id}-name`} numberOfLines={2} testID={`${id}-name`}>{buildCompetitionName(competition)}</Text>
        <Text className={`mt-0.5 text-xs ${competition.status === 'rejected' ? 'font-semibold text-rose-700 dark:text-rose-400' : 'text-muted-light dark:text-slate-400'}`} nativeID={`${id}-status`} testID={`${id}-status`}>{status}</Text>
        <Text className="mt-0.5 text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-dates`} testID={`${id}-dates`}>{buildCompetitionDatesLabel(competition)}</Text>
      </View>
    </Pressable>
  );
}

// Lista y detalle: en ancho, lado a lado; en angosto, tocar una abre la otra en
// su lugar. Participantes, ranking e intentos, que eran tres modales, viven en
// el detalle.
export function CompetitionsTab({ teamId, teamName, members, groups, ownerId, ownerName, isTrainerView, currentUserId, scrollViewRef, focusCompetitionId }) {
  const router = useRouter();
  const colors = useThemeColors();
  const wide = useContentIsWide();
  const setPendingSession = useSessionRuntimeStore((s) => s.setPendingSession);
  const { competitions, loading, error, refetch, fetching } = useCompetitions(teamId);
  const mutations = useCompetitionMutations(teamId);
  useSeedDynamicRouteCompetition();
  const { ackSection } = useGamificationBadge();
  const [state, setState] = useState('active');
  const [selectedId, setSelectedId] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [openAthleteId, setOpenAthleteId] = useState(null);
  const [rejectTargetId, setRejectTargetId] = useState(null);
  const [closeTarget, setCloseTarget] = useState(null);
  const [approveTargetId, setApproveTargetId] = useState(null);
  const [cancelTargetId, setCancelTargetId] = useState(null);
  const [confirmCancelId, setConfirmCancelId] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filterType, setFilterType] = useState('');
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');
  const filterCount = [filterType, filterFrom, filterTo].filter(Boolean).length;

  // Qué abrir al montar: el deep link, o la competencia que se estaba mirando
  // antes de ir al detalle de un intento. `router.back()` en web vuelve a montar
  // esta pestaña, así que eso no puede vivir en un `useState`. Se congela el
  // valor del primer render: si fuera reactivo, se consumiría antes de navegar.
  const reopenRef = useRef(useCompetitionsUiStore.getState().reopenModal);
  const clearReopen = useCompetitionsUiStore((s) => s.clearReopenModal);
  const appliedRef = useRef(null);
  useEffect(() => {
    if (loading) return;
    const reopen = reopenRef.current;
    const targetId = reopen?.competitionId ?? focusCompetitionId;
    if (targetId == null || appliedRef.current === String(targetId)) return;
    const target = competitions.find((c) => String(c.id) === String(targetId));
    if (!target) return;
    appliedRef.current = String(targetId);
    setState(stateOf(target));
    setSelectedId(target.id);
    setDetailOpen(true);
    setOpenAthleteId(reopen?.athleteId ?? null);
    reopenRef.current = null;
    clearReopen();
  }, [clearReopen, competitions, focusCompetitionId, loading]);

  useEffect(() => {
    ackSection('competitions', teamId);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al montar
  }, []);

  const showingDetail = detailOpen && !wide;
  useEffect(() => {
    if (isWeb || !showingDetail) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setDetailOpen(false);
      return true;
    });
    return () => sub.remove();
  }, [showingDetail]);

  const handleApprove = async (id) => {
    setApproveTargetId(id);
    try {
      const result = await mutations.approveCompetition(id);
      if (result.success) { notifySuccess(); Toast.show({ type: 'success', text1: 'Competencia aprobada' }); }
      else { notifyError(); Toast.show({ type: 'error', text1: 'No pudimos aprobar la competencia', text2: result.error }); }
    } finally {
      setApproveTargetId(null);
    }
  };

  const handleRejectConfirm = async (reason) => {
    const result = await mutations.rejectCompetition(rejectTargetId, reason);
    setRejectTargetId(null);
    if (result.success) { notifySuccess(); Toast.show({ type: 'success', text1: 'Competencia rechazada' }); }
    else { notifyError(); Toast.show({ type: 'error', text1: 'No pudimos rechazar la competencia', text2: result.error }); }
  };

  const handleCancel = async (id) => {
    setCancelTargetId(id);
    try {
      const result = await mutations.cancelCompetition(id);
      if (result.success) { notifySuccess(); Toast.show({ type: 'success', text1: 'Propuesta cancelada' }); }
      else { notifyError(); Toast.show({ type: 'error', text1: 'No pudimos cancelar la propuesta', text2: result.error }); }
    } finally {
      setCancelTargetId(null);
    }
  };

  const handleRequestClose = (competition) => {
    notifyWarning();
    setCloseTarget(competition);
  };

  const handleConfirmClose = async () => {
    if (!closeTarget || mutations.isClosing) return;
    const result = await mutations.closeCompetition(closeTarget.id);
    if (result.success) {
      notifySuccess();
      Toast.show({ type: 'success', text1: 'Competencia cerrada' });
      setCloseTarget(null);
    } else {
      notifyError();
      Toast.show({ type: 'error', text1: 'No pudimos cerrar la competencia', text2: result.error });
    }
  };

  const handleCancelClose = () => {
    if (mutations.isClosing) return;
    setCloseTarget(null);
  };

  const handleRun = (competition) => {
    setPendingSession({
      teamId,
      teamName,
      date: new Date().toISOString().slice(0, 10),
      routeAttempt: { route: competition.route, acceptanceRadiusMeters: competition.acceptanceRadiusMeters, competitionId: competition.id, sessionInstanceId: competition.sessionInstanceId },
    });
    router.push('/route-attempt-pre-start');
  };

  const busyActionFor = (competitionId) => {
    const matches = (targetId) => targetId != null && String(targetId) === String(competitionId);
    if (mutations.isApproving && matches(approveTargetId)) return 'approve';
    if (mutations.isRejecting && matches(rejectTargetId)) return 'reject';
    if (mutations.isCancelling && matches(cancelTargetId)) return 'cancel';
    if (mutations.isClosing && matches(closeTarget?.id)) return 'close';
    return null;
  };

  const byState = useMemo(() => {
    const filtered = filterCompetitionsByFields(competitions, { type: filterType, from: filterFrom, to: filterTo });
    return Object.fromEntries(STATES.map(({ id }) => [id, sortCompetitionsForList(filtered.filter((c) => stateOf(c) === id))]));
  }, [competitions, filterFrom, filterTo, filterType]);
  const list = byState[state];
  const selected = list.find((c) => c.id === selectedId) ?? list[0] ?? null;
  const pending = isTrainerView && state === 'active' ? byState.pending : [];

  const open = useCallback((competition) => {
    setState(stateOf(competition));
    setSelectedId(competition.id);
    setOpenAthleteId(null);
    setDetailOpen(true);
    if (!wide) scrollViewRef?.current?.scrollTo?.({ y: 0, animated: false });
  }, [scrollViewRef, wide]);

  const detail = selected ? (
    <CompetitionDetailPanel
      busyAction={busyActionFor(selected.id)}
      competition={selected}
      currentUserId={currentUserId}
      groups={groups}
      isTrainerView={isTrainerView}
      key={selected.id}
      members={members}
      onApprove={() => handleApprove(selected.id)}
      onCancel={() => { notifyWarning(); setConfirmCancelId(selected.id); }}
      onClose={() => handleRequestClose(selected)}
      onReject={() => setRejectTargetId(selected.id)}
      onRun={() => handleRun(selected)}
      openUserId={openAthleteId}
      ownerId={ownerId}
      ownerName={ownerName}
    />
  ) : null;

  const listCard = (
    <View className="rounded-2xl border border-line-light bg-surface-light p-1.5 dark:border-slate-800 dark:bg-surface" nativeID="competitions-tab-list" testID="competitions-tab-list">
      {list.map((competition) => (
        <ListItem competition={competition} key={competition.id} members={members} onPress={() => open(competition)} selected={wide && competition.id === selected?.id} />
      ))}
    </View>
  );

  return (
    <View className="gap-4" nativeID="competitions-tab-root" testID="competitions-tab-root">
      {showingDetail && selected ? (
        <Reveal idPrefix="competitions-tab-detail-reveal" key="detail">
        <View className="gap-4" nativeID="competitions-tab-detail-view" testID="competitions-tab-detail-view">
          <Pressable accessibilityRole="button" className="min-h-[44px] flex-row items-center gap-1 self-start active:opacity-70" nativeID="competitions-tab-back-to-list" onPress={() => setDetailOpen(false)} testID="competitions-tab-back-to-list">
            <MaterialCommunityIcons color={colors.accent} name="chevron-left" size={20} />
            <Text className="text-sm font-bold text-accent-deep dark:text-primary" nativeID="competitions-tab-back-to-list-label" testID="competitions-tab-back-to-list-label">Todas las competencias</Text>
          </Pressable>
          {detail}
        </View>
        </Reveal>
      ) : (
        <Reveal idPrefix="competitions-tab-list-reveal" key="list">
        <View className="gap-4" nativeID="competitions-tab-list-view" testID="competitions-tab-list-view">
          <View className="flex-row flex-wrap items-center justify-between gap-3" nativeID="competitions-tab-bar" testID="competitions-tab-bar">
            <SegmentedControl
              className={wide ? '' : 'w-full'}
              idPrefix="competitions-tab-state"
              onChange={(next) => { setState(next); setDetailOpen(false); }}
              options={STATES.map(({ id, label }) => ({ id, label, count: loading ? null : byState[id].length }))}
              stretch={!wide}
              value={state}
            />
            <View className={`flex-row gap-2 ${wide ? '' : 'w-full'}`} nativeID="competitions-tab-bar-actions" testID="competitions-tab-bar-actions">
              <Button accessibilityState={{ expanded: filtersOpen }} icon="filter-variant" iconRight={filtersOpen ? 'chevron-up' : 'chevron-down'} idPrefix="competitions-tab-filters-toggle" label={filterCount ? `Filtros: ${filterCount}` : 'Filtros'} level="outline" onPress={() => setFiltersOpen((v) => !v)} />
              <Button className={wide ? '' : 'flex-1'} icon="plus" idPrefix="competitions-tab-create" label="Nueva competencia" level="tonal" onPress={() => router.push(`/teams/${teamId}/competitions/create`)} />
            </View>
          </View>
          <Collapsible expanded={filtersOpen} idPrefix="competitions-tab-filters">
            <View className={`gap-3 rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-800 dark:bg-surface ${wide ? 'flex-row items-end' : ''}`} nativeID="competitions-tab-filter-panel" testID="competitions-tab-filter-panel">
              <View className={wide ? 'flex-1' : ''} nativeID="competitions-tab-filter-type" testID="competitions-tab-filter-type"><ResponsiveSelectField className="mb-0" hideErrorRow label="Tipo" onChange={setFilterType} options={TYPE_OPTIONS} placeholder="Todos los tipos" value={filterType} /></View>
              <View className={wide ? 'flex-1' : ''} nativeID="competitions-tab-filter-from" testID="competitions-tab-filter-from"><DateField className="mb-0" disableFutureLimit hideErrorRow label="Empiezan desde" onChange={setFilterFrom} value={filterFrom} /></View>
              <View className={wide ? 'flex-1' : ''} nativeID="competitions-tab-filter-to" testID="competitions-tab-filter-to"><DateField className="mb-0" disableFutureLimit hideErrorRow label="Hasta" onChange={setFilterTo} value={filterTo} /></View>
              <Button disabled={filterCount === 0} idPrefix="competitions-tab-filters-clear" label="Limpiar" onPress={() => { setFilterType(''); setFilterFrom(''); setFilterTo(''); }} size="lg" />
            </View>
          </Collapsible>

          {pending.map((competition) => (
            <View className="min-h-[60px] flex-row items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 dark:border-[#4a3413] dark:bg-[#221a0e]" key={competition.id} nativeID={`competitions-tab-pending-${competition.id}`} testID={`competitions-tab-pending-${competition.id}`}>
              <View className="min-w-0 flex-1" nativeID={`competitions-tab-pending-${competition.id}-text`} testID={`competitions-tab-pending-${competition.id}-text`}>
                <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`competitions-tab-pending-${competition.id}-name`} testID={`competitions-tab-pending-${competition.id}-name`}>{buildCompetitionName(competition)}, por aprobar</Text>
                <Text className="mt-0.5 text-xs text-muted-light dark:text-slate-300" nativeID={`competitions-tab-pending-${competition.id}-by`} testID={`competitions-tab-pending-${competition.id}-by`}>Propuesta por {members.find((m) => String(m.userId) === String(competition.createdByUserId))?.name ?? 'un corredor'}</Text>
              </View>
              <Button idPrefix={`competitions-tab-pending-${competition.id}-review`} label="Revisar" onPress={() => open(competition)} size="sm" />
            </View>
          ))}

          {loading ? (
            <View className={wide ? 'flex-row gap-5' : 'gap-3'} nativeID="competitions-tab-loading" testID="competitions-tab-loading">
              <View className={wide ? 'w-[300px]' : ''} nativeID="competitions-tab-loading-list" testID="competitions-tab-loading-list"><SkeletonBlock height={180} nativeID="competitions-tab-loading-list-block" rounded="rounded-2xl" testID="competitions-tab-loading-list-block" width="100%" /></View>
              {wide ? <View className="flex-1" nativeID="competitions-tab-loading-detail" testID="competitions-tab-loading-detail"><SkeletonBlock height={420} nativeID="competitions-tab-loading-detail-block" rounded="rounded-2xl" testID="competitions-tab-loading-detail-block" width="100%" /></View> : null}
            </View>
          ) : error && competitions.length === 0 ? (
            <ErrorState idPrefix="competitions-tab-error" message="No pudimos cargar las competencias." onRetry={refetch} retrying={fetching} />
          ) : list.length === 0 ? (
            <View className="items-center gap-3 rounded-2xl border border-line-light bg-surface-light px-4 py-10 dark:border-slate-800 dark:bg-surface" nativeID="competitions-tab-empty" testID="competitions-tab-empty">
              <Text className="text-center text-sm text-muted-light dark:text-slate-400" nativeID="competitions-tab-empty-label" testID="competitions-tab-empty-label">{filterCount ? 'Ninguna competencia coincide con los filtros.' : STATES.find((s) => s.id === state).empty}</Text>
            </View>
          ) : wide ? (
            <View className="flex-row items-start gap-5" nativeID="competitions-tab-columns" testID="competitions-tab-columns">
              <View className="w-[300px]" nativeID="competitions-tab-column-list" testID="competitions-tab-column-list">{listCard}</View>
              <View className="min-w-0 flex-1" nativeID="competitions-tab-column-detail" testID="competitions-tab-column-detail">{detail}</View>
            </View>
          ) : listCard}
        </View>
        </Reveal>
      )}

      <ConfirmDestructiveModal
        confirmLabel="Retirar propuesta"
        description="Tu propuesta se da de baja y el entrenador ya no la va a ver para aprobar. No se puede deshacer."
        idPrefix="competition-cancel"
        loading={mutations.isCancelling}
        onCancel={() => setConfirmCancelId(null)}
        onConfirm={async () => { await handleCancel(confirmCancelId); setConfirmCancelId(null); }}
        title="¿Retirar la propuesta?"
        visible={confirmCancelId != null}
      />
      <RejectCompetitionModal onClose={() => setRejectTargetId(null)} onConfirm={handleRejectConfirm} visible={rejectTargetId != null} />
      <ConfirmDestructiveModal
        confirmLabel="Cerrar competencia"
        description="Al cerrar la competencia se calculan los resultados y pasa a Finalizadas. No se puede deshacer."
        idPrefix="competition-close"
        loading={mutations.isClosing}
        onCancel={handleCancelClose}
        onConfirm={handleConfirmClose}
        title="¿Cerrar la competencia?"
        visible={closeTarget != null}
      />
    </View>
  );
}
