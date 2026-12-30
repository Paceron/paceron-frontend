import { Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { EXERCISE_KIND_META, SESSION_ROLE_META, SESSION_ROLE_ORDER, buildExerciseStatLine } from './exercise-kind-meta.js';

export function KindIcon({ kind, size = 36, idPrefix }) {
  const meta = EXERCISE_KIND_META[kind] ?? EXERCISE_KIND_META.liviano;
  return (
    <View className={`items-center justify-center rounded-xl ${meta.bg}`} nativeID={idPrefix} style={{ height: size, width: size }} testID={idPrefix}>
      <MaterialCommunityIcons color={meta.iconColor} name={meta.icon} size={Math.round(size * 0.5)} />
    </View>
  );
}

export function orderedEntries(session) {
  return SESSION_ROLE_ORDER.flatMap((role) => (session?.exercises ?? []).filter((e) => e.role === role));
}

// Un ejercicio dentro de una sesión: su rol, el nombre con las series y el dato.
export function ExerciseLine({ entry, exercise, idPrefix, className = '' }) {
  if (!exercise) return null;
  const repeat = entry.repeatCount ?? 1;
  const stat = buildExerciseStatLine(exercise, { repeatCount: repeat, restMinutes: entry.restMinutes });
  return (
    <View className={`min-w-0 flex-row items-start gap-3 ${className}`} nativeID={idPrefix} testID={idPrefix}>
      <KindIcon idPrefix={`${idPrefix}-icon`} kind={exercise.kind} />
      <View className="min-w-0 flex-1" nativeID={`${idPrefix}-text`} testID={`${idPrefix}-text`}>
        <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-role`} testID={`${idPrefix}-role`}>{SESSION_ROLE_META[entry.role]?.label ?? 'Ejercicio'}</Text>
        <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${idPrefix}-name`} testID={`${idPrefix}-name`}>{repeat > 1 ? `${repeat} × ` : ''}{exercise.name}</Text>
        {stat ? <Text className="mt-0.5 text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-stat`} testID={`${idPrefix}-stat`}>{stat}</Text> : null}
      </View>
    </View>
  );
}
