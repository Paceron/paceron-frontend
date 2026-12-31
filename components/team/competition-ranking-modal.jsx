import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useThemeColors } from '../../theme/colors.js';
import { useCompetitionDetail } from '../../hooks/use-competitions.js';
import { useAuthStore } from '../../store/auth-store.js';
import { buildCompetitionName } from '../../utils/competition-title.js';
import { visibleQueryError } from '../../utils/query-state.js';
import { ErrorState } from '../shared/error-state.jsx';
import { IconButton } from '../shared/icon-button.jsx';
import { CompetitionRanking } from './competition-ranking.jsx';

const ID = 'competition-ranking-modal';

// El ranking desde la previa de un intento. En el equipo se ve en el detalle.
export function CompetitionRankingModal({ visible, onClose, competition, members }) {
  const colors = useThemeColors();
  const currentUserId = useAuthStore((s) => s.userId);
  const { detail, loading, fetching, error, refetch } = useCompetitionDetail(competition?.id, { enabled: visible && Boolean(competition) });
  const visibleError = visibleQueryError(detail, error);
  const shown = detail ?? competition;

  return (
    <Modal animationType="fade" nativeID={ID} onRequestClose={onClose} testID={ID} transparent visible={visible}>
      <View className="flex-1 bg-black/50" nativeID={`${ID}-container`} testID={`${ID}-container`}>
        <Pressable className="absolute inset-0" nativeID={`${ID}-backdrop`} onPress={onClose} testID={`${ID}-backdrop`} />
        <View className="flex-1 items-center justify-center px-4" nativeID={`${ID}-centering`} pointerEvents="box-none" testID={`${ID}-centering`}>
          <View className="max-h-[80vh] w-full max-w-md rounded-2xl border border-line-light bg-surface-light p-5 dark:border-slate-700 dark:bg-surface" nativeID={`${ID}-card`} testID={`${ID}-card`}>
            <View className="mb-2 flex-row items-start gap-2" nativeID={`${ID}-header`} testID={`${ID}-header`}>
              <View className="min-w-0 flex-1" nativeID={`${ID}-header-text`} testID={`${ID}-header-text`}>
                <Text accessibilityRole="header" className="text-lg font-bold text-on-light dark:text-white" nativeID={`${ID}-title`} testID={`${ID}-title`}>Ranking</Text>
                {shown ? <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={`${ID}-name`} numberOfLines={1} testID={`${ID}-name`}>{buildCompetitionName(shown)}</Text> : null}
              </View>
              <IconButton icon="close" idPrefix={`${ID}-close-button`} label="Cerrar" onPress={onClose} />
            </View>
            {loading && !detail ? (
              <ActivityIndicator className="py-8" color={colors.accent} nativeID={`${ID}-loading`} testID={`${ID}-loading`} />
            ) : visibleError ? (
              <ErrorState idPrefix={`${ID}-error`} message="No pudimos cargar el ranking." onRetry={refetch} retrying={fetching} />
            ) : detail ? (
              <ScrollView nativeID={`${ID}-scroll`} style={{ flexGrow: 0, flexShrink: 1 }} testID={`${ID}-scroll`}>
                <View className="px-2.5" nativeID={`${ID}-list`} testID={`${ID}-list`}>
                  <CompetitionRanking competition={shown} currentUserId={currentUserId} members={members} progress={detail.progress ?? []} />
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}
