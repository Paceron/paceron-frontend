import { Linking, Text, View } from 'react-native';
import { displayName } from '../../utils/display-name.js';
import { intensityLabel, planDistance, planSections, planTotals, targetText } from '../../utils/session-plan.js';
import { SESSION_ROLE_META } from '../plans/exercise-kind-meta.js';
import { Button } from '../shared/button.jsx';

const TABULAR = { fontVariant: ['tabular-nums'] };

function Exercise({ id, exercise, last, compact }) {
  const role = SESSION_ROLE_META[exercise.role] ?? SESSION_ROLE_META.main;
  const repeat = exercise.repeatCount ?? 1;
  const target = targetText(exercise);
  const intensity = intensityLabel(exercise.intensity);
  const details = [intensity ? `Intensidad ${intensity.toLowerCase()}` : null, exercise.muscleGroup, exercise.restMinutes ? `${String(exercise.restMinutes).replace('.', ',')} min de descanso${repeat > 1 ? ' entre series' : ''}` : null].filter(Boolean).join(', ');
  // El nombre a veces se repite tal cual en la descripción: no suma leerlo dos veces.
  const description = exercise.description && exercise.description.trim().toLowerCase() !== exercise.name?.trim().toLowerCase() ? exercise.description : null;
  return (
    <View className="flex-row gap-3" nativeID={id} testID={id}>
      <View className="items-center" nativeID={`${id}-rail`} testID={`${id}-rail`}>
        <View className={`h-11 w-11 items-center justify-center rounded-xl ${role.bg}`} nativeID={`${id}-count`} testID={`${id}-count`}>
          <Text accessibilityLabel={`${repeat} ${repeat === 1 ? 'serie' : 'series'}`} className={`text-[15px] font-extrabold ${role.text}`} nativeID={`${id}-count-value`} style={TABULAR} testID={`${id}-count-value`}>{repeat}×</Text>
        </View>
        {last ? null : <View className="w-0.5 flex-1 bg-line-light dark:bg-slate-700" nativeID={`${id}-line`} testID={`${id}-line`} />}
      </View>
      <View className={`min-w-0 flex-1 ${last ? '' : compact ? 'pb-4' : 'pb-5'}`} nativeID={`${id}-text`} testID={`${id}-text`}>
        <Text className="text-[15px] font-bold leading-5 text-on-light dark:text-white" nativeID={`${id}-name`} testID={`${id}-name`}>{displayName(exercise.name)}</Text>
        {target ? <Text className={`mt-0.5 font-semibold text-accent-deep dark:text-primary ${compact ? 'text-[14px]' : 'text-[16px]'}`} nativeID={`${id}-target`} style={TABULAR} testID={`${id}-target`}>{target}</Text> : null}
        {details ? <Text className="mt-0.5 text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-details`} testID={`${id}-details`}>{details}</Text> : null}
        {description && !compact ? <Text className="mt-1.5 text-sm leading-5 text-on-light dark:text-slate-300" nativeID={`${id}-description`} testID={`${id}-description`}>{description}</Text> : null}
        {exercise.videoUrl && !compact ? <Button className="mt-2 self-start" icon="play-circle-outline" idPrefix={`${id}-video`} label="Ver video" onPress={() => Linking.openURL(exercise.videoUrl).catch(() => {})} size="sm" /> : null}
      </View>
    </View>
  );
}

// Cuánto es: "10 series, 45 min, 4,2 km".
export function planSummary(exercises) {
  const totals = planTotals(exercises);
  return [`${totals.series} ${totals.series === 1 ? 'serie' : 'series'}`, totals.minutes ? `${String(totals.minutes).replace('.', ',')} min` : null, totals.distanceM ? planDistance(totals.distanceM) : null].filter(Boolean).join(', ');
}

// Qué hay que hacer, etapa por etapa y en orden: cuántas veces, a qué objetivo y
// con cuánto descanso. `compact` es para la ventana del calendario.
export function SessionPlan({ idPrefix, exercises, compact = false }) {
  const id = `${idPrefix}-plan`;
  if (!exercises.length) {
    return <Text className="py-2 text-sm text-muted-light dark:text-slate-400" nativeID={`${id}-empty`} testID={`${id}-empty`}>Esta sesión no tiene ejercicios cargados.</Text>;
  }
  const sections = planSections(exercises);
  return (
    <View className={compact ? 'gap-4' : 'gap-5'} nativeID={id} testID={id}>
      {compact ? null : (
        <View className="flex-row items-baseline justify-between gap-3 px-1" nativeID={`${id}-head`} testID={`${id}-head`}>
          <Text accessibilityRole="header" className="text-lg font-bold text-on-light dark:text-white" nativeID={`${id}-title`} testID={`${id}-title`}>Plan de la sesión</Text>
          <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-summary`} style={TABULAR} testID={`${id}-summary`}>{planSummary(exercises)}</Text>
        </View>
      )}
      {sections.map((section, index) => {
        const sectionId = `${id}-section-${index}`;
        return (
          <View className={compact ? '' : 'rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-800 dark:bg-surface'} key={sectionId} nativeID={sectionId} testID={sectionId}>
            <Text className={`mb-3 text-[13px] font-bold ${(SESSION_ROLE_META[section.role] ?? SESSION_ROLE_META.main).text}`} nativeID={`${sectionId}-title`} testID={`${sectionId}-title`}>{section.title}</Text>
            {section.exercises.map((exercise, position) => <Exercise compact={compact} exercise={exercise} id={`${id}-exercise-${exercise.id}`} key={exercise.id} last={position === section.exercises.length - 1} />)}
          </View>
        );
      })}
    </View>
  );
}
