import { useLocalSearchParams } from 'expo-router';
import { RequireAuth } from '../../../../../components/guards/require-auth.jsx';
import { CreateCompetitionScreen } from '../../../../../components/team/create-competition-screen.jsx';

// Sin RequireRole: un corredor también entra, para proponer una competencia.
export default function CreateCompetition() {
  const { teamId } = useLocalSearchParams();
  return (
    <RequireAuth>
      <CreateCompetitionScreen teamId={teamId} />
    </RequireAuth>
  );
}
