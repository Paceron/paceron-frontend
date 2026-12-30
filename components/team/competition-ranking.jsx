import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { useCompetitionAttempts } from '../../hooks/use-competitions.js';
import { useCompetitionsUiStore } from '../../store/competitions-ui-store.js';
import { rankCompetition } from '../../utils/competition-ranking.js';
import { formatMeters } from '../../utils/distance.js';
import { groupColorIndex } from '../../utils/group-color.js';
import { formatMetricValue } from '../../utils/leaderboard-metric-format.js';
import { formatStopwatch } from '../../utils/time.js';
import { pickBestAttempt } from '../../utils/route-geometry.js';
import { ErrorState } from '../shared/error-state.jsx';
import { PersonAvatar } from '../shared/person-avatar.jsx';
import { ProgressBar } from '../shared/progress-bar.jsx';

const pad2 = (n) => String(n).padStart(2, '0');
function attemptDate(iso) {
  const date = new Date(iso);
  if (!iso || Number.isNaN(date.getTime())) return '—';
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}, ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

// Los intentos se piden recién al abrir la fila de esa persona.
function Attempts({ competition, userId, idPrefix }) {
  const router = useRouter();
  const colors = useThemeColors();
  const setReopen = useCompetitionsUiStore((s) => s.setReopenModal);
  const { attempts, loading, fetching, error, refetch } = useCompetitionAttempts(competition.id, userId);
  const best = attempts.length > 1 ? pickBestAttempt(attempts) : null;

  if (loading) return <ActivityIndicator className="py-3" color={colors.accent} nativeID={`${idPrefix}-loading`} testID={`${idPrefix}-loading`} />;
  if (error && attempts.length === 0) return <ErrorState idPrefix={`${idPrefix}-error`} message="No pudimos cargar los intentos." onRetry={refetch} retrying={fetching} />;
  return (
    <View className="pb-2 pl-3" nativeID={idPrefix} testID={idPrefix}>
      {attempts.map((attempt) => {
        const id = `${idPrefix}-${attempt.sessionInstanceId}`;
        const isBest = best?.sessionInstanceId === attempt.sessionInstanceId;
        return (
          <Pressable
            accessibilityLabel={`Ver el intento del ${attemptDate(attempt.startedAt)}`}
            accessibilityRole="button"
            className="min-h-[44px] flex-row flex-wrap items-center gap-x-4 rounded-lg border-t border-line-light px-2 hover:bg-surface-light-3 active:bg-surface-light-3 dark:border-slate-800 dark:hover:bg-surface-3 dark:active:bg-surface-3"
            key={attempt.sessionInstanceId}
            nativeID={id}
            onPress={() => {
              // `router.back()` en web vuelve a montar la pestaña: se guarda qué
              // competencia estaba abierta para volver al mismo lugar.
              setReopen({ type: 'attempts', competitionId: competition.id, athleteId: userId });
              router.push({ pathname: '/route-attempt-detail', params: { competitionId: competition.id, athleteUserId: userId, sessionInstanceId: attempt.sessionInstanceId } });
            }}
            testID={id}
          >
            <Text className="min-w-[88px] flex-1 text-[13px] text-on-light dark:text-slate-200" nativeID={`${id}-date`} testID={`${id}-date`}>{attemptDate(attempt.startedAt)}</Text>
            <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-distance`} testID={`${id}-distance`}>{formatMeters(attempt.distanceMeters ?? 0)}</Text>
            <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-time`} testID={`${id}-time`}>{formatStopwatch(attempt.durationMs ?? 0)}</Text>
            <Text className="min-w-[42px] text-right text-[13px] font-bold text-on-light dark:text-white" nativeID={`${id}-pct`} testID={`${id}-pct`}>{attempt.complianceRatio != null ? `${Math.round(attempt.complianceRatio)} %` : '—'}</Text>
            <Text className="w-10 text-[13px] font-bold text-accent-deep dark:text-primary" nativeID={`${id}-best`} testID={`${id}-best`}>{isBest ? 'Mejor' : ''}</Text>
            <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-right" size={18} />
          </Pressable>
        );
      })}
    </View>
  );
}

