import { ActivityIndicator, Text, View } from 'react-native';
import { useThemeColors } from '../../theme/colors.js';
import { IconButton } from './icon-button.jsx';

// Páginas de una lista: dice qué renglones se ven y de cuántos.
export function Pager({ idPrefix, page, pageSize, total, loading = false, onChange }) {
  const colors = useThemeColors();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <View className="mt-3 flex-row items-center justify-center gap-3" nativeID={idPrefix} testID={idPrefix}>
      <IconButton disabled={page <= 1} icon="chevron-left" idPrefix={`${idPrefix}-prev`} label="Página anterior" onPress={() => onChange(page - 1)} />
      <View className="h-6 min-w-[110px] items-center justify-center" nativeID={`${idPrefix}-status`} testID={`${idPrefix}-status`}>
        {loading ? <ActivityIndicator color={colors.accent} size="small" /> : <Text className="text-sm text-muted-light dark:text-slate-300" nativeID={`${idPrefix}-label`} testID={`${idPrefix}-label`}>{(page - 1) * pageSize + 1} a {Math.min(total, page * pageSize)} de {total}</Text>}
      </View>
      <IconButton disabled={page >= pages} icon="chevron-right" idPrefix={`${idPrefix}-next`} label="Página siguiente" onPress={() => onChange(page + 1)} />
    </View>
  );
}
