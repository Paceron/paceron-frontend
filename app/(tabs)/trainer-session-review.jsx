import { TrainerSessionReviewScreen } from '../../components/session-runtime/trainer-session-review-screen.jsx';
import { RequireAuth } from '../../components/guards/require-auth.jsx';
import { RequireRole } from '../../components/guards/require-role.jsx';

export default function TrainerSessionReview() {
  return (
    <RequireAuth>
      <RequireRole role="trainer">
        <TrainerSessionReviewScreen />
      </RequireRole>
    </RequireAuth>
  );
}
