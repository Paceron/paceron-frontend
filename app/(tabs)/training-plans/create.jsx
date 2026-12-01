import { CreateTrainingPlanScreen } from '../../../components/plans/create-training-plan-screen.jsx';
import { RequireAuth } from '../../../components/guards/require-auth.jsx';
import { RequireRole } from '../../../components/guards/require-role.jsx';

export default function TrainingPlansCreate() {
  return (
    <RequireAuth>
      <RequireRole role="trainer">
        <CreateTrainingPlanScreen />
      </RequireRole>
    </RequireAuth>
  );
}
