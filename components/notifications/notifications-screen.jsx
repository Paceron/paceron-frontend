import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useExitAction } from '../shared/use-exit-action.js';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { useThemeColors } from '../../theme/colors.js';
import { isMobile } from '../../utils/platform.js';
import { useAuthStore } from '../../store/auth-store.js';
import { usePermissions, useUser } from '../../hooks/use-user.js';
import { useUnreadNotifications } from '../../hooks/use-notifications.js';
import { selectAdministeredTeams } from '../../store/team-store.js';
import { useAdministeredTeams } from '../../hooks/use-teams.js';
import { useMyInvitations, useInvitationMutations } from '../../hooks/use-invitations.js';
import { useMyJoinRequests, useJoinRequestMutations, useTeamsJoinRequestsMap } from '../../hooks/use-join-requests.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { formatRelativeTime } from '../../utils/relative-time.js';
import { ErrorState } from '../shared/error-state.jsx';
import { ListRow } from '../shared/list-row.jsx';
import { PersonAvatar } from '../shared/person-avatar.jsx';
import { SectionCard } from '../forms/section-card.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { SegmentedControl } from '../shared/segmented-control.jsx';
import { NoticesFeed } from './notices-feed.jsx';
import { RequireAuth } from '../guards/require-auth.jsx';
import { useTeamFees } from '../../hooks/use-team-fees.js';
import { TeamSearchPreviewModal } from '../team/team-search-preview-modal.jsx';
import { formatMonthlyFee } from '../../utils/currency.js';
import { Button } from '../shared/button.jsx';

function ReceivedInvitationRow({ invite, membershipFee, onAccept, onReject, onPreview, responding, respondingAction, first }) {
  const slug = invite.id;
  const { runExit, style: exitStyle } = useExitAction();

  const id = `received-invitation-${slug}`;
  return (
    <Animated.View nativeID={`${id}-exit`} style={exitStyle} testID={`${id}-exit`}>
      <ListRow
        accessibilityLabel={`Ver detalle de ${invite.teamName ?? 'Equipo'}`}
        actions={(
          <>
            <Button disabled={responding} idPrefix={`${id}-accept-button`} label="Aceptar" level="tonal" loading={respondingAction === 'accept'} onPress={() => runExit(onAccept)} size="sm" />
            <Button disabled={responding} idPrefix={`${id}-reject-button`} label="Rechazar" loading={respondingAction === 'reject'} onPress={() => runExit(onReject)} size="sm" />
          </>
        )}
        detail={`${invite.inviterName ? `Te invitó ${invite.inviterName}` : 'Invitación'}, ${formatRelativeTime(invite.createdAt).toLowerCase()}`}
        extra={membershipFee > 0 ? <Text className="mt-0.5 text-xs font-semibold text-on-light dark:text-slate-200" nativeID={`${id}-fee`} testID={`${id}-fee`}>{formatMonthlyFee(membershipFee)} por mes, se paga al aceptar</Text> : null}
        first={first}
        idPrefix={id}
        line="border-amber-200 dark:border-[#4a3413]"
        onPress={onPreview}
        title={invite.teamName ?? 'Equipo'}
      />
    </Animated.View>
  );
}

function SentJoinRequestRow({ request, onCancel, cancelling, first }) {
  const { runExit, style: exitStyle } = useExitAction();

  const id = `sent-join-request-${request.id}`;
  return (
    <Animated.View nativeID={`${id}-exit`} style={exitStyle} testID={`${id}-exit`}>
      <ListRow
        actions={<Button idPrefix={`${id}-cancel-button`} label="Cancelar" loading={cancelling} onPress={() => runExit(onCancel)} size="sm" />}
        detail={`Enviada ${formatRelativeTime(request.createdAt).toLowerCase()}`}
        first={first}
        idPrefix={id}
        title={request.teamName ?? 'Equipo'}
      />
    </Animated.View>
  );
}

// Solicitudes para entrar a un equipo que todavía no respondieron. Las respondidas
// ya llegan como aviso.
function MyJoinRequestsSection() {
  const { requests, error, refetch } = useMyJoinRequests();
  const { cancelJoinRequest, isCancelling } = useJoinRequestMutations();
  const [cancellingId, setCancellingId] = useState(null);
  const pending = requests.filter((request) => request.status === 'pending');

  const handleCancel = async (requestId) => {
    setCancellingId(requestId);
    try {
      await cancelJoinRequest(requestId);
      Toast.show({ type: 'success', text1: 'Solicitud cancelada' });
    } catch (cause) {
      Toast.show({ type: 'error', text1: 'No pudimos cancelar la solicitud', text2: cause.message });
    }
    setCancellingId(null);
  };

  if (error) return <View className="mb-5" nativeID="my-join-requests-error-slot" testID="my-join-requests-error-slot"><ErrorState idPrefix="my-join-requests" message="No pudimos cargar tus solicitudes." onRetry={refetch} /></View>;
  if (!pending.length) return null;
  return (
    <SectionCard scope="notifications-my-requests-section" title="Esperando respuesta">
      {pending.map((request, index) => (
        <SentJoinRequestRow cancelling={isCancelling && cancellingId === request.id} first={index === 0} key={request.id} onCancel={() => handleCancel(request.id)} request={request} />
      ))}
    </SectionCard>
  );
}

