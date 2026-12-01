import { TrainerSessionLiveScreen } from '../components/session-runtime/trainer-session-live-screen';
import { RequireAuth } from '../components/guards/require-auth.jsx';
import { RequireRole } from '../components/guards/require-role.jsx';

export default function TrainerSessionLive() {
  return (
    <RequireAuth>
      <RequireRole role="trainer">
        <TrainerSessionLiveScreen />
      </RequireRole>
    </RequireAuth>
  );
}
