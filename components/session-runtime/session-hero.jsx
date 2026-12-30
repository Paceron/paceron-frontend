import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { formatDisplayDate, formatWeekdayLabel } from '../../utils/format-date-display.js';
import { openLocationInMaps } from '../../utils/maps-link.js';
import { shortPlaceLabel } from '../../utils/location-address-format.js';
import { formatDMY } from '../../utils/datetime-parts.js';
import { SectionCard } from '../forms/section-card.jsx';

export function sessionDayLabel(date) {
  if (!date) return null;
  if (formatDisplayDate(date) === formatDMY(new Date())) return 'Hoy';
  return `${formatWeekdayLabel(date)} ${formatDisplayDate(date)}`;
}

// Bloque verde de una sesión: una cifra (la hora, o las series registradas) y al
// lado qué sesión es. Lo usan la previa, la del entrenador y la revisión.
export function SessionHero({ idPrefix, label, figure, figureDetail = null, name, scope = [], location = null, status = null, note = null }) {
  const wide = useContentIsWide();
  const id = `${idPrefix}-hero`;
  const compactFigure = String(figure).length > 6;
  return (
    <View className={`mb-5 rounded-2xl bg-hero p-5 ${wide ? 'flex-row items-center' : ''}`} nativeID={id} testID={id}>
      <View className={wide ? 'pr-6' : ''} nativeID={`${id}-figure`} testID={`${id}-figure`}>
        <Text className="text-sm font-semibold text-on-hero" nativeID={`${id}-label`} testID={`${id}-label`}>{label}</Text>
        <Text className={`font-extrabold text-on-hero ${compactFigure ? 'mt-1 text-2xl' : 'text-[46px] leading-[54px]'}`} nativeID={`${id}-value`} style={{ fontVariant: ['tabular-nums'] }} testID={`${id}-value`}>{figure}</Text>
        {figureDetail ? <Text className="text-[13px] text-muted-hero" nativeID={`${id}-detail`} testID={`${id}-detail`}>{figureDetail}</Text> : null}
      </View>
      <View className={`min-w-0 border-line-hero ${wide ? 'flex-1 border-l pl-6' : 'mt-4 border-t pt-4'}`} nativeID={`${id}-session`} testID={`${id}-session`}>
        <Text className="text-[22px] font-bold leading-7 text-on-hero" nativeID={`${id}-name`} testID={`${id}-name`}>{name}</Text>
        {scope.filter(Boolean).length ? <Text className="mt-1 text-sm text-on-hero" nativeID={`${id}-scope`} testID={`${id}-scope`}>{scope.filter(Boolean).join(' · ')}</Text> : null}
        {location?.label ? (
          <Pressable accessibilityHint="Abre el mapa" accessibilityRole="link" className="min-h-[44px] flex-row items-center gap-1.5 self-start hover:opacity-80 active:opacity-70" nativeID={`${id}-location`} onPress={() => openLocationInMaps(location)} testID={`${id}-location`}>
            <MaterialCommunityIcons color="#f3faf5" name="map-marker-outline" size={17} />
            <Text className="shrink text-sm text-on-hero underline" nativeID={`${id}-location-label`} numberOfLines={2} testID={`${id}-location-label`}>{shortPlaceLabel(location.label)}</Text>
          </Pressable>
        ) : null}
        {status ? <View className="mt-2.5 flex-row" nativeID={`${id}-status`} testID={`${id}-status`}>{status}</View> : null}
        {note ? <Text className="mt-2 text-[13px] leading-[18px] text-muted-hero" nativeID={`${id}-note`} testID={`${id}-note`}>{note}</Text> : null}
      </View>
    </View>
  );
}

// Lo que hay que hacer, en orden.
export function SessionPlan({ idPrefix, exercises }) {
  const series = exercises.reduce((total, exercise) => total + (exercise.repeatCount ?? 1), 0);
  const id = `${idPrefix}-plan`;
  return (
    <SectionCard
      action={<Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-count`} testID={`${id}-count`}>{series} {series === 1 ? 'serie' : 'series'}</Text>}
      scope={id}
      title="Plan de la sesión"
    >
      {exercises.length ? exercises.map((exercise, index) => {
        const rowId = `${id}-exercise-${exercise.id}`;
        const repeat = exercise.repeatCount ?? 1;
        return (
          <View className={`flex-row items-baseline justify-between gap-4 border-line-light py-3 dark:border-slate-800 ${index ? 'border-t' : ''}`} key={exercise.id} nativeID={rowId} testID={rowId}>
            <Text className="min-w-0 flex-1 text-[15px] font-bold text-on-light dark:text-white" nativeID={`${rowId}-name`} testID={`${rowId}-name`}>{exercise.name}</Text>
            <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={`${rowId}-detail`} testID={`${rowId}-detail`}>{repeat} {repeat === 1 ? 'serie' : 'series'}{exercise.restMinutes ? `, descanso ${exercise.restMinutes} min` : ''}</Text>
          </View>
        );
      }) : <Text className="text-sm text-muted-light dark:text-slate-400" nativeID={`${id}-empty`} testID={`${id}-empty`}>Esta sesión no tiene ejercicios cargados.</Text>}
    </SectionCard>
  );
}
