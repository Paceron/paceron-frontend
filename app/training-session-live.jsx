import { TrainingSessionLiveScreen } from '../components/session-runtime/training-session-live-screen.jsx';
import { RequireAuth } from '../components/guards/require-auth.jsx';
import { RequireRole } from '../components/guards/require-role.jsx';

export default function TrainingSessionLive() {
  return (
    <RequireAuth>
      <RequireRole role="runner">
        <TrainingSessionLiveScreen />
      </RequireRole>
    </RequireAuth>
  );
}
