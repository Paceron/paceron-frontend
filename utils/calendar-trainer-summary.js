import { addDays } from './calendar-view-range.js';

function uniqueCount(items, keyFn) {
  return new Set(items.map(keyFn).filter(Boolean)).size;
}

export function buildTrainerCalendarSummary({ days = [], upcomingTrainings = [], todayIso = '' } = {}) {
  const allDays = days ?? [];
  const upcoming = upcomingTrainings ?? [];
  const weekEnd = todayIso ? addDays(todayIso, 7) : '';
  const nextSevenDays = todayIso
    ? upcoming.filter((item) => item.date >= todayIso && item.date <= weekEnd)
    : [];

  return {
    todayCount: todayIso ? upcoming.filter((item) => item.date === todayIso).length : 0,
    nextSevenDaysCount: nextSevenDays.length,
    activeTeamCount: uniqueCount(nextSevenDays, (item) => item.teamId),
    activeGroupCount: uniqueCount(nextSevenDays, (item) => `${item.teamId}:${item.groupId}`),
    conflictCount: allDays.filter((day) => Boolean(day.presencialCollision)).length,
  };
}
