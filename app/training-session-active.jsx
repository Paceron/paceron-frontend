import { TrainingSessionActiveScreen } from '../components/session-runtime/training-session-active-screen.jsx';
import { RequireAuth } from '../components/guards/require-auth.jsx';
import { RequireRole } from '../components/guards/require-role.jsx';

export default function TrainingSessionActive() {
  return (
    <RequireAuth>
      <RequireRole role="runner">
        <TrainingSessionActiveScreen />
      </RequireRole>
    </RequireAuth>
  );
}
