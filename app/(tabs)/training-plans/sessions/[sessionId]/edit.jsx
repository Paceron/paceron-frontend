import { useLocalSearchParams } from 'expo-router';
import { EditSessionScreen } from '../../../../../components/plans/edit-session-screen.jsx';
import { RequireAuth } from '../../../../../components/guards/require-auth.jsx';
import { RequireRole } from '../../../../../components/guards/require-role.jsx';

export default function SessionEdit() {
  const { sessionId } = useLocalSearchParams();
  return (
    <RequireAuth>
      <RequireRole role="trainer">
        <EditSessionScreen sessionId={sessionId} />
      </RequireRole>
    </RequireAuth>
  );
}
