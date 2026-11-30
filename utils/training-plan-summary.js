import { densifyPlanDays } from './training-plan-days.js';

export function formatSessionDaysLabel(days = []) {
  const label = days.length === 1 ? 'Día' : 'Días';
  return days.length > 0 ? `${label} ${days.join(', ')}` : label;
}

export function buildTrainingPlanSummary(plan, sessions = []) {
  const dayCount = Number.isInteger(plan?.dayCount) ? plan.dayCount : 0;
  const days = densifyPlanDays(dayCount, plan?.days ?? []);
  const sessionsById = new Map((sessions ?? []).map((session) => [String(session.id), session]));

  let restDays = 0;
  let activityCount = 0;
  let trainingActivityCount = 0;
  let otherActivityCount = 0;
  let trainingPresencialCount = 0;
  let trainingAsyncCount = 0;
  const groupedSessions = new Map();

  days.forEach((day) => {
    const activities = day.activities ?? [];
    if (activities.length === 0) restDays += 1;

    activities.forEach((activity) => {
      activityCount += 1;
      if (activity.kind !== 'training') {
        otherActivityCount += 1;
        return;
      }

      trainingActivityCount += 1;
      if (activity.isPresencial) trainingPresencialCount += 1;
      else trainingAsyncCount += 1;

      const key = activity.sessionId == null ? 'unknown' : String(activity.sessionId);
      if (!groupedSessions.has(key)) {
        groupedSessions.set(key, {
          sessionId: activity.sessionId,
          days: new Set(),
          activityCount: 0,
          presencialCount: 0,
        });
      }

      const entry = groupedSessions.get(key);
      entry.days.add(day.sequenceNo);
      entry.activityCount += 1;
      if (activity.isPresencial) entry.presencialCount += 1;
    });
  });

  const sessionEntries = [...groupedSessions.values()].map((entry) => ({
    ...entry,
    name: sessionsById.get(String(entry.sessionId))?.name ?? 'Sesión no encontrada',
    days: [...entry.days].sort((a, b) => a - b),
  }));

  return {
    dayCount,
    restDays,
    activityCount,
    trainingActivityCount,
    otherActivityCount,
    trainingPresencialCount,
    trainingAsyncCount,
    uniqueSessionCount: sessionEntries.length,
    sessions: sessionEntries,
  };
}
