import { Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { EMPTY_METRIC, formatDelta, formatMetric, hasMetric, verdictIcon } from '../../utils/dashboard-format.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { useThemeColors } from '../../theme/colors.js';
import { isWeb } from '../../utils/platform.js';

// Tile de un KPI: número grande, delta, veredicto y "—" ante `null`.
//
// `formattedValue` deja pasar un valor ya formateado (el Home del corredor
// formatea fechas y relojes además de números) y `labelNumberOfLines` permite
// que labels largos ocupen dos líneas en la grilla angosta del Home sin
// truncarse. Los defaults conservan el uso del dashboard.
//
// Pieza propia y no `FigureStrip`: ese no tiene slot de unidad, ni
// delta, ni veredicto —meterlos ahí sería agregar props que ninguna de sus
// pantallas actuales necesita, y el resultado sería el mismo componente con la
// mitad de las ramas muertas.
//
// El `null` se muestra como "—" en todos los lugares (número, delta y veredicto):
// un 0 de cumplimiento se lee como "no cumplió nada" cuando en realidad no se
// midió (design.md D5). El veredicto siempre lleva ícono + texto además del
// color, para que el tono no sea el único portador del significado.
const VERDICT_STYLES = {
  improving: { icon: 'accent' },
  stable: { icon: null },
  regressing: { icon: 'warn' },
};

export function KpiTile({ id, label, value, unit, formattedValue, delta, deltaUnit, verdict, hint, icon, emphasis = false, largeValue = false, centerValue = false, hovered = false, labelNumberOfLines = 1, showInfo = false, source = null }) {
  const colors = useThemeColors();
  // En una fila de seis, unos rótulos ocupan dos líneas y otros una: se reserva
  // el alto para que las cifras queden a la misma altura.
  const wide = useContentIsWide();
  const verdictStyle = VERDICT_STYLES[verdict] ?? null;

  // Las seis cifras vuelven a ser cards del MISMO tamaño que las de gráficos.
  //
  // Se intentó lo contrario —una cifra gigante arriba y cuatro cifras sueltas
  // abajo— y no funciona acá: con seis números que el usuario compara entre sí,
  // un tamaño especial para dos de ellos rompe la comparación. El tamaño
  // uniforme es lo que hace escaneable la grilla.
  //
  // El hover en ambar marca el área sensible sin obligar a acertar el punto
  // para abrir el tooltip. Mismo amber que el banner de calidad.
  // Sin caja propia: la cifra se separa por espacio, y la tarjeta es la del
  // grupo. `emphasis` es la única que va sobre el verde de la dirección.
  const surfaceClass = emphasis ? 'bg-hero' : hovered ? 'bg-surface-light-2 dark:bg-surface-2' : 'bg-transparent';
  const labelClass = emphasis ? 'text-muted-hero' : 'text-muted-light dark:text-slate-400';
  const valueClass = emphasis ? 'text-on-hero' : 'text-on-light dark:text-slate-50';

  return (
    <View
      // `h-full` solo en web, para que las cards de una fila queden parejas.
      // En nativo, dentro del ScrollView del Home, el 100% se resolvía contra
      // la altura de la pantalla: cada card medía una pantalla y el Home dejaba
      // de scrollear.
      className={`${isWeb ? 'h-full ' : ''}justify-between rounded-xl p-3 ${surfaceClass}`}
      nativeID={`${id}-root`}
      testID={`${id}-root`}
    >
      <View className={`flex-row items-start gap-1 ${wide && labelNumberOfLines > 1 ? 'min-h-[32px]' : ''}`} nativeID={`${id}-header`} testID={`${id}-header`}>
        {icon ? <MaterialCommunityIcons color={emphasis ? '#cfe3d6' : colors.onSurfaceVariant} name={icon} size={14} /> : null}
        {/* `showInfo` reserva el extremo derecho para el botón "i" que dibuja
            `KpiTooltip` encima de la esquina. Sin este padding, un label de dos
            líneas queda debajo del ícono. */}
        <Text
          className={`flex-1 text-xs font-semibold leading-4 ${labelClass} ${showInfo ? 'pr-4' : ''}`}
          nativeID={`${id}-label`}
          numberOfLines={labelNumberOfLines}
          testID={`${id}-label`}
        >
          {label}
        </Text>
      </View>
      {/* Numero y delta en la MISMA linea. Antes el delta era una tercera fila
          y esa tarjeta quedaba mas alta que las otras cinco, lo que rompia la
          grilla: el ojo comparaba alturas en vez de compararse las cifras. La
          diferencia de formato (color, peso, cuerpo chico) ya distinguishes el
          delta del valor principal, asi que no necesita su propia linea. */}
      <View
        className={`mt-1 flex-row items-baseline gap-1.5 ${centerValue ? 'justify-center' : ''}`}
        nativeID={`${id}-value-row`}
        testID={`${id}-value-row`}
      >
        <Text
          className={`shrink font-bold ${valueClass} ${emphasis || largeValue ? 'text-[26px]' : 'text-[22px]'}`}
          nativeID={`${id}-value`}
          numberOfLines={1}
          testID={`${id}-value`}
        >
          {formattedValue != null ? formattedValue : hasMetric(value) ? formatMetric(value, unit) : EMPTY_METRIC}
        </Text>
        {delta !== undefined ? (
          <Text
            className={`shrink text-xs font-semibold ${valueClass}`}
            nativeID={`${id}-delta`}
            numberOfLines={1}
            testID={`${id}-delta`}
          >
            {hasMetric(delta) ? formatDelta(delta, deltaUnit) : EMPTY_METRIC}
          </Text>
        ) : null}
        {/* Solo la flecha. El texto ("va mejor"/"va peor") vivia en la fila que
            se fue al compactar el delta, y decia lo mismo que el color del
            icono. */}
        {verdict ? (
          <MaterialCommunityIcons color={emphasis ? '#cfe3d6' : verdictStyle?.icon ? colors[verdictStyle.icon] : colors.onSurfaceVariant} name={verdictIcon(verdict)} size={12} />
        ) : null}
      </View>
      {/* Texto auxiliar debajo del valor: puede indicar la procedencia del dato
          o aclarar qué representa. Se mantiene en cuerpo chico para no competir
          con la cifra principal. */}
      {source ? (
        <Text
          className={`mt-0.5 text-[11px] leading-4 ${labelClass}`}
          nativeID={`${id}-source`}
          numberOfLines={2}
          testID={`${id}-source`}
        >
          {source}
        </Text>
      ) : null}
    </View>
  );
}
