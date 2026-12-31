import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useThemeColors } from '../../theme/colors.js';
import { Button } from './button.jsx';
import { Collapsible } from './collapsible.jsx';

// Filtros de una lista. Arrancan cerrados y el botón dice cuántos hay puestos:
// un filtro cerrado que no avisa que está activo esconde por qué faltan filas.
// `count` manda; si no viene, alcanza con saber que hay alguno. `lead` ocupa el
// resto del renglón (un título, un selector): sin eso el botón queda solo en su
// fila.
export function FilterPanel({
  children,
  hasActiveFilters = false,
  count = null,
  idPrefix,
  label = 'Filtros',
  loading = false,
  onClear,
  clearLabel = 'Limpiar',
  contentClassName = 'flex-row flex-wrap gap-3',
  initiallyOpen = false,
  trailing = null,
  lead = null,
}) {
  const colors = useThemeColors();
  const [open, setOpen] = useState(initiallyOpen);
  const active = count ?? (hasActiveFilters ? 1 : 0);

  return (
    <View className="mb-4" nativeID={`${idPrefix}-root`} testID={`${idPrefix}-root`}>
      <View className={`flex-row items-center gap-2 ${lead ? '' : 'flex-wrap'}`} nativeID={`${idPrefix}-header`} testID={`${idPrefix}-header`}>
        {lead ? <View className="min-w-0 flex-1" nativeID={`${idPrefix}-lead`} testID={`${idPrefix}-lead`}>{lead}</View> : null}
        <Button
          accessibilityState={{ expanded: open }}
          icon="filter-variant"
          iconRight={open ? 'chevron-up' : 'chevron-down'}
          idPrefix={`${idPrefix}-toggle`}
          label={active ? `${label}: ${active}` : label}
          level="outline"
          onPress={() => setOpen((v) => !v)}
        />
        {active && onClear ? <Button idPrefix={`${idPrefix}-clear`} label={clearLabel} onPress={onClear} /> : null}
        {loading ? <ActivityIndicator color={colors.accent} nativeID={`${idPrefix}-loading`} size="small" testID={`${idPrefix}-loading`} /> : null}
        {trailing}
      </View>
      <Collapsible expanded={open} idPrefix={`${idPrefix}-collapse`}>
        <View className={`mt-3 rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-800 dark:bg-surface ${contentClassName}`} nativeID={`${idPrefix}-content`} testID={`${idPrefix}-content`}>
          {children}
        </View>
      </Collapsible>
    </View>
  );
}
