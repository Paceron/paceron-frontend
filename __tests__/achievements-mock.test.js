import { mockGetAchievementsCatalog, mockGetUserAchievements } from '../services/__mocks__/achievements-mock.js';

test('el mock respeta el contrato: metas con unidad y progreso en todas', async () => {
  const catalog = await mockGetAchievementsCatalog();
  const progress = await mockGetUserAchievements();
  expect(progress.map((p) => p.achievement_id)).toEqual(catalog.map((c) => c.id));
  catalog.forEach((entry, index) => {
    expect(entry.threshold).toBeGreaterThan(0);
    expect(Boolean(progress[index].unlocked_at)).toBe(progress[index].count >= entry.threshold);
  });
});
