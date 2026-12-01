import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLiveSessionStore } from '../store/live-session-store.js';
import { useRealtimeChannel } from './use-realtime-channel.js';
import { useSessionGpsTracker } from './use-session-gps-tracker.js';
import { send as sendRaw } from '../services/realtime-client.js';
import { finishRunnerSession } from '../services/runnerSession.js';
import { toSessionFeedbackModel } from '../services/normalizers.js';
import { applyParticipantMessage, applyResolvedSetCount, applyRunnerStatus, initParticipants } from '../utils/trainer-participant-state.js';
import { exerciseNameById } from '../utils/trainer-participant-progress.js';
import { appendFeedEvent } from '../utils/trainer-records-feed.js';
import { useSessionParticipantsStatus } from './use-session-participants-status.js';
import { logDebug } from '../utils/debug-log.js';

// Motor no-visual de la pantalla en vivo del entrenador. A diferencia de
// hooks/use-live-session-runtime.js (corredor), acá NO hay SQLite ni ningún
// session_run local -- el entrenador es supervisor, no ejecuta series. Su GPS
// es incondicional mientras la pantalla está montada (sin el gate por serie
// activa que tiene el corredor, porque no hay series propias que gatear).
export function useTrainerSessionRuntime({ sessionInstanceId, exercises, rosterMembers, teamId, groupId }) {
  const gpsEnabled = useLiveSessionStore((s) => s.gpsEnabled);
  const queryClient = useQueryClient();

  const [participants, setParticipants] = useState(() => initParticipants(rosterMembers));
  const [feed, setFeed] = useState([]);
  const [selfPosition, setSelfPosition] = useState(null);

  const channel = sessionInstanceId ? `session:${sessionInstanceId}` : null;

  const handleChannelMessage = (msg) => {
    if (msg.type === 'presence') {
      setParticipants((current) => applyParticipantMessage(current, msg, exercises));
      return;
    }
    // El tipo es el STRING LITERAL "update:set_event" (un solo campo `type`,
    // no `type:"update"` + `event:"set_event"` separados), y el feedback real
    // viaja en `data.data` -- `data` es el MutationResponse completo
    // ({message, data}) que el endpoint HTTP devuelve, no el feedback directo
    // (Gap 20, confirmado contra
    // cmd/api/controllers/workout_feedback_controller.go#MarshalUpdateSetEvent
    // y docs/REALTIME_WS.md del backend). Leer `msg.event`/`msg.payload` acá
    // nunca matcheaba nada -- los registros del corredor nunca llegaban al
    // feed del entrenador.
    if (msg.type === 'update:set_event') {
      const payload = msg.data?.data ?? {};
      const athleteUserId = payload.athlete_user_id;
      if (athleteUserId == null) return;
      const feedback = toSessionFeedbackModel(payload);
      if (!feedback) return;
      const member = rosterMembers.find((m) => String(m.userId) === String(athleteUserId));
      setFeed((current) => appendFeedEvent(current, {
        id: feedback.id,
        athleteUserId: String(athleteUserId),
        athleteName: member?.name ?? `Atleta ${athleteUserId}`,
        athletePhotoUrl: member?.photoUrl ?? null,
        // feedback.exerciseName SIEMPRE es null (el backend no lo manda, solo
        // assignedExerciseId) -- se resuelve contra la lista de ejercicios de
        // la sesión.
        exerciseName: exerciseNameById(exercises, feedback.assignedExerciseId),
        setNumber: feedback.setNumber,
        status: feedback.completionStatus,
        timestamp: new Date(feedback.updatedAt ?? feedback.endedAt ?? Date.now()).getTime(),
      }));
      return;
    }
    // Gap 28: el backend emite esto apenas registra una asistencia (QR o
    // carga manual), sin incluir la fila nueva en el payload -- igual que
    // update:set_event, el aviso solo dice "revisá", no trae el dato. Invalida
    // la query de AttendanceSessionModal (si está montada y escuchando) en vez
    // de esperar al próximo tick del polling de 6s que esa pantalla ya tenía.
    if (msg.type === 'update:attendance_event' && teamId && groupId) {
      queryClient.invalidateQueries({ queryKey: ['attendance', teamId, 'grid', groupId, sessionInstanceId] });
    }

    // Gap 27: aviso de que se mandó un mensaje nuevo en la sesión -- sin
    // contenido, a propósito (ver utils/session-message-delivery.js y la
    // nota de privacidad en BACKEND_API_GAPS.md). Invalida la query de
    // mensajes; quien la tenga montada (el componente que usa
    // useSessionMessages) hace el refetch solo.
    if (msg.type === 'control:message_created') {
      queryClient.invalidateQueries({ queryKey: ['session-messages', sessionInstanceId] });
    }
  };

  const { status: connectionStatus, send } = useRealtimeChannel(channel, {
    onMessage: handleChannelMessage,
    enabled: Boolean(channel),
    onSubscribed: () => sendRaw(channel, 'presence', undefined, { event: 'joined', payload: {} }),
    onBeforeUnsubscribe: () => sendRaw(channel, 'presence', undefined, { event: 'left', payload: {} }),
  });

  // Gap 47: una sola query batch reemplaza el fan-out de feedback + runner
  // session por atleta. El WS sigue siendo la actualización inmediata; el
  // polling de 6s es la red de seguridad y el bootstrap.
  const { status: participantsStatus } = useSessionParticipantsStatus(sessionInstanceId, {
    enabled: Boolean(sessionInstanceId),
    refetchInterval: 6000,
  });

  useEffect(() => {
    if (!participantsStatus) return;
    const athletes = participantsStatus.participants ?? [];
    const feedback = participantsStatus.feedback ?? [];
    const resolvedByAthlete = new Map();
    let batchFeed = [];
    for (const row of feedback) {
      const athleteUserId = String(row.athleteUserId);
      resolvedByAthlete.set(athleteUserId, (resolvedByAthlete.get(athleteUserId) ?? 0) + 1);
      const member = rosterMembers.find((m) => String(m.userId) === athleteUserId);
      batchFeed = appendFeedEvent(batchFeed, {
        id: row.id,
        athleteUserId,
        athleteName: member?.name ?? `Atleta ${athleteUserId}`,
        athletePhotoUrl: member?.photoUrl ?? null,
        exerciseName: exerciseNameById(exercises, row.assignedExerciseId),
        setNumber: row.setNumber,
        status: row.completionStatus,
        timestamp: new Date(row.updatedAt ?? row.endedAt ?? 0).getTime(),
      });
    }

    setFeed((current) => {
      let merged = batchFeed;
      for (const event of current) merged = appendFeedEvent(merged, event);
      const currentIds = current.map((event) => event.id).join('|');
      const mergedIds = merged.map((event) => event.id).join('|');
      if (currentIds === mergedIds) return current;
      return merged;
    });
    setParticipants((current) => {
      let next = current;
      for (const participant of athletes) {
        const athleteUserId = String(participant.userId);
        next = applyRunnerStatus(next, athleteUserId, participant.runnerStatus);
        next = applyResolvedSetCount(next, athleteUserId, resolvedByAthlete.get(athleteUserId) ?? 0);
      }
      return next;
    });
  }, [exercises, participantsStatus, rosterMembers]);

  const gps = useSessionGpsTracker(gpsEnabled);

  useEffect(() => {
    if (!channel) return undefined;
    logDebug(`[trainer-live] gps.start() canal=${channel} gpsEnabled=${gpsEnabled}`);
    gps.start({
      onPoint: (point) => {
        send('presence', undefined, { event: 'position', payload: { latitude: point.latitude, longitude: point.longitude } });
        setSelfPosition({ latitude: point.latitude, longitude: point.longitude, ts: point.timestamp ?? Date.now() });
      },
    });
    return () => { gps.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channel]);

  const finalize = async () => {
    logDebug('[trainer-live] finalize -- control:session_finished a todo el canal');
    send('control', undefined, { event: 'session_finished', to: 'all', payload: {} });
    // Gap 26: el slide-to-finish ES el cierre de la sesión presencial del
    // lado del backend (self, PATCH status:'finished' sobre el propio
    // runner_session abierto al Play) -- sin esto, `closed_at` nunca se
    // setea y la sesión queda "abierta" para siempre del lado del backend.
    try {
      await finishRunnerSession(sessionInstanceId);
      logDebug(`[trainer-live] sesión presencial cerrada (session_instance=${sessionInstanceId})`);
    } catch (error) {
      logDebug(`[trainer-live] ERROR cerrando sesión presencial: ${error?.message ?? error}`);
    }
  };

  return { connectionStatus, participants, feed, gpsEnabled, selfPosition, finalize };
}
