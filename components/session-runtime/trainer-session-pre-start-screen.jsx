import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { useThemeColors } from '../../theme/colors.js';
import { isWeb } from '../../utils/platform.js';
import { RequireAuth } from '../guards/require-auth.jsx';
import { useSessionRuntimeStore } from '../../store/session-runtime-store.js';
import { useLiveSessionStore } from '../../store/live-session-store.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useTeamRoster } from '../../hooks/use-team-roster.js';
import { useSessionInstance } from '../../hooks/use-session-instance.js';
import { useUser } from '../../hooks/use-user.js';
import { filterByName } from '../../utils/attendance-filter.js';
import { colorForUserId } from '../../utils/participant-color.js';
import { logDebug } from '../../utils/debug-log.js';
import { createRunnerSession } from '../../services/runnerSession.js';
import { pendingSessionFromNavParams } from '../../utils/pending-session-nav.js';
import { AttendanceSessionModal } from './attendance-session-modal.jsx';
import { TrainerCard } from './trainer-card.jsx';
import { ParticipantAvatar } from './participant-avatar.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { SectionCard } from '../forms/section-card.jsx';
import { ListRow } from '../shared/list-row.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { StatusTag } from '../shared/status-tag.jsx';
import { SessionHero, sessionDayLabel } from './session-hero.jsx';
import { SessionPlan } from './session-plan.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { Button } from '../shared/button.jsx';

const PARTICIPANTS_COLLAPSED_COUNT = 5;

