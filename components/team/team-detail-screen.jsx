import { useEffect, useMemo, useRef, useState } from 'react';
import { RefreshControl, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { useThemeColors } from '../../theme/colors.js';
import { isMobile } from '../../utils/platform.js';
import { goBackOr } from '../../utils/go-back.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useUser, usePermissions } from '../../hooks/use-user.js';
import { useTeam, useTeamMutations } from '../../hooks/use-teams.js';
import { useGroups, useGroupMutations } from '../../hooks/use-groups.js';
import { useInvitationMutations } from '../../hooks/use-invitations.js';
import { usePhotoUpload } from '../../hooks/use-photo-upload.js';
import { useTeamRoster } from '../../hooks/use-team-roster.js';
import { useTeamSubscriptions } from '../../hooks/use-team-subscriptions.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { removeTeamUser } from '../../services/teams.js';
import { removeGroupUser, addGroupUser } from '../../services/groups.js';
import { getCountryName, getProvinceName } from '../../data/locations.js';
import { InlinePicker } from '../forms/fields.jsx';
import { AnimatedDropdown } from '../shared/animated-dropdown.jsx';
import { AvatarPicker } from '../shared/avatar-picker.jsx';
import { TabPanel } from '../shared/tab-panel.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { SkeletonBlock, SkeletonCircle } from '../shared/skeleton.jsx';
import { Reveal, RevealProvider } from '../shared/reveal.jsx';
import { usePageReveal } from '../../hooks/use-page-reveal.js';
import { TeamDetailSkeleton, TeamGroupsSkeleton } from './team-detail-skeleton.jsx';
import { TabBar } from '../shared/tab-bar.jsx';
import { IconTooltip } from '../shared/icon-tooltip.jsx';
import { IconButton } from '../shared/icon-button.jsx';
import { useTeamDetailTabStore } from '../../store/team-detail-tab-store.js';
import { CreateGroupModal } from './create-group-modal.jsx';
import { InviteMemberModal } from './invite-member-modal.jsx';
import { DeleteTeamModal } from './delete-team-modal.jsx';
import { DeleteGroupModal } from './delete-group-modal.jsx';
import { ExpelRunnerModal } from './expel-runner-modal.jsx';
import { MoveRunnerModal } from './move-runner-modal.jsx';
import { LeaveModal } from './leave-modal.jsx';
import { notifySuccess } from '../../utils/haptics.js';
import { RequireAuth } from '../guards/require-auth.jsx';
import { ScreenBackButton } from '../shared/screen-back-button.jsx';
import { TeamJoinRequestsSection } from './team-requests-tab.jsx';
import { useTeamJoinRequests } from '../../hooks/use-join-requests.js';
import { LeaderboardTab } from './leaderboard-tab.jsx';
import { CompetitionsTab } from './competitions-tab.jsx';
import { useCompetitions } from '../../hooks/use-competitions.js';
import { TeamSubscriptionPendingBanner } from './team-subscription-pending-banner.jsx';
import { DashboardScreen } from '../dashboard/dashboard-screen.jsx';
import { useTeamSubscription } from '../../hooks/use-team-subscription.js';
import { TeamInfoModal } from './team-info-modal.jsx';
import { RunnerDetailModal } from './runner-detail-modal.jsx';
import { RunnerActionsMenu, RunnerRoster, SUBSCRIPTION_META, TrainerRoster } from './team-roster.jsx';
import { groupColorIndex } from '../../utils/group-color.js';
import { TeamGroups } from './team-groups.jsx';
import { Button } from '../shared/button.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { StatusTag } from '../shared/status-tag.jsx';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { useRosterActivity } from '../../hooks/use-roster-activity.js';

// Ancho fijo del panel del menú de corredor (w-52 = 208px) — se usa para
// alinear el borde derecho del panel con el del botón de 3 puntitos que lo
// abrió, sin depender de measureInWindow del panel mismo (todavía no está
// montado en el momento de calcular la posición).
const RUNNER_MENU_WIDTH = 208;

// El `status` de GET /teams/{id}/subscriptions ya viene "listo para el
// badge" según el backend (active/overdue/first_payment_pending) -- esto
// solo traduce esos valores a las keys en español de SUBSCRIPTION_META.
const SUBSCRIPTION_STATUS_FROM_BACKEND = {
  active: 'activo',
  overdue: 'vencido',
  first_payment_pending: 'en_prueba',
};

// Pestañas, en las dos plataformas (antes solo en web, mobile apilaba las
// 4 secciones en una sola pantalla sin navegación por pestañas -- misma
// pieza de TabBar que ya usaba web, solo se sacó el gate de isWeb).
//
// `rendimiento` NO pasa por `visibleTabs`: ese filtro solo saca `grupos`, así
// que la pestaña aparece para los dos roles sola — que es lo que quiere, cada
// uno con su variante de la pantalla de rendimiento.
//
// Las solicitudes de ingreso ya no tienen pestaña propia: viven arriba de la
// lista de Corredores, solo para el dueño. `?tab=solicitudes` (links viejos,
// notificaciones) cae en Corredores vía TAB_ALIASES.
const TABS = [
  { id: 'corredores', label: 'Corredores', icon: 'account-multiple' },
  { id: 'grupos', label: 'Grupos', icon: 'account-group' },
  { id: 'leaderboard', label: 'Ranking', icon: 'podium-gold' },
  { id: 'competencias', label: 'Competencias', icon: 'sword-cross' },
  { id: 'rendimiento', label: 'Rendimiento', icon: 'chart-timeline-variant' },
];

const TAB_ALIASES = { solicitudes: 'corredores' };

function TeamDetailScreenContent({ teamId }) {
  const router = useRouter();
  const colors = useThemeColors();
  const userId = useAuthStore((s) => s.userId);
  const { user } = useUser(userId);
  const { team, loading: loadingTeam, error: teamError, refetch: refetchTeam, fetching: fetchingTeam } = useTeam(teamId);
  const pageReveal = usePageReveal({ loading: loadingTeam });
  const { groups, loading: loadingGroups, error: groupsError, refetch: refetchGroups } = useGroups(teamId, user?.userId);
  const { deleteTeam, uploadTeamIcon, deleteTeamIcon } = useTeamMutations();
  const { createGroup: createGroupInTeam, deleteGroup: deleteGroupReal } = useGroupMutations(teamId);
  const { sendInvite } = useInvitationMutations();
  const activeRole = useAuthStore((s) => s.activeRole);
  const { roles } = usePermissions(userId);
  const hasTrainerRole = roles.some((r) => r.name === 'entrenador');
  // Mismo criterio que "Crear equipo" en los shells: sin modelo de dueño de
  // equipo todavía, cualquier usuario viendo la app como entrenador activo
  // puede editar equipo/grupos.
  const canManageTeam = hasTrainerRole && activeRole === 'trainer';
  // Eliminar sí es más estricto que editar: el backend ya valida ownerId
  // (DELETE /teams/{id}?user_id=), así que el botón solo se muestra a quien
  // realmente es dueño — mostrarlo a cualquier entrenador solo generaría un
  // error del backend para el resto.
  const canDeleteTeam = canManageTeam && team?.ownerId === user?.userId;
  // Solo el dueño ve (y puede listar) las solicitudes; el badge de la pestaña
  // Corredores avisa que hay alguna esperando.
  const { requests: joinRequests } = useTeamJoinRequests(team?.id, { enabled: canDeleteTeam });
  const hasPendingRequests = canDeleteTeam && joinRequests.length > 0;
  const icon = usePhotoUpload({
    noun: 'foto del equipo',
    remove: () => deleteTeamIcon(team.id),
    upload: async (file) => {
      const result = await uploadTeamIcon({ teamId: team.id, ...file });
      return { ...result, url: result.iconUrl };
    },
  });

  const { members: allMembers, loading: loadingRoster, error: rosterError, refetch: refetchRoster } = useTeamRoster(team?.id, groups.map((g) => g.id));
  const { hasUnseen: competitionsHasUnseen } = useCompetitions(team?.id);
  // El dueño del equipo aparece en team_users junto con los corredores
  // reales — se filtra acá (no en el hook, que es agnóstico de "quién es
  // dueño") para que no se cuente ni se liste como corredor.
  const rosterMembers = useMemo(
    () => allMembers.filter((m) => m.userId !== String(team?.ownerId)),
    [allMembers, team?.ownerId],
  );
  // Gap 41: GET /teams/{id}/subscriptions es entrenador/owner-only (403 para
  // el resto) -- mismo gate laxo (`activeRole`, no ownership real de ESTE
  // equipo) que ya usa canManageTeam más abajo, el backend es quien enforcea
  // de verdad.
  const { subscriptionsByUserId } = useTeamSubscriptions(team?.id, { enabled: activeRole === 'trainer' });
  // Se pisa `member.subscriptionStatus` (hardcodeado a null en
  // use-team-roster.js) solo si llegó un dato real -- sin eso (vista de
  // corredor, 403, o toda vía sin respuesta) el fallback a `activo` de
  // SUBSCRIPTION_META sigue siendo el default histórico, no una lectura real.
  const members = useMemo(() => {
    if (subscriptionsByUserId.size === 0) return rosterMembers;
    return rosterMembers.map((m) => {
      const sub = subscriptionsByUserId.get(m.userId);
      if (!sub) return m;
      return { ...m, subscriptionStatus: SUBSCRIPTION_STATUS_FROM_BACKEND[sub.status] ?? m.subscriptionStatus };
    });
  }, [rosterMembers, subscriptionsByUserId]);
  // Bug real encontrado 2026-10-11: esto era antes su propia useQuery con
  // queryFn: () => getUser({id}) (dto crudo, sin pasar por toUserModel) --
  // misma queryKey ['user', id] que usa useUser abajo, así que cuando el
  // dueño del equipo ES el usuario logueado (visitar tu propio equipo,
  // el caso normal) las dos competían por el mismo slot de caché. Cada
  // invalidateQueries() app-wide (ForegroundRefetch) disparaba un refetch
  // de ambas a la vez, y la que terminaba última pisaba la caché con su
  // propio shape -- si ganaba esta, `userId` (camelCase) desaparecía
  // porque el dto crudo solo tiene `user_id` (snake_case), rompiendo
  // `canDeleteTeam` en cualquier otro componente que leyera ese mismo
  // user vía useUser. Reusar useUser (mismo hook, misma normalización)
  // en vez de una query manual con shape distinto resuelve la carrera de
  // raíz -- ambos casos comparten la misma queryFn, no hay dos formas
  // distintas de resolver el mismo id.
  const { user: ownerUser } = useUser(team?.ownerId);
  const ownerName = ownerUser ? `${ownerUser.name ?? ''} ${ownerUser.surname ?? ''}`.trim() || ownerUser.email : null;
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [createGroupModalVisible, setCreateGroupModalVisible] = useState(false);
  const [inviteModalVisible, setInviteModalVisible] = useState(false);
  const [deletingGroupId, setDeletingGroupId] = useState(null);
  const [groupPendingDelete, setGroupPendingDelete] = useState(null);

  const handleConfirmDelete = async () => {
    const result = await deleteTeam({ teamId: team.id, userId: user.userId });
    setDeleteModalVisible(false);
    if (!result.success) {
      Toast.show({ type: 'error', text1: 'No pudimos eliminar el equipo', text2: result.error });
      return;
    }
    Toast.show({ type: 'success', text1: 'Equipo eliminado' });
    router.replace('/teams');
  };

  const handleDeleteGroup = async (group) => {
    setDeletingGroupId(group.id);
    const defaultGroupId = groups.find((g) => g.isDefault)?.id;
    const result = await deleteGroupReal({ groupId: group.id, defaultGroupId });
    setDeletingGroupId(null);
    setGroupPendingDelete(null);
    if (!result.success) {
      Toast.show({ type: 'error', text1: 'No pudimos eliminar el grupo', text2: result.error });
      return;
    }
    invalidateRoster();
    Toast.show({ type: 'success', text1: 'Grupo eliminado' });
  };
  // Un corredor común (no viendo la app como entrenador activo, tenga o no
  // ese rol) ve una versión reducida: sin la pestaña Grupos, y en
  // Corredores solo nombre + antigüedad de cada compañero — el resto
  // (email, suscripción, y el grupo de cada uno) es información que hoy
  // solo ve quien gestiona el equipo.
  const isTrainerView = activeRole === 'trainer';
  const { width: windowWidth } = useWindowDimensions();
  const wide = useContentIsWide();
  const { byUserId: activityByUserId } = useRosterActivity(team?.id, { enabled: canDeleteTeam });
  const compactHeader = windowWidth < 560;
  // El toggle "Mostrar los grupos a los corredores" (Editar equipo) solo
  // afecta a la vista de corredor común — quien gestiona el equipo siempre
  // ve los grupos, con o sin el toggle prendido.
  const canSeeGroups = isTrainerView || team?.showGroupsToRunners;

  const params = useLocalSearchParams();
  // Zustand (sin persist), no useState -- esta pantalla se remonta al
  // navegar afuera y volver (ej. al calendario de un grupo, al detalle
  // de un corredor), lo que perdía la pestaña elegida. Un deep link con
  // `?tab=` sigue pudiendo forzar una pestaña puntual al entrar, pero
  // solo una vez por montaje (si no, pisaría la pestaña recordada en
  // cualquier re-render futuro de este mismo montaje).
  const storedTab = useTeamDetailTabStore((s) => s.activeTab);
  const storedTeamId = useTeamDetailTabStore((s) => s.activeTeamId);
  const ensureTeamTab = useTeamDetailTabStore((s) => s.ensureTeam);
  const setActiveTab = useTeamDetailTabStore((s) => s.setActiveTab);
  const teamIdForTab = team?.id ?? null;
  const activeTab = teamIdForTab != null && String(storedTeamId) === String(teamIdForTab) ? storedTab : 'corredores';
  const appliedTabParamRef = useRef(false);
  useEffect(() => {
    if (teamIdForTab == null) return;
    ensureTeamTab(teamIdForTab);
    if (appliedTabParamRef.current) return;
    const tab = TAB_ALIASES[params.tab] ?? params.tab;
    const visibleTabIds = TABS
      .filter((item) => item.id !== 'grupos' || isTrainerView)
      .map((item) => item.id);
    if (visibleTabIds.includes(tab)) {
      appliedTabParamRef.current = true;
      setActiveTab(tab);
    }
  }, [ensureTeamTab, isTrainerView, params.tab, setActiveTab, teamIdForTab]);
  // Cada pestaña se monta la primera vez que se abre y queda montada: al
  // volver, filtros, scroll y queries conservan su estado en vez de
  // reiniciarse. Las que nunca se visitaron no se montan.
  const [visitedTabs, setVisitedTabs] = useState(() => new Set([activeTab]));
  useEffect(() => {
    setVisitedTabs((prev) => (prev.has(activeTab) ? prev : new Set(prev).add(activeTab)));
  }, [activeTab]);
  const scrollViewRef = useRef(null);
  const focusCompetitionId = params.focus ?? null;
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('');

  // Panel único del menú de un corredor (ver RunnerMenu/RunnerActionsMenu
  // más arriba) — se cierra solo si se cambia de pestaña, para no dejarlo
  // flotando sobre una sección distinta a la de Corredores. `runnerMenuMember`
  // es a quién le abrieron el menú — lo pasa RunnerMenu#handlePress.
  const [runnerMenuOpen, setRunnerMenuOpen] = useState(false);
  const [runnerMenuAnchor, setRunnerMenuAnchor] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const [runnerMenuMember, setRunnerMenuMember] = useState(null);
  const runnerMenuContainerRef = useRef(null);
  const [expelModalVisible, setExpelModalVisible] = useState(false);
  const [moveModalVisible, setMoveModalVisible] = useState(false);
  const [leaveVisible, setLeaveVisible] = useState(false);
  // "Sobre el equipo" (antes la pestaña General) y el detalle de un
  // corredor puntual -- ver TeamInfoModal/RunnerDetailModal más abajo.
  const [infoModalVisible, setInfoModalVisible] = useState(false);
  const [runnerDetailMember, setRunnerDetailMember] = useState(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    setRunnerMenuOpen(false);
  }, [activeTab]);

  const handleOpenRunnerMenu = (anchor, member) => {
    setRunnerMenuAnchor(anchor);
    setRunnerMenuMember(member);
    setRunnerMenuOpen(true);
  };
  const handleCloseRunnerMenu = () => setRunnerMenuOpen(false);

  const handleOpenRunnerDetail = (member) => {
    setRunnerMenuOpen(false);
    setRunnerDetailMember(member);
  };

  const invalidateRoster = () => {
    queryClient.invalidateQueries({ queryKey: ['team-users', team.id] });
    groups.forEach((g) => queryClient.invalidateQueries({ queryKey: ['group-users', g.id] }));
  };

  const handleRequestExpel = () => {
    setRunnerMenuOpen(false);
    setExpelModalVisible(true);
  };

  const handleConfirmExpel = async () => {
    try {
      await removeTeamUser(team.id, runnerMenuMember.userId);
      invalidateRoster();
      Toast.show({ type: 'success', text1: 'Corredor sacado del equipo' });
    } catch (error) {
      Toast.show({ type: 'error', text1: 'No pudimos sacarlo del equipo', text2: error.message });
    }
    setExpelModalVisible(false);
    setRunnerMenuMember(null);
  };

  const handleRequestMove = () => {
    setRunnerMenuOpen(false);
    setMoveModalVisible(true);
  };

  const handleConfirmMove = async (targetGroupId) => {
    // 2 llamadas seguidas, sin transacción del lado del backend — si la
    // primera (sacar del grupo viejo) sale bien pero la segunda (sumar al
    // nuevo) falla, el corredor queda sin grupo. Se distingue en qué paso
    // falló para no mostrar el mismo mensaje genérico en los dos casos.
    try {
      if (runnerMenuMember.groupId) await removeGroupUser(runnerMenuMember.groupId, runnerMenuMember.userId);
    } catch (error) {
      Toast.show({ type: 'error', text1: 'No pudimos moverlo de grupo', text2: error.message });
      setMoveModalVisible(false);
      setRunnerMenuMember(null);
      return;
    }
    try {
      await addGroupUser(team.id, targetGroupId, runnerMenuMember.userId);
      invalidateRoster();
      Toast.show({ type: 'success', text1: 'Corredor movido de grupo' });
    } catch {
      invalidateRoster();
      Toast.show({
        type: 'error',
        text1: 'Se sacó del grupo anterior pero no pudimos asignarlo al nuevo',
        text2: 'Volvé a intentar el movimiento desde el menú del corredor.',
      });
    }
    setMoveModalVisible(false);
    setRunnerMenuMember(null);
  };

  // Self-service del corredor: salir de su grupo actual (no del equipo) y
  // caer al grupo principal — mismo fallback que el borrado de grupo (Step
  // 6). Solo tiene sentido si ya está en un grupo no-principal; si está en
  // el principal o el roster todavía no cargó, no hay a dónde "salir".
  const myMembership = members.find((m) => m.userId === String(user?.userId));
  const myGroup = groups.find((g) => g.id === myMembership?.groupId);
  const defaultGroup = groups.find((g) => g.isDefault);
  const canLeaveGroup = Boolean(myMembership && myGroup && !myGroup.isDefault && defaultGroup);
  // Quien creó el equipo también figura como miembro, pero no se puede ir de él.
  const canLeaveTeam = Boolean(!isTrainerView && myMembership && String(team?.ownerId) !== String(user?.userId));

  // Cuota del equipo: solo le interesa al corredor que lo integra, y solo si el
  // equipo cobra — por eso la query queda apagada en la vista de entrenador y en
  // equipos gratis (donde el backend devuelve `active` sin cuotas de todas
  // formas, pero sería una request al vacío).
  const teamCharges = (team?.membershipFee ?? 0) > 0;
  const { subscription, isPendingFirstPayment, hasDebt, nextInstallment } = useTeamSubscription(user?.userId, team?.id, {
    enabled: teamCharges && !isTrainerView && Boolean(myMembership),
  });
  // No bloquea nada, solo avisa — el backend tampoco bloquea por falta de pago
  // (ver la spec de esta feature). Se muestra también al día: es el único
  // acceso a la pantalla de la cuota desde el equipo, y la cuota siguiente se
  // puede pagar antes de que venza.
  const showSubscriptionBanner = teamCharges && !isTrainerView && Boolean(subscription);

  const handleConfirmLeaveGroup = async () => {
    try {
      await removeGroupUser(myMembership.groupId, myMembership.userId);
      await addGroupUser(team.id, defaultGroup.id, myMembership.userId);
      Toast.show({ type: 'success', text1: 'Saliste del grupo' });
    } catch (error) {
      // invalidateRoster también en el catch: si removeGroupUser ya se
      // aplicó server-side pero addGroupUser falla después, el roster en
      // caché queda desalineado con el estado real (usuario ya sacado del
      // grupo viejo, todavía no asignado al default) — sin refrescar acá,
      // la UI sigue mostrando datos viejos y el botón de esta misma acción
      // puede desaparecer sin explicación (canLeaveGroup ya no matchea).
      Toast.show({ type: 'error', text1: 'No pudimos sacarte del grupo', text2: error.message });
    }
    invalidateRoster();
    setLeaveVisible(false);
  };

  // Irse del equipo. El backend no deja con cuotas vencidas: ese motivo vuelve a
  // la ventana, que ofrece pagar, en vez de perderse en un aviso.
  const handleLeaveTeam = async () => {
    try {
      await removeTeamUser(team.id, myMembership.userId);
    } catch (error) {
      if (error.status === 409) return `${error.message.replace(/\.$/, '')}.`;
      setLeaveVisible(false);
      Toast.show({ type: 'error', text1: 'No pudimos sacarte del equipo', text2: error.message });
      return null;
    }
    setLeaveVisible(false);
    notifySuccess();
    Toast.show({ type: 'success', text1: `Saliste de ${team.name}` });
    router.replace('/teams');
    // Calendario, pagos, competencias y avisos dependen de los equipos propios.
    queryClient.invalidateQueries();
    return null;
  };

  const { refreshing, onRefresh } = usePullToRefresh(() => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['team', teamId] }),
    queryClient.invalidateQueries({ queryKey: ['groups', teamId] }),
    queryClient.invalidateQueries({ queryKey: ['team-users', teamId] }),
    queryClient.invalidateQueries({ queryKey: ['group-users'] }),
    queryClient.invalidateQueries({ queryKey: ['join-requests-team', teamId] }),
    queryClient.invalidateQueries({ queryKey: ['users-batch', teamId] }),
    queryClient.invalidateQueries({ queryKey: ['leaderboard', teamId] }),
    queryClient.invalidateQueries({ queryKey: ['competitions', teamId] }),
  ]));

  // Sin la opción sintética "Todos los grupos" — InlinePicker ya resuelve
  // el "sin filtro" con su propio placeholder (showPlaceholderOption).
  const groupOptions = useMemo(() => groups.map((g) => ({ id: g.id, name: g.name })), [groups]);

  const filteredMembers = useMemo(() => {
    if (!team) return [];
    const query = search.trim().toLowerCase();
    return members.filter((member) => {
      const matchesSearch = !query || member.name.toLowerCase().includes(query) || (isTrainerView && member.email.toLowerCase().includes(query));
      const matchesGroup = !groupFilter || member.groupId === groupFilter;
      return matchesSearch && matchesGroup;
    });
  }, [team, members, search, groupFilter, isTrainerView]);

  if (loadingTeam) {
    return <TeamDetailSkeleton onBack={() => goBackOr(router)} />;
  }

  if (!team && teamError && teamError.status !== 404) {
    return (
      <View className="flex-1 justify-center gap-3 bg-paper px-6 dark:bg-ink" nativeID="team-detail-load-error" testID="team-detail-load-error">
        <ErrorState idPrefix="team-detail-error" message="No pudimos cargar el equipo." onRetry={refetchTeam} retrying={fetchingTeam} />
        <Button className="self-center" idPrefix="team-detail-load-error-back-button" label="Volver" onPress={() => goBackOr(router)} />
      </View>
    );
  }

  if (!team) {
    return (
      <View className="flex-1 items-center justify-center bg-paper px-6 dark:bg-ink" nativeID="team-detail-not-found" testID="team-detail-not-found">
        <Text className="mb-4 text-center text-sm text-muted-light dark:text-slate-400" nativeID="team-detail-not-found-label" testID="team-detail-not-found-label">
          No encontramos este equipo.
        </Text>
        <Button idPrefix="team-detail-not-found-back-button" label="Volver" level="tonal" onPress={() => goBackOr(router)} />
      </View>
    );
  }

  const locationLine = [
    team.city,
    team.province ? getProvinceName(team.country, team.province) : null,
    team.country ? getCountryName(team.country) : null,
  ].filter(Boolean).join(', ');

  const corredoresContent = (
    <View className="gap-4" nativeID="team-detail-runners-tab" testID="team-detail-runners-tab">
      {canDeleteTeam && <TeamJoinRequestsSection teamId={team.id} />}
      {/* Sin corredores todavía (no por filtro) no hay nada para buscar. */}
      {loadingRoster || members.length > 0 ? (
        <View className="flex-row flex-wrap items-center gap-2.5" nativeID="team-detail-search-row" testID="team-detail-search-row">
          <View className={`h-11 flex-row items-center gap-2 rounded-xl border border-line-strong-light bg-surface-light px-3 dark:border-slate-700 dark:bg-surface ${wide ? 'w-[320px]' : isTrainerView ? 'w-full' : 'min-w-[150px] flex-1'}`} nativeID="team-detail-search-field" testID="team-detail-search-field">
            <MaterialCommunityIcons color={colors.onSurfaceVariant} name="magnify" size={18} />
            <TextInput
              accessibilityLabel="Buscar corredor"
              className="min-w-0 flex-1 text-sm text-on-light outline-none dark:text-white"
              nativeID="team-detail-search-input"
              onChangeText={setSearch}
              placeholder={isTrainerView ? 'Buscar por nombre o email' : 'Buscar por nombre'}
              placeholderTextColor={colors.onSurfaceVariant}
              testID="team-detail-search-input"
              value={search}
            />
          </View>
          {canSeeGroups ? (
            <View className={wide ? 'w-[200px]' : 'min-w-[150px] flex-1'} nativeID="team-detail-group-filter-wrap" testID="team-detail-group-filter-wrap">
              <InlinePicker onChange={setGroupFilter} options={groupOptions} placeholder="Todos los grupos" scope="team-detail-group-filter" textClassName="text-sm" value={groupFilter} widthClass="w-full" />
            </View>
          ) : null}
          {canManageTeam ? <Button icon="email-outline" idPrefix="team-detail-invite-pending-button" label="Invitaciones" onPress={() => router.push(`/teams/${team.id}/invite`)} /> : null}
          {isTrainerView && wide ? <Text className="ml-auto text-xs text-muted-light dark:text-slate-400" nativeID="team-detail-activity-note" testID="team-detail-activity-note">Actividad de los últimos 30 días</Text> : null}
        </View>
      ) : null}

      {loadingRoster ? (
        <View className="gap-2 rounded-2xl border border-line-light bg-surface-light p-3 dark:border-slate-800 dark:bg-surface" nativeID="team-detail-runners-loading" testID="team-detail-runners-loading">
          {[0, 1, 2, 3].map((i) => (
            <View className="min-h-[52px] flex-row items-center gap-3 px-1" key={i} nativeID={`team-detail-runners-loading-row-${i}`} testID={`team-detail-runners-loading-row-${i}`}>
              <SkeletonCircle nativeID={`team-detail-runners-loading-row-${i}-avatar`} size={36} testID={`team-detail-runners-loading-row-${i}-avatar`} />
              <SkeletonBlock height={14} nativeID={`team-detail-runners-loading-row-${i}-name`} testID={`team-detail-runners-loading-row-${i}-name`} width="50%" />
            </View>
          ))}
        </View>
      ) : rosterError && members.length === 0 ? (
        <ErrorState idPrefix="team-detail-runners-error" message="No pudimos cargar los corredores." onRetry={refetchRoster} />
      ) : members.length === 0 || filteredMembers.length === 0 ? (
        <View className="items-center gap-3 rounded-2xl border border-line-light bg-surface-light px-4 py-9 dark:border-slate-800 dark:bg-surface" nativeID="team-detail-runners-empty" testID="team-detail-runners-empty">
          <Text className="text-center text-sm text-muted-light dark:text-slate-400" nativeID="team-detail-runners-empty-label" testID="team-detail-runners-empty-label">
            {members.length === 0 ? 'Todavía no hay corredores en el equipo.' : 'Ningún corredor coincide con la búsqueda.'}
          </Text>
          {members.length === 0 && canManageTeam ? <Button icon="send-outline" idPrefix="team-detail-empty-invite" label="Invitar corredores" level="tonal" onPress={() => setInviteModalVisible(true)} /> : null}
          {members.length > 0 ? <Button idPrefix="team-detail-clear-search" label="Limpiar búsqueda" onPress={() => { setSearch(''); setGroupFilter(''); }} /> : null}
        </View>
      ) : isTrainerView ? (
        <TrainerRoster activity={activityByUserId} containerRef={runnerMenuContainerRef} groups={groups} members={filteredMembers} onOpenDetail={handleOpenRunnerDetail} onOpenMenu={handleOpenRunnerMenu} />
      ) : (
        <RunnerRoster currentUserId={user?.userId} groups={groups} members={filteredMembers} onOpenDetail={handleOpenRunnerDetail} showGroups={Boolean(canSeeGroups)} />
      )}
    </View>
  );

  // La pestaña Grupos entera queda oculta para un corredor común.
  const gruposContent = isTrainerView && (
    loadingGroups && groups.length === 0 ? <TeamGroupsSkeleton /> : groupsError && groups.length === 0 ? (
      <ErrorState idPrefix="team-detail-groups-error" message="No pudimos cargar los grupos." onRetry={refetchGroups} />
    ) : (
      <TeamGroups
        activity={activityByUserId}
        canManage={canManageTeam}
        deletingGroupId={deletingGroupId}
        groups={groups}
        members={members}
        onAdd={() => setCreateGroupModalVisible(true)}
        onCalendar={(group) => router.push(`/teams/${team.id}/groups/${group.id}/calendar`)}
        onDelete={setGroupPendingDelete}
        onEdit={(group) => router.push(`/teams/${team.id}/groups/${group.id}/edit`)}
      />
    )
  );

  const visibleTabs = TABS.filter((tab) => tab.id !== 'grupos' || isTrainerView);
  const leaderboardContent = <LeaderboardTab teamId={team.id} />;
  const competitionsContent = (
    <CompetitionsTab currentUserId={String(user?.userId)} focusCompetitionId={focusCompetitionId} groups={groupOptions} isTrainerView={isTrainerView} members={members} ownerId={team.ownerId} ownerName={ownerName} scrollViewRef={scrollViewRef} teamId={team.id} teamName={team.name} />
  );

  return (
    <RevealProvider phase={pageReveal.phase} revealKey={pageReveal.revealKey}>
    <View className="relative flex-1" nativeID="team-detail-screen-root" ref={runnerMenuContainerRef} testID="team-detail-screen-root">
    <ScrollView
      className="flex-1 bg-paper dark:bg-ink"
      contentContainerClassName="px-4 py-6"
      nativeID="team-detail-screen-scroll"
      ref={scrollViewRef}
      refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.accent} /> : undefined}
      showsVerticalScrollIndicator={false}
      testID="team-detail-screen-scroll"
    >
      <ScreenCard maxWidthClassName="max-w-[1280px]" nativeID="team-detail-screen-container" testID="team-detail-screen-container">
        <Reveal idPrefix="team-detail-header-reveal">
          {compactHeader ? null : <ScreenBackButton className="mb-1.5" idPrefix="team-detail-back" label="Equipos" onPress={() => router.replace('/teams')} />}
          <View className={`mb-4 flex-row flex-wrap items-center gap-y-3 ${compactHeader ? 'gap-x-2.5' : 'gap-x-4'}`} nativeID="team-detail-header" testID="team-detail-header">
            {compactHeader ? <ScreenBackButton iconOnly idPrefix="team-detail-back" label="Equipos" onPress={() => router.replace('/teams')} /> : null}
            <AvatarPicker
              accessibilityLabel={`Ícono de ${team.name}`}
              idPrefix="team-detail-photo"
              error={icon.error}
              loading={icon.busy}
              onPick={canDeleteTeam ? icon.pick : undefined}
              onRemove={canDeleteTeam ? icon.clear : undefined}
              previewUri={icon.preview}
              placeholder="team"
              size={compactHeader ? 48 : 56}
              uri={team.iconUrl}
            />
            <View className="min-w-0 flex-1" nativeID="team-detail-header-info" testID="team-detail-header-info">
              <View className="flex-row flex-wrap items-center gap-2.5" nativeID="team-detail-title-row" testID="team-detail-title-row">
                <Text accessibilityRole="header" className={`${compactHeader ? 'text-lg leading-6' : 'text-[22px]'} text-on-light dark:text-white`} nativeID="team-detail-name" style={{ fontFamily: 'Orbitron_700Bold' }} testID="team-detail-name">
                  {team.name}
                </Text>
                {team.status === 'inactivo' ? <StatusTag idPrefix="team-detail-status-tag" label="Inactivo" tone="neutral" /> : null}
              </View>
              <Text className="mt-1 text-[13px] text-muted-light dark:text-slate-400" nativeID="team-detail-location" testID="team-detail-location">
                {[
                  locationLine,
                  loadingRoster || (rosterError && !members.length) ? null : `${members.length} ${members.length === 1 ? 'corredor' : 'corredores'}`,
                  isTrainerView && groups.length ? `${groups.length} ${groups.length === 1 ? 'grupo' : 'grupos'}` : null,
                ].filter(Boolean).join(' · ')}
              </Text>
            </View>
            <View className="flex-row items-center gap-2" nativeID="team-detail-header-actions"
              // Con un solo ícono (un corredor) entra al lado del nombre.
              style={compactHeader && canManageTeam ? { width: '100%' } : undefined}
              testID="team-detail-header-actions">
              {/* La info del equipo no es solo para quien lo gestiona. */}
              <IconTooltip idPrefix="team-detail-info-button-tooltip" label="Sobre el equipo">
                <IconButton icon="information-outline" iconSize={21} idPrefix="team-detail-info-button" label="Sobre el equipo" onPress={() => setInfoModalVisible(true)} size={44} />
              </IconTooltip>
              {canManageTeam ? (
                <IconTooltip idPrefix="team-detail-edit-button-tooltip" label="Editar equipo">
                  <IconButton icon="pencil-outline" iconSize={20} idPrefix="team-detail-edit-button" label="Editar equipo" onPress={() => router.push(`/teams/${team.id}/edit`)} size={44} />
                </IconTooltip>
              ) : null}
              {canDeleteTeam ? (
                <IconTooltip align="end" idPrefix="team-detail-delete-button-tooltip" label="Eliminar equipo">
                  <IconButton icon="trash-can-outline" iconSize={20} idPrefix="team-detail-delete-button" label="Eliminar equipo" onPress={() => setDeleteModalVisible(true)} size={44} variant="danger" />
                </IconTooltip>
              ) : null}
              {canManageTeam ? <Button className={compactHeader ? 'flex-1' : ''} icon="send-outline" idPrefix="team-detail-invite-button" label="Invitar" level="primary" onPress={() => setInviteModalVisible(true)} /> : null}
              {canLeaveTeam ? (
                <IconTooltip align="end" idPrefix="team-detail-leave-button-tooltip" label="Salir">
                  <IconButton icon="exit-run" iconSize={21} idPrefix="team-detail-leave-button" label={canLeaveGroup ? 'Salir del grupo o del equipo' : 'Salir del equipo'} onPress={() => setLeaveVisible(true)} size={44} variant="danger" />
                </IconTooltip>
              ) : null}
            </View>
          </View>
        </Reveal>

        {showSubscriptionBanner && (
          <Reveal delay={60} idPrefix="team-detail-subscription-reveal">
          <TeamSubscriptionPendingBanner
            hasDebt={hasDebt}
            isPendingFirstPayment={isPendingFirstPayment}
            membershipFee={team.membershipFee}
            nextInstallment={nextInstallment}
            // Con una cuota abierta, "Pagar" abre el checkout directo, igual que en
            // el Home y en Pagos (`?pay=1`); sin cuota, solo lleva a la pantalla.
            onPay={() => router.push(nextInstallment
              ? { pathname: '/teams/[teamId]/subscription', params: { teamId: String(team.id), pay: '1' } }
              : `/teams/${team.id}/subscription`)}
          />
          </Reveal>
        )}

        <Reveal delay={80} idPrefix="team-detail-tabs-reveal">
        <TabBar active={activeTab} badges={{ competencias: competitionsHasUnseen, corredores: hasPendingRequests }} onChange={setActiveTab} scope="team-detail-tab-bar" tabs={visibleTabs} />
        </Reveal>
        {visitedTabs.has('corredores') ? (
          <TabPanel active={activeTab === 'corredores'} idPrefix="team-detail-tab-corredores">
            <Reveal delay={120} idPrefix="team-detail-runners-reveal">
              {corredoresContent}
            </Reveal>
          </TabPanel>
        ) : null}
        {visitedTabs.has('grupos') ? (
          <TabPanel active={activeTab === 'grupos'} idPrefix="team-detail-tab-grupos">
            <Reveal delay={120} idPrefix="team-detail-groups-reveal">
              {gruposContent}
            </Reveal>
          </TabPanel>
        ) : null}
        {visitedTabs.has('leaderboard') ? (
          <TabPanel active={activeTab === 'leaderboard'} idPrefix="team-detail-tab-leaderboard">
            <Reveal delay={120} idPrefix="team-detail-leaderboard-reveal">
              {leaderboardContent}
            </Reveal>
          </TabPanel>
        ) : null}
        {visitedTabs.has('competencias') ? (
          <TabPanel active={activeTab === 'competencias'} idPrefix="team-detail-tab-competencias">
            <Reveal delay={120} idPrefix="team-detail-competitions-reveal">
              {competitionsContent}
            </Reveal>
          </TabPanel>
        ) : null}
        {visitedTabs.has('rendimiento') ? (
          <TabPanel active={activeTab === 'rendimiento'} idPrefix="team-detail-tab-rendimiento">
            <Reveal delay={120} idPrefix="team-detail-dashboard-reveal">
              <DashboardScreen teamId={team.id} />
            </Reveal>
          </TabPanel>
        ) : null}
      </ScreenCard>

      <TeamInfoModal
        description={team.description}
        onClose={() => setInfoModalVisible(false)}
        ownerName={ownerName}
        requirements={team.requirements}
        visible={infoModalVisible}
      />

      <RunnerDetailModal
        fee={isTrainerView ? SUBSCRIPTION_META[runnerDetailMember?.subscriptionStatus] : null}
        groupColorIndex={runnerDetailMember ? groupColorIndex(runnerDetailMember.groupId, groups) : null}
        groupName={groups.find((g) => g.id === runnerDetailMember?.groupId)?.name}
        joinedAt={runnerDetailMember?.joinedAt}
        onClose={() => setRunnerDetailMember(null)}
        name={runnerDetailMember?.name}
        showActivity={isTrainerView}
        stats={activityByUserId.get(String(runnerDetailMember?.userId))}
        userId={runnerDetailMember?.userId}
        visible={Boolean(runnerDetailMember)}
      />

      {canDeleteTeam && (
        <DeleteTeamModal
          onCancel={() => setDeleteModalVisible(false)}
          onConfirm={handleConfirmDelete}
          teamName={team.name}
          visible={deleteModalVisible}
        />
      )}

      {canManageTeam && (
        <DeleteGroupModal
          groupName={groupPendingDelete?.name}
          onCancel={() => setGroupPendingDelete(null)}
          onConfirm={() => handleDeleteGroup(groupPendingDelete)}
          visible={!!groupPendingDelete}
        />
      )}

      {canManageTeam && (
        <CreateGroupModal
          existingNames={groups.map((g) => g.name.toLowerCase())}
          onClose={() => setCreateGroupModalVisible(false)}
          onSubmit={async ({ name, description }) => {
            const result = await createGroupInTeam({ name, description });
            if (result.success) Toast.show({ type: 'success', text1: 'Grupo creado' });
            return result;
          }}
          visible={createGroupModalVisible}
        />
      )}

      {canManageTeam && (
        <InviteMemberModal
          existingEmails={members.map((m) => m.email)}
          groups={groups}
          onClose={() => setInviteModalVisible(false)}
          onSubmit={async ({ email, groupId }) => {
            const result = await sendInvite({ teamId: team.id, email, groupId });
            if (result.success) Toast.show({ type: 'success', text1: 'Invitación enviada' });
            return result;
          }}
          visible={inviteModalVisible}
        />
      )}

      {runnerMenuMember && (
        <>
          <ExpelRunnerModal
            onCancel={() => setExpelModalVisible(false)}
            onConfirm={handleConfirmExpel}
            runnerName={runnerMenuMember.name}
            visible={expelModalVisible}
          />
          <MoveRunnerModal
            currentGroupId={runnerMenuMember.groupId}
            groups={groups}
            onCancel={() => setMoveModalVisible(false)}
            onConfirm={handleConfirmMove}
            runnerName={runnerMenuMember.name}
            visible={moveModalVisible}
          />
        </>
      )}

      {canLeaveTeam ? (
        <LeaveModal
          canLeaveGroup={canLeaveGroup}
          debtText={hasDebt ? 'Tenés cuotas vencidas con este equipo.' : null}
          groupName={myGroup?.name}
          hasDebt={hasDebt}
          onCancel={() => setLeaveVisible(false)}
          onLeaveGroup={handleConfirmLeaveGroup}
          onLeaveTeam={handleLeaveTeam}
          onPay={() => { setLeaveVisible(false); router.push(`/teams/${team.id}/subscription`); }}
          teamName={team.name}
          visible={leaveVisible}
        />
      ) : null}
    </ScrollView>
    <AnimatedDropdown
      anchorStyle={{
        left: Math.max(8, runnerMenuAnchor.x + runnerMenuAnchor.width - RUNNER_MENU_WIDTH),
        top: runnerMenuAnchor.y + runnerMenuAnchor.height + 4,
      }}
      onClose={handleCloseRunnerMenu}
      open={runnerMenuOpen}
    >
      <RunnerActionsMenu member={runnerMenuMember} onDetail={handleOpenRunnerDetail} onExpel={handleRequestExpel} onMove={handleRequestMove} />
    </AnimatedDropdown>
    </View>
    </RevealProvider>
  );
}

export function TeamDetailScreen({ teamId }) {
  return (
    <RequireAuth>
      <TeamDetailScreenContent teamId={teamId} />
    </RequireAuth>
  );
}
