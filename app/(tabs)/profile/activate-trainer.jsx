import { ActivateTrainerScreen } from '../../../components/profile/activate-trainer-screen.jsx';
import { RequireAuth } from '../../../components/guards/require-auth.jsx';

export default function ProfileActivateTrainer() {
  return (
    <RequireAuth>
      <ActivateTrainerScreen />
    </RequireAuth>
  );
}
