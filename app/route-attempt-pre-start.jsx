import { RouteAttemptPreStartScreen } from '../components/session-runtime/route-attempt-pre-start-screen.jsx';
import { RequireAuth } from '../components/guards/require-auth.jsx';
import { RequireRole } from '../components/guards/require-role.jsx';

export default function RouteAttemptPreStart() {
  return (
    <RequireAuth>
      <RequireRole role="runner">
        <RouteAttemptPreStartScreen />
      </RequireRole>
    </RequireAuth>
  );
}
