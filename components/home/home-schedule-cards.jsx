import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { displayName } from '../../utils/display-name.js';
import { formatWeekdayLabel } from '../../utils/format-date-display.js';
import { toISODate } from '../../utils/home-week.js';
import { HomeCard } from './home-card.jsx';

const MAX_CHIPS = 2;
const nameOf = (item) => displayName(item.sessionInstance?.name ?? item.otherName) || 'Entrenamiento';
const CHIP = {
  presencial: 'bg-tonal dark:bg-tonal-dark',
  async: 'border border-dashed border-accent-deep dark:border-primary',
  other: 'bg-surface-light-3 dark:bg-surface-3',
};
const chipOf = (item) => (item.kind === 'other' ? 'other' : item.isPresencial ? 'presencial' : 'async');
const countLabel = (n) => (n === 0 ? 'sin actividades' : n === 1 ? '1 actividad' : `${n} actividades`);

function useCalendarRoute() {
  const role = useAuthStore((s) => s.activeRole);
  return role === 'trainer' ? '/administered-calendar' : '/calendar';
}

// Los próximos siete días. En ancho muestra qué hay cada día; en angosto, cuántas.
export function HomeWeekCard({ week }) {
  const router = useRouter();
  const wide = useContentIsWide();
  const calendar = useCalendarRoute();
  // Una semana vacía no necesita el alto de una con sesiones.
  const busy = week.some((day) => day.items.length > 0);

  return (
    <HomeCard className={wide ? 'flex-1' : ''} idPrefix="home-week" title="Próximos 7 días">
      <View className="-mx-1.5 flex-row" nativeID="home-week-days" testID="home-week-days">
        {week.map((day) => {
          const id = `home-week-${day.date}`;
          const extra = day.items.length - MAX_CHIPS;
          return (
            <Pressable
              accessibilityLabel={`${day.dow} ${day.day}: ${countLabel(day.items.length)}`}
              accessibilityRole="button"
              className={`min-w-0 flex-1 rounded-xl px-1.5 py-2.5 hover:bg-surface-light-3 active:bg-surface-light-3 dark:hover:bg-surface-2 dark:active:bg-surface-3 ${wide ? (busy ? 'min-h-[132px]' : 'min-h-[76px]') : 'min-h-[84px] items-center'} ${day.isToday ? 'bg-surface-light-2 dark:bg-surface-2' : 'bg-transparent'}`}
              key={day.date}
              nativeID={id}
              onPress={() => router.push(`${calendar}?date=${day.date}`)}
              testID={id}
            >
              <View className={wide ? 'mb-2 flex-row items-center gap-1.5' : 'items-center'} nativeID={`${id}-head`} testID={`${id}-head`}>
                <Text className="text-xs font-semibold text-muted-light dark:text-slate-400" nativeID={`${id}-dow`} testID={`${id}-dow`}>{day.dow}</Text>
                <View className={day.isToday ? 'h-[26px] w-[26px] items-center justify-center rounded-full bg-hero dark:bg-primary' : 'h-[26px] justify-center'} nativeID={`${id}-number-wrap`} testID={`${id}-number-wrap`}>
                  <Text className={`font-bold ${day.isToday ? 'text-sm text-on-hero dark:text-on-primary' : 'text-base text-on-light dark:text-white'}`} nativeID={`${id}-number`} testID={`${id}-number`}>{day.day}</Text>
                </View>
              </View>
              {wide ? (
                <View className="gap-1.5" nativeID={`${id}-items`} testID={`${id}-items`}>
                  {day.items.slice(0, MAX_CHIPS).map((item, index) => (
                    // Presencial con relleno, asíncrona con borde punteado: el
                    // mismo código que el calendario, se distingue sin color.
                    <View className={`rounded-md px-1.5 py-1 ${CHIP[chipOf(item)]}`} key={item.id ?? index} nativeID={`${id}-item-${index}`} testID={`${id}-item-${index}`}>
                      {item.timeFrom ? <Text className="text-[11px] font-semibold text-on-tonal dark:text-on-tonal-dark" nativeID={`${id}-item-${index}-time`} testID={`${id}-item-${index}-time`}>{item.timeFrom}</Text> : null}
                      <Text className={`text-xs font-semibold ${item.kind === 'other' ? 'text-on-light dark:text-slate-200' : 'text-on-tonal dark:text-on-tonal-dark'}`} nativeID={`${id}-item-${index}-name`} numberOfLines={2} testID={`${id}-item-${index}-name`}>{nameOf(item)}</Text>
                    </View>
                  ))}
                  {extra > 0 ? <Text className="text-xs font-bold text-accent-deep dark:text-primary" nativeID={`${id}-more`} testID={`${id}-more`}>+{extra} más</Text> : null}
                  {day.items.length === 0 ? <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-empty`} testID={`${id}-empty`}>Libre</Text> : null}
                </View>
              ) : (
                <View className={`mt-1 h-[22px] min-w-[22px] items-center justify-center rounded-full ${day.items.length ? 'bg-primary-tint dark:bg-primary/15' : ''}`} nativeID={`${id}-count-wrap`} testID={`${id}-count-wrap`}>
                  <Text className={`text-xs font-bold ${day.items.length ? 'text-on-primary-tint dark:text-primary' : 'text-muted-light dark:text-slate-400'}`} nativeID={`${id}-count`} testID={`${id}-count`}>{day.items.length || '–'}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </HomeCard>
  );
}

export function HomeAfterCard({ items }) {
  const router = useRouter();
  const colors = useThemeColors();
  const wide = useContentIsWide();
  const calendar = useCalendarRoute();
  const today = toISODate(new Date());

  return (
    <HomeCard actionLabel="Calendario" className={wide ? 'flex-1' : ''} idPrefix="home-after" onAction={() => router.push(calendar)} title="Después">
      {items.length === 0 ? (
        <Text className="text-sm text-muted-light dark:text-slate-400" nativeID="home-after-empty" testID="home-after-empty">No hay más entrenamientos programados.</Text>
      ) : items.map((item, index) => {
        const id = `home-after-${item.id ?? index}`;
        const when = item.date === today ? (item.timeFrom ?? 'Hoy') : `${formatWeekdayLabel(item.date, { short: true })} ${Number(item.date.slice(8))}`;
        const detail = [item.groupName, item.date === today ? null : item.timeFrom, item.isPresencial ? 'presencial' : 'asíncrona'].filter(Boolean).join(' · ');
        return (
          <Pressable
            accessibilityLabel={`${when}, ${nameOf(item)}, ${detail}`}
            accessibilityRole="button"
            className={`-mx-2 min-h-[56px] flex-row items-center gap-3 rounded-lg px-2 hover:bg-surface-light-2 active:bg-surface-light-3 dark:hover:bg-surface-2 dark:active:bg-surface-3 ${index ? 'border-t border-line-light dark:border-slate-800' : ''}`}
            key={item.id ?? index}
            nativeID={id}
            onPress={() => router.push(`${calendar}?date=${item.date}`)}
            testID={id}
          >
            <Text className="w-14 text-[13px] font-bold text-on-light dark:text-slate-200" nativeID={`${id}-when`} numberOfLines={1} testID={`${id}-when`}>{when}</Text>
            <View className="min-w-0 flex-1" nativeID={`${id}-text`} testID={`${id}-text`}>
              <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${id}-name`} numberOfLines={1} testID={`${id}-name`}>{nameOf(item)}</Text>
              <Text className="mt-0.5 text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-detail`} numberOfLines={1} testID={`${id}-detail`}>{detail}</Text>
            </View>
            <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-right" size={18} />
          </Pressable>
        );
      })}
    </HomeCard>
  );
}
