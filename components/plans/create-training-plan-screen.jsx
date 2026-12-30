import { useState } from 'react';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { FormScroll } from '../shared/form-scroll.jsx';
import { isWeb } from '../../utils/platform.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useUser } from '../../hooks/use-user.js';
import { useTrainingPlanMutations } from '../../hooks/use-training-plans.js';
import { useTrainingPlanForm } from '../../hooks/use-training-plan-form.js';
import { useFormDirty } from '../../hooks/use-form-dirty.js';
import { useUnsavedChangesGuard } from '../../hooks/use-unsaved-changes-guard.js';
import { TrainingPlanFormFields } from './training-plan-form-fields.jsx';
import { DiscardChangesModal } from '../shared/discard-changes-modal.jsx';
import { notifySuccess, notifyError } from '../../utils/haptics.js';
import { RequireAuth } from '../guards/require-auth.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { Button } from '../shared/button.jsx';

function CreateTrainingPlanScreenContent() {
  const router = useRouter();
  const userId = useAuthStore((s) => s.userId);
  const { user } = useUser(userId);
  const { createPlan } = useTrainingPlanMutations();

  const form = useTrainingPlanForm({ ownerId: user?.userId });
  const wide = useContentIsWide();
  const [submitting, setSubmitting] = useState(false);

  const isDirty = useFormDirty({ name: form.name, description: form.description, days: form.days });
  const { confirmVisible, guardedClose, confirmDiscard, cancelDiscard, bypassGuard } = useUnsavedChangesGuard(isDirty);

  const handleSubmit = async () => {
    if (submitting) return;
    if (!form.validate()) return;
    setSubmitting(true);
    const result = await createPlan({ ownerId: user?.userId, form: form.getValues() });
    setSubmitting(false);

    if (!result.success) {
      notifyError();
      Toast.show({ type: 'error', text1: 'No pudimos crear el plan', text2: result.error });
      return;
    }

    notifySuccess();
    Toast.show({ type: 'success', text1: 'Plan creado' });
    bypassGuard(() => router.replace(`/training-plans/${result.plan.id}`));
  };

  const submit = <Button className={wide ? '' : 'mb-4 mt-2'} icon="check" idPrefix="create-training-plan-save-button" label="Crear plan" level="primary" loading={submitting} onPress={handleSubmit} size={wide ? 'md' : 'lg'} />;

  return (
    <>
      <PageReveal idPrefix="create-training-plan-screen-page-reveal">
      <FormScroll
        className="flex-1 bg-paper dark:bg-ink"
        contentContainerClassName="px-4 py-6"
        nativeID="create-training-plan-screen-scroll"
        showsVerticalScrollIndicator={false}
        testID="create-training-plan-screen-scroll"
      >
        <ScreenCard maxWidthClassName="max-w-[1280px]" nativeID="create-training-plan-screen-container" testID="create-training-plan-screen-container">
          <ScreenHeader
            actions={wide ? <><Button disabled={submitting} idPrefix="create-training-plan-cancel-button" label="Cancelar" onPress={() => guardedClose(() => router.back())} />{submit}</> : null}
            backLabel="Catálogo"
            idPrefix="create-training-plan-screen"
            onBack={() => guardedClose(() => router.back())}
            title="Crear plan de entrenamiento"
          />

          <TrainingPlanFormFields autoFocusName={!isWeb} form={form} />
          {wide ? null : submit}
        </ScreenCard>
      </FormScroll>
      </PageReveal>
      <DiscardChangesModal onCancel={cancelDiscard} onConfirm={confirmDiscard} visible={confirmVisible} />
    </>
  );
}

export function CreateTrainingPlanScreen() {
  return (
    <RequireAuth>
      <CreateTrainingPlanScreenContent />
    </RequireAuth>
  );
}
