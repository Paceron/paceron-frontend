import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useThemeColors } from '../../theme/colors.js';
import { ErrorState } from '../shared/error-state.jsx';
import { useCompetitionDetail } from '../../hooks/use-competitions.js';
import { visibleQueryError } from '../../utils/query-state.js';
import { formatMetricValue } from '../../utils/leaderboard-metric-format.js';
import { colorForUserId } from '../../utils/participant-color.js';
import { ParticipantAvatar } from '../session-runtime/participant-avatar.jsx';
import { CompetitionModalHeader } from './competition-modal-header.jsx';
import { useCompetitionsUiStore } from '../../store/competitions-ui-store.js';

export function CompetitionRankingModal({ visible, onClose, competition, members }) {
  const router = useRouter();
  const colors = useThemeColors();
  const setReopenModal = useCompetitionsUiStore((s) => s.setReopenModal);
  const { detail, loading, fetching, error, refetch } = useCompetitionDetail(competition?.id, { enabled: visible && Boolean(competition) });
  const visibleError = visibleQueryError(detail, error);

  // `pace`: menor es mejor (más rápido) -- único metric donde "menos" gana.
  // El resto (distance/duration/peak_speed/sessions_count/attendance_count)
  // ordena de mayor a menor.
  const direction = competition?.metric === 'pace' ? 1 : -1;
  // type='route' (Gap 36): mayor % de cumplimiento gana, empate por menor
  // duración -- mismo comparador que pickBestAttempt (utils/route-geometry.js),
  // aplicado acá entre atletas distintos en vez de entre los intentos
  // propios de uno. Participantes sin ningún intento (complianceRatio null)
  // quedan siempre al final, sin importar el resto del orden.
  const ranked = [...(detail?.progress ?? [])].sort((a, b) => {
    if (competition?.type === 'route') {
      if (a.complianceRatio == null && b.complianceRatio == null) return 0;
      if (a.complianceRatio == null) return 1;
      if (b.complianceRatio == null) return -1;
      if (a.complianceRatio !== b.complianceRatio) return b.complianceRatio - a.complianceRatio;
      return (a.durationMs ?? Infinity) - (b.durationMs ?? Infinity);
    }
    return direction * ((a.value ?? 0) - (b.value ?? 0));
  });

  return (
    <Modal animationType="fade" nativeID="competition-ranking-modal" onRequestClose={onClose} testID="competition-ranking-modal" transparent visible={visible}>
      <View className="flex-1 bg-black/50" nativeID="competition-ranking-modal-container" testID="competition-ranking-modal-container">
        <Pressable className="absolute inset-0" nativeID="competition-ranking-modal-backdrop" onPress={onClose} testID="competition-ranking-modal-backdrop" />
        <View className="flex-1 items-center justify-center px-4" nativeID="competition-ranking-modal-centering" pointerEvents="box-none" testID="competition-ranking-modal-centering">
          <View className="max-h-[80vh] w-full max-w-md rounded-2xl border border-line-light bg-surface-light p-6 shadow-xl dark:border-slate-700 dark:bg-surface" nativeID="competition-ranking-modal-card" testID="competition-ranking-modal-card">
            <CompetitionModalHeader
              competition={competition}
              icon="podium"
              idPrefix="competition-ranking-modal"
              onClose={onClose}
              title="Ranking"
            />

            {loading && !detail ? (
              <View className="items-center py-6" nativeID="competition-ranking-modal-loading" testID="competition-ranking-modal-loading">
                <ActivityIndicator color={colors.accent} />
              </View>
            ) : visibleError ? (
              <ErrorState
                idPrefix="competition-ranking-modal-error"
                message="No pudimos cargar el ranking."
                onRetry={refetch}
                retrying={fetching}
              />
            ) : (
              <ScrollView className="max-h-[60vh]" nativeID="competition-ranking-modal-scroll" testID="competition-ranking-modal-scroll">
                <View className="gap-2" nativeID="competition-ranking-modal-list" testID="competition-ranking-modal-list">
                  {ranked.map((entry, index) => {
                    const canOpenDetail = competition?.type === 'route' && (entry.complianceRatio != null || entry.hasAttempt);
                    const member = members.find((m) => m.userId === entry.userId);
                    const name = member?.name ?? 'Corredor';
                    const valueLabel = competition?.type === 'metric'
                      ? formatMetricValue(competition.metric, entry.value)
                      : entry.complianceRatio != null
                        ? `${Math.round(entry.complianceRatio)}%`
                        : entry.hasAttempt ? '—' : 'Sin intentos';
                    return (
                      <Pressable
                        accessibilityLabel={canOpenDetail ? `${name}, ${valueLabel}. Ver detalle del intento` : `${name}, ${valueLabel}`}
                        accessibilityRole={canOpenDetail ? 'button' : undefined}
                        className={`flex-row items-center gap-3 rounded-xl bg-surface-light-2 px-3 py-2 dark:bg-slate-900 ${canOpenDetail ? 'active:opacity-70' : ''}`}
                        key={entry.userId}
                        nativeID={`competition-ranking-modal-row-${entry.userId}`}
                        onPress={canOpenDetail ? () => {
                          setReopenModal({ type: 'ranking', competitionId: competition.id });
                          router.push({ pathname: '/route-attempt-detail', params: { competitionId: competition.id, athleteUserId: entry.userId } });
                        } : undefined}
                        testID={`competition-ranking-modal-row-${entry.userId}`}
                      >
                        <Text className="w-6 text-sm font-bold text-muted-light dark:text-slate-400" nativeID={`competition-ranking-modal-row-${entry.userId}-rank`} testID={`competition-ranking-modal-row-${entry.userId}-rank`}>
                          {index + 1}
                        </Text>
                        <ParticipantAvatar
                          color={colorForUserId(entry.userId)}
                          idPrefix={`competition-ranking-modal-row-${entry.userId}-avatar`}
                          name={name}
                          photoUrl={member?.photoUrl}
                          size={28}
                        />
                        <Text className="flex-1 text-sm font-medium text-on-light dark:text-white" nativeID={`competition-ranking-modal-row-${entry.userId}-name`} testID={`competition-ranking-modal-row-${entry.userId}-name`}>
                          {name}
                        </Text>
                        <Text className="text-sm font-semibold text-accent-deep dark:text-primary" nativeID={`competition-ranking-modal-row-${entry.userId}-value`} testID={`competition-ranking-modal-row-${entry.userId}-value`}>
                          {valueLabel}
                        </Text>
                      </Pressable>
                    );
                  })}
                  {ranked.length === 0 && (
                    <Text className="text-sm text-muted-light dark:text-slate-400" nativeID="competition-ranking-modal-empty" testID="competition-ranking-modal-empty">
                      Todavía no hay participantes.
                    </Text>
                  )}
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}
