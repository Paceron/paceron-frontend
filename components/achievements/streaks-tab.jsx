import { useMemo, useState } from 'react';
import { Pressable, View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useStreaks } from '../../hooks/use-streaks.js';
import { useThemeMode } from '../../providers/theme-provider.jsx';
import { streakDayVisual } from '../../utils/streak-day-status.js';
import { getWeekDates, canGoOlder } from '../../utils/streak-week.js';
import { toISODate } from '../../utils/home-week.js';
import { Button } from '../shared/button.jsx';
import { IconButton } from '../shared/icon-button.jsx';
import { IconTooltip } from '../shared/icon-tooltip.jsx';
import { formatDisplayDate, formatShortDate, formatWeekdayLabel } from '../../utils/format-date-display.js';
import { ErrorState } from '../shared/error-state.jsx';
import { StreaksTabSkeleton } from './gamification-skeletons.jsx';

// Orden pedido 2026-10-14: "N días" primero (misma fila en los dos cards sin
// importar el largo del label de abajo), después ícono+label, después mejor
// racha -- antes el ícono+label iba primero y el número quedaba más abajo en
// una posición distinta según el largo del título. Ahora también
// seleccionable (2026-10-15): la grilla de abajo muestra la racha
// seleccionada (estricta o flexible, son distintas día a día), con borde
// propio para la que está activa.
// Las dos rachas son la cifra de la pantalla: la elegida va sobre el verde y es
// la que pinta la semana de abajo.
const daysLabel = (count) => `${count} ${count === 1 ? 'día' : 'días'}`;

function StreakCard({ title, current, best, idPrefix, selected, onPress }) {
  return (
    <Pressable
      accessibilityLabel={`${title}: ${daysLabel(current)}. Mejor racha, ${daysLabel(best)}`}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      aria-checked={selected}
      className={`min-w-0 flex-1 rounded-2xl border p-4 hover:opacity-90 active:opacity-80 ${selected ? 'border-transparent bg-hero' : 'border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface'}`}
      nativeID={idPrefix}
      onPress={onPress}
      testID={idPrefix}
    >
      <Text className={`text-[13px] ${selected ? 'text-on-hero' : 'text-muted-light dark:text-slate-400'}`} nativeID={`${idPrefix}-title`} testID={`${idPrefix}-title`}>{title}</Text>
      <Text className={`mt-1 text-[28px] font-extrabold ${selected ? 'text-on-hero' : 'text-on-light dark:text-white'}`} nativeID={`${idPrefix}-current`} testID={`${idPrefix}-current`}>{daysLabel(current)}</Text>
      <Text className={`mt-0.5 text-xs ${selected ? 'text-muted-hero' : 'text-muted-light dark:text-slate-400'}`} nativeID={`${idPrefix}-best`} testID={`${idPrefix}-best`}>Mejor racha: {daysLabel(best)}</Text>
    </Pressable>
  );
}

function EmptyDayCell({ idPrefix, label }) {
  return (
    <View
      accessibilityLabel={label}
      className="h-11 items-center justify-center rounded-lg border border-dashed border-line-strong-light dark:border-slate-600"
      nativeID={idPrefix}
      testID={idPrefix}
    />
  );
}

