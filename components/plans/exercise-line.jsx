import { Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeMode } from '../../providers/theme-provider.jsx';
import { displayName } from '../../utils/display-name.js';
import { EXERCISE_KIND_META, SESSION_ROLE_META, SESSION_ROLE_ORDER, buildExerciseStatLine } from './exercise-kind-meta.js';

export function KindIcon({ kind, size = 36, idPrefix }) {
  const meta = EXERCISE_KIND_META[kind] ?? EXERCISE_KIND_META.liviano;
  return (
    <View className={`items-center justify-center rounded-xl ${meta.bg}`} nativeID={idPrefix} style={{ height: size, width: size }} testID={idPrefix}>
      <MaterialCommunityIcons color={meta.iconColor} name={meta.icon} size={Math.round(size * 0.5)} />
    </View>
  );
}

// El ícono dice qué tipo de ejercicio es; el color, en qué etapa de la sesión va.
export function RoleGlyph({ role, kind, size = 15 }) {
  const { colorScheme } = useThemeMode();
  const meta = SESSION_ROLE_META[role] ?? SESSION_ROLE_META.main;
  return <MaterialCommunityIcons color={colorScheme === 'dark' ? meta.iconColorDark : meta.iconColor} name={(EXERCISE_KIND_META[kind] ?? EXERCISE_KIND_META.liviano).icon} size={size} />;
}

export function orderedEntries(session) {
  return SESSION_ROLE_ORDER.flatMap((role) => (session?.exercises ?? []).filter((e) => e.role === role));
}

// Qué significa cada color.
export function RoleLegend({ idPrefix, className = '' }) {
  return (
    <View className={`flex-row flex-wrap gap-x-4 gap-y-1 ${className}`} nativeID={idPrefix} testID={idPrefix}>
      {SESSION_ROLE_ORDER.map((role) => (
        <View className="flex-row items-center gap-1.5" key={role} nativeID={`${idPrefix}-${role}`} testID={`${idPrefix}-${role}`}>
          <View className={`h-3 w-3 rounded ${SESSION_ROLE_META[role].bg}`} nativeID={`${idPrefix}-${role}-swatch`} testID={`${idPrefix}-${role}-swatch`} />
          <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-${role}-label`} testID={`${idPrefix}-${role}-label`}>{role === 'main' ? 'Principal' : SESSION_ROLE_META[role].label}</Text>
        </View>
      ))}
    </View>
  );
}

// Un ejercicio dentro de una sesión: su etapa, el nombre con las series y el dato.
// `showRole` se apaga cuando la etapa ya la dice el título del bloque.
export function ExerciseLine({ entry, exercise, idPrefix, className = '', showRole = true }) {
  if (!exercise) return null;
  const repeat = entry.repeatCount ?? 1;
  const stat = buildExerciseStatLine(exercise, { repeatCount: repeat, restMinutes: entry.restMinutes });
  const role = SESSION_ROLE_META[entry.role] ?? SESSION_ROLE_META.main;
  return (
    <View className={`min-w-0 flex-row items-start gap-3 ${className}`} nativeID={idPrefix} testID={idPrefix}>
      <View className={`h-9 w-9 items-center justify-center rounded-xl ${role.bg}`} nativeID={`${idPrefix}-icon`} testID={`${idPrefix}-icon`}>
        <RoleGlyph kind={exercise.kind} role={entry.role} size={18} />
      </View>
      <View className="min-w-0 flex-1" nativeID={`${idPrefix}-text`} testID={`${idPrefix}-text`}>
        {showRole ? <Text className={`text-xs font-semibold ${role.text}`} nativeID={`${idPrefix}-role`} testID={`${idPrefix}-role`}>{role.label}</Text> : null}
        <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${idPrefix}-name`} testID={`${idPrefix}-name`}>{repeat > 1 ? `${repeat} × ` : ''}{displayName(exercise.name)}</Text>
        {stat ? <Text className="mt-0.5 text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-stat`} testID={`${idPrefix}-stat`}>{stat}</Text> : null}
      </View>
    </View>
  );
}

// Los ejercicios de una sesión, etapa por etapa.
export function SessionStages({ session, exercisesById, idPrefix }) {
  const entries = orderedEntries(session).filter((entry) => exercisesById.has(entry.exerciseId));
  return (
    <View className="gap-3" nativeID={idPrefix} testID={idPrefix}>
      {SESSION_ROLE_ORDER.map((role) => {
        const own = entries.filter((entry) => entry.role === role);
        if (!own.length) return null;
        const id = `${idPrefix}-${role}`;
        return (
          <View className="overflow-hidden rounded-xl border border-line-light dark:border-slate-800" key={role} nativeID={id} testID={id}>
            <View className={`px-3 py-1.5 ${SESSION_ROLE_META[role].bg}`} nativeID={`${id}-head`} testID={`${id}-head`}>
              <Text className={`text-xs font-bold ${SESSION_ROLE_META[role].text}`} nativeID={`${id}-title`} testID={`${id}-title`}>{role === 'main' && own.length > 1 ? 'Ejercicios principales' : SESSION_ROLE_META[role].label}</Text>
            </View>
            <View className="gap-3 p-3" nativeID={`${id}-list`} testID={`${id}-list`}>
              {own.map((entry) => <ExerciseLine entry={entry} exercise={exercisesById.get(entry.exerciseId)} idPrefix={`${idPrefix}-${entry.localKey}`} key={entry.localKey} showRole={false} />)}
            </View>
          </View>
        );
      })}
    </View>
  );
}