function TrainerSessionPreStartScreenContent() {
  const router = useRouter();
  const colors = useThemeColors();
  const wide = useContentIsWide();
  const navParams = useLocalSearchParams();
  const storePendingSession = useSessionRuntimeStore((s) => s.pendingSession);
  const setGpsEnabled = useLiveSessionStore((s) => s.setGpsEnabled);
  const [participantsExpanded, setParticipantsExpanded] = useState(false);
  const [participantsQuery, setParticipantsQuery] = useState('');
  const [attendanceVisible, setAttendanceVisible] = useState(false);
  const [starting, setStarting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setStarting(false);
    }, []),
  );

  // El store (Zustand, sin persist) es el camino rápido -- siempre
  // preferido, cero requests extra. Un F5 en web lo vacía (bug real,
  // 2026-10-05): ahí se reconstruye desde los params de la URL (puestos por
  // start-session-button.jsx) + un fetch de la instancia por id -- misma
  // sesión, sin mandar a home.
  const needsFallback = !storePendingSession;
  const fallbackSessionInstanceId = needsFallback ? navParams.sessionInstanceId : null;
  const { sessionInstance: fetchedSessionInstance } = useSessionInstance(fallbackSessionInstanceId, Boolean(fallbackSessionInstanceId));
  const pendingSession = storePendingSession ?? pendingSessionFromNavParams(navParams, fetchedSessionInstance);

  const teamId = pendingSession?.teamId ?? null;
  const groupId = pendingSession?.groupId ?? null;
  const { members, loading: rosterLoading, error: rosterError } = useTeamRoster(teamId, groupId ? [groupId] : []);
  const queryClient = useQueryClient();
  const retryRoster = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['team-users', teamId] }),
    queryClient.invalidateQueries({ queryKey: ['group-users'] }),
  ]);
  const trainerUserId = useAuthStore((s) => s.userId);
  const { user: trainerUser } = useUser(trainerUserId);
  // El entrenador puede figurar en el roster del grupo (es dueño del equipo,
  // a veces también miembro) -- no es un corredor más, se muestra aparte vía
  // TrainerCard, nunca mezclado en la lista de participantes.
  const runnerMembers = members.filter((m) => String(m.userId) !== String(trainerUserId));

  const sessionInstanceId = pendingSession?.sessionInstance?.id;
  // El entrenador puede salir y volver a entrar a su propia sesión ya
  // abierta sin pasar por finalizar -- esto es lo que le permite distinguir
  // "todavía no la abrí" (Play) de "ya la abrí, estoy volviendo" (Reanudar),
  // en vez de mostrar Play como si fuera a abrirla de nuevo desde cero.
  const { sessionInstance: liveInstance } = useSessionInstance(sessionInstanceId, Boolean(sessionInstanceId) && Boolean(pendingSession?.isPresencial));
  const sessionAlreadyOpen = Boolean(liveInstance?.openedAt) && !liveInstance?.closedAt;

  if (!pendingSession) return <Redirect href="/" />;

  const exercises = pendingSession.sessionInstance?.exercises ?? [];
  const sortedMembers = [...runnerMembers].sort((a, b) => a.name.localeCompare(b.name));
  const visibleMembers = participantsExpanded ? filterByName(sortedMembers, participantsQuery) : sortedMembers.slice(0, PARTICIPANTS_COLLAPSED_COUNT);

  // Permiso GPS una sola vez por sesión, mismo patrón que el handlePlay del
  // corredor (session-pre-start-screen.jsx) -- el entrenador también comparte
  // su posición real en el mapa (useTrainerSessionRuntime depende de
  // gpsEnabled vía useLiveSessionStore). Solo el permiso importa acá, sin
  // getCurrentPositionAsync bloqueante (ya descartado del lado del corredor
  // por no respetar su propio timeout).
  const handlePlay = async () => {
    if (starting) return;
    setStarting(true);
    const startedAt = Date.now();
    let gpsEnabled = false;
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      gpsEnabled = Boolean(permission.granted);
    } catch (error) {
      gpsEnabled = false;
      logDebug(`[trainer-pre-start] permiso GPS ERROR ${error?.message ?? error}`);
    }
    // Mismo log que session-pre-start-screen.jsx (corredor) -- antes este
    // flujo no logueaba nada, así que un "el entrenador no comparte su
    // posición" no se podía distinguir de "nunca se intentó" vs "se negó el
    // permiso" (2026-10-01).
    logDebug(`[trainer-pre-start] permiso GPS resuelto (${Date.now() - startedAt}ms) granted=${gpsEnabled}`);
    setGpsEnabled(gpsEnabled);
    // Gap 26: el Play del entrenador ES la apertura de la sesión presencial
    // del lado del backend (self, sin athleteUserId -- el owner autenticado).
    // Sin este POST, el backend nunca marca `opened_at` y CUALQUIER corredor
    // que intente crear su propio runner_session (su propio Play) recibe 409
    // `session_not_opened` para siempre. Se dispara en segundo plano: la
    // navegación no espera la red (con Render frío podía tardar ~25 s), y un
    // fallo queda logueado sin bloquear la supervisión.
    createRunnerSession(sessionInstanceId)
      .then(() => logDebug(`[trainer-pre-start] sesión presencial ${sessionAlreadyOpen ? 'reanudada' : 'abierta'} (session_instance=${sessionInstanceId})`))
      .catch((error) => logDebug(`[trainer-pre-start] ERROR abriendo/reanudando sesión presencial: ${error?.message ?? error}`));
    router.push('/trainer-session-live');
  };

  return (
    <View className="flex-1 bg-paper dark:bg-ink" nativeID="trainer-session-pre-start-screen-root" testID="trainer-session-pre-start-screen-root">
      <View className={`flex-1 w-full self-center `} nativeID="trainer-session-pre-start-screen-width-container" testID="trainer-session-pre-start-screen-width-container">
      <PageReveal idPrefix="trainer-session-pre-start-page-reveal">
      <ScrollView contentContainerClassName="px-4 py-6" nativeID="trainer-session-pre-start-screen-scroll" testID="trainer-session-pre-start-screen-scroll">
      <ScreenCard maxWidthClassName="max-w-[1100px]" nativeID="trainer-session-pre-start-screen-container" testID="trainer-session-pre-start-screen-container">
        <ScreenHeader
          actions={<Button icon="clipboard-check-outline" idPrefix="trainer-session-pre-start-screen-attendance-button" label="Asistencia" level={isWeb ? 'primary' : 'tonal'} onPress={() => setAttendanceVisible(true)} />}
          backLabel="Volver"
          idPrefix="trainer-session-pre-start-screen"
          onBack={() => router.back()}
          title="Sesión"
        />
        <SessionHero
          figure={pendingSession.timeFrom?.slice(0, 5) || 'Sin horario'}
          figureDetail={pendingSession.timeFrom && pendingSession.timeTo ? `hasta las ${pendingSession.timeTo.slice(0, 5)}` : null}
          idPrefix="trainer-session-pre-start-screen"
          label={sessionDayLabel(pendingSession.date)}
          location={pendingSession.location}
          name={pendingSession.sessionInstance?.name ?? 'Entrenamiento'}
          note={isWeb ? 'Se abre desde la app del teléfono, que usa el GPS.' : null}
          scope={[pendingSession.teamName, pendingSession.groupName, 'Presencial']}
          status={sessionAlreadyOpen ? <StatusTag idPrefix="trainer-session-pre-start-screen-open-tag" label="En curso" tone="accent" /> : null}
        />
        <View className={wide ? 'flex-row items-start gap-5' : ''} nativeID="trainer-session-pre-start-screen-columns" testID="trainer-session-pre-start-screen-columns">
          <View className={wide ? 'min-w-0 flex-1' : ''} nativeID="trainer-session-pre-start-screen-main" testID="trainer-session-pre-start-screen-main">
            <SessionPlan exercises={exercises} idPrefix="trainer-session-pre-start-screen" />
          </View>
          <View className={wide ? 'w-[340px]' : ''} nativeID="trainer-session-pre-start-screen-side" testID="trainer-session-pre-start-screen-side">
            <SectionCard scope="trainer-session-pre-start-screen-participants" title={`Participantes: ${sortedMembers.length}`}>
              {trainerUser ? <TrainerCard idPrefix="trainer-session-pre-start-screen-trainer-card" name={trainerUser.name} photoUrl={trainerUser.photoUrl} /> : null}
              {participantsExpanded ? (
                <TextInput
                  accessibilityLabel="Buscar participante"
                  className="my-2 h-11 rounded-xl border border-line-strong-light bg-surface-light px-3 text-sm text-on-light outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  nativeID="trainer-session-pre-start-screen-participants-search"
                  onChangeText={setParticipantsQuery}
                  placeholder="Buscar participante"
                  placeholderTextColor={colors.onSurfaceVariant}
                  testID="trainer-session-pre-start-screen-participants-search"
                  value={participantsQuery}
                />
              ) : null}
              {rosterLoading ? <ActivityIndicator color={colors.accent} size="small" />
                : rosterError ? <ErrorState idPrefix="trainer-session-pre-start-screen-participants-error" message="No pudimos cargar los participantes." onRetry={retryRoster} />
                  : sortedMembers.length === 0 ? <Text className="py-2 text-sm text-muted-light dark:text-slate-400" nativeID="trainer-session-pre-start-screen-participants-empty" testID="trainer-session-pre-start-screen-participants-empty">Todavía no hay corredores en este grupo.</Text>
                    : visibleMembers.map((member) => {
                      const rowId = `trainer-session-pre-start-screen-participant-${member.userId}`;
                      return <ListRow idPrefix={rowId} key={member.userId} leading={<ParticipantAvatar color={colorForUserId(member.userId)} idPrefix={`${rowId}-avatar`} name={member.name} photoUrl={member.photoUrl} size={36} />} title={member.name} />;
                    })}
              {!participantsExpanded && sortedMembers.length > PARTICIPANTS_COLLAPSED_COUNT ? <Button className="mt-2 self-start" idPrefix="trainer-session-pre-start-screen-participants-expand-button" label={`Ver los ${sortedMembers.length}`} onPress={() => setParticipantsExpanded(true)} size="sm" /> : null}
            </SectionCard>
          </View>
        </View>
      </ScreenCard>
      </ScrollView>
      </PageReveal>

      {!isWeb && (
        <View className="border-t border-line-light bg-surface-light px-4 pb-4 pt-3 dark:border-slate-800 dark:bg-surface" nativeID="trainer-session-pre-start-screen-footer" testID="trainer-session-pre-start-screen-footer">
          <Button icon="play" idPrefix="trainer-session-pre-start-screen-play-button" label={sessionAlreadyOpen ? 'Volver a la sesión' : 'Abrir sesión'} level="primary" loading={starting} onPress={handlePlay} size="lg" />
        </View>
      )}
      </View>

      <AttendanceSessionModal
        groupId={groupId}
        onClose={() => setAttendanceVisible(false)}
        sessionDate={pendingSession.date}
        sessionInstanceId={pendingSession.sessionInstance?.id}
        sessionName={pendingSession.sessionInstance?.name}
        teamId={teamId}
        teamName={pendingSession.teamName}
        visible={attendanceVisible}
      />
    </View>
  );
}

export function TrainerSessionPreStartScreen() {
  return (
    <RequireAuth>
      <TrainerSessionPreStartScreenContent />
    </RequireAuth>
  );
}
