import { Pressable, ScrollView, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useIsNarrowWeb } from '../../hooks/use-is-narrow-web.js';
import { isWeb } from '../../utils/platform.js';
import { buildDayGridLayout, HOUR_PX } from '../../utils/day-grid-layout.js';
import { KIND_CARD_CLASS, KIND_LABELS } from '../../utils/calendar-kind-colors.js';

// Grilla del día, estilo Google Calendar (§10.2 de la spec, decidido
// sobre mockup con el usuario) -- Tarea 8. Reemplaza tanto a
// day-detail-modal.jsx (vista agregada) como al contenido de
// group-day-content-modal.jsx (calendario de un grupo): ambas pasan a
// mostrar N asignaciones por fecha sobre el mismo eje horario, en vez de
// una lista de tarjetas.
//
// Toda la geometría (topPx/heightPx/column/columnCount, ventana de
// horas) sale de buildDayGridLayout (utils/day-grid-layout.js, Tarea 7) --
// el componente solo pega esos números a estilos, sin recalcular nada.
//
// `variant`: 'group' (calendario de un grupo puntual, sin
// group/teamName por fila) o 'aggregated' (vista agregada
// administered/member, con teamName/groupName visibles y
// presencialCollision cuando el backend lo manda). No cambia el árbol,
// solo qué metadata se muestra por caja -- mismo criterio que ya pedía
// el brief para no bifurcar en dos componentes.
const HOURS_COLUMN_WIDTH = 52;
// Ancho mínimo del carril para que, con pocas horas de ventana, el
// scroll horizontal siga teniendo sentido en mobile/web angosta (si no,
// una ventana de 2 horas ocuparía todo el ancho disponible y el scroll
// quedaría inerte). Alto proporcional a HOUR_PX, no hardcodeado.
const LANE_MIN_WIDTH = 220;
// Ancho de una caja sola: 58% del carril, alineada a la izquierda -- pedido
// explícito del usuario sobre la primera versión del mockup (ver §10.2).
const BOX_WIDTH_RATIO = 0.58;

function formatHourLabel(hour) {
  return `${String(hour).padStart(2, '0')}:00`;
}

function kindLabel(assignment) {
  if (assignment.kind === 'other') return assignment.otherName || KIND_LABELS.other;
  return KIND_LABELS[assignment.kind] ?? KIND_LABELS.other;
}

// Título + línea de meta -- vive en un solo lugar porque la caja con
// horario y la de la franja "sin horario" muestran lo mismo, solo con
// distinta geometría de contenedor.
function AssignmentCardContent({ assignment, variant, idPrefix, compact }) {
  const colors = useThemeColors();
  const isCancelled = assignment.kind === 'cancelled';
  const title = isCancelled ? 'Sesión cancelada' : (assignment.sessionInstance?.name || kindLabel(assignment));
  const collision = variant === 'aggregated' ? assignment.presencialCollision : null;

  return (
    <>
      <View className="flex-row items-center gap-1" nativeID={`${idPrefix}-title-row`} testID={`${idPrefix}-title-row`}>
        <MaterialCommunityIcons
          color={colors.onSurfaceVariant}
          name={assignment.isPresencial ? 'map-marker' : 'clock-outline'}
          size={11}
        />
        <Text
          className={`flex-1 text-xs font-bold text-slate-900 dark:text-white ${isCancelled ? 'line-through' : ''}`}
          nativeID={`${idPrefix}-title`}
          numberOfLines={1}
          testID={`${idPrefix}-title`}
        >
          {title}
        </Text>
      </View>
      {!compact && (
        <>
          {isCancelled ? (
            assignment.cancelledReason ? (
              <Text className="text-[10px] text-red-700 dark:text-red-300" nativeID={`${idPrefix}-reason`} numberOfLines={1} testID={`${idPrefix}-reason`}>
                {assignment.cancelledReason}
              </Text>
            ) : null
          ) : (
            <Text className="text-[10px] text-slate-600 dark:text-slate-300" nativeID={`${idPrefix}-meta`} numberOfLines={1} testID={`${idPrefix}-meta`}>
              {assignment.timeFrom && assignment.timeTo ? `${assignment.timeFrom}–${assignment.timeTo}` : kindLabel(assignment)}
              {variant === 'aggregated' && assignment.groupName ? ` · ${assignment.groupName}` : ''}
            </Text>
          )}
          {collision && (
            <Text className="text-[10px] font-semibold text-red-700 dark:text-red-400" nativeID={`${idPrefix}-collision`} testID={`${idPrefix}-collision`}>
              se superpone
            </Text>
          )}
        </>
      )}
    </>
  );
}

