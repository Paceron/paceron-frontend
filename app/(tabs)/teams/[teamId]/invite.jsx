import { useLocalSearchParams } from 'expo-router';
import { InviteTeamMembersScreen } from '../../../../components/team/invite-team-members-screen.jsx';
import { RequireAuth } from '../../../../components/guards/require-auth.jsx';
import { RequireRole } from '../../../../components/guards/require-role.jsx';

export default function TeamInvite() {
  const { teamId } = useLocalSearchParams();
  return (
    <RequireAuth>
      <RequireRole role="trainer">
        <InviteTeamMembersScreen teamId={teamId} />
      </RequireRole>
    </RequireAuth>
  );
}
