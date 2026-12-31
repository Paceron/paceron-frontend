import { usePermissionPromptStore } from '../store/permission-prompt-store.js';
import { isSnoozed, NOTIFICATIONS_SNOOZE_MS, PERMISSION_COPY } from '../utils/permission-copy.js';

test('ask espera la respuesta y cierra la ventana', async () => {
  const { ask, answer } = usePermissionPromptStore.getState();
  const accepted = ask('location');
  expect(usePermissionPromptStore.getState().kind).toBe('location');
  answer(true);
  await expect(accepted).resolves.toBe(true);
  expect(usePermissionPromptStore.getState().kind).toBeNull();
});

test('un pedido nuevo no deja colgado al anterior', async () => {
  const { ask, answer } = usePermissionPromptStore.getState();
  const first = ask('notifications');
  const second = ask('location', { blocked: true });
  await expect(first).resolves.toBe(false);
  expect(usePermissionPromptStore.getState()).toMatchObject({ kind: 'location', blocked: true });
  answer(false);
  await expect(second).resolves.toBe(false);
});

test('el "Ahora no" vence, y cada permiso dice para qué es', () => {
  expect([isSnoozed(null), isSnoozed('nada'), isSnoozed('1000', 1000 + NOTIFICATIONS_SNOOZE_MS - 1), isSnoozed('1000', 1000 + NOTIFICATIONS_SNOOZE_MS)]).toEqual([false, false, true, false]);
  Object.values(PERMISSION_COPY).forEach((copy) => expect([copy.title, copy.text, copy.note, copy.accept, copy.where].every(Boolean)).toBe(true));
});
