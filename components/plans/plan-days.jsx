import { Pressable, Text, View } from 'react-native';
import { chunkWeeks, planDayTone } from '../../utils/catalog-usage.js';
import { useThemeColors } from '../../theme/colors.js';

// Lleno es presencial, borde punteado es asíncrona, sin relleno es descanso.
const TONE = {
  presencial: 'border-transparent bg-tonal dark:bg-tonal-dark',
  async: 'border-dashed border-accent-deep dark:border-primary',
  rest: 'border-line-light dark:border-slate-700',
};
const LABEL = { presencial: 'presencial', async: 'asíncrona', rest: 'descanso' };

// El plan de un vistazo: un número por día.
export function PlanStrip({ days, idPrefix }) {
  return (
    <View accessibilityElementsHidden aria-hidden className="mt-2 flex-row flex-wrap gap-1" importantForAccessibility="no-hide-descendants" nativeID={idPrefix} testID={idPrefix}>
      {days.map((day) => {
        const tone = planDayTone(day);
        const id = `${idPrefix}-${day.sequenceNo}`;
        return (
          <View className={`h-6 w-7 items-center justify-center rounded-md border ${tone === 'rest' ? 'border-transparent' : TONE[tone]}`} key={day.sequenceNo} nativeID={id} testID={id}>
            <Text className={`text-[11px] ${tone === 'rest' ? 'text-muted-light dark:text-slate-400' : 'font-bold text-on-light dark:text-white'}`} nativeID={`${id}-label`} testID={`${id}-label`}>{day.sequenceNo}</Text>
          </View>
        );
      })}
    </View>
  );
}

function DayCell({ day, sessionsById, selected, onPress, wide }) {
  const colors = useThemeColors();
  const tone = planDayTone(day);
  const id = `plan-day-cell-${day.sequenceNo}`;
  const first = day.activities[0];
  const name = first ? (first.kind === 'training' ? (sessionsById.get(String(first.sessionId))?.name ?? 'Sesión') : (first.otherName || 'Otra actividad')) : 'Descanso';
  const more = day.activities.length - 1;
  return (
    <View className="p-1" nativeID={`${id}-slot`} style={{ width: wide ? '14.2857%' : '25%' }} testID={`${id}-slot`}>
      <Pressable
        accessibilityLabel={`Día ${day.sequenceNo}, ${LABEL[tone]}${first ? `, ${name}` : ''}`}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        className={`min-h-[84px] rounded-xl border p-2 hover:opacity-80 active:opacity-70 ${TONE[tone]}`}
        nativeID={id}
        onPress={onPress}
        style={selected ? { outlineColor: colors.accent, borderWidth: 2, borderStyle: 'solid', borderColor: colors.accent } : undefined}
        testID={id}
      >
        <Text className="text-xs font-semibold text-muted-light dark:text-slate-300" nativeID={`${id}-number`} testID={`${id}-number`}>Día {day.sequenceNo}</Text>
        <Text className={`mt-1 text-xs ${first ? 'font-bold text-on-light dark:text-white' : 'text-muted-light dark:text-slate-400'}`} nativeID={`${id}-name`} numberOfLines={2} testID={`${id}-name`}>{name}</Text>
        {more > 0 ? <Text className="mt-0.5 text-[11px] font-semibold text-accent-deep dark:text-primary" nativeID={`${id}-more`} testID={`${id}-more`}>+{more} más</Text>
          : first?.isPresencial && first.presencialTimeFrom ? <Text className="mt-0.5 text-[11px] text-muted-light dark:text-slate-300" nativeID={`${id}-time`} testID={`${id}-time`}>{first.presencialTimeFrom}</Text> : null}
      </Pressable>
    </View>
  );
}

export function PlanWeeks({ days, sessions, selectedDay, onSelectDay, wide }) {
  const sessionsById = new Map(sessions.map((s) => [String(s.id), s]));
  return (
    <View nativeID="plan-weeks" testID="plan-weeks">
      {chunkWeeks(days).map((week, index) => (
        <View className={index ? 'mt-3' : ''} key={week[0].sequenceNo} nativeID={`plan-week-${index + 1}`} testID={`plan-week-${index + 1}`}>
          {days.length > 7 ? <Text className="mb-1 text-[13px] font-bold text-on-light dark:text-white" nativeID={`plan-week-${index + 1}-title`} testID={`plan-week-${index + 1}-title`}>Semana {index + 1}</Text> : null}
          <View className="-mx-1 flex-row flex-wrap" nativeID={`plan-week-${index + 1}-days`} testID={`plan-week-${index + 1}-days`}>
            {week.map((day) => <DayCell day={day} key={day.sequenceNo} onPress={() => onSelectDay(day.sequenceNo)} selected={day.sequenceNo === selectedDay} sessionsById={sessionsById} wide={wide} />)}
          </View>
        </View>
      ))}
      <View className="mt-3 flex-row flex-wrap gap-4" nativeID="plan-weeks-legend" testID="plan-weeks-legend">
        {[['presencial', 'Presencial'], ['async', 'Asíncrona'], ['rest', 'Descanso']].map(([tone, label]) => (
          <View className="flex-row items-center gap-1.5" key={tone} nativeID={`plan-weeks-legend-${tone}`} testID={`plan-weeks-legend-${tone}`}>
            <View className={`h-3.5 w-3.5 rounded border ${TONE[tone]}`} nativeID={`plan-weeks-legend-${tone}-swatch`} testID={`plan-weeks-legend-${tone}-swatch`} />
            <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`plan-weeks-legend-${tone}-label`} testID={`plan-weeks-legend-${tone}-label`}>{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
