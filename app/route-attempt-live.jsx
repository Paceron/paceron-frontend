import { RouteAttemptLiveScreen } from '../components/session-runtime/route-attempt-live-screen.jsx';
import { RequireAuth } from '../components/guards/require-auth.jsx';
import { RequireRole } from '../components/guards/require-role.jsx';

export default function RouteAttemptLive() {
  return (
    <RequireAuth>
      <RequireRole role="runner">
        <RouteAttemptLiveScreen />
      </RequireRole>
    </RequireAuth>
  );
}