// Una caja del carril horario, en position: absolute según topPx/heightPx
// (Tarea 7) y el reparto de ancho de column/columnCount (§10.2: una caja
// sola ocupa 58% del carril a la izquierda, varias reparten ese mismo
// 58%). heightPx puede ser menor que MIN_BOX_PX en el borde de
// medianoche (ver comentario de day-grid-layout.js) -- por eso el
// contenido NUNCA asume que entra completo: overflow-hidden + flex-col
// con justify-start, nunca justify-center ni nada que dependa de alto
// mínimo para no desbordar.
function TimedBox({ entry, variant, laneWidth, onSelectAssignment }) {
  const { assignment, topPx, heightPx, column, columnCount } = entry;
  const idPrefix = `day-grid-box-${assignment.id}`;
  const isCancelled = assignment.kind === 'cancelled';
  const collision = variant === 'aggregated' ? assignment.presencialCollision : null;
  const slotWidth = (laneWidth * BOX_WIDTH_RATIO) / columnCount;
  const left = column * slotWidth;
  const borderStyle = assignment.isPresencial ? 'solid' : 'dashed';
  const cardClass = KIND_CARD_CLASS[assignment.kind] ?? KIND_CARD_CLASS.other;

  return (
    <Pressable
      className={`absolute overflow-hidden rounded-lg border px-1.5 py-1 active:opacity-70 ${cardClass} ${isCancelled ? 'bg-red-100 dark:bg-red-900/50' : ''} ${collision ? 'border-2 border-red-600 dark:border-red-500' : ''}`}
      disabled={!onSelectAssignment}
      nativeID={idPrefix}
      onPress={() => onSelectAssignment?.(assignment)}
      style={{ top: topPx, left, height: heightPx, width: Math.max(slotWidth - 4, 0), borderStyle: collision ? 'solid' : borderStyle }}
      testID={idPrefix}
    >
      <AssignmentCardContent assignment={assignment} compact={heightPx < 30} idPrefix={idPrefix} variant={variant} />
    </Pressable>
  );
}

// Franja superior: asignaciones sin ventana horaria completa, repartiendo
// ANCHO (no alto) -- equivalente a la fila "todo el día" de Google
// Calendar. Envuelve en flex-row con gap, cada chip toma un ancho
// proporcional (no fijo) para que 1, 2 o N entren sin solaparse.
function UntimedStrip({ untimed, variant, onSelectAssignment }) {
  if (untimed.length === 0) return null;
  return (
    <View
      className="mb-2 flex-row flex-wrap gap-2"
      nativeID="day-grid-untimed-strip"
      testID="day-grid-untimed-strip"
    >
      {untimed.map((assignment) => {
        const idPrefix = `day-grid-box-${assignment.id}`;
        const isCancelled = assignment.kind === 'cancelled';
        const collision = variant === 'aggregated' ? assignment.presencialCollision : null;
        const cardClass = KIND_CARD_CLASS[assignment.kind] ?? KIND_CARD_CLASS.other;
        return (
          <Pressable
            className={`min-w-[140px] flex-1 rounded-lg border border-dashed px-2 py-1.5 active:opacity-70 ${cardClass} ${isCancelled ? 'bg-red-100 dark:bg-red-900/50' : ''} ${collision ? 'border-2 border-solid border-red-600 dark:border-red-500' : ''}`}
            disabled={!onSelectAssignment}
            key={assignment.id}
            nativeID={idPrefix}
            onPress={() => onSelectAssignment?.(assignment)}
            testID={idPrefix}
          >
            <AssignmentCardContent assignment={assignment} idPrefix={idPrefix} variant={variant} />
          </Pressable>
        );
      })}
    </View>
  );
}