export function StreaksTab() {
  const router = useRouter();
  const { colorScheme } = useThemeMode();
  const { streaks, loading, error, refetch } = useStreaks();
  const [weekOffset, setWeekOffset] = useState(0);
  // Qué racha pinta la grilla -- son distintas día a día (la estricta corta
  // con una serie salteada, la flexible no), así que mostrar siempre
  // 'strict' sería mentirle a quien mira la flexible (pedido real,
  // 2026-10-15). Default estricta porque es la primera card.
  const [selectedStreak, setSelectedStreak] = useState('strict');

  const daysByDate = useMemo(() => new Map((streaks?.days ?? []).map((d) => [d.date, d])), [streaks]);
  const todayIso = toISODate(new Date());
  const weekDates = useMemo(() => getWeekDates(weekOffset), [weekOffset]);

  if (loading) {
    return <StreaksTabSkeleton />;
  }

  if (error || !streaks) {
    return <ErrorState idPrefix="streaks-tab-error" message="No pudimos cargar tus rachas." onRetry={refetch} />;
  }

  const olderEnabled = canGoOlder(weekOffset, streaks.days.length);
  const newerEnabled = weekOffset > 0;
  const isCurrentWeek = weekOffset === 0;

  return (
    <View nativeID="streaks-tab-root" testID="streaks-tab-root">
      <View className="flex-row gap-3" nativeID="streaks-tab-cards-row" testID="streaks-tab-cards-row">
        <StreakCard
          best={streaks.strict.best}
          current={streaks.strict.current}
          idPrefix="streaks-tab-strict-card"
          onPress={() => setSelectedStreak('strict')}
          selected={selectedStreak === 'strict'}
          title="Entrenamientos consecutivos"
        />
        <StreakCard
          best={streaks.flexible.best}
          current={streaks.flexible.current}
          idPrefix="streaks-tab-flexible-card"
          onPress={() => setSelectedStreak('flexible')}
          selected={selectedStreak === 'flexible'}
          title="Días entrenando"
        />
      </View>

      {/* Vista semanal navegable (reemplaza la grilla plana de 30 días,
          2026-10-15) -- arranca en la semana actual (lunes a domingo),
          ‹ › recorren semana por semana, "Hoy" vuelve directo a la
          actual. Cada día clickeable navega a /calendar?date= (mismo
          destino que next-training-banner.jsx); el de hoy lleva borde
          propio. Semanas fuera del rango que trajo el backend, o días
          futuros dentro de la semana actual, se ven como celda vacía
          (EmptyDayCell) en vez de inventar un estado. Pinta la racha
          seleccionada arriba (`selectedStreak`), no siempre la estricta.
          Todo dentro de una card (antes flotaba contra el fondo de la
          pantalla, se perdía -- pedido real 2026-10-15). */}
      <View className="mt-5 rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-800 dark:bg-surface" nativeID="streaks-tab-week-card" testID="streaks-tab-week-card">
        <View className="mb-3 flex-row items-center gap-1" nativeID="streaks-tab-week-nav" testID="streaks-tab-week-nav">
          <IconButton disabled={!olderEnabled} icon="chevron-left" idPrefix="streaks-tab-week-older" label="Semana anterior" onPress={() => setWeekOffset((o) => o + 1)} />
          <Text className="flex-1 text-center text-[15px] font-bold text-on-light dark:text-white" nativeID="streaks-tab-week-range" testID="streaks-tab-week-range">{formatShortDate(weekDates[0])} al {formatShortDate(weekDates[6])}</Text>
          <IconButton disabled={!newerEnabled} icon="chevron-right" idPrefix="streaks-tab-week-newer" label="Semana siguiente" onPress={() => setWeekOffset((o) => Math.max(0, o - 1))} />
          <Button className="ml-1" disabled={isCurrentWeek} idPrefix="streaks-tab-week-today-button" label="Hoy" level="outline" onPress={() => setWeekOffset(0)} />
        </View>

        {/* Columnas SIN `items-center` -- con eso puesto, el hijo directo
            (el wrapper `relative` que IconTooltip agrega en web) no
            estiraba a 100% del ancho de la columna y el `w-full` del
            Pressable de adentro terminaba resolviendo contra su propio
            contenido (celdas angostas, bug real 2026-10-15). Sin
            `items-center`, el stretch default de flexbox hace que cada
            hijo (el label de día, el wrapper de IconTooltip, el Pressable)
            ocupe el 100% de la columna en cada nivel -- el centrado del
            TEXTO lo da `text-center`/`items-center` puntual adentro de
            cada uno, no la columna entera. */}
        <View className="flex-row gap-1.5" nativeID="streaks-tab-grid" testID="streaks-tab-grid">
          {weekDates.map((date) => {
            const day = daysByDate.get(date);
            const dayIdPrefix = `streaks-tab-grid-day-${date}`;
            const weekdayLabel = formatWeekdayLabel(date, { short: true });

            if (!day) {
              return (
                <View className="flex-1 gap-1" key={date} nativeID={`${dayIdPrefix}-column`} testID={`${dayIdPrefix}-column`}>
                  <Text className="text-center text-[11px] font-medium text-muted-light dark:text-slate-400" nativeID={`${dayIdPrefix}-weekday`} testID={`${dayIdPrefix}-weekday`}>{weekdayLabel}</Text>
                  <EmptyDayCell idPrefix={dayIdPrefix} label={`${formatDisplayDate(date)}: sin datos`} />
                </View>
              );
            }

            const status = selectedStreak === 'strict' ? day.strictStatus : day.flexibleStatus;
            const visual = streakDayVisual(status, colorScheme === 'dark');
            const isToday = date === todayIso;
            const dayNumber = Number(date.slice(-2));

            return (
              <View className="flex-1 gap-1" key={date} nativeID={`${dayIdPrefix}-column`} testID={`${dayIdPrefix}-column`}>
                <Text className="text-center text-[11px] font-medium text-muted-light dark:text-slate-400" nativeID={`${dayIdPrefix}-weekday`} testID={`${dayIdPrefix}-weekday`}>{weekdayLabel}</Text>
                <IconTooltip idPrefix={`${dayIdPrefix}-tooltip`} label={formatDisplayDate(date)} position="top">
                  <Pressable
                    accessibilityLabel={`${formatDisplayDate(date)}${isToday ? ' (hoy)' : ''}: ${visual.label}`}
                    className={`h-11 items-center justify-center rounded-lg transition-opacity duration-150 hover:opacity-60 active:opacity-50 ${isToday ? 'border-2 border-accent-deep dark:border-primary' : ''}`}
                    nativeID={dayIdPrefix}
                    onPress={() => router.push(`/calendar?date=${date}`)}
                    style={{ backgroundColor: visual.color }}
                    testID={dayIdPrefix}
                  >
                    <Text className="text-xs font-semibold" nativeID={`${dayIdPrefix}-number`} style={{ color: visual.textColor }} testID={`${dayIdPrefix}-number`}>
                      {dayNumber}
                    </Text>
                  </Pressable>
                </IconTooltip>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}
