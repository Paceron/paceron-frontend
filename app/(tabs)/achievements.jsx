import { AchievementsScreen } from '../../components/achievements/achievements-screen.jsx';
import { RequireAuth } from '../../components/guards/require-auth.jsx';
import { RequireRole } from '../../components/guards/require-role.jsx';

export default function Achievements() {
  return (
    <RequireAuth>
      <RequireRole role="runner">
        <AchievementsScreen />
      </RequireRole>
    </RequireAuth>
  );
}
