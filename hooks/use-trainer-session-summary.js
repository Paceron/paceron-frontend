import { useSessionParticipantsStatus } from './use-session-participants-status.js';
import { exerciseNameById } from '../utils/trainer-participant-progress.js';
import { appendFeedEvent } from '../utils/trainer-records-feed.js';

// Resumen ESTÁTICO post-sesión para el entrenador. Usa el endpoint batch de
// participantes (Gap 47) en vez de un fan-out por atleta: mismo dato que
// use-trainer-session-runtime.js, pero sin WS/GPS/presencia.
export function useTrainerSessionSummary({ sessionInstanceId, exercises, rosterMembers }) {
  const { status, loading, error } = useSessionParticipantsStatus(sessionInstanceId);

  const statusByUserId = new Map(
    (status?.participants ?? []).map((participant) => [String(participant.userId), participant]),
  );
  const feedbackByUserId = new Map();
  for (const row of status?.feedback ?? []) {
    const userId = String(row.athleteUserId);
    const rows = feedbackByUserId.get(userId) ?? [];
    rows.push(row);
    feedbackByUserId.set(userId, rows);
  }

  let feed = [];
  for (const row of status?.feedback ?? []) {
    const member = (rosterMembers ?? []).find((m) => String(m.userId) === String(row.athleteUserId));
    feed = appendFeedEvent(feed, {
      id: row.id,
      athleteUserId: String(row.athleteUserId),
      athleteName: member?.name ?? `Atleta ${row.athleteUserId}`,
      athletePhotoUrl: member?.photoUrl ?? null,
      exerciseName: exerciseNameById(exercises, row.assignedExerciseId),
      setNumber: row.setNumber,
      status: row.completionStatus,
      timestamp: new Date(row.updatedAt ?? row.endedAt ?? 0).getTime(),
    });
  }

  const participants = (rosterMembers ?? []).map((member) => {
    const userId = String(member.userId);
    const rows = feedbackByUserId.get(userId) ?? [];
    return {
      userId,
      name: member.name,
      photoUrl: member.photoUrl ?? null,
      runnerStatus: statusByUserId.get(userId)?.runnerStatus ?? null,
      statusLoading: loading,
      resolvedSetCount: rows.length,
    };
  });

  return { participants, feed, loading, error };
}
