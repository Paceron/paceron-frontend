import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '../shared/button.jsx';
import { DetailBody, DetailHero } from '../shared/detail-hero.jsx';
import { ExerciseLine, orderedEntries } from './exercise-line.jsx';

const ID = 'session-detail';

export function SessionDetailPanel({ session, exercisesById, usedIn, cloning, onEdit, onClone, onDelete }) {
  const router = useRouter();
  const entries = orderedEntries(session);
  const series = entries.reduce((sum, e) => sum + (e.repeatCount ?? 1), 0);
  return (
    <View nativeID={ID} testID={ID}>
      <DetailHero
        actions={(
          <>
            <Button icon="pencil-outline" idPrefix={`${ID}-edit`} label="Editar" level="onHero" onPress={onEdit} />
            <Button accessibilityLabel="Clonar la sesión" icon="content-copy" idPrefix={`${ID}-clone`} level="onHero" loading={cloning} onPress={onClone} />
            <Button accessibilityLabel="Eliminar la sesión" icon="trash-can-outline" idPrefix={`${ID}-delete`} level="onHero" onPress={onDelete} />
          </>
        )}
        idPrefix={ID}
        subtitle={session.description?.trim() || null}
        title={session.name}
      />
      <DetailBody idPrefix={ID}>
        <Text className="mb-3 text-[13px] font-bold text-on-light dark:text-white" nativeID={`${ID}-count`} testID={`${ID}-count`}>
          {`${entries.length} ${entries.length === 1 ? 'ejercicio' : 'ejercicios'}, ${series} ${series === 1 ? 'serie' : 'series'}`}
        </Text>
        <View className="gap-4" nativeID={`${ID}-exercises`} testID={`${ID}-exercises`}>
          {entries.map((entry) => <ExerciseLine entry={entry} exercise={exercisesById.get(entry.exerciseId)} idPrefix={`${ID}-${entry.localKey}`} key={entry.localKey} />)}
        </View>
        <Text className="mb-2 mt-5 text-[13px] font-bold text-on-light dark:text-white" nativeID={`${ID}-usage`} testID={`${ID}-usage`}>
          {usedIn.length ? `Se usa en ${usedIn.length} ${usedIn.length === 1 ? 'plan' : 'planes'}` : 'No se usa en ningún plan'}
        </Text>
        <View className="flex-row flex-wrap gap-2" nativeID={`${ID}-plans`} testID={`${ID}-plans`}>
          {usedIn.map((plan) => <Button idPrefix={`${ID}-plan-${plan.id}`} key={plan.id} label={plan.name} onPress={() => router.push(`/training-plans/${plan.id}`)} size="sm" />)}
        </View>
      </DetailBody>
    </View>
  );
}

