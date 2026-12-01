import { TierUpgradeScreen } from '../../../components/profile/tier-upgrade-screen.jsx';
import { RequireAuth } from '../../../components/guards/require-auth.jsx';

export default function ProfileTierUpgrade() {
  return (
    <RequireAuth>
      <TierUpgradeScreen />
    </RequireAuth>
  );
}
