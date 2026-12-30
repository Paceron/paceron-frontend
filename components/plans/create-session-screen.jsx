import { useState } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { useAuthStore } from '../../store/auth-store.js';
import { useExercises } from '../../hooks/use-exercises.js';
import { useSessionMutations } from '../../hooks/use-sessions.js';
import { useSessionForm } from '../../hooks/use-session-form.js';
import { useFormDirty } from '../../hooks/use-form-dirty.js';
import { useUnsavedChangesGuard } from '../../hooks/use-unsaved-changes-guard.js';
import { RequireAuth } from '../guards/require-auth.jsx';
import { DiscardChangesModal } from '../shared/discard-changes-modal.jsx';
import { notifySuccess, notifyError } from '../../utils/haptics.js';
import { ScreenCard } from '../shared/screen-card.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';
import { SessionDragProvider, DragGhost } from './session-drag-and-drop.jsx';
import { SessionFormBody } from './session-form-body.jsx';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { Button } from '../shared/button.jsx';

function CreateSessionScreenContent() {
  const router = useRouter();
  const userId = useAuthStore((s) => s.userId);
  const { exercises: catalogExercises, loading: catalogLoading } = useExercises(userId);
  const { createSession } = useSessionMutations();
  const wide = useContentIsWide();
  const [submitting, setSubmitting] = useState(false);

  const form = useSessionForm({ ownerId: userId, catalogExercises });

  const isDirty = useFormDirty({ name: form.name, description: form.description, exercises: form.exercises });
  const { confirmVisible, guardedClose, confirmDiscard, cancelDiscard, bypassGuard } = useUnsavedChangesGuard(isDirty);

  const handleSubmit = async () => {
    if (submitting) return;
    if (!form.validate()) return;
    setSubmitting(true);
    const result = await createSession({ ownerId: userId, form: form.getValues() });
    setSubmitting(false);

    if (!result.success) {
      notifyError();
      Toast.show({ type: 'error', text1: 'No pudimos crear la sesión', text2: result.error });
      return;
    }

    notifySuccess();
    Toast.show({ type: 'success', text1: 'Sesión creada' });
    bypassGuard(() => router.back());
  };

  const submit = <Button className={wide ? '' : 'mb-4 mt-2'} icon="check" idPrefix="create-session-screen-save-button" label="Crear sesión" level="primary" loading={submitting} onPress={handleSubmit} size={wide ? 'md' : 'lg'} />;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SessionDragProvider>
        <PageReveal idPrefix="create-session-screen-page-reveal">
        <View className="flex-1 bg-paper px-4 pt-8 dark:bg-ink" nativeID="create-session-screen-root" testID="create-session-screen-root">
          <ScreenCard maxWidthClassName="max-w-[1280px]" nativeID="create-session-screen-container" style={{ flex: 1 }} testID="create-session-screen-container">
            <ScreenHeader
            actions={wide ? <><Button disabled={submitting} idPrefix="create-session-screen-cancel-button" label="Cancelar" onPress={() => guardedClose(() => router.back())} />{submit}</> : null}
              backLabel="Catálogo"
              idPrefix="create-session-screen"
              onBack={() => guardedClose(() => router.back())}
              title="Nueva sesión"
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
              visible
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

export function CreateSessionScreen() {
  return (
    <RequireAuth>
      <CreateSessionScreenContent />
    </RequireAuth>
  );
}