// Columna de horas a la izquierda del carril -- una etiqueta por hora de
// la ventana [hourFrom, hourTo), alineada con las líneas horizontales del
// carril (mismo HOUR_PX que la geometría).
function HoursColumn({ hourFrom, hourTo }) {
  const hours = [];
  for (let h = hourFrom; h < hourTo; h += 1) hours.push(h);
  return (
    <View nativeID="day-grid-hours-column" style={{ width: HOURS_COLUMN_WIDTH }} testID="day-grid-hours-column">
      {hours.map((hour) => (
        <View key={hour} nativeID={`day-grid-hours-column-${hour}`} style={{ height: HOUR_PX }} testID={`day-grid-hours-column-${hour}`}>
          <Text className="text-[10px] text-slate-500 dark:text-slate-400" nativeID={`day-grid-hours-column-${hour}-label`} testID={`day-grid-hours-column-${hour}-label`}>
            {formatHourLabel(hour)}
          </Text>
        </View>
      ))}
    </View>
  );
}

// El carril en sí: líneas horizontales de referencia (una por hora) +
// las cajas absolutas encima. laneWidth es fijo (LANE_MIN_WIDTH) para que
// el reparto de ancho de las cajas (58%/columnCount) tenga un ancho real
// contra el que calcularse incluso dentro de un ScrollView horizontal.
function HourLane({ timed, hourFrom, hourTo, variant, laneWidth, onSelectAssignment }) {
  const rowCount = hourTo - hourFrom;
  return (
    <View
      className="relative"
      nativeID="day-grid-lane"
      style={{ width: laneWidth, height: rowCount * HOUR_PX }}
      testID="day-grid-lane"
    >
      {Array.from({ length: rowCount }).map((_, i) => (
        <View
          className="absolute left-0 right-0 border-t border-slate-200 dark:border-slate-700"
          key={i}
          nativeID={`day-grid-lane-line-${i}`}
          style={{ top: i * HOUR_PX }}
          testID={`day-grid-lane-line-${i}`}
        />
      ))}
      {timed.map((entry) => (
        <TimedBox
          entry={entry}
          key={entry.assignment.id}
          laneWidth={laneWidth}
          onSelectAssignment={onSelectAssignment}
          variant={variant}
        />
      ))}
    </View>
  );
}

export function DayGrid({ assignments, variant = 'group', onSelectAssignment }) {
  const isNarrowWeb = useIsNarrowWeb();
  const useHorizontalScroll = isNarrowWeb || !isWeb;
  const { untimed, timed, hourFrom, hourTo } = buildDayGridLayout(assignments ?? []);
  const laneWidth = LANE_MIN_WIDTH;

  const laneBody = hourFrom !== null ? (
    <View className="flex-row" nativeID="day-grid-hours-row" testID="day-grid-hours-row">
      <HoursColumn hourFrom={hourFrom} hourTo={hourTo} />
      <HourLane
        hourFrom={hourFrom}
        hourTo={hourTo}
        laneWidth={laneWidth}
        onSelectAssignment={onSelectAssignment}
        timed={timed}
        variant={variant}
      />
    </View>
  ) : null;

  return (
    <View nativeID="day-grid" testID="day-grid">
      <UntimedStrip onSelectAssignment={onSelectAssignment} untimed={untimed} variant={variant} />
      {laneBody && (
        useHorizontalScroll ? (
          <ScrollView
            horizontal
            nativeID="day-grid-scroll"
            persistentScrollbar
            showsHorizontalScrollIndicator
            testID="day-grid-scroll"
          >
            {laneBody}
          </ScrollView>
        ) : laneBody
      )}
      {untimed.length === 0 && !laneBody && (
        <Text className="py-4 text-center text-sm text-slate-500 dark:text-slate-400" nativeID="day-grid-empty" testID="day-grid-empty">
          Sin asignaciones este día.
        </Text>
      )}
    </View>
  );
}
