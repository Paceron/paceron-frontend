import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useIsNarrowWeb } from '../../hooks/use-is-narrow-web.js';
import { isWeb } from '../../utils/platform.js';
import { buildDayGridLayout, HOUR_PX } from '../../utils/day-grid-layout.js';
import { KIND_LABELS } from '../../utils/calendar-kind-colors.js';
import { assignmentTitle } from '../../utils/calendar-board.js';
import { groupColorIndex } from '../../utils/group-color.js';
import { useThemeMode } from '../../providers/theme-provider.jsx';
import { assignmentSurface } from './calendar-boards.jsx';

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
// `aggregated` (bool): false para el calendario de un grupo puntual (sin
// group/teamName por fila), true para las dos vistas agregadas
// (administered del entrenador, member del corredor -- ambas agregan
// across grupos, de ahí que las dos necesiten teamName/groupName
// visibles y presencialCollision cuando el backend lo manda). No cambia
// el árbol, solo qué metadata se muestra por caja -- mismo criterio que
// ya pedía el brief para no bifurcar en dos componentes.
//
// Nota: hubo una versión anterior de este archivo con un solo prop
// `variant` ('group' | 'aggregated' | 'member' | 'administered') que
// mezclaba dos preguntas distintas -- "¿es la vista agregada?" y "¿qué
// rol tiene el usuario, para qué acciones mostrar?" -- en un solo string.
// Eso rompía: 'administered' no hacía match contra ningún check (solo
// 'aggregated'/'member' existían), así que el entrenador perdía el meta
// de grupo/equipo y la colisión. Se separó en dos ejes independientes;
// DayGrid solo necesita el primero (`aggregated`), el segundo (rol) vive
// en DayDetailModal porque es ahí donde se decide el set de acciones.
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

function assignmentAccessibilityLabel(assignment, aggregated) {
  const parts = [];
  parts.push(assignment.kind === 'cancelled' ? 'Sesión cancelada' : (assignment.sessionInstance?.name || kindLabel(assignment)));
  if (assignment.timeFrom && assignment.timeTo) parts.push(`${assignment.timeFrom} a ${assignment.timeTo}`);
  else parts.push('Sin horario');
  if (assignment.isPresencial) parts.push('Presencial');
  if (aggregated && assignment.groupName) parts.push(assignment.groupName);
  if (aggregated && assignment.presencialCollision) parts.push('Se superpone con otra actividad');
  if (assignment.kind === 'cancelled' && assignment.cancelledReason) parts.push(assignment.cancelledReason);
  return parts.join(', ');
}

// Título + línea de meta -- vive en un solo lugar porque la caja con
// horario y la de la franja "sin horario" muestran lo mismo, solo con
// distinta geometría de contenedor.
function AssignmentCardContent({ assignment, aggregated, idPrefix, compact, textStyle }) {
  const colors = useThemeColors();
  const isCancelled = assignment.kind === 'cancelled';
  const collision = aggregated ? assignment.presencialCollision : null;

  return (
    <>
      <View className="flex-row items-center gap-1" nativeID={`${idPrefix}-title-row`} testID={`${idPrefix}-title-row`}>
        <MaterialCommunityIcons
          color={isCancelled ? colors.onSurfaceVariant : textStyle.color}
          name={assignment.isPresencial ? 'map-marker' : 'clock-outline'}
          size={11}
        />
        <Text
          className="flex-1 text-xs font-bold text-muted-light dark:text-slate-400"
          nativeID={`${idPrefix}-title`}
          numberOfLines={1}
          style={textStyle}
          testID={`${idPrefix}-title`}
        >
          {assignmentTitle(assignment)}
        </Text>
      </View>
      {!compact && (
        <>
          {isCancelled ? (
            <Text className="text-[11px] text-rose-700 dark:text-rose-400" nativeID={`${idPrefix}-reason`} numberOfLines={1} testID={`${idPrefix}-reason`}>
              {assignment.cancelledReason ? `Cancelada: ${assignment.cancelledReason}` : 'Cancelada'}
            </Text>
          ) : (
            <Text className="text-[11px]" nativeID={`${idPrefix}-meta`} numberOfLines={1} style={textStyle} testID={`${idPrefix}-meta`}>
              {[
                assignment.timeFrom && assignment.timeTo ? `${assignment.timeFrom} a ${assignment.timeTo}` : assignment.kind === 'other' ? null : kindLabel(assignment),
                aggregated ? assignment.groupName : null,
              ].filter(Boolean).join(' · ')}
            </Text>
          )}
          {collision && (
            <Text className="text-[11px] font-semibold text-amber-800 dark:text-amber-400" nativeID={`${idPrefix}-collision`} testID={`${idPrefix}-collision`}>
              Se superpone
            </Text>
          )}
        </>
      )}
    </>
  );
}

