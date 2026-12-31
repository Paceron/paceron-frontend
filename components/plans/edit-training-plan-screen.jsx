import { useState } from 'react';
import { RefreshControl, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { FormScroll } from '../shared/form-scroll.jsx';
import { useThemeColors } from '../../theme/colors.js';
import { isMobile } from '../../utils/platform.js';
import { useQueryClient } from '@tanstack/react-query';
import { useTrainingPlan, useTrainingPlanMutations } from '../../hooks/use-training-plans.js';
import { useTrainingPlanForm } from '../../hooks/use-training-plan-form.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { useFormDirty } from '../../hooks/use-form-dirty.js';
import { useUnsavedChangesGuard } from '../../hooks/use-unsaved-changes-guard.js';
import { TrainingPlanFormFields } from './training-plan-form-fields.jsx';
import { DiscardChangesModal } from '../shared/discard-changes-modal.jsx';
import { RequireAuth } from '../guards/require-auth.jsx';
import { notifySuccess, notifyError } from '../../utils/haptics.js';
import { ScreenCard } from '../shared/screen-card.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';
import { FormScreenError, FormScreenSkeleton } from '../shared/form-screen-skeleton.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { Button } from '../shared/button.jsx';

// Separado en dos componentes (igual que EditTeamScreen): este resuelve
// loading/not-found — el plan puede no estar todavía en el store si se
// entra por deep-link — y EditTrainingPlanForm, que recién se monta con
// un `plan` ya garantizado (useTrainingPlanForm solo toma el valor
// inicial una vez, si se llamara con un plan inicialmente undefined el
// formulario quedaría vacío para siempre).
function EditTrainingPlanScreenContent({ planId }) {
  const router = useRouter();
  const { plan, loading, error, refetch } = useTrainingPlan(planId);

  if (loading) return <FormScreenSkeleton idPrefix="edit-training-plan" onBack={() => router.back()} />;

  if (!plan && error && error.status !== 404) {
    return <FormScreenError idPrefix="edit-training-plan" message="No pudimos cargar este plan." onBack={() => router.back()} onRetry={refetch} title="Editar plan" />;
  }

  if (!plan) {
    return (
      <View className="flex-1 items-center justify-center bg-paper px-6 dark:bg-ink" nativeID="edit-training-plan-not-found" testID="edit-training-plan-not-found">
        <Text className="mb-4 text-center text-sm text-muted-light dark:text-slate-400" nativeID="edit-training-plan-not-found-label" testID="edit-training-plan-not-found-label">
          No encontramos este plan.
        </Text>
        <Button idPrefix="edit-training-plan-not-found-back-button" label="Volver" level="primary" onPress={() => router.back()} />
      </View>
    );
  }

  return <EditTrainingPlanForm plan={plan} planId={planId} />;
}

function EditTrainingPlanForm({ plan, planId }) {
  const router = useRouter();
  const colors = useThemeColors();
  const { updatePlan } = useTrainingPlanMutations();
  const queryClient = useQueryClient();

  const form = useTrainingPlanForm({ initial: plan });
  const wide = useContentIsWide();
  const [submitting, setSubmitting] = useState(false);

  const isDirty = useFormDirty({ name: form.name, description: form.description, days: form.days });
  const { confirmVisible, guardedClose, confirmDiscard, cancelDiscard, bypassGuard } = useUnsavedChangesGuard(isDirty);

  const { refreshing, onRefresh } = usePullToRefresh(() => queryClient.invalidateQueries({ queryKey: ['training-plan', planId] }));

  const handleSubmit = async () => {
    if (submitting) return;
    if (!form.validate()) return;
    setSubmitting(true);
    const result = await updatePlan({ ownerId: plan.ownerId, planId, form: form.getValues() });
    setSubmitting(false);

    if (!result.success) {
      notifyError();
      Toast.show({ type: 'error', text1: 'No pudimos guardar los cambios', text2: result.error });
      return;
    }

    notifySuccess();
    Toast.show({ type: 'success', text1: 'Plan actualizado' });
    bypassGuard(() => router.replace(`/training-plans/${planId}`));
  };

  const submit = <Button className={wide ? '' : 'mb-4 mt-2'} icon="check" idPrefix="edit-training-plan-save-button" label="Guardar cambios" level="primary" loading={submitting} onPress={handleSubmit} size={wide ? 'md' : 'lg'} />;

  return (
    <>
      <PageReveal idPrefix="edit-training-plan-screen-page-reveal">
      <FormScroll
        className="flex-1 bg-paper dark:bg-ink"
        contentContainerClassName="px-4 py-6"
        nativeID="edit-training-plan-screen-scroll"
        refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.accent} /> : undefined}
        showsVerticalScrollIndicator={false}
        testID="edit-training-plan-screen-scroll"
      >
        <ScreenCard maxWidthClassName="max-w-[1280px]" nativeID="edit-training-plan-screen-container" testID="edit-training-plan-screen-container">
          <ScreenHeader
            actions={wide ? <><Button disabled={submitting} idPrefix="edit-training-plan-cancel-button" label="Cancelar" onPress={() => guardedClose(() => router.back())} />{submit}</> : null}
            backLabel="Plan"
            idPrefix="edit-training-plan-screen"
            onBack={() => guardedClose(() => router.back())}
            title="Editar plan"
          />

          <TrainingPlanFormFields form={form} />
          {wide ? null : submit}
        </ScreenCard>
      </FormScroll>
      </PageReveal>
      <DiscardChangesModal onCancel={cancelDiscard} onConfirm={confirmDiscard} visible={confirmVisible} />
    </>
  );
}

export function EditTrainingPlanScreen({ planId }) {
  return (
    <RequireAuth>
      <EditTrainingPlanScreenContent planId={planId} />
    </RequireAuth>
  );
}
