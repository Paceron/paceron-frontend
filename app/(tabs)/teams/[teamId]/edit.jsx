import { useLocalSearchParams } from 'expo-router';
import { EditTeamScreen } from '../../../../components/team/edit-team-screen.jsx';
import { RequireAuth } from '../../../../components/guards/require-auth.jsx';
import { RequireRole } from '../../../../components/guards/require-role.jsx';

export default function TeamEdit() {
  const { teamId } = useLocalSearchParams();
  return (
    <RequireAuth>
      <RequireRole role="trainer">
        <EditTeamScreen teamId={teamId} />
      </RequireRole>
    </RequireAuth>
  );
}
