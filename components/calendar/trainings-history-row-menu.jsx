import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';

// "Ver/editar registro" ya no vive acá -- clickear la fila (fuera de modo
// selección) hace exactamente eso, ver trainings-history-row.jsx#onOpenReview.
// El menú queda para lo que la fila sola no resuelve: comparar la sesión con
// lo planificado (solo corredor, Gap 35), entrar a selección múltiple, o
// borrar esta sesión sin pasar por "Seleccionar" primero.
export function TrainingsHistoryRowMenu({ onSelect, onDelete, onCompare }) {
  const colors = useThemeColors();
  return (
    <View className="w-52 overflow-hidden rounded-xl border border-line-light bg-surface-light py-1 shadow-2xl dark:border-slate-700 dark:bg-surface-2" nativeID="trainings-history-row-menu-panel" testID="trainings-history-row-menu-panel">
      {onCompare ? (
        <Pressable
          className="min-h-[44px] flex-row items-center gap-2 px-3 py-2 hover:bg-surface-light-3 active:opacity-70 dark:hover:bg-slate-800"
          nativeID="trainings-history-row-menu-compare"
          onPress={onCompare}
          testID="trainings-history-row-menu-compare"
        >
          <MaterialCommunityIcons color={colors.onSurfaceVariant} name="scale-balance" size={16} />
          <Text className="text-sm text-on-light dark:text-slate-200" nativeID="trainings-history-row-menu-compare-label" testID="trainings-history-row-menu-compare-label">
            Comparar con lo planificado
          </Text>
        </Pressable>
      ) : null}
      <Pressable
        className="min-h-[44px] flex-row items-center gap-2 px-3 py-2 hover:bg-surface-light-3 active:opacity-70 dark:hover:bg-slate-800"
        nativeID="trainings-history-row-menu-select"
        onPress={onSelect}
        testID="trainings-history-row-menu-select"
      >
        <MaterialCommunityIcons color={colors.onSurfaceVariant} name="checkbox-marked-outline" size={16} />
        <Text className="text-sm text-on-light dark:text-slate-200" nativeID="trainings-history-row-menu-select-label" testID="trainings-history-row-menu-select-label">
          Seleccionar
        </Text>
      </Pressable>
      <Pressable
        className="min-h-[44px] flex-row items-center gap-2 px-3 py-2 hover:bg-surface-light-3 active:opacity-70 dark:hover:bg-slate-800"
        nativeID="trainings-history-row-menu-delete"
        onPress={onDelete}
        testID="trainings-history-row-menu-delete"
      >
        <MaterialCommunityIcons color={colors.error} name="trash-can-outline" size={16} />
        <Text className="text-sm text-rose-700 dark:text-rose-400" nativeID="trainings-history-row-menu-delete-label" testID="trainings-history-row-menu-delete-label">
          Eliminar
        </Text>
      </Pressable>
    </View>
  );
}
