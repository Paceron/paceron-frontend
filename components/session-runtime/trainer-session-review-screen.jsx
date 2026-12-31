import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, Text, View, ActivityIndicator } from 'react-native';
import { SectionCard } from '../forms/section-card.jsx';
import { ListRow } from '../shared/list-row.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { StatusTag } from '../shared/status-tag.jsx';
import { SessionHero, sessionDayLabel } from './session-hero.jsx';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useThemeColors } from '../../theme/colors.js';
import { isMobile } from '../../utils/platform.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { RequireAuth } from '../guards/require-auth.jsx';
import { useSessionRuntimeStore } from '../../store/session-runtime-store.js';
import { useSessionReviewStore } from '../../store/session-review-store.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useTeamRoster } from '../../hooks/use-team-roster.js';
import { useSessionInstance } from '../../hooks/use-session-instance.js';
import { useTrainerSessionSummary } from '../../hooks/use-trainer-session-summary.js';
import { useUser } from '../../hooks/use-user.js';
import { pendingSessionFromNavParams } from '../../utils/pending-session-nav.js';
import { buildReviewSlotNavParams } from '../../utils/review-slot-nav.js';
import { filterFeedByAthlete } from '../../utils/trainer-records-feed.js';
import { colorForUserId } from '../../utils/participant-color.js';
import { ParticipantAvatar } from './participant-avatar.jsx';
import { RecordsFeedModal } from './records-feed-modal.jsx';
import { AttendanceSessionModal } from './attendance-session-modal.jsx';
import { TrainerCard } from './trainer-card.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { Button } from '../shared/button.jsx';

// Resumen post-sesión del entrenador -- entra acá después de confirmar el
// slide-to-finish (trainer-session-live-screen.jsx) o desde el calendario
// para una sesión presencial pasada (ver start-session-button.jsx). Mismo
// propósito que la pantalla de revisión del corredor (session-review-screen),
// pero a nivel de TODA la sesión: quién vino, cómo le fue a cada uno, y
// acceso directo a asistencia -- sin esto, el entrenador tenía que ir al
// módulo de asistencia general y volver a elegir equipo/grupo/sesión a mano.
const STATUS_META = {
  none: { label: 'No se unió', tone: 'neutral' },
  wip: { label: 'Sin cerrar', tone: 'warn' },
  finished: { label: 'Completó', tone: 'ok' },
  interrupted: { label: 'Interrumpió', tone: 'warn' },
};


function ParticipantRow({ participant, idPrefix, onPress, first }) {
  const colors = useThemeColors();
  const meta = STATUS_META[participant.runnerStatus ?? 'none'];
  const rowId = `${idPrefix}-participant-${participant.userId}`;
  return (
    <ListRow
      extra={participant.statusLoading
        ? <ActivityIndicator className="mt-1 self-start" color={colors.accent} nativeID={`${rowId}-status-loading`} size="small" testID={`${rowId}-status-loading`} />
        : <View className="mt-1 flex-row" nativeID={`${rowId}-status-row`} testID={`${rowId}-status-row`}><StatusTag idPrefix={`${rowId}-status`} label={meta.label} tone={meta.tone} /></View>}
      first={first}
      idPrefix={rowId}
      leading={<ParticipantAvatar color={colorForUserId(participant.userId)} idPrefix={`${rowId}-avatar`} name={participant.name} photoUrl={participant.photoUrl} size={36} />}
      onPress={participant.statusLoading ? undefined : onPress}
      title={participant.name}
    />
  );
}

