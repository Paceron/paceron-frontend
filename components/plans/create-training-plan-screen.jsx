import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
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
import { ScreenBackButton } from '../shared/screen-back-button.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { Button } from '../shared/button.jsx';

function CreateTrainingPlanScreenContent() {
  const router = useRouter();
  const userId = useAuthStore((s) => s.userId);
  const { user } = useUser(userId);
  const { createPlan } = useTrainingPlanMutations();

  const form = useTrainingPlanForm({ ownerId: user?.userId });
  const [submitting, setSubmitting] = useState(false);

  const isDirty = useFormDirty({ name: form.name, description: form.description, dayCount: form.days.length });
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

  return (
    <>
      <PageReveal idPrefix="create-training-plan-screen-page-reveal">
      <ScrollView
        className="flex-1 bg-paper dark:bg-ink"
        contentContainerClassName="px-4 py-6"
        nativeID="create-training-plan-screen-scroll"
        showsVerticalScrollIndicator={false}
        testID="create-training-plan-screen-scroll"
      >
        <ScreenCard nativeID="create-training-plan-screen-container" testID="create-training-plan-screen-container">
          <View className="mb-6 flex-row items-center gap-2" nativeID="create-training-plan-screen-header" testID="create-training-plan-screen-header">
          <ScreenBackButton idPrefix="create-training-plan-screen-back" onPress={() => guardedClose(() => router.back())} />
            <Text className="text-xl text-on-light dark:text-white" nativeID="create-training-plan-screen-title" style={{ fontFamily: 'Orbitron_700Bold' }} testID="create-training-plan-screen-title">
              Crear plan de entrenamiento
            </Text>
          </View>

          <TrainingPlanFormFields autoFocusName={!isWeb} form={form} />

          <Button
            icon="check"
            idPrefix="create-training-plan-save-button"
            label="Crear plan"
            level="primary"
            loading={submitting}
            onPress={handleSubmit}
            size="lg"
          />
        </ScreenCard>
      </ScrollView>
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