// El color del grupo va por style; una superposición suma un borde ámbar.
function useCardSurface(assignment, aggregated, groups) {
  const colors = useThemeColors();
  const dark = useThemeMode().colorScheme === 'dark';
  const surface = assignmentSurface(assignment, groupColorIndex(assignment.groupId, groups), dark);
  if (!(aggregated && assignment.presencialCollision)) return surface;
  return { ...surface, box: { ...surface.box, borderColor: colors.warn, borderStyle: 'solid', borderWidth: 2 } };
}

// Una caja del carril horario, en position: absolute según topPx/heightPx
// (Tarea 7) y el reparto de ancho de column/columnCount (§10.2: una caja
// sola ocupa 58% del carril a la izquierda, varias reparten ese mismo
// 58%). heightPx puede ser menor que MIN_BOX_PX en el borde de
// medianoche (ver comentario de day-grid-layout.js) -- por eso el
// contenido NUNCA asume que entra completo: overflow-hidden + flex-col
// con justify-start, nunca justify-center ni nada que dependa de alto
// mínimo para no desbordar.
function TimedBox({ entry, aggregated, groups, laneWidth, onSelectAssignment }) {
  const { assignment, topPx, heightPx, column, columnCount } = entry;
  const idPrefix = `day-grid-box-${assignment.id}`;
  const surface = useCardSurface(assignment, aggregated, groups);
  const slotWidth = (laneWidth * BOX_WIDTH_RATIO) / columnCount;
  const left = column * slotWidth;
  // En el borde de medianoche heightPx puede caer a unos pocos px (ver
  // day-grid-layout.js, el caso 23:50-23:55 -> 6.33px). El padding
  // vertical fijo de abajo (py-1, ~4px arriba + 4px abajo) ahí se come
  // toda la caja y el título queda invisible en vez de solo recortado --
  // overflow-hidden ya garantiza que no desborde, así que achicar el
  // padding con la caja no rompe nada, solo libera unos px para una
  // porción de texto real.
  const verticalPadding = heightPx < 16 ? 'py-0' : 'py-1';

  return (
    <Pressable
      accessibilityLabel={assignmentAccessibilityLabel(assignment, aggregated)}
      accessibilityRole="button"
      className={`absolute overflow-hidden rounded-lg px-1.5 active:opacity-70 ${verticalPadding} ${surface.className}`}
      disabled={!onSelectAssignment}
      nativeID={idPrefix}
      onPress={() => onSelectAssignment?.(assignment)}
      style={{ ...surface.box, top: topPx, left, height: heightPx, width: Math.max(slotWidth - 4, 0) }}
      testID={idPrefix}
    >
      <AssignmentCardContent aggregated={aggregated} assignment={assignment} compact={heightPx < 30} idPrefix={idPrefix} textStyle={surface.text} />
    </Pressable>
  );
}

function UntimedBox({ assignment, aggregated, groups, onSelectAssignment }) {
  const idPrefix = `day-grid-box-${assignment.id}`;
  const surface = useCardSurface(assignment, aggregated, groups);
  return (
    <Pressable
      accessibilityLabel={assignmentAccessibilityLabel(assignment, aggregated)}
      accessibilityRole="button"
      className={`min-w-[140px] flex-1 rounded-lg px-2 py-1.5 active:opacity-70 ${surface.className}`}
      disabled={!onSelectAssignment}
      nativeID={idPrefix}
      onPress={() => onSelectAssignment?.(assignment)}
      style={surface.box}
      testID={idPrefix}
    >
      <AssignmentCardContent aggregated={aggregated} assignment={assignment} idPrefix={idPrefix} textStyle={surface.text} />
    </Pressable>
  );
}