function TrainerSessionReviewScreenContent() {
  const router = useRouter();
  const colors = useThemeColors();
  const navParams = useLocalSearchParams();
  const storePendingSession = useSessionRuntimeStore((s) => s.pendingSession);
  const clearPendingSession = useSessionRuntimeStore((s) => s.clearPendingSession);
  const setReviewSlot = useSessionReviewStore((s) => s.setReviewSlot);
  const [attendanceVisible, setAttendanceVisible] = useState(false);
  const [feedVisible, setFeedVisible] = useState(false);
  const [feedFilterAthleteId, setFeedFilterAthleteId] = useState(null);

  // El store (Zustand, sin persist) es el camino rápido -- siempre
  // preferido, cero requests extra. Un F5 en web lo vacía (bug real,
  // 2026-10-05): ahí se reconstruye desde los params de la URL (puestos por
  // start-session-button.jsx/trainer-session-live-screen.jsx) + un fetch de
  // la instancia por id -- misma sesión, sin mandar a home.
  const needsFallback = !storePendingSession;
  const fallbackSessionInstanceId = needsFallback ? navParams.sessionInstanceId : null;
  const { sessionInstance: fetchedSessionInstance } = useSessionInstance(fallbackSessionInstanceId, Boolean(fallbackSessionInstanceId));
  const pendingSession = storePendingSession ?? pendingSessionFromNavParams(navParams, fetchedSessionInstance);

  const teamId = pendingSession?.teamId ?? null;
  const groupId = pendingSession?.groupId ?? null;
  const sessionInstanceId = pendingSession?.sessionInstance?.id;
  const exercises = pendingSession?.sessionInstance?.exercises ?? [];
  const { members: rosterMembers, loading: rosterLoading, error: rosterError } = useTeamRoster(teamId, groupId ? [groupId] : []);
  const trainerUserId = useAuthStore((s) => s.userId);
  const { user: trainerUser } = useUser(trainerUserId);
  // El entrenador puede figurar en el roster del grupo -- no es un corredor
  // más, se muestra aparte vía TrainerCard, nunca en la lista de abajo.
  const runnerMembers = rosterMembers.filter((m) => String(m.userId) !== String(trainerUserId));
  const { participants, feed, loading } = useTrainerSessionSummary({ sessionInstanceId, exercises, rosterMembers: runnerMembers });

  const sortedParticipants = useMemo(() => [...participants].sort((a, b) => a.name.localeCompare(b.name)), [participants]);
  const visibleFeed = filterFeedByAthlete(feed, feedFilterAthleteId);
  const feedOptions = runnerMembers.map((m) => ({ id: m.userId, name: m.name }));
  const attendedCount = sortedParticipants.filter((p) => p.runnerStatus === 'finished' || p.runnerStatus === 'interrupted' || p.runnerStatus === 'wip').length;

  // La query batch no expone un refetch propio acá; invalidar por prefijo
  // alcanza y además refresca las pantallas de revisión por atleta.
  const queryClient = useQueryClient();
  const { refreshing, onRefresh } = usePullToRefresh(() => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['session-feedback'] }),
    queryClient.invalidateQueries({ queryKey: ['runner-session'] }),
    queryClient.invalidateQueries({ queryKey: ['session-participants-status'] }),
    queryClient.invalidateQueries({ queryKey: ['team-users', teamId] }),
  ]));

  const retryRoster = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['team-users', teamId] }),
    queryClient.invalidateQueries({ queryKey: ['group-users'] }),
  ]);

  if (!pendingSession) return <Redirect href="/" />;

  // router.replace, no router.back(): esta pantalla se llega siempre por
  // la misma cadena de pushes (calendario -> pre-start -> live ->
  // review), 3 niveles -- un solo back() vuelve a la pantalla LIVE, que ya
  // terminó (WS desconectado, sin participantes) y se ve en blanco; un
  // segundo back() recién ahí llega a pre-start, mostrando el botón de
  // iniciar de nuevo (bug real reportado, 2026-10-08: "a veces me manda
  // al pre-sesión... otras me deja en una pantalla en blanco"). Reemplazar
  // todo el stack en un solo salto evita volver a montar cualquiera de las
  // dos pantallas intermedias, ya obsoletas una vez terminada la sesión.
  const handleDone = () => {
    clearPendingSession();
    router.replace('/administered-calendar');
  };

  const openAthleteReview = (participant) => {
    const mode = participant.runnerStatus === 'finished' || participant.runnerStatus === 'interrupted' ? 'review' : 'manual';
    const slot = {
      sessionInstance: pendingSession.sessionInstance,
      sessionInstanceId,
      date: pendingSession.date,
      sessionName: pendingSession.sessionInstance?.name,
      role: 'trainer',
      athleteUserId: participant.userId,
      mode,
      completionStatus: participant.runnerStatus,
      teamId: pendingSession.teamId ?? null,
      teamName: pendingSession.teamName ?? null,
      groupName: pendingSession.groupName ?? null,
    };
    setReviewSlot(slot);
    router.push({ pathname: '/training-session-review', params: buildReviewSlotNavParams(slot) });
  };

  return (
    <View className="flex-1 bg-paper dark:bg-ink" nativeID="trainer-session-review-screen-root" testID="trainer-session-review-screen-root">
      <PageReveal idPrefix="trainer-session-review-page-reveal">
      <ScrollView className="flex-1" contentContainerClassName="px-4 py-6" nativeID="trainer-session-review-screen-scroll" refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.accent} /> : undefined} testID="trainer-session-review-screen-scroll">
      <ScreenCard nativeID="trainer-session-review-screen-container" testID="trainer-session-review-screen-container">
        <ScreenHeader
          actions={(
            <>
              <Button icon="clipboard-check-outline" idPrefix="trainer-session-review-screen-attendance-button" label="Asistencia" onPress={() => setAttendanceVisible(true)} />
              <Button icon="clipboard-text-multiple-outline" idPrefix="trainer-session-review-screen-feed-button" label={`Registros: ${feed.length}`} level="tonal" onPress={() => setFeedVisible(true)} />
            </>
          )}
          backLabel="Calendario"
          idPrefix="trainer-session-review-screen"
          onBack={handleDone}
          title="Sesión finalizada"
        />
        <SessionHero
          figure={`${attendedCount}/${sortedParticipants.length}`}
          idPrefix="trainer-session-review-screen"
          label="Participaron"
          location={pendingSession.location}
          name={pendingSession.sessionInstance?.name ?? 'Entrenamiento'}
          scope={[sessionDayLabel(pendingSession.date), pendingSession.teamName, pendingSession.groupName]}
        />
        <SectionCard scope="trainer-session-review-screen-participants" title="Participantes">
          {trainerUser ? <TrainerCard idPrefix="trainer-session-review-screen-trainer-card" name={trainerUser.name} photoUrl={trainerUser.photoUrl} /> : null}
          {rosterLoading ? <ActivityIndicator color={colors.accent} size="small" />
            : rosterError ? <ErrorState idPrefix="trainer-session-review-screen-participants-error" message="No pudimos cargar los participantes." onRetry={retryRoster} />
              : sortedParticipants.map((participant, index) => <ParticipantRow first={index === 0 && !trainerUser} idPrefix="trainer-session-review-screen" key={participant.userId} onPress={() => openAthleteReview(participant)} participant={participant} />)}
          {!rosterLoading && !rosterError && !loading && sortedParticipants.length === 0 ? <Text className="py-2 text-sm text-muted-light dark:text-slate-400" nativeID="trainer-session-review-screen-participants-empty" testID="trainer-session-review-screen-participants-empty">Todavía no hay corredores en este grupo.</Text> : null}
        </SectionCard>
      </ScreenCard>
      </ScrollView>
      </PageReveal>

      <AttendanceSessionModal
        groupId={groupId}
        onClose={() => setAttendanceVisible(false)}
        sessionDate={pendingSession.date}
        sessionInstanceId={sessionInstanceId}
        sessionName={pendingSession.sessionInstance?.name}
        teamId={teamId}
        teamName={pendingSession.teamName}
        visible={attendanceVisible}
      />

      <RecordsFeedModal
        feed={visibleFeed}
        feedFilterAthleteId={feedFilterAthleteId}
        feedOptions={feedOptions}
        idPrefix="trainer-session-review-screen-feed-modal"
        onChangeFeedFilter={setFeedFilterAthleteId}
        onClose={() => setFeedVisible(false)}
        visible={feedVisible}
      />
    </View>
  );
}

export function TrainerSessionReviewScreen() {
  return (
    <RequireAuth>
      <TrainerSessionReviewScreenContent />
    </RequireAuth>
  );
}
