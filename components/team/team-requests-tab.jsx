import { useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useExitAction } from '../shared/use-exit-action.js';
import { useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { formatRelativeTime } from '../../utils/relative-time.js';
import { useTeamJoinRequests, useJoinRequestMutations } from '../../hooks/use-join-requests.js';
import { ListRow } from '../shared/list-row.jsx';
import { PersonAvatar } from '../shared/person-avatar.jsx';
import { Button } from '../shared/button.jsx';
import { Reveal } from '../shared/reveal.jsx';

// Solicitudes de ingreso, arriba de la lista de la pestaña Corredores y solo
// para el entrenador dueño — aceptar/rechazar, tap directo sin modal de
// confirmación (mismo patrón que received-invitations-screen.jsx/notifications-screen.jsx).
function JoinRequestRow({ request, onAccept, onReject, responding, respondingAction, first }) {
  const { runExit, style: exitStyle } = useExitAction();

  const id = `team-request-${request.id}`;
  const name = request.runnerName ?? 'Un corredor';
  return (
    <Animated.View nativeID={`${id}-exit`} style={exitStyle} testID={`${id}-exit`}>
      <ListRow
        actions={(
          <>
            <Button accessibilityLabel={`Aceptar a ${name}`} disabled={responding} icon="check" idPrefix={`${id}-accept-button`} label="Aceptar" level="tonal" loading={respondingAction === 'accept'} onPress={() => runExit(onAccept)} />
            <Button accessibilityLabel={`Rechazar a ${name}`} disabled={responding} idPrefix={`${id}-reject-button`} label="Rechazar" loading={respondingAction === 'reject'} onPress={() => runExit(onReject)} />
          </>
        )}
        detail={`Pidió unirse ${formatRelativeTime(request.createdAt).toLowerCase()}`}
        first={first}
        idPrefix={id}
        leading={<PersonAvatar idPrefix={`${id}-avatar`} name={name} size={36} />}
        line="border-amber-200 dark:border-[#4a3413]"
        title={`${name} quiere entrar al equipo`}
      />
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
    <Reveal idPrefix="team-requests-reveal">
    <View className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 px-4 dark:border-[#4a3413] dark:bg-[#221a0e]" nativeID="team-requests-section" testID="team-requests-section">
      {requests.map((request, index) => (
        <JoinRequestRow
          first={index === 0}
          key={request.id}
          onAccept={() => handleAccept(request.id)}
          onReject={() => handleReject(request.id)}
          request={request}
          responding={(isAccepting || isRejecting) && respondingId === request.id}
          respondingAction={respondingId === request.id ? respondingAction : null}
        />
      ))}
    </View>
    </Reveal>
  );
}
