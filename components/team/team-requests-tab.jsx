import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useExitAction } from '../shared/use-exit-action.js';
import { useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { formatRelativeTime } from '../../utils/relative-time.js';
import { SectionCard } from '../forms/section-card.jsx';
import { useTeamJoinRequests, useJoinRequestMutations } from '../../hooks/use-join-requests.js';
import { Button } from '../shared/button.jsx';

// Solicitudes de ingreso, arriba de la lista de la pestaña Corredores y solo
// para el entrenador dueño — aceptar/rechazar, tap directo sin modal de
// confirmación (mismo patrón que received-invitations-screen.jsx/notifications-screen.jsx).
function JoinRequestRow({ request, onAccept, onReject, responding, respondingAction }) {
  const { runExit, style: exitStyle } = useExitAction();

  return (
    <Animated.View nativeID={`team-request-${request.id}-exit`} style={exitStyle} testID={`team-request-${request.id}-exit`}>
    <View
      className="rounded-xl border border-line-light bg-surface-light-2 px-4 py-3 dark:border-slate-700 dark:bg-slate-900"
      nativeID={`team-request-${request.id}`}
      testID={`team-request-${request.id}`}
    >
      <Text className="text-sm font-semibold text-on-light dark:text-white" nativeID={`team-request-${request.id}-runner`} testID={`team-request-${request.id}-runner`}>
        {request.runnerName ?? 'Corredor'}
      </Text>
      <Text className="mb-2 text-xs text-muted-light dark:text-slate-400" nativeID={`team-request-${request.id}-meta`} testID={`team-request-${request.id}-meta`}>
        Pidió unirse {formatRelativeTime(request.createdAt).toLowerCase()}
      </Text>
      <View className="flex-row gap-2" nativeID={`team-request-${request.id}-actions`} testID={`team-request-${request.id}-actions`}>
        <Button
          className="flex-1"
          disabled={responding}
          icon="check"
          idPrefix={`team-request-${request.id}-accept-button`}
          label="Aceptar"
          level="primary"
          loading={respondingAction === 'accept'}
          onPress={() => runExit(onAccept)}
          size="sm"
        />
        <Button
          className="flex-1"
          disabled={responding}
          icon="close"
          idPrefix={`team-request-${request.id}-reject-button`}
          label="Rechazar"
          loading={respondingAction === 'reject'}
          onPress={() => runExit(onReject)}
          size="sm"
        />
      </View>
    </View>
    </Animated.View>
  );
}

export function TeamJoinRequestsSection({ teamId }) {
  const queryClient = useQueryClient();
  const { requests, loading } = useTeamJoinRequests(teamId);
  const { acceptJoinRequest, rejectJoinRequest, isAccepting, isRejecting } = useJoinRequestMutations();
  const [respondingId, setRespondingId] = useState(null);
  // Qué botón del par aceptar/rechazar está en vuelo -- `responding` solo
  // deshabilita, nunca cambia visualmente, así que aceptar una solicitud
  // parecía no responder (mismo bug y mismo fix que ReceivedInvitationRow
  // en notifications-screen.jsx, 2026-11-08).
  const [respondingAction, setRespondingAction] = useState(null);

  const handleAccept = async (requestId) => {
    setRespondingId(requestId);
    setRespondingAction('accept');
    try {
      await acceptJoinRequest(requestId);
      // El roster (useTeamRoster, TanStack Query) no se entera solo — sin
      // esto el corredor recién aceptado no aparece en la tab Corredores
      // hasta un refresh manual.
      queryClient.invalidateQueries({ queryKey: ['team-users', teamId] });
      queryClient.invalidateQueries({ queryKey: ['group-users'] });
      Toast.show({ type: 'success', text1: 'Corredor aceptado' });
    } catch (error) {
      Toast.show({ type: 'error', text1: 'No pudimos aceptar la solicitud', text2: error.message });
    }
    setRespondingId(null);
    setRespondingAction(null);
  };

  const handleReject = async (requestId) => {
    setRespondingId(requestId);
    setRespondingAction('reject');
    try {
      await rejectJoinRequest(requestId);
      Toast.show({ type: 'success', text1: 'Solicitud rechazada' });
    } catch (error) {
      Toast.show({ type: 'error', text1: 'No pudimos rechazar la solicitud', text2: error.message });
    }
    setRespondingId(null);
    setRespondingAction(null);
  };

  // Sin solicitudes no se muestra nada: una tarjeta que solo dice "no hay"
  // ocupa lugar arriba de la lista sin aportar. Mientras carga tampoco, para que
  // no aparezca y desaparezca un esqueleto en cada visita.
  if (loading || requests.length === 0) return null;

  return (
    <SectionCard icon="account-question-outline" scope="team-requests-section" title={`Solicitudes de ingreso · ${requests.length}`} variant="nested">
      <View className="gap-2" nativeID="team-requests-tab-list" testID="team-requests-tab-list">
        {requests.map((request) => (
          <JoinRequestRow
            key={request.id}
            onAccept={() => handleAccept(request.id)}
            onReject={() => handleReject(request.id)}
            request={request}
            responding={(isAccepting || isRejecting) && respondingId === request.id}
            respondingAction={respondingId === request.id ? respondingAction : null}
          />
        ))}
      </View>
    </SectionCard>
  );
}
