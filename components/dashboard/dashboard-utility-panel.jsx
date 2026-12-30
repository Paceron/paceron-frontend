import { useState } from 'react';
import { View } from 'react-native';
import { useIsNarrowWeb } from '../../hooks/use-is-narrow-web.js';
import { Button } from '../shared/button.jsx';
import { Collapsible } from '../shared/collapsible.jsx';

// Filtros y avisos de calidad, cerrados y con su conteo. Se abre uno a la vez;
// en angosto los filtros van en su propia hoja.
export function DashboardUtilityPanel({ id = 'dashboard-utility', filtersContent, qualityContent, filterCount = 0, qualityBadge = null, qualityAlert = Boolean(qualityBadge), onOpenFilters = () => {} }) {
  const narrow = useIsNarrowWeb();
  const [open, setOpen] = useState(null);
  // El contenido se mantiene mientras se cierra, si no la animación se ve vacía.
  const [shown, setShown] = useState('filters');
  const toggle = (panel) => {
    if (narrow && panel === 'filters') {
      setOpen(null);
      onOpenFilters();
      return;
    }
    setShown(panel);
    setOpen((current) => (current === panel ? null : panel));
  };
  return (
    <View className="mb-4" nativeID={`${id}-root`} testID={`${id}-root`}>
      <View className="flex-row flex-wrap gap-2" nativeID={`${id}-buttons`} testID={`${id}-buttons`}>
        <Button accessibilityState={{ expanded: open === 'filters' }} icon="filter-variant" iconRight={open === 'filters' ? 'chevron-up' : 'chevron-down'} idPrefix={`${id}-filters`} label={filterCount ? `Filtros: ${filterCount}` : 'Filtros'} level="outline" onPress={() => toggle('filters')} />
        <Button accessibilityState={{ expanded: open === 'quality' }} icon={qualityAlert ? 'alert-outline' : qualityBadge ? 'information-outline' : 'check'} iconRight={open === 'quality' ? 'chevron-up' : 'chevron-down'} idPrefix={`${id}-quality`} label={qualityBadge ? `Calidad: ${qualityBadge}` : 'Calidad de datos'} level="outline" onPress={() => toggle('quality')} />
      </View>
      <Collapsible expanded={open !== null} idPrefix={`${id}-collapsible`}>
        <View className="mt-3 rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-800 dark:bg-surface" nativeID={`${id}-content`} testID={`${id}-content`}>
          {shown === 'quality' ? qualityContent : narrow ? null : filtersContent}
        </View>
      </Collapsible>
    </View>
  );
}
