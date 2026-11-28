import { useLocalSearchParams } from 'expo-router';
import { EditTrainingPlanScreen } from '../../../../components/plans/edit-training-plan-screen.jsx';
import { RequireAuth } from '../../../../components/guards/require-auth.jsx';
import { RequireRole } from '../../../../components/guards/require-role.jsx';

export default function TrainingPlanEdit() {
  const { planId } = useLocalSearchParams();
  return (
    <RequireAuth>
      <RequireRole role="trainer">
        <EditTrainingPlanScreen planId={planId} />
      </RequireRole>
    </RequireAuth>
  );
}
