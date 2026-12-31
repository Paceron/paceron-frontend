// Aviso cuando aparece ganado un logro que no lo estaba. Sin lista anterior no hay
// con qué comparar.
export function buildAchievementUnlockMessage(previousList, nextList) {
  if (!previousList) return null;
  const wasUnlocked = new Set(previousList.filter((item) => item.unlockedAt).map((item) => item.id));
  const fresh = nextList.filter((item) => item.unlockedAt && !wasUnlocked.has(item.id));
  if (!fresh.length) return null;
  return fresh.length === 1
    ? { text1: '¡Medalla nueva!', text2: fresh[0].name }
    : { text1: `¡${fresh.length} medallas nuevas!`, text2: fresh.map((item) => item.name).join(', ') };
}
