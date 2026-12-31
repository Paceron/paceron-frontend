import { View } from 'react-native';
import { useAuthStore } from '../../store/auth-store.js';
import { useExercises } from '../../hooks/use-exercises.js';
import { ExerciseLine, orderedEntries } from './exercise-line.jsx';

// Lo que trae una sesión, ordenada por rol. El caller ya cargó los ejercicios
// del mismo dueño.
export function SessionExercisesPreview({ session }) {
  const userId = useAuthStore((s) => s.userId);
  const { exercises } = useExercises(userId);
  if (!session) return null;

  const idPrefix = `session-preview-${session.id}`;

  return (
    <View className="mt-2 gap-3" nativeID={idPrefix} testID={idPrefix}>
      {orderedEntries(session).map((entry, i) => (
        <ExerciseLine entry={entry} exercise={exercises.find((e) => e.id === entry.exerciseId)} idPrefix={`${idPrefix}-${i}`} key={entry.localKey} />
      ))}
    </View>
  );
}
