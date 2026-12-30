import { View, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useStamps } from '../../hooks/use-stamps.js';
import { useThemeColors } from '../../theme/colors.js';
import { useAchievementsTabStore } from '../../store/achievements-tab-store.js';
import { resolveAchievementIconName } from '../../utils/achievement-icon.js';
import { Button } from '../shared/button.jsx';
import { useIsNarrowWeb } from '../../hooks/use-is-narrow-web.js';
import { isWeb } from '../../utils/platform.js';
import { ErrorState } from '../shared/error-state.jsx';
import { TrophyCaseTabSkeleton } from './gamification-skeletons.jsx';

function StampGrid({ items, idPrefix, columnClass, emptyMessage, actionLabel, onAction, large = false }) {
  const colors = useThemeColors();

  if (!items.length) {
    return (
      <View className="items-start gap-2" nativeID={`${idPrefix}-empty`} testID={`${idPrefix}-empty`}>
        <Text className="text-sm text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-empty-label`} testID={`${idPrefix}-empty-label`}>{emptyMessage}</Text>
        <Button idPrefix={`${idPrefix}-empty-action`} label={actionLabel} level="tonal" onPress={onAction} size="sm" />
      </View>
    );
  }

  return (
    <View className="flex-row flex-wrap gap-3" nativeID={idPrefix} testID={idPrefix}>
      {items.map((stamp) => {
        const itemPrefix = `${idPrefix}-item-${stamp.id}`;
        return (
          <View className={`${columnClass} relative items-center rounded-2xl border border-line-light bg-surface-light p-3 dark:border-slate-800 dark:bg-surface ${large ? 'py-5' : ''}`} key={stamp.id} nativeID={itemPrefix} testID={itemPrefix}>
            {/* Burbuja de contador en la esquina -- antes era un texto suelto
                debajo del nombre, se confundía con el resto de la estampa
                (pedido real, 2026-10-14: "no es tan claro que es un contador
                de repeticiones"). Mismo patrón de badge que
                components/shared/avatar-picker.jsx. El borde del "cutout"
                sigue el mismo tono que el fondo de esta card (bg-slate-50/
                dark:bg-surface-2) para que la burbuja se lea recortada sobre
                la superficie, no sobre un blanco/surface que ya no es el
                fondo real. */}
            {stamp.count > 1 && (
              <View className="absolute -right-1.5 -top-1.5 h-6 min-w-6 items-center justify-center rounded-full border-2 border-line-light bg-primary px-1 dark:border-surface-2" nativeID={`${itemPrefix}-count`} testID={`${itemPrefix}-count`}>
                <Text className="text-xs font-bold text-on-primary" nativeID={`${itemPrefix}-count-label`} testID={`${itemPrefix}-count-label`}>
                  x{stamp.count}
                </Text>
              </View>
            )}
            <MaterialCommunityIcons color={colors.accent} name={resolveAchievementIconName(stamp.iconKey)} size={large ? 32 : 22} />
            <Text className="mt-1 text-center text-xs font-medium text-on-light dark:text-slate-200" nativeID={`${itemPrefix}-name`} numberOfLines={2} testID={`${itemPrefix}-name`}>
              {stamp.sourceName}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function TrophyCaseTab() {
  const { counters, competitions, loading, error, refetch } = useStamps();
  const isNarrowWeb = useIsNarrowWeb();
  const setActiveTab = useAchievementsTabStore((s) => s.setActiveTab);
  const columnClass = !isWeb || isNarrowWeb ? 'w-[30%]' : 'w-[22%]';

  if (loading) {
    return <TrophyCaseTabSkeleton columnClass={columnClass} />;
  }

  if (error) {
    return <ErrorState idPrefix="trophy-case-tab-error" message="No pudimos cargar tu vitrina." onRetry={refetch} />;
  }

  return (
    <View nativeID="trophy-case-tab-root" testID="trophy-case-tab-root">
      <Text className="mb-3 text-base font-bold text-on-light dark:text-white" nativeID="trophy-case-tab-counters-title" testID="trophy-case-tab-counters-title">
        Estampas
      </Text>
      <StampGrid columnClass={columnClass} idPrefix="trophy-case-tab-counters" items={counters} actionLabel="Ver logros" emptyMessage="Todavía no tenés estampas. Se ganan al repetir un logro." onAction={() => setActiveTab('achievements')} />
      <Text className="mb-3 mt-6 text-base font-bold text-on-light dark:text-white" nativeID="trophy-case-tab-competitions-title" testID="trophy-case-tab-competitions-title">
        Trofeos de competencias
      </Text>
      <StampGrid columnClass={columnClass} idPrefix="trophy-case-tab-competitions" items={competitions} actionLabel="Ver competencias" emptyMessage="Todavía no tenés trofeos. Se ganan en las competencias." large onAction={() => setActiveTab('competitions')} />
    </View>
  );
}
