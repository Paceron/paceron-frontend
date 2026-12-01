import { TrainerSessionPreStartScreen } from '../../components/session-runtime/trainer-session-pre-start-screen.jsx';
import { RequireAuth } from '../../components/guards/require-auth.jsx';
import { RequireRole } from '../../components/guards/require-role.jsx';

export default function TrainerSessionPreStart() {
  return (
    <RequireAuth>
      <RequireRole role="trainer">
        <TrainerSessionPreStartScreen />
      </RequireRole>
    </RequireAuth>
  );
}
