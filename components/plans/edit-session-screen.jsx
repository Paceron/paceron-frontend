import { useState } from 'react';
import { RefreshControl, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { useThemeColors } from '../../theme/colors.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useExercises } from '../../hooks/use-exercises.js';
import { useSession, useSessionMutations } from '../../hooks/use-sessions.js';
import { useTrainingPlans } from '../../hooks/use-training-plans.js';
import { plansUsingSession } from '../../utils/catalog-usage.js';
import { useSessionForm } from '../../hooks/use-session-form.js';
import { useFormDirty } from '../../hooks/use-form-dirty.js';
import { useUnsavedChangesGuard } from '../../hooks/use-unsaved-changes-guard.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { isMobile } from '../../utils/platform.js';
import { RequireAuth } from '../guards/require-auth.jsx';
import { DiscardChangesModal } from '../shared/discard-changes-modal.jsx';
import { notifySuccess, notifyError } from '../../utils/haptics.js';
import { ScreenCard } from '../shared/screen-card.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { FormScreenError, FormScreenSkeleton } from '../shared/form-screen-skeleton.jsx';
import { SessionDragProvider, DragGhost } from './session-drag-and-drop.jsx';
import { SessionFormBody } from './session-form-body.jsx';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { Button } from '../shared/button.jsx';

function EditSessionScreenContent({ sessionId }) {
  const router = useRouter();
  const { session, loading, error } = useSession(sessionId);
  const queryClient = useQueryClient();

  if (loading) {
    return <FormScreenSkeleton idPrefix="edit-session" onBack={() => router.back()} />;
  }

  if (!session && error && error.status !== 404) {
    return <FormScreenError idPrefix="edit-session" message="No pudimos cargar esta sesión." onBack={() => router.back()} onRetry={() => queryClient.refetchQueries({ queryKey: ['session', sessionId] })} title="Editar sesión" />;
  }

  if (!session) {
    return (
      <View className="flex-1 items-center justify-center bg-paper px-6 dark:bg-ink" nativeID="edit-session-not-found" testID="edit-session-not-found">
        <Text className="mb-4 text-center text-sm text-muted-light dark:text-slate-400" nativeID="edit-session-not-found-label" testID="edit-session-not-found-label">
          No encontramos esta sesión.
        </Text>
        <Button idPrefix="edit-session-not-found-back-button" label="Volver" level="primary" onPress={() => router.back()} />
      </View>
    );
  }

  return <EditSessionForm session={session} />;
}

function EditSessionForm({ session }) {
  const router = useRouter();
  const colors = useThemeColors();
  const userId = useAuthStore((s) => s.userId);
  const { exercises: catalogExercises, loading: catalogLoading } = useExercises(userId);
  const { updateSession } = useSessionMutations();
  const wide = useContentIsWide();
  const [submitting, setSubmitting] = useState(false);
  const { plans } = useTrainingPlans(session.ownerId);
  const usedIn = plansUsingSession(session.id, plans).length;

  const form = useSessionForm({ initial: session, ownerId: session.ownerId, catalogExercises });

  const isDirty = useFormDirty({ name: form.name, description: form.description, exercises: form.exercises });
  const { confirmVisible, guardedClose, confirmDiscard, cancelDiscard, bypassGuard } = useUnsavedChangesGuard(isDirty);

  const queryClient = useQueryClient();
  const { refreshing, onRefresh } = usePullToRefresh(() => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['session', session.id] }),
    queryClient.invalidateQueries({ queryKey: ['exercises', userId] }),
  ]));

  const handleSubmit = async () => {
    if (submitting) return;
    if (!form.validate()) return;
    setSubmitting(true);
    const result = await updateSession({ ownerId: session.ownerId, sessionId: session.id, form: form.getValues() });
    setSubmitting(false);

    if (!result.success) {
      notifyError();
      Toast.show({ type: 'error', text1: 'No pudimos guardar los cambios', text2: result.error });
      return;
    }

    notifySuccess();
    Toast.show({ type: 'success', text1: 'Sesión actualizada' });
    bypassGuard(() => router.back());
  };

  const submit = <Button className={wide ? '' : 'mb-4 mt-2'} icon="check" idPrefix="edit-session-screen-save-button" label="Guardar cambios" level="primary" loading={submitting} onPress={handleSubmit} size={wide ? 'md' : 'lg'} />;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SessionDragProvider>
        <PageReveal idPrefix="edit-session-screen-page-reveal">
        <View className="flex-1 bg-paper px-4 pt-8 dark:bg-ink" nativeID="edit-session-screen-root" testID="edit-session-screen-root">
          <ScreenCard maxWidthClassName="max-w-[1280px]" nativeID="edit-session-screen-container" style={{ flex: 1 }} testID="edit-session-screen-container">
            <ScreenHeader
            actions={wide ? <><Button disabled={submitting} idPrefix="edit-session-screen-cancel-button" label="Cancelar" onPress={() => guardedClose(() => router.back())} />{submit}</> : null}
              backLabel="Catálogo"
              idPrefix="edit-session-screen"
              onBack={() => guardedClose(() => router.back())}
              subtitle={usedIn ? `Se usa en ${usedIn} ${usedIn === 1 ? 'plan' : 'planes'}. Los cambios los afectan.` : null}
              title="Editar sesión"
            />

            <SessionFormBody
              catalogExercises={catalogExercises}
              catalogLoading={catalogLoading}
              description={form.description}
              error={form.error}
              exercises={form.exercises}
              exercisesError={form.exercisesError}
              name={form.name}
              nameError={form.nameError}
              onChangeExercise={form.onChangeExercise}
              onChangeRole={form.onChangeRole}
              onExerciseDropped={form.onExerciseDropped}
              onRemove={form.onRemove}
              onReorder={form.onReorder}
              onSetDescription={form.setDescription}
              onSetName={form.setName}
              refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.accent} /> : undefined}
              visible={false}
            />
          {wide ? null : submit}
          </ScreenCard>
        </View>
        </PageReveal>
        <DragGhost />
      </SessionDragProvider>
      <DiscardChangesModal onCancel={cancelDiscard} onConfirm={confirmDiscard} visible={confirmVisible} />
    </GestureHandlerRootView>
  );
}

export function EditSessionScreen({ sessionId }) {
  return (
    <RequireAuth>
      <EditSessionScreenContent sessionId={sessionId} />
    </RequireAuth>
  );
}
