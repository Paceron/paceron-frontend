import { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useExitAction } from '../shared/use-exit-action.js';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { isMobile } from '../../utils/platform.js';
import { goBackOr } from '../../utils/go-back.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useUser } from '../../hooks/use-user.js';
import { selectAdministeredTeams } from '../../store/team-store.js';
import { useTeams } from '../../hooks/use-teams.js';
import { useMyInvitations, useInvitationMutations } from '../../hooks/use-invitations.js';
import { useMyJoinRequests, useJoinRequestMutations, useTeamsJoinRequestsMap } from '../../hooks/use-join-requests.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { formatRelativeTime } from '../../utils/relative-time.js';
import { SectionCard } from '../forms/section-card.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { RequireAuth } from '../guards/require-auth.jsx';
import { useTeamFees } from '../../hooks/use-team-fees.js';
import { TeamSearchPreviewModal } from '../team/team-search-preview-modal.jsx';
import { formatMonthlyFee } from '../../utils/currency.js';

function SectionErrorState({ idPrefix, message, onRetry }) {
  return (
    <View className="gap-2 py-2" nativeID={`${idPrefix}-error`} testID={`${idPrefix}-error`}>
      <Text className="text-sm text-rose-600 dark:text-rose-400" nativeID={`${idPrefix}-error-message`} testID={`${idPrefix}-error-message`}>
        {message}
      </Text>
      <Pressable
        accessibilityLabel="Reintentar"
        className="h-9 self-start items-center justify-center rounded-full border border-slate-300 px-4 active:opacity-70 dark:border-slate-600"
        nativeID={`${idPrefix}-retry-button`}
        onPress={onRetry}
        testID={`${idPrefix}-retry-button`}
      >
        <Text className="text-xs font-semibold text-slate-700 dark:text-slate-200" nativeID={`${idPrefix}-retry-label`} testID={`${idPrefix}-retry-label`}>
          Reintentar
        </Text>
      </Pressable>
    </View>
  );
}

