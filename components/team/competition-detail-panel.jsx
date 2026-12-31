import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { useCompetitionAttempts, useCompetitionDetail } from '../../hooks/use-competitions.js';
import { useReverseGeocode } from '../../hooks/use-reverse-geocode.js';
import { canCloseCompetition } from '../../utils/competition-close.js';
import { resolveCompetitionCreatorName } from '../../utils/competition-creator.js';
import { competitionWindow, rankCompetition } from '../../utils/competition-ranking.js';
import { buildCompetitionName, describeCompetitionRule, formatCompetitionDate } from '../../utils/competition-title.js';
import { resolveCompetitionWinner } from '../../utils/competition-winner.js';
import { groupColorIndex } from '../../utils/group-color.js';
import { formatMetricValue } from '../../utils/leaderboard-metric-format.js';
import { openLocationInMaps } from '../../utils/maps-link.js';
import { isWeb } from '../../utils/platform.js';
import { visibleQueryError } from '../../utils/query-state.js';
import { Button } from '../shared/button.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { PersonAvatar } from '../shared/person-avatar.jsx';
import { CompetitionRanking } from './competition-ranking.jsx';
import { RouteMapPreview } from './route-map-preview';

const ID = 'competition-detail';

function Fact({ id, label, value }) {
  return (
    <View nativeID={`${ID}-fact-${id}`} testID={`${ID}-fact-${id}`}>
      <Text className="text-xs text-muted-hero" nativeID={`${ID}-fact-${id}-label`} testID={`${ID}-fact-${id}-label`}>{label}</Text>
      <Text className="mt-0.5 text-sm font-bold text-on-hero" nativeID={`${ID}-fact-${id}-value`} testID={`${ID}-fact-${id}-value`}>{value}</Text>
    </View>
  );
}

function RouteMap({ competition }) {
  const colors = useThemeColors();
  const coordinates = competition.route?.coordinates ?? [];
  const start = coordinates[0] ? { lat: coordinates[0][1], lng: coordinates[0][0] } : null;
  const { address, loading } = useReverseGeocode(start?.lat, start?.lng);
  if (!start) return null;
  return (
    <View className="mb-5" nativeID={`${ID}-map`} testID={`${ID}-map`}>
      <View className="overflow-hidden rounded-xl" nativeID={`${ID}-map-wrap`} style={{ height: 220 }} testID={`${ID}-map-wrap`}>
        <RouteMapPreview coordinates={coordinates} nativeID={`${ID}-map-preview`} testID={`${ID}-map-preview`} />
      </View>
      <Pressable accessibilityLabel="Abrir el punto de salida en el mapa" accessibilityRole="link" className="mt-1 min-h-[40px] flex-row items-center gap-1.5 self-start active:opacity-70" nativeID={`${ID}-map-start`} onPress={() => openLocationInMaps(start)} testID={`${ID}-map-start`}>
        <MaterialCommunityIcons color={colors.accent} name="map-marker-outline" size={17} />
        <Text className="shrink text-[13px] font-bold text-accent-deep dark:text-primary" nativeID={`${ID}-map-start-label`} testID={`${ID}-map-start-label`}>{`Sale de ${address?.label ?? (loading ? 'un punto que estamos buscando…' : 'este punto')}`}</Text>
      </Pressable>
    </View>
  );
}

// Al corredor, antes que nada: cómo viene y cuánto le falta para el de arriba.
function Standing({ competition, rows, members, currentUserId }) {
  const winner = competition.status === 'finished' ? resolveCompetitionWinner({ winnerUserIds: competition.winnerUserIds, members }) : null;
  const me = rows.find((r) => String(r.userId) === String(currentUserId));
  let small = null;
  let big = null;
  let detail = null;
  if (winner) {
    small = winner.kind === 'winner' ? 'Ganó' : null;
    big = winner.kind === 'winner' ? winner.text : null;
    detail = winner.kind === 'winner' ? null : winner.text;
  } else if (competition.status === 'active' && me?.position) {
    const ahead = rows[me.position - 2];
    const aheadName = members.find((m) => String(m.userId) === String(ahead?.userId))?.name;
    small = 'Vas';
    big = `${me.position}.º`;
    if (!ahead) detail = 'Vas primero';
    else if (competition.type === 'route') detail = `a ${Math.round(ahead.complianceRatio - me.complianceRatio)} puntos de ${aheadName ?? 'quien va adelante'}`;
    else detail = `a ${formatMetricValue(competition.metric, Math.abs(ahead.value - me.value))} de ${aheadName ?? 'quien va adelante'}`;
  }
  if (!big && !detail) return null;
  return (
    <View className="shrink items-end" nativeID={`${ID}-standing`} testID={`${ID}-standing`}>
      {big ? (
        <Text className="text-sm text-on-hero" nativeID={`${ID}-standing-main`} testID={`${ID}-standing-main`}>
          {small} <Text className={`font-extrabold ${winner ? 'text-xl' : 'text-[34px]'}`} nativeID={`${ID}-standing-value`} testID={`${ID}-standing-value`}>{big}</Text>
        </Text>
      ) : null}
      {detail ? <Text className="mt-0.5 text-right text-[13px] text-muted-hero" nativeID={`${ID}-standing-detail`} testID={`${ID}-standing-detail`}>{detail}</Text> : null}
    </View>
  );
}

