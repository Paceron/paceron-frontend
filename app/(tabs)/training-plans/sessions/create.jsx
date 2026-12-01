import { CreateSessionScreen } from '../../../../components/plans/create-session-screen.jsx';
import { RequireAuth } from '../../../../components/guards/require-auth.jsx';
import { RequireRole } from '../../../../components/guards/require-role.jsx';

export default function SessionsCreate() {
  return (
    <RequireAuth>
      <RequireRole role="trainer">
        <CreateSessionScreen />
      </RequireRole>
    </RequireAuth>
  );
}
