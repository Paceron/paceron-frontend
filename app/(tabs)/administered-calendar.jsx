import { AdministeredCalendarScreen } from '../../components/calendar/administered-calendar-screen.jsx';
import { RequireAuth } from '../../components/guards/require-auth.jsx';
import { RequireRole } from '../../components/guards/require-role.jsx';

export default function AdministeredCalendarIndex() {
  return (
    <RequireAuth>
      <RequireRole role="trainer">
        <AdministeredCalendarScreen />
      </RequireRole>
    </RequireAuth>
  );
}