// Sin nombre de grupo: InvitationResponse trae group_id pero no
// group_name — mismo criterio ya documentado en el
// received-invitations-screen.jsx original (ver docs/BACKEND_API_GAPS.md
// gap 9). Este componente es ese mismo row, relocado acá sin cambios.
// `membershipFee` sale de un fetch por equipo (useTeamFees — InvitationResponse
// no trae la cuota) y puede estar undefined mientras carga: en ese caso no se
// muestra precio, porque mostrar "Gratis" sin saberlo sería mostrar un precio
// equivocado justo donde el corredor decide aceptar.
function ReceivedInvitationRow({ invite, membershipFee, onAccept, onReject, onPreview, responding, respondingAction }) {
  const colors = useThemeColors();
  const slug = invite.id;
  const isPaid = membershipFee > 0;
  const { runExit, style: exitStyle } = useExitAction();

  return (
    <Animated.View nativeID={`received-invitation-${slug}-exit`} style={exitStyle} testID={`received-invitation-${slug}-exit`}>
    <View
      className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-900"
      nativeID={`received-invitation-${slug}`}
      testID={`received-invitation-${slug}`}
    >
      <Pressable
        accessibilityLabel={`Ver detalle de ${invite.teamName ?? 'Equipo'}`}
        accessibilityRole="button"
        className="flex-row items-center gap-1 self-start active:opacity-70"
        nativeID={`received-invitation-${slug}-team`}
        onPress={onPreview}
        testID={`received-invitation-${slug}-team`}
      >
        <Text className="text-sm font-semibold text-slate-900 dark:text-white" nativeID={`received-invitation-${slug}-team-label`} testID={`received-invitation-${slug}-team-label`}>
          {invite.teamName ?? 'Equipo'}
        </Text>
        <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-right" size={16} />
      </Pressable>
      <Text className="text-xs text-slate-500 dark:text-slate-400" nativeID={`received-invitation-${slug}-meta`} testID={`received-invitation-${slug}-meta`}>
        {invite.inviterName ? `Invitado por ${invite.inviterName} · ` : 'Invitado '}
        {formatRelativeTime(invite.createdAt).toLowerCase()}
      </Text>
      {isPaid ? (
        <View className="mb-2 mt-1 flex-row items-baseline gap-1" nativeID={`received-invitation-${slug}-fee-row`} testID={`received-invitation-${slug}-fee-row`}>
          <Text className="text-xs font-bold text-[#3c6b12] dark:text-primary" nativeID={`received-invitation-${slug}-fee`} testID={`received-invitation-${slug}-fee`}>
            {formatMonthlyFee(membershipFee)}
          </Text>
          <Text className="text-[10px] font-medium text-slate-500 dark:text-slate-400" nativeID={`received-invitation-${slug}-fee-period`} testID={`received-invitation-${slug}-fee-period`}>
            /mes · se paga al aceptar
          </Text>
        </View>
      ) : (
        <View className="mb-2" nativeID={`received-invitation-${slug}-fee-spacer`} testID={`received-invitation-${slug}-fee-spacer`} />
      )}
      <View className="flex-row gap-2" nativeID={`received-invitation-${slug}-actions`} testID={`received-invitation-${slug}-actions`}>
        <Pressable
          className="h-9 flex-1 flex-row items-center justify-center gap-1.5 rounded-full bg-primary hover:opacity-90 active:opacity-80 disabled:opacity-60"
          disabled={responding}
          nativeID={`received-invitation-${slug}-accept-button`}
          onPress={() => runExit(onAccept)}
          testID={`received-invitation-${slug}-accept-button`}
        >
          {respondingAction === 'accept' ? <ActivityIndicator color={colors.onPrimary} size="small" /> : (
            <>
              <MaterialCommunityIcons color={colors.onPrimary} name="check" size={16} />
              <Text className="text-xs font-semibold uppercase tracking-wide text-[#111518]" nativeID={`received-invitation-${slug}-accept-button-label`} testID={`received-invitation-${slug}-accept-button-label`}>
                Aceptar
              </Text>
            </>
          )}
        </Pressable>
        <Pressable
          className="h-9 flex-1 flex-row items-center justify-center gap-1.5 rounded-full border border-slate-200 hover:bg-slate-100 active:opacity-80 disabled:opacity-60 dark:border-slate-700 dark:hover:bg-slate-800"
          disabled={responding}
          nativeID={`received-invitation-${slug}-reject-button`}
          onPress={() => runExit(onReject)}
          testID={`received-invitation-${slug}-reject-button`}
        >
          {respondingAction === 'reject' ? <ActivityIndicator color={colors.onSurfaceVariant} size="small" /> : (
            <>
              <MaterialCommunityIcons color={colors.onSurfaceVariant} name="close" size={16} />
              <Text className="text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-200" nativeID={`received-invitation-${slug}-reject-button-label`} testID={`received-invitation-${slug}-reject-button-label`}>
                Rechazar
              </Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
    </Animated.View>
  );
}

// Fila de "mis solicitudes enviadas" (corredor) — sin accept/reject (eso
// lo resuelve el entrenador), solo estado + cancelar si sigue pending.
function SentJoinRequestRow({ request, onCancel, cancelling }) {
  const colors = useThemeColors();
  const STATUS_LABEL = { pending: 'Pendiente', accepted: 'Aceptada', rejected: 'Rechazada' };
  const { runExit, style: exitStyle } = useExitAction();

  return (
    <Animated.View nativeID={`sent-join-request-${request.id}-exit`} style={exitStyle} testID={`sent-join-request-${request.id}-exit`}>
    <View
      className="flex-row items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-900"
      nativeID={`sent-join-request-${request.id}`}
      testID={`sent-join-request-${request.id}`}
    >
      <View className="flex-1" nativeID={`sent-join-request-${request.id}-info`} testID={`sent-join-request-${request.id}-info`}>
        <Text className="text-sm font-semibold text-slate-900 dark:text-white" nativeID={`sent-join-request-${request.id}-team`} testID={`sent-join-request-${request.id}-team`}>
          {request.teamName ?? 'Equipo'}
        </Text>
        <Text className="text-xs text-slate-500 dark:text-slate-400" nativeID={`sent-join-request-${request.id}-status`} testID={`sent-join-request-${request.id}-status`}>
          {STATUS_LABEL[request.status] ?? request.status} · {formatRelativeTime(request.createdAt).toLowerCase()}
        </Text>
      </View>
      {request.status === 'pending' && (
        <Pressable
          className="h-9 flex-row items-center justify-center rounded-full border border-slate-200 px-3 hover:bg-slate-100 active:opacity-80 disabled:opacity-60 dark:border-slate-700 dark:hover:bg-slate-800"
          disabled={cancelling}
          nativeID={`sent-join-request-${request.id}-cancel-button`}
          onPress={() => runExit(onCancel)}
          testID={`sent-join-request-${request.id}-cancel-button`}
        >
          {cancelling ? <ActivityIndicator color={colors.onSurfaceVariant} size="small" /> : (
            <Text className="text-xs font-semibold text-slate-700 dark:text-slate-200" nativeID={`sent-join-request-${request.id}-cancel-label`} testID={`sent-join-request-${request.id}-cancel-label`}>
              Cancelar
            </Text>
          )}
        </Pressable>
      )}
    </View>
    </Animated.View>
  );
}

// Sección "Mis solicitudes enviadas" — solo corredor. Colapsable, como
// las demás secciones de esta pantalla, para no saturar si hay mucho
// contenido.
function MyJoinRequestsSection() {
  const { requests, loading, error, refetch } = useMyJoinRequests();
  const { cancelJoinRequest, isCancelling } = useJoinRequestMutations();
  const [cancellingId, setCancellingId] = useState(null);
  const [collapsed, setCollapsed] = useState(false);

  const handleCancel = async (requestId) => {
    setCancellingId(requestId);
    try {
      await cancelJoinRequest(requestId);
      Toast.show({ type: 'success', text1: 'Solicitud cancelada' });
    } catch (error) {
      Toast.show({ type: 'error', text1: 'No pudimos cancelar la solicitud', text2: error.message });
    }
    setCancellingId(null);
  };

  return (
    <SectionCard collapsed={collapsed} collapsible icon="account-clock-outline" onToggle={() => setCollapsed((v) => !v)} scope="notifications-my-requests-section" title="Mis solicitudes enviadas" variant="nested">
      {loading ? (
        <View className="gap-2" nativeID="my-join-requests-loading" testID="my-join-requests-loading">
          {[0, 1].map((i) => <SkeletonBlock height={52} key={i} nativeID={`my-join-requests-loading-row-${i}`} testID={`my-join-requests-loading-row-${i}`} width="100%" />)}
        </View>
      ) : error ? (
        <SectionErrorState idPrefix="my-join-requests" message="No pudimos cargar tus solicitudes." onRetry={refetch} />
      ) : requests.length === 0 ? (
        <Text className="py-2 text-sm text-slate-500 dark:text-slate-400" nativeID="my-join-requests-empty" testID="my-join-requests-empty">
          No enviaste solicitudes para unirte a ningún equipo.
        </Text>
      ) : (
        <View className="gap-2" nativeID="my-join-requests-list" testID="my-join-requests-list">
          {requests.map((request) => (
            <SentJoinRequestRow
              cancelling={isCancelling && cancellingId === request.id}
              key={request.id}
              onCancel={() => handleCancel(request.id)}
              request={request}
            />
          ))}
        </View>
      )}
    </SectionCard>
  );
}

// Sección "Solicitudes pendientes" (agregado de equipos administrados) —
// solo entrenador. Cada ítem linkea a la pestaña Corredores del equipo
// correspondiente, donde están las solicitudes (?tab=corredores). Colapsable, mismo
// criterio que las demás secciones.
function TrainerPendingRequestsSection() {
  const router = useRouter();
  const colors = useThemeColors();
  const userId = useAuthStore((s) => s.userId);
  const { teams } = useTeams();
  const administeredTeamIds = selectAdministeredTeams(teams, userId).map((t) => t.id);
  const { byTeamId, loading, error, refetch } = useTeamsJoinRequestsMap(administeredTeamIds);
  const [collapsed, setCollapsed] = useState(false);

  const allPending = administeredTeamIds.flatMap((teamId) => byTeamId.get(teamId) ?? []);

  return (
    <SectionCard collapsed={collapsed} collapsible icon="account-question-outline" onToggle={() => setCollapsed((v) => !v)} scope="notifications-pending-requests-section" title="Solicitudes pendientes" variant="nested">
      {loading ? (
        <View className="gap-2" nativeID="trainer-pending-requests-loading" testID="trainer-pending-requests-loading">
          {[0, 1].map((i) => <SkeletonBlock height={52} key={i} nativeID={`trainer-pending-requests-loading-row-${i}`} testID={`trainer-pending-requests-loading-row-${i}`} width="100%" />)}
        </View>
      ) : error ? (
        <SectionErrorState idPrefix="trainer-pending-requests" message="No pudimos cargar las solicitudes." onRetry={refetch} />
      ) : allPending.length === 0 ? (
        <Text className="py-2 text-sm text-slate-500 dark:text-slate-400" nativeID="trainer-pending-requests-empty" testID="trainer-pending-requests-empty">
          No tenés solicitudes de ingreso pendientes.
        </Text>
      ) : (
        <View className="gap-2" nativeID="trainer-pending-requests-list" testID="trainer-pending-requests-list">
          {allPending.map((request) => (
            <Pressable
              className="flex-row items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 hover:bg-slate-100 active:opacity-80 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
              key={request.id}
              nativeID={`trainer-pending-request-${request.id}`}
              onPress={() => router.push(`/teams/${request.teamId}?tab=corredores`)}
              testID={`trainer-pending-request-${request.id}`}
            >
              <View className="flex-1" nativeID={`trainer-pending-request-${request.id}-info`} testID={`trainer-pending-request-${request.id}-info`}>
                <Text className="text-sm font-semibold text-slate-900 dark:text-white" nativeID={`trainer-pending-request-${request.id}-runner`} testID={`trainer-pending-request-${request.id}-runner`}>
                  {request.runnerName ?? 'Corredor'}
                </Text>
                <Text className="text-xs text-slate-500 dark:text-slate-400" nativeID={`trainer-pending-request-${request.id}-team`} testID={`trainer-pending-request-${request.id}-team`}>
                  Quiere unirse a {request.teamName ?? 'tu equipo'}
                </Text>
              </View>
              <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-right" size={18} />
            </Pressable>
          ))}
        </View>
      )}
    </SectionCard>
  );
}

function NotificationsScreenContent() {
  const router = useRouter();
  const colors = useThemeColors();
  const userId = useAuthStore((s) => s.userId);
  const { user } = useUser(userId);
  const activeRole = useAuthStore((s) => s.activeRole);
  const { invitations: myInvitations, loading: loadingInvitations, error: invitationsError, refetch: refetchInvitations } = useMyInvitations(user?.userId, user?.email);
  const { acceptInvitation, rejectInvitation } = useInvitationMutations();

  const [respondingId, setRespondingId] = useState(null);
  // Qué botón del par aceptar/rechazar está en vuelo -- sin esto, `responding`
  // (solo deshabilita, nunca cambia visualmente) hacía que aceptar una
  // invitación pareciera no responder (bug real, 2026-11-08). Mismo patrón que
  // `cancelling` en SentJoinRequestRow más arriba en este archivo.
  const [respondingAction, setRespondingAction] = useState(null);
  const [previewInvite, setPreviewInvite] = useState(null);
  const [invitationsCollapsed, setInvitationsCollapsed] = useState(false);

  // La cuota del equipo no viene en InvitationResponse — se resuelve por equipo,
  // ver hooks/use-team-fees.js.
  const { getFee } = useTeamFees(myInvitations.map((i) => i.teamId));

  const handleAccept = async (invitationId) => {
    const invitation = myInvitations.find((i) => i.id === invitationId);
    setRespondingId(invitationId);
    setRespondingAction('accept');
    // El roster (['team-users', teamId]) y ['group-users'] ya se invalidan
    // solos dentro de useInvitationMutations#acceptInvitation — no hace
    // falta repetirlo acá.
    const result = await acceptInvitation({ invitationId, userId: user.userId, teamId: invitation?.teamId });
    setRespondingId(null);
    setRespondingAction(null);
    if (!result.success) {
      Toast.show({ type: 'error', text1: 'No pudimos aceptar la invitación', text2: result.error });
      return;
    }
    // Equipo con cuota: el backend ya creó la membresía en
    // first_payment_pending + la cuota #1, así que el corredor puede pagar
    // ahora mismo — se lo lleva derecho al checkout en vez de dejarlo
    // descubrir el banner por su cuenta. Equipo gratis: se queda acá, igual
    // que antes de esta rama.
    const fee = getFee(invitation?.teamId);
    if (fee > 0 && invitation?.teamId) {
      Toast.show({ type: 'success', text1: 'Te uniste al equipo', text2: 'Completá el primer pago para activar tu membresía.' });
      router.push(`/teams/${invitation.teamId}/subscription`);
      return;
    }
    Toast.show({ type: 'success', text1: 'Te uniste al equipo' });
  };

  const handleReject = async (invitationId) => {
    setRespondingId(invitationId);
    setRespondingAction('reject');
    const result = await rejectInvitation({ invitationId, userId: user.userId });
    setRespondingId(null);
    setRespondingAction(null);
    if (!result.success) {
      Toast.show({ type: 'error', text1: 'No pudimos rechazar la invitación', text2: result.error });
      return;
    }
    Toast.show({ type: 'success', text1: 'Invitación rechazada' });
  };

  const queryClient = useQueryClient();
  const { refreshing, onRefresh } = usePullToRefresh(() => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['invitations-mine'] }),
    queryClient.invalidateQueries({ queryKey: ['join-requests-mine'] }),
    queryClient.invalidateQueries({ queryKey: ['join-requests-team'] }),
  ]));

  return (
    <PageReveal idPrefix="notifications-screen-page-reveal">
    <ScrollView
      className="flex-1 bg-paper dark:bg-ink"
      contentContainerClassName="px-4 py-6"
      nativeID="notifications-screen-scroll"
      refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.primary} /> : undefined}
      showsVerticalScrollIndicator={false}
      testID="notifications-screen-scroll"
    >
      <ScreenCard nativeID="notifications-screen-container" testID="notifications-screen-container">
        <View className="mb-6 flex-row items-center gap-2" nativeID="notifications-screen-header" testID="notifications-screen-header">
          <Pressable
            className="flex-row items-center gap-1.5 py-1 pr-1 hover:opacity-70 active:opacity-70"
            nativeID="notifications-screen-back-button"
            onPress={() => goBackOr(router)}
            testID="notifications-screen-back-button"
          >
            <MaterialCommunityIcons color={colors.onSurfaceVariant} name="arrow-left" size={18} />
          </Pressable>
          <Text className="text-xl text-slate-900 dark:text-white" nativeID="notifications-screen-title" style={{ fontFamily: 'Orbitron_700Bold' }} testID="notifications-screen-title">
            Notificaciones
          </Text>
        </View>

        <SectionCard collapsed={invitationsCollapsed} collapsible icon="email-outline" onToggle={() => setInvitationsCollapsed((v) => !v)} scope="notifications-invitations-section" title="Invitaciones recibidas" variant="nested">
          {loadingInvitations ? (
            <View className="gap-2" nativeID="received-invitations-loading" testID="received-invitations-loading">
              {[0, 1].map((i) => <SkeletonBlock height={78} key={i} nativeID={`received-invitations-loading-row-${i}`} testID={`received-invitations-loading-row-${i}`} width="100%" />)}
            </View>
          ) : invitationsError ? (
            <SectionErrorState idPrefix="received-invitations" message="No pudimos cargar las invitaciones." onRetry={refetchInvitations} />
          ) : myInvitations.length === 0 ? (
            <Text className="py-2 text-sm text-slate-500 dark:text-slate-400" nativeID="received-invitations-empty" testID="received-invitations-empty">
              No tenés invitaciones pendientes.
            </Text>
          ) : (
            <View className="gap-2" nativeID="received-invitations-list" testID="received-invitations-list">
              {myInvitations.map((invite) => (
                <ReceivedInvitationRow
                  invite={invite}
                  key={invite.id}
                  membershipFee={getFee(invite.teamId)}
                  onAccept={() => handleAccept(invite.id)}
                  onPreview={() => setPreviewInvite(invite)}
                  onReject={() => handleReject(invite.id)}
                  responding={respondingId === invite.id}
                  respondingAction={respondingId === invite.id ? respondingAction : null}
                />
              ))}
            </View>
          )}
        </SectionCard>

        <TeamSearchPreviewModal
          onClose={() => setPreviewInvite(null)}
          onRequest={() => {}}
          primaryAction={{
            disabled: respondingId === previewInvite?.id,
            label: 'Aceptar invitación',
            loading: respondingId === previewInvite?.id && respondingAction === 'accept',
            onPress: () => {
              const invitationId = previewInvite?.id;
              setPreviewInvite(null);
              if (invitationId) handleAccept(invitationId);
            },
          }}
          secondaryAction={{
            disabled: respondingId === previewInvite?.id,
            label: 'Rechazar',
            loading: respondingId === previewInvite?.id && respondingAction === 'reject',
            onPress: () => {
              const invitationId = previewInvite?.id;
              setPreviewInvite(null);
              if (invitationId) handleReject(invitationId);
            },
          }}
          team={previewInvite ? {
            id: previewInvite.teamId,
            name: previewInvite.teamName,
            membershipFee: getFee(previewInvite.teamId),
          } : null}
          visible={Boolean(previewInvite)}
        />

        {activeRole === 'runner' && <MyJoinRequestsSection />}
        {activeRole === 'trainer' && <TrainerPendingRequestsSection />}
      </ScreenCard>
    </ScrollView>
    </PageReveal>
  );
}

export function NotificationsScreen() {
  return (
    <RequireAuth>
      <NotificationsScreenContent />
    </RequireAuth>
  );
}
