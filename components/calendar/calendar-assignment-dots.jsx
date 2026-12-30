import { Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { KIND_DOT_COLORS } from '../../utils/calendar-kind-colors.js';

// Hasta 3 puntos de color por celda + un "+N" si hay más -- el requisito
// de diseño (§10.3) es solo distinguir "una" de "varias" asignaciones sin
// abrir el día, no mostrar las N completas en una celda de 56px. 3 entra
// cómodo con el dígito del día al lado; un 4to punto empezaba a competir
// por ancho con el "+N" en la celda angosta. Compartido entre
// group-calendar-screen.jsx (celda del calendario de un grupo) y
// aggregated-month-view.jsx (vista agregada entre grupos/equipos) -- antes
// cada uno tenía su propio tratamiento (un solo punto/ícono vs. hasta 4
// puntos con overflow); unificado acá para que las dos vistas de mes
// lean igual (Ruling E del brief de la Tarea 6).
//
// `dotColorFor` es opcional -- por default cada punto usa el color plano
// de KIND_DOT_COLORS. group-calendar-screen.jsx lo pasa para el caso de
// la celda "rellena" (fondo sólido pastel del mismo kind, KIND_FILLED_CLASS
// ahí): un punto saturado del MISMO kind que el fondo pierde contraste, así
// que esa pantalla fuerza blanco/verde oscuro solo para ese caso puntual
// (comportamiento que ya existía con un solo punto, preservado acá).
const MAX_DOTS = 3;

export function CalendarAssignmentDots({ assignments, idPrefix, dotSize = 10, iconSize = 13, presencialIconColor, dotColorFor }) {
  if (!assignments || assignments.length === 0) return null;
  const visible = assignments.slice(0, MAX_DOTS);
  const overflowCount = assignments.length - MAX_DOTS;

  return (
    <View
      className="flex-row items-center"
      nativeID={`${idPrefix}-dots`}
      testID={`${idPrefix}-dots`}
    >
      {visible.map((assignment, i) => (
        assignment.isPresencial ? (
          <MaterialCommunityIcons
            color={presencialIconColor}
            key={assignment.id}
            name="map-marker"
            nativeID={`${idPrefix}-dot-${i}`}
            size={iconSize}
            testID={`${idPrefix}-dot-${i}`}
          />
        ) : (
          <View
            key={assignment.id}
            nativeID={`${idPrefix}-dot-${i}`}
            style={{ marginHorizontal: 2, width: dotSize, height: dotSize, borderRadius: dotSize / 2, backgroundColor: dotColorFor ? dotColorFor(assignment) : (KIND_DOT_COLORS[assignment.kind] ?? KIND_DOT_COLORS.other) }}
            testID={`${idPrefix}-dot-${i}`}
          />
        )
      ))}
      {overflowCount > 0 && (
        <Text
          className="text-[11px] font-semibold text-muted-light dark:text-slate-400"
          nativeID={`${idPrefix}-overflow`}
          testID={`${idPrefix}-overflow`}
        >
          +{overflowCount}
        </Text>
      )}
    </View>
  );
}