function RankingRow({ row, competition, member, groups, isSelf, first, expandable, initiallyOpen }) {
  const colors = useThemeColors();
  const wide = useContentIsWide();
  const [open, setOpen] = useState(initiallyOpen);
  const id = `competition-ranking-row-${row.userId}`;
  const isRoute = competition.type === 'route';
  const name = member?.name ?? 'Corredor';
  const value = row.position == null
    ? (isRoute ? (row.hasAttempt ? 'Sin evaluar' : 'Sin intentos') : 'Sin registros')
    : isRoute ? `${Math.round(row.complianceRatio)} %` : formatMetricValue(competition.metric, row.value);
  const Container = expandable ? Pressable : View;
  const props = expandable ? { accessibilityLabel: `${name}, ${value}. ${open ? 'Ocultar' : 'Ver'} sus intentos`, accessibilityRole: 'button', accessibilityState: { expanded: open }, onPress: () => setOpen((v) => !v) } : {};

  return (
    <View className={`${isSelf ? '-mx-2.5 rounded-xl bg-primary-tint-subtle px-2.5 dark:bg-primary/10' : ''} ${first || isSelf ? '' : 'border-t border-line-light dark:border-slate-800'}`} nativeID={`${id}-wrap`} testID={`${id}-wrap`}>
      <Container className={`min-h-[56px] flex-row items-center gap-3 ${expandable ? 'active:opacity-70' : ''}`} nativeID={id} testID={id} {...props}>
        <Text className={`w-7 font-extrabold ${row.position === 1 ? 'text-[25px] text-on-light dark:text-white' : 'text-[17px] text-muted-light dark:text-slate-400'}`} nativeID={`${id}-position`} testID={`${id}-position`}>{row.position ?? '–'}</Text>
        <PersonAvatar colorIndex={groupColorIndex(member?.groupId, groups)} idPrefix={`${id}-avatar`} name={name} size={34} uri={member?.photoUrl} />
        <View className={wide ? 'w-44' : 'min-w-0 flex-1 gap-1.5'} nativeID={`${id}-who`} testID={`${id}-who`}>
          <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${id}-name`} numberOfLines={1} testID={`${id}-name`}>{name}{isSelf ? ' (vos)' : ''}</Text>
          {wide || row.position == null ? null : <ProgressBar nativeID={`${id}-bar`} percent={row.share} testID={`${id}-bar`} tone="accent" />}
        </View>
        {wide ? <View className="min-w-0 flex-1" nativeID={`${id}-bar-wrap`} testID={`${id}-bar-wrap`}>{row.position == null ? null : <ProgressBar nativeID={`${id}-bar`} percent={row.share} testID={`${id}-bar`} tone="accent" />}</View> : null}
        <View className="min-w-[84px] items-end" nativeID={`${id}-result`} testID={`${id}-result`}>
          <Text className={row.position == null ? 'text-xs text-muted-light dark:text-slate-400' : 'text-[15px] font-bold text-on-light dark:text-white'} nativeID={`${id}-value`} style={{ fontVariant: ['tabular-nums'] }} testID={`${id}-value`}>{value}</Text>
          {isRoute && row.position != null && row.durationMs != null ? <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-duration`} testID={`${id}-duration`}>{formatStopwatch(row.durationMs)}</Text> : null}
        </View>
        {isRoute ? <View className="w-5" nativeID={`${id}-chevron`} testID={`${id}-chevron`}>{expandable ? <MaterialCommunityIcons color={colors.onSurfaceVariant} name={open ? 'chevron-up' : 'chevron-down'} size={20} /> : null}</View> : null}
      </Container>
      {expandable && open ? <Attempts competition={competition} idPrefix={`${id}-attempts`} userId={row.userId} /> : null}
    </View>
  );
}

// El ranking trae a todos los participantes. En las de trayectoria, cada fila
// abre los intentos de esa persona en el lugar.
export function CompetitionRanking({ competition, progress, members, groups = [], currentUserId, openUserId = null }) {
  const rows = rankCompetition(competition, progress);
  if (rows.length === 0) return <Text className="py-3 text-sm text-muted-light dark:text-slate-400" nativeID="competition-ranking-empty" testID="competition-ranking-empty">Todavía no hay participantes.</Text>;
  return (
    <View nativeID="competition-ranking" testID="competition-ranking">
      {rows.map((row, index) => {
        const isSelf = String(row.userId) === String(currentUserId);
        const expandable = competition.type === 'route' && (row.position != null || row.hasAttempt);
        return (
          <RankingRow
            competition={competition}
            expandable={expandable}
            first={index === 0}
            groups={groups}
            initiallyOpen={expandable && (openUserId != null ? String(openUserId) === String(row.userId) : isSelf)}
            isSelf={isSelf}
            key={row.userId}
            member={members.find((m) => String(m.userId) === String(row.userId))}
            row={row}
          />
        );
      })}
    </View>
  );
}