// Franja superior: asignaciones sin ventana horaria completa, repartiendo
// ANCHO (no alto) -- equivalente a la fila "todo el día" de Google
// Calendar. Envuelve en flex-row con gap, cada chip toma un ancho
// proporcional (no fijo) para que 1, 2 o N entren sin solaparse.
function UntimedStrip({ untimed, aggregated, groups, onSelectAssignment }) {
  if (untimed.length === 0) return null;
  return (
    <View
      className="mb-2 flex-row flex-wrap gap-2"
      nativeID="day-grid-untimed-strip"
      testID="day-grid-untimed-strip"
    >
      {untimed.map((assignment) => (
        <UntimedBox aggregated={aggregated} assignment={assignment} groups={groups} key={assignment.id} onSelectAssignment={onSelectAssignment} />
      ))}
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
          <Text className="text-[11px] text-muted-light dark:text-slate-400" nativeID={`day-grid-hours-column-${hour}-label`} testID={`day-grid-hours-column-${hour}-label`}>
            {formatHourLabel(hour)}
          </Text>
        </View>
      ))}
    </View>
  );
}

// El carril en sí: líneas horizontales de referencia (una por hora) +
// las cajas absolutas encima. laneWidth siempre llega como un número
// concreto (LANE_MIN_WIDTH en mobile/web angosta, el ancho medido del
// contenedor en web ancha -- ver DayGrid) para que el reparto de ancho
// de las cajas (58%/columnCount) tenga contra qué calcularse.
function HourLane({ timed, hourFrom, hourTo, aggregated, groups, laneWidth, onSelectAssignment }) {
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
          className="absolute left-0 right-0 border-t border-line-light dark:border-slate-700"
          key={i}
          nativeID={`day-grid-lane-line-${i}`}
          style={{ top: i * HOUR_PX }}
          testID={`day-grid-lane-line-${i}`}
        />
      ))}
      {timed.map((entry) => (
        <TimedBox
          aggregated={aggregated}
          entry={entry}
          groups={groups}
          key={entry.assignment.id}
          laneWidth={laneWidth}
          onSelectAssignment={onSelectAssignment}
        />
      ))}
    </View>
  );
}

export function DayGrid({ assignments, groups, aggregated = false, onSelectAssignment }) {
  const isNarrowWeb = useIsNarrowWeb();
  const useHorizontalScroll = isNarrowWeb || !isWeb;
  const { untimed, timed, hourFrom, hourTo } = buildDayGridLayout(assignments ?? []);
  // En mobile/web angosta el carril queda dentro de un ScrollView
  // horizontal (useHorizontalScroll), así que LANE_MIN_WIDTH es un ancho
  // real contra el que calcular -- no hay nada más que lo estire. En web
  // ancha no hay scroll horizontal: sin esto, el carril quedaba fijo en
  // 220px con un hueco vacío al lado en cualquier pantalla de escritorio,
  // que es la superficie principal del entrenador. Se mide el
  // CONTENEDOR (no el contenido) con onLayout porque en web un flex item
  // centrado no se encoge como en Yoga nativo (ver CLAUDE.md, nota de
  // profile-radar-card.jsx) -- medir el propio carril se
  // retroalimentaría con su propio ancho.
  const [containerWidth, setContainerWidth] = useState(null);
  const laneWidth = !useHorizontalScroll && containerWidth
    ? Math.max(containerWidth - HOURS_COLUMN_WIDTH, LANE_MIN_WIDTH)
    : LANE_MIN_WIDTH;

  const laneBody = hourFrom !== null ? (
    <View className="flex-row" nativeID="day-grid-hours-row" testID="day-grid-hours-row">
      <HoursColumn hourFrom={hourFrom} hourTo={hourTo} />
      <HourLane
        aggregated={aggregated}
        groups={groups}
        hourFrom={hourFrom}
        hourTo={hourTo}
        laneWidth={laneWidth}
        onSelectAssignment={onSelectAssignment}
        timed={timed}
      />
    </View>
  ) : null;

  return (
    <View
      nativeID="day-grid"
      onLayout={useHorizontalScroll ? undefined : (e) => setContainerWidth(e.nativeEvent.layout.width)}
      testID="day-grid"
    >
      <UntimedStrip aggregated={aggregated} groups={groups} onSelectAssignment={onSelectAssignment} untimed={untimed} />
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
        <Text className="py-4 text-center text-sm text-muted-light dark:text-slate-400" nativeID="day-grid-empty" testID="day-grid-empty">
          Sin sesiones este día.
        </Text>
      )}
    </View>
  );
}
