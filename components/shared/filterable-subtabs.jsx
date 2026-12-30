import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { TabBar } from './tab-bar.jsx';
import { Collapsible } from './collapsible.jsx';
import { useThemeColors } from '../../theme/colors.js';

// Compartido por CompetitionsTab (equipo) y MyCompetitionsTab (gamificación)
// -- pedido explícito de que las dos pantallas usen el MISMO mecanismo, no
// una reimplementación cada una. El borde `border-b-2` que antes vivía
// adentro de TabBar variant="compact" se MUEVE a este contenedor: TabBar
// sigue sin cambios, se le pasa un wrapClassName "pelado" (sin su propio
// borde/redondeo) para que el marco no se dibuje dos veces.
export function FilterableSubtabs({ tabs, active, onChange, badges, scope, filterCount = 0, filterContent }) {
  const colors = useThemeColors();
  const [expanded, setExpanded] = useState(false);

  return (
    <View className="mb-4" nativeID={`${scope}-frame`} testID={`${scope}-frame`}>
      <View className="flex-row items-center gap-2" nativeID={`${scope}-row`} testID={`${scope}-row`}>
        <TabBar active={active} badges={badges} onChange={onChange} scope={scope} tabs={tabs} variant="compact" wrapClassName="flex-1 flex-row gap-4" />
        <Pressable
          accessibilityLabel={expanded ? 'Ocultar filtros' : 'Mostrar filtros'}
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          className="flex-row items-center gap-1 rounded-xl px-2.5 py-1 hover:bg-surface-light-3 active:opacity-70 dark:hover:bg-slate-800"
          nativeID={`${scope}-filter-toggle`}
          onPress={() => setExpanded((v) => !v)}
          testID={`${scope}-filter-toggle`}
        >
          <MaterialCommunityIcons color={colors.onSurfaceVariant} name="filter-variant" size={18} />
          {filterCount > 0 && (
            <Text className="text-xs font-semibold text-accent-deep dark:text-primary" nativeID={`${scope}-filter-count`} testID={`${scope}-filter-count`}>{filterCount}</Text>
          )}
        </Pressable>
      </View>
      <Collapsible expanded={expanded} idPrefix={`${scope}-filters`}>
        <View className="mt-3 rounded-xl bg-surface-light-2 p-3 dark:bg-surface-2" nativeID={`${scope}-filter-panel`} testID={`${scope}-filter-panel`}>
          {filterContent}
        </View>
      </Collapsible>
    </View>
  );
}
