import { useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useExitAction } from '../shared/use-exit-action.js';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { useThemeColors } from '../../theme/colors.js';
import { isMobile } from '../../utils/platform.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useUser } from '../../hooks/use-user.js';
import { selectAdministeredTeams } from '../../store/team-store.js';
import { useTeams } from '../../hooks/use-teams.js';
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
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { RequireAuth } from '../guards/require-auth.jsx';
import { useTeamFees } from '../../hooks/use-team-fees.js';
import { TeamSearchPreviewModal } from '../team/team-search-preview-modal.jsx';
import { formatMonthlyFee } from '../../utils/currency.js';
import { Button } from '../shared/button.jsx';
import { StatusTag } from '../shared/status-tag.jsx';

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
        onPress={onPreview}
        title={invite.teamName ?? 'Equipo'}
      />
    </Animated.View>
  );
}

const SENT_STATUS = {
  pending: { label: 'Pendiente', tone: 'warn' },
  accepted: { label: 'Aceptada', tone: 'ok' },
  rejected: { label: 'Rechazada', tone: 'danger' },
};

// Fila de "mis solicitudes enviadas" (corredor) — sin accept/reject (eso
// lo resuelve el entrenador), solo estado + cancelar si sigue pending.
function SentJoinRequestRow({ request, onCancel, cancelling, first }) {
  const status = SENT_STATUS[request.status] ?? { label: request.status, tone: 'neutral' };
  const { runExit, style: exitStyle } = useExitAction();

  const id = `sent-join-request-${request.id}`;
  return (
    <Animated.View nativeID={`${id}-exit`} style={exitStyle} testID={`${id}-exit`}>
      <ListRow
        actions={request.status === 'pending' ? <Button idPrefix={`${id}-cancel-button`} label="Cancelar" loading={cancelling} onPress={() => runExit(onCancel)} size="sm" /> : null}
        detail={formatRelativeTime(request.createdAt)}
        extra={<View className="mt-1 flex-row" nativeID={`${id}-status`} testID={`${id}-status`}><StatusTag idPrefix={`${id}-status-tag`} label={status.label} tone={status.tone} /></View>}
        first={first}
        idPrefix={id}
        title={request.teamName ?? 'Equipo'}
      />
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
    <SectionCard scope="notifications-my-requests-section" title="Mis solicitudes enviadas" variant="nested">
      {loading ? (
        <View className="gap-2" nativeID="my-join-requests-loading" testID="my-join-requests-loading">
          {[0, 1].map((i) => <SkeletonBlock height={52} key={i} nativeID={`my-join-requests-loading-row-${i}`} testID={`my-join-requests-loading-row-${i}`} width="100%" />)}
        </View>
      ) : error ? (
        <ErrorState idPrefix="my-join-requests" message="No pudimos cargar tus solicitudes." onRetry={refetch} />
      ) : requests.length === 0 ? (
        <Text className="py-2 text-sm text-muted-light dark:text-slate-400" nativeID="my-join-requests-empty" testID="my-join-requests-empty">
          No enviaste solicitudes para unirte a ningún equipo.
        </Text>
      ) : (
        <View nativeID="my-join-requests-list" testID="my-join-requests-list">
          {requests.map((request, index) => (
            <SentJoinRequestRow
              first={index === 0}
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
  const userId = useAuthStore((s) => s.userId);
  const { teams, loading: loadingTeams } = useTeams();
  const administeredTeamIds = selectAdministeredTeams(teams, userId).map((t) => t.id);
  const { byTeamId, loading: loadingRequests, error, refetch } = useTeamsJoinRequestsMap(administeredTeamIds);
  const loading = loadingTeams || loadingRequests;

  const allPending = administeredTeamIds.flatMap((teamId) => byTeamId.get(teamId) ?? []);

  return (
    <SectionCard scope="notifications-pending-requests-section" title="Solicitudes pendientes" variant="nested">
      {loading ? (
        <View className="gap-2" nativeID="trainer-pending-requests-loading" testID="trainer-pending-requests-loading">
          {[0, 1].map((i) => <SkeletonBlock height={52} key={i} nativeID={`trainer-pending-requests-loading-row-${i}`} testID={`trainer-pending-requests-loading-row-${i}`} width="100%" />)}
        </View>
      ) : error ? (
        <ErrorState idPrefix="trainer-pending-requests" message="No pudimos cargar las solicitudes." onRetry={refetch} />
      ) : allPending.length === 0 ? (
        <Text className="py-2 text-sm text-muted-light dark:text-slate-400" nativeID="trainer-pending-requests-empty" testID="trainer-pending-requests-empty">
          No tenés solicitudes de ingreso pendientes.
        </Text>
      ) : (
        <View nativeID="trainer-pending-requests-list" testID="trainer-pending-requests-list">
          {allPending.map((request, index) => (
            <ListRow
              detail={`Quiere unirse a ${request.teamName ?? 'tu equipo'}`}
              first={index === 0}
              idPrefix={`trainer-pending-request-${request.id}`}
              key={request.id}
              leading={<PersonAvatar idPrefix={`trainer-pending-request-${request.id}-avatar`} name={request.runnerName ?? 'Corredor'} size={36} />}
              onPress={() => router.push(`/teams/${request.teamId}?tab=corredores`)}
              title={request.runnerName ?? 'Corredor'}
            />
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
      refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.accent} /> : undefined}
      showsVerticalScrollIndicator={false}
      testID="notifications-screen-scroll"
    >
      <ScreenCard nativeID="notifications-screen-container" testID="notifications-screen-container">
        <ScreenHeader
          idPrefix="notifications-screen"
          title="Notificaciones"
        />

        <SectionCard scope="notifications-invitations-section" title="Invitaciones recibidas" variant="nested">
          {loadingInvitations ? (
            <View className="gap-2" nativeID="received-invitations-loading" testID="received-invitations-loading">
              {[0, 1].map((i) => <SkeletonBlock height={78} key={i} nativeID={`received-invitations-loading-row-${i}`} testID={`received-invitations-loading-row-${i}`} width="100%" />)}
            </View>
          ) : invitationsError ? (
            <ErrorState idPrefix="received-invitations" message="No pudimos cargar las invitaciones." onRetry={refetchInvitations} />
          ) : myInvitations.length === 0 ? (
            <Text className="py-2 text-sm text-muted-light dark:text-slate-400" nativeID="received-invitations-empty" testID="received-invitations-empty">
              No tenés invitaciones pendientes.
            </Text>
          ) : (
            <View nativeID="received-invitations-list" testID="received-invitations-list">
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
