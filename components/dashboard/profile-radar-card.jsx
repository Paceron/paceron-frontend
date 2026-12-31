import { Text, View } from 'react-native';
import { PALETTE_CASES, describePalette } from '../../utils/dashboard-palette.js';
import { ChartCard } from './charts/chart-surface.jsx';
import { AxisBars } from './charts/axis-bars.jsx';
import { RadarChart } from './charts/radar-chart.jsx';

// La card del perfil de cinco ejes: figura, pentágono y las mismas cinco cifras
// en barritas. Es UNA sola card para los dos roles (entrenador y corredor) porque
// lo único que cambia entre ellos es el título: "del equipo" contra "tu perfil".
// Antes había dos copias casi iguales —una en la variante del entrenador y otra en
// la del corredor— con los mismos cuatro bloques y los mismos tres números
// medidos, y la del corredor se había quedado sin la figura.
//
// La regla de si hay radar o no es la de la PALETA, no la del rol: se muestra
// también en A reducido, donde el eje de Ritmo queda fuera del polígono por
// `target_speed_kph: null` en vez de inventarse. Por eso la decide acá adentro y
// el llamador no la repite.
//
// Las unidades salen siempre de `summary.units`: el backend manda el MISMO bloque
// `units` en las seis respuestas de métricas (domains/dashboard/units.go), así que
// la variante del entrenador no necesita pedir el leaderboard solo para formatear
// estas barritas.
export function ProfileRadarCard({ id, summary, kind, title = 'Perfil del equipo en cinco ejes' }) {
  // Anchos medidos al vuelo para alinear las barritas con el grupo de arriba
  // (figura + pentágono). Se clava además contra el ancho de la fila (= el de la
  // card): en web un flex item centrado NO se encoge como en Yoga, así que sin el
  // techo las barritas se irían con él.
  const palette = describePalette(summary, kind);

  if (palette.case === PALETTE_CASES.withoutTarget) {
    return (
      <Text className="text-[11px] text-muted-light dark:text-slate-400" nativeID={`${id}-no-radar`} testID={`${id}-no-radar`}>
        Sin objetivo cargado no hay radar: la mayoría de los ejes no se pueden normalizar contra nada.
      </Text>
    );
  }


  return (
    <ChartCard
      description="Cada eje va de 0 a 100 en su propia escala, así que el área dice si el perfil es parejo, no cuánto vale. Los valores reales están en las barras."
      id={`${id}-card`}
      title={title}
    >
      <View className="mt-2 flex-row flex-wrap items-center gap-4" nativeID={`${id}-row`} testID={`${id}-row`}>
        {/* El radar mide su propio layout: el ancho se lo tiene que dar el hueco. */}
        <View className="mx-auto" nativeID={`${id}-slot`} style={{ width: 190 }} testID={`${id}-slot`}>
          <RadarChart id={`${id}-chart`} summary={summary} units={summary?.units} />
        </View>
        <View className="grow" nativeID={`${id}-bars`} style={{ flexBasis: 200 }} testID={`${id}-bars`}>
          <AxisBars id={`${id}-bars-chart`} summary={summary} units={summary?.units} />
        </View>
      </View>
    </ChartCard>
  );
}