// Quienes pidieron entrar a los equipos que administra. Se responde en el equipo.
function TrainerPendingRequestsSection() {
  const router = useRouter();
  const userId = useAuthStore((s) => s.userId);
  const { teams } = useAdministeredTeams();
  const administeredTeamIds = selectAdministeredTeams(teams, userId).map((t) => t.id);
  const { byTeamId, error, refetch } = useTeamsJoinRequestsMap(administeredTeamIds);
  const pending = administeredTeamIds.flatMap((teamId) => byTeamId.get(teamId) ?? []);

  if (error) return <View className="mb-5" nativeID="trainer-pending-requests-error-slot" testID="trainer-pending-requests-error-slot"><ErrorState idPrefix="trainer-pending-requests" message="No pudimos cargar las solicitudes." onRetry={refetch} /></View>;
  if (!pending.length) return null;
  return (
    <SectionCard scope="notifications-pending-requests-section" title={pending.length === 1 ? 'Una solicitud por responder' : `${pending.length} solicitudes por responder`} variant="warning">
      {pending.map((request, index) => (
        <ListRow
          detail={`Quiere unirse a ${request.teamName ?? 'tu equipo'}`}
          first={index === 0}
          idPrefix={`trainer-pending-request-${request.id}`}
          key={request.id}
          leading={<PersonAvatar idPrefix={`trainer-pending-request-${request.id}-avatar`} name={request.runnerName ?? 'Corredor'} size={36} />}
          line="border-amber-200 dark:border-[#4a3413]"
          onPress={() => router.push(`/teams/${request.teamId}?tab=corredores`)}
          title={request.runnerName ?? 'Corredor'}
        />
      ))}
    </SectionCard>
  );
}

function NotificationsScreenContent() {
  const router = useRouter();
  const colors = useThemeColors();
  const userId = useAuthStore((s) => s.userId);
  const { user } = useUser(userId);
  const activeRole = useAuthStore((s) => s.activeRole);
  const { roles } = usePermissions(userId);
  const hasTrainerRole = roles.some((item) => item.name === 'entrenador');
  // Se puede mirar lo del otro rol sin cambiar de rol.
  const [role, setRole] = useState(activeRole === 'trainer' ? 'trainer' : 'runner');
  useEffect(() => setRole(activeRole === 'trainer' ? 'trainer' : 'runner'), [activeRole]);
  const unread = useUnreadNotifications();
  const { invitations: myInvitations, error: invitationsError, refetch: refetchInvitations } = useMyInvitations(user?.userId, user?.email);
  const { acceptInvitation, rejectInvitation } = useInvitationMutations();

  const [respondingId, setRespondingId] = useState(null);
  // Qué botón del par aceptar/rechazar está en vuelo -- sin esto, `responding`
  // (solo deshabilita, nunca cambia visualmente) hacía que aceptar una
  // invitación pareciera no responder (bug real, 2026-11-08). Mismo patrón que
  // `cancelling` en SentJoinRequestRow más arriba en este archivo.
  const [respondingAction, setRespondingAction] = useState(null);
  const [previewInvite, setPreviewInvite] = useState(null);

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
    queryClient.invalidateQueries({ queryKey: ['notifications', userId] }),
    queryClient.invalidateQueries({ queryKey: ['notifications-unread', userId] }),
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
      refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.accent} /> : undefined}
      showsVerticalScrollIndicator={false}
      testID="notifications-screen-scroll"
    >
      <ScreenCard maxWidthClassName="max-w-[760px]" nativeID="notifications-screen-container" testID="notifications-screen-container">
        <ScreenHeader
          idPrefix="notifications-screen"
          title="Notificaciones"
        />

        {hasTrainerRole ? (
          <SegmentedControl
            className="mb-5"
            idPrefix="notifications-screen-role"
            onChange={setRole}
            options={[{ id: 'runner', label: 'Corredor', count: unread.runner || null }, { id: 'trainer', label: 'Entrenador', count: unread.trainer || null }]}
            value={role}
          />
        ) : null}

        {role === 'runner' && invitationsError ? <View className="mb-5" nativeID="received-invitations-error-slot" testID="received-invitations-error-slot"><ErrorState idPrefix="received-invitations" message="No pudimos cargar las invitaciones." onRetry={refetchInvitations} /></View> : null}
        {role === 'runner' && myInvitations.length ? (
          <SectionCard scope="notifications-invitations-section" title={myInvitations.length === 1 ? 'Te invitaron a un equipo' : `Te invitaron a ${myInvitations.length} equipos`} variant="warning">
            {myInvitations.map((invite, index) => (
              <ReceivedInvitationRow
                first={index === 0}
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
          </SectionCard>
        ) : null}
        {role === 'runner' ? <MyJoinRequestsSection /> : <TrainerPendingRequestsSection />}

        <NoticesFeed key={role} role={role} unread={unread[role]} />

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