export function CompetitionDetailPanel({ competition, members, groups, ownerId, ownerName, isTrainerView, currentUserId, openUserId, busyAction, onApprove, onReject, onCancel, onClose, onRun }) {
  const colors = useThemeColors();
  const wide = useContentIsWide();
  const { detail, loading, fetching, error, refetch } = useCompetitionDetail(competition.id);
  const isRoute = competition.type === 'route';
  const waiting = competition.status === 'pending_approval' || competition.status === 'rejected';
  const participates = competition.participantUserIds.includes(String(currentUserId));
  const canRunBase = !isTrainerView && isRoute && competition.status === 'active' && participates;
  const { attempts: myAttempts } = useCompetitionAttempts(competition.id, String(currentUserId), { enabled: canRunBase });
  const period = competitionWindow(competition);
  const rows = rankCompetition(competition, detail?.progress ?? []);
  const creator = resolveCompetitionCreatorName({ competition, members, ownerId, ownerName });
  const isOwnProposal = competition.status === 'pending_approval' && competition.createdByRole === 'runner' && String(competition.createdByUserId) === String(currentUserId);
  // maxAttempts null = sin límite (confirmado por backend 2026-10-23).
  const remaining = competition.maxAttempts == null ? Infinity : competition.maxAttempts - myAttempts.length;
  const canPlay = period.state !== 'upcoming' && remaining > 0;
  const blocked = period.state === 'upcoming' ? period.label : remaining > 0 ? null : 'Ya usaste todos tus intentos';
  const visibleError = visibleQueryError(detail, error);

  const actions = [
    isTrainerView && competition.status === 'pending_approval' && <Button icon="check" idPrefix={`${ID}-approve`} key="approve" label="Aprobar" level="primary" loading={busyAction === 'approve'} onPress={onApprove} />,
    isTrainerView && competition.status === 'pending_approval' && <Button disabled={Boolean(busyAction)} idPrefix={`${ID}-reject`} key="reject" label="Rechazar" level="onHero" onPress={onReject} />,
    isOwnProposal && !isTrainerView && <Button idPrefix={`${ID}-cancel`} key="cancel" label="Cancelar propuesta" level="onHero" loading={busyAction === 'cancel'} onPress={onCancel} />,
    isTrainerView && canCloseCompetition(competition) && <Button icon="flag-checkered" idPrefix={`${ID}-close`} key="close" label="Cerrar competencia" level="onHero" loading={busyAction === 'close'} onPress={onClose} />,
    canRunBase && !isWeb && <Button className="flex-1" disabled={!canPlay} icon="play" idPrefix={`${ID}-run`} key="run" label={blocked ?? `Correr, intento ${myAttempts.length + 1}${competition.maxAttempts == null ? '' : ` de ${competition.maxAttempts}`}`} level="primary" onPress={onRun} />,
  ].filter(Boolean);

  return (
    <View nativeID={ID} testID={ID}>
      <View className="gap-4 rounded-t-2xl bg-hero px-5 pb-5 pt-4" nativeID={`${ID}-hero`} testID={`${ID}-hero`}>
        <View className="flex-row items-start justify-between gap-5" nativeID={`${ID}-top`} testID={`${ID}-top`}>
          <View className="min-w-0 flex-1" nativeID={`${ID}-title-wrap`} testID={`${ID}-title-wrap`}>
            <Text accessibilityRole="header" className="text-[22px] font-bold leading-7 text-on-hero" nativeID={`${ID}-title`} testID={`${ID}-title`}>{buildCompetitionName(competition)}</Text>
            <Text className="mt-1 text-[13px] leading-[18px] text-muted-hero" nativeID={`${ID}-rule`} testID={`${ID}-rule`}>{describeCompetitionRule(competition)}</Text>
          </View>
          <Standing competition={competition} currentUserId={currentUserId} members={members} rows={rows} />
        </View>

        {competition.status === 'active' && period.percent != null ? (
          <View nativeID={`${ID}-window`} testID={`${ID}-window`}>
            <View className="h-[7px] overflow-hidden rounded-full bg-hero-3" nativeID={`${ID}-window-track`} testID={`${ID}-window-track`}>
              <View className="h-full rounded-full bg-primary" nativeID={`${ID}-window-fill`} style={{ width: `${period.percent}%` }} testID={`${ID}-window-fill`} />
            </View>
            <View className="mt-1.5 flex-row justify-between" nativeID={`${ID}-window-text`} testID={`${ID}-window-text`}>
              <Text className="text-[13px] text-on-hero" nativeID={`${ID}-window-day`} testID={`${ID}-window-day`}>{period.day ? `Día ${period.day} de ${period.total}` : ''}</Text>
              <Text className="text-[13px] font-bold text-on-hero" nativeID={`${ID}-window-left`} testID={`${ID}-window-left`}>{period.label}</Text>
            </View>
          </View>
        ) : null}

        {actions.length ? <View className="flex-row flex-wrap gap-2" nativeID={`${ID}-actions`} testID={`${ID}-actions`}>{actions}</View> : null}
        {canRunBase && isWeb ? (
          <View className="flex-row items-center gap-2" nativeID={`${ID}-run-web`} testID={`${ID}-run-web`}>
            <MaterialCommunityIcons color="#f3faf5" name="cellphone" size={18} />
            <Text className="shrink text-[13px] text-on-hero" nativeID={`${ID}-run-web-label`} testID={`${ID}-run-web-label`}>
              {blocked ?? `Se corre desde la app del teléfono.${remaining === Infinity ? '' : remaining === 1 ? ' Te queda 1 intento.' : ` Te quedan ${remaining} intentos.`}`}
            </Text>
          </View>
        ) : null}

        <View className="flex-row flex-wrap gap-x-7 gap-y-3 border-t border-line-hero pt-3.5" nativeID={`${ID}-facts`} testID={`${ID}-facts`}>
          <Fact id="dates" label={competition.endAt ? 'Fechas' : 'Inicio'} value={competition.endAt ? `${formatCompetitionDate(competition.startAt)} al ${formatCompetitionDate(competition.endAt)}` : formatCompetitionDate(competition.startAt)} />
          <Fact id="participants" label="Participantes" value={competition.participantUserIds.length} />
          {isRoute ? <Fact id="attempts" label="Intentos por corredor" value={competition.maxAttempts ?? 'Sin límite'} /> : null}
          {isRoute && competition.acceptanceRadiusMeters ? <Fact id="radius" label="Margen del trazado" value={`${competition.acceptanceRadiusMeters} m`} /> : null}
          {creator ? <Fact id="creator" label={competition.createdByRole === 'runner' ? 'Propuesta por' : 'Creada por'} value={creator} /> : null}
        </View>
      </View>

      <View className="rounded-b-2xl border border-t-0 border-line-light bg-surface-light px-5 pb-4 pt-4 dark:border-slate-800 dark:bg-surface" nativeID={`${ID}-body`} testID={`${ID}-body`}>
        {competition.status === 'rejected' ? (
          <View className="mb-4" nativeID={`${ID}-rejection`} testID={`${ID}-rejection`}>
            <Text className="text-[13px] font-bold text-rose-700 dark:text-rose-400" nativeID={`${ID}-rejection-title`} testID={`${ID}-rejection-title`}>Rechazada</Text>
            <Text className="mt-0.5 text-sm text-on-light dark:text-slate-200" nativeID={`${ID}-rejection-reason`} testID={`${ID}-rejection-reason`}>{competition.rejectionReason || 'No se indicó un motivo.'}</Text>
          </View>
        ) : null}
        {isRoute ? <RouteMap competition={competition} /> : null}
        <Text accessibilityRole="header" className="mb-1.5 text-sm font-bold text-on-light dark:text-white" nativeID={`${ID}-body-title`} testID={`${ID}-body-title`}>
          {waiting ? 'Participantes' : competition.status === 'finished' ? 'Resultado' : 'Ranking'}
        </Text>
        {waiting ? (
          <View className="flex-row flex-wrap" nativeID={`${ID}-people`} testID={`${ID}-people`}>
            {competition.participantUserIds.map((userId) => {
              const member = members.find((m) => String(m.userId) === String(userId));
              const id = `${ID}-person-${userId}`;
              return (
                <View className={`min-h-[46px] flex-row items-center gap-2.5 pr-3 ${wide ? 'w-1/3' : 'w-1/2'}`} key={userId} nativeID={id} testID={id}>
                  <PersonAvatar colorIndex={groupColorIndex(member?.groupId, groups)} idPrefix={`${id}-avatar`} name={member?.name} size={32} uri={member?.photoUrl} />
                  <Text className="min-w-0 flex-1 text-[13px] font-semibold text-on-light dark:text-slate-200" nativeID={`${id}-name`} numberOfLines={1} testID={`${id}-name`}>{member?.name ?? 'Corredor'}</Text>
                </View>
              );
            })}
          </View>
        ) : loading && !detail ? (
          <ActivityIndicator className="py-8" color={colors.accent} nativeID={`${ID}-loading`} testID={`${ID}-loading`} />
        ) : visibleError ? (
          <ErrorState idPrefix={`${ID}-error`} message="No pudimos cargar el ranking." onRetry={refetch} retrying={fetching} />
        ) : (
          <CompetitionRanking competition={competition} currentUserId={currentUserId} groups={groups} members={members} openUserId={openUserId} progress={detail?.progress ?? []} />
        )}
      </View>
    </View>
  );
}
