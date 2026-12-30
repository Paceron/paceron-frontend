import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Toast from 'react-native-toast-message';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useThemeMode } from '../../providers/theme-provider.jsx';
import { isWeb } from '../../utils/platform.js';
import { useIsNarrowWeb } from '../../hooks/use-is-narrow-web.js';
import { useSessionRuntimeStore } from '../../store/session-runtime-store.js';
import { useCompetitions, useCompetitionMutations, useCompetitionAttempts, useSeedDynamicRouteCompetition } from '../../hooks/use-competitions.js';
import { useGamificationBadge } from '../../hooks/use-gamification-badge.js';
import { useReverseGeocode } from '../../hooks/use-reverse-geocode.js';
import { buildCompetitionDatesLabel, buildCompetitionName, COMPETITION_TYPE_ICON, formatCompetitionDate } from '../../utils/competition-title.js';
import { resolveCompetitionCreatorName } from '../../utils/competition-creator.js';
import { openLocationInMaps } from '../../utils/maps-link.js';
import { SectionCard } from '../forms/section-card.jsx';
import { Collapsible } from '../shared/collapsible.jsx';
import { DateField } from '../forms/fields.jsx';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { filterCompetitionsByFields } from '../../utils/competition-filters.js';
import { canCloseCompetition } from '../../utils/competition-close.js';
import { resolveCompetitionWinner } from '../../utils/competition-winner.js';
import { useScrollToHighlight } from '../../hooks/use-scroll-to-highlight.js';
import { FilterableSubtabs } from '../shared/filterable-subtabs.jsx';
import { SkeletonBlock, SkeletonPulse } from '../shared/skeleton.jsx';
import { CreateCompetitionModal } from './create-competition-modal.jsx';
import { RejectCompetitionModal } from './reject-competition-modal.jsx';
import { CompetitionRankingModal } from './competition-ranking-modal.jsx';
import { AttemptsListModal } from './attempts-list-modal.jsx';
import { CompetitionParticipantsModal } from './competition-participants-modal.jsx';
import { ConfirmDestructiveModal } from '../shared/confirm-destructive-modal.jsx';
import { useCompetitionsUiStore } from '../../store/competitions-ui-store.js';
import { RouteMapPreview } from './route-map-preview';
import { IconTooltip } from '../shared/icon-tooltip.jsx';
import { notifySuccess, notifyError, notifyWarning } from '../../utils/haptics.js';
import { logDebug } from '../../utils/debug-log.js';

const STATUS_META = {
  pending_approval: { label: 'Pendiente de aprobación', bg: 'bg-amber-50 dark:bg-amber-900/20', text: 'text-amber-700 dark:text-amber-400' },
  active: { label: 'Activa', bg: 'bg-primary-tint dark:bg-primary/15', text: 'text-on-primary-tint dark:text-primary' },
  finished: { label: 'Finalizada', bg: 'bg-sky-50 dark:bg-sky-900/20', text: 'text-sky-700 dark:text-sky-400' },
  rejected: { label: 'Rechazada', bg: 'bg-surface-light-3 dark:bg-slate-800', text: 'text-muted-light dark:text-slate-300' },
};

// 3 cajones por status -- separa "qué está pasando ahora" (activas) de
// "qué necesita mi acción" (pendientes) de "qué ya pasó" (finalizadas +
// rechazadas), pedido real 2026-10-15: antes era una lista plana mezclando
// los 3 a la vez.
const SUB_TABS = [
  { id: 'active', icon: 'flag-checkered', label: 'Activas' },
  { id: 'pending', icon: 'clock-alert-outline', label: 'Pendientes' },
  { id: 'history', icon: 'history', label: 'Finalizadas' },
];

const EMPTY_MESSAGE = {
  active: 'No hay competencias activas en este equipo.',
  pending: 'No hay solicitudes pendientes de aprobación.',
  history: 'Todavía no hay competencias finalizadas.',
};

function RouteDetailSection({ idPrefix, competition, members, creatorName }) {
  const colors = useThemeColors();
  const isNarrowWeb = useIsNarrowWeb();
  const twoColumns = isWeb && !isNarrowWeb;
  const coordinates = competition.route?.coordinates ?? [];
  const startPoint = coordinates[0] ? { lat: coordinates[0][1], lng: coordinates[0][0] } : null;
  const { address, loading: addressLoading } = useReverseGeocode(startPoint?.lat, startPoint?.lng);
  const addressLabel = address?.label ?? (addressLoading ? 'Resolviendo dirección…' : 'Punto de inicio');
  const statusMeta = STATUS_META[competition.status] ?? STATUS_META.rejected;
  const winner = competition.status === 'finished'
    ? resolveCompetitionWinner({ winnerUserIds: competition.winnerUserIds, members })
    : null;

  const infoColumn = (
    <View className="gap-3" nativeID={`${idPrefix}-route-info`} testID={`${idPrefix}-route-info`}>
      <View className="flex-row flex-wrap items-center gap-1.5" nativeID={`${idPrefix}-route-status`} testID={`${idPrefix}-route-status`}>
        <View className="flex-row items-center gap-1.5" nativeID={`${idPrefix}-route-status-caption-row`} testID={`${idPrefix}-route-status-caption-row`}>
          <MaterialCommunityIcons color={colors.onSurfaceVariant} name="flag-outline" size={14} />
          <Text className="text-xs font-medium text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-route-status-caption`} testID={`${idPrefix}-route-status-caption`}>
            Estado:
          </Text>
        </View>
        <View className={`rounded-full px-2 py-0.5 ${statusMeta.bg}`} nativeID={`${idPrefix}-route-status-badge`} testID={`${idPrefix}-route-status-badge`}>
          <Text className={`text-xs font-semibold ${statusMeta.text}`} nativeID={`${idPrefix}-route-status-label`} testID={`${idPrefix}-route-status-label`}>
            {statusMeta.label}
          </Text>
        </View>
      </View>
      {creatorName && (
        <View className="flex-row items-start gap-1.5" nativeID={`${idPrefix}-route-creator`} testID={`${idPrefix}-route-creator`}>
          <MaterialCommunityIcons color={colors.onSurfaceVariant} name="account-edit-outline" size={14} style={{ marginTop: 1 }} />
          <Text className="flex-1 text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-route-creator-label`} testID={`${idPrefix}-route-creator-label`}>
            Creador: {creatorName}
          </Text>
        </View>
      )}
      {startPoint && (
        <View className="flex-row flex-wrap items-center gap-1.5" nativeID={`${idPrefix}-route-start`} testID={`${idPrefix}-route-start`}>
          <View className="flex-row items-center gap-1.5" nativeID={`${idPrefix}-route-start-label-group`} testID={`${idPrefix}-route-start-label-group`}>
            <MaterialCommunityIcons color={colors.onSurfaceVariant} name="map-marker-outline" size={14} />
            <Text className="text-xs font-medium text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-route-start-address-caption`} testID={`${idPrefix}-route-start-address-caption`}>
              Punto de inicio:
            </Text>
          </View>
          <Pressable
            className="min-w-0 hover:opacity-80"
            nativeID={`${idPrefix}-route-start-address`}
            onPress={() => openLocationInMaps(startPoint)}
            style={{ flexShrink: 1 }}
            testID={`${idPrefix}-route-start-address`}
          >
            <Text className="text-sm font-semibold text-accent-deep underline dark:text-primary" nativeID={`${idPrefix}-route-start-address-label`} testID={`${idPrefix}-route-start-address-label`}>
              {addressLabel}
            </Text>
          </Pressable>
        </View>
      )}
      {winner && (
        <View className="flex-row flex-wrap items-center gap-1.5" nativeID={`${idPrefix}-route-winner`} testID={`${idPrefix}-route-winner`}>
          <Text className="text-xs font-medium text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-route-winner-caption`} testID={`${idPrefix}-route-winner-caption`}>
            Ganador:
          </Text>
          {winner.kind === 'winner' ? (
            <View className="flex-row items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1.5 dark:bg-amber-900/30" nativeID={`${idPrefix}-route-winner-badge`} testID={`${idPrefix}-route-winner-badge`}>
              <MaterialCommunityIcons color="#d97706" name="trophy" size={16} />
              <Text className="text-sm font-bold text-amber-800 dark:text-amber-300" nativeID={`${idPrefix}-route-winner-name`} testID={`${idPrefix}-route-winner-name`}>
                {winner.text}
              </Text>
            </View>
          ) : (
            <Text className="text-sm text-muted-light dark:text-slate-300" nativeID={`${idPrefix}-route-winner-text`} testID={`${idPrefix}-route-winner-text`}>
              {winner.text}
            </Text>
          )}
        </View>
      )}
    </View>
  );

  // Alto fijo (no `vh`, ver bug real del modal más arriba en este mismo
  // archivo histórico de commits) -- "mínimo asegurado": en 2 columnas el
  // ancho sí crece libre vía `flex-1` según lo que sobre al lado de la
  // dirección.
  const mapColumn = (
    <View nativeID={`${idPrefix}-route-map-wrap`} style={{ height: twoColumns ? 220 : 180 }} testID={`${idPrefix}-route-map-wrap`}>
      <RouteMapPreview coordinates={coordinates} nativeID={`${idPrefix}-route-map`} testID={`${idPrefix}-route-map`} />
    </View>
  );

  return (
    <View className={twoColumns ? 'ml-6 mt-3 flex-row items-start gap-4' : 'ml-6 mt-3 gap-3'} nativeID={`${idPrefix}-route-detail`} testID={`${idPrefix}-route-detail`}>
      {twoColumns ? <View className="flex-1" nativeID={`${idPrefix}-route-info-col`} testID={`${idPrefix}-route-info-col`}>{infoColumn}</View> : infoColumn}
      {twoColumns ? <View className="flex-1" nativeID={`${idPrefix}-route-map-col`} testID={`${idPrefix}-route-map-col`}>{mapColumn}</View> : mapColumn}
    </View>
  );
}

function CompetitionRow({ competition, members, ownerId, ownerName, isTrainerView, currentUserId, expanded, highlighted, onToggleExpand, onApprove, onReject, onCancel, onClose, onRun, onOpenRanking, onOpenAttempts, onOpenParticipants, busyAction }) {
  const colors = useThemeColors();
  const { themeMode } = useThemeMode();
  const reducedMotion = useReducedMotion();
  const highlightProgress = useSharedValue(highlighted ? 1 : 0);
  useEffect(() => {
    highlightProgress.value = reducedMotion ? (highlighted ? 1 : 0) : withTiming(highlighted ? 1 : 0, { duration: 180 });
  }, [highlightProgress, highlighted, reducedMotion]);
  const highlightStyle = useAnimatedStyle(() => ({ opacity: highlightProgress.value }));
  const statusMeta = STATUS_META[competition.status] ?? STATUS_META.rejected;
  const busy = Boolean(busyAction);
  const idPrefix = `competitions-tab-row-${competition.id}`;

  const isOwnPendingProposal = competition.status === 'pending_approval' && competition.createdByRole === 'runner' && competition.createdByUserId === currentUserId;
  // `now` (timestamp numérico), no un string de fecha truncado -- bug real
  // reportado 2026-10-31: comparar un ISO datetime completo (`startAt`/
  // `endAt`, RFC3339 con hora) contra un string de solo fecha
  // ("2026-10-31") con `<`/`<=` es comparación LEXICOGRÁFICA de strings, no
  // de fechas. Para cualquier competencia de HOY (con cualquier hora), el
  // datetime completo compara como "mayor" que el string corto (más
  // caracteres después del prefijo compartido) -- `hasStarted` daba
  // `false` para una competencia recién creada con horario de inicio ya
  // pasado, bloqueando "Correr esta trayectoria" sin ningún motivo real.
  const now = Date.now();
  // `canCloseCompetition` (utils/competition-close.js) distingue por tipo:
  // métrica se cierra recién vencida su ventana; ruta (end_at null, abierta
  // por contrato) se cierra cuando el entrenador decide -- el gate anterior
  // exigía endAt pasado sin excepción, así que una ruta nunca mostraba el
  // botón de cerrar (bug real, 2026-11-14).
  const canClose = isTrainerView && canCloseCompetition(competition, now);
  // `canRunBase` sigue siendo "¿esto es algo que este corredor podría
  // llegar a correr alguna vez?" (participante + ruta + activa) -- NO
  // incluye fecha/cupo. Eso decide si el botón se RENDERIZA en absoluto
  // (igual que antes). Fecha/cupo deciden si queda HABILITADO
  // (`canPlayNow` + `disabled`), mismo patrón que ya existía para
  // "agotó los intentos" -- se muestra igual, deshabilitado, con un
  // tooltip que explica por qué (no se oculta sin explicación).
  const canRunBase = !isTrainerView && competition.type === 'route' && competition.status === 'active' && competition.participantUserIds.includes(currentUserId);
  const { attempts: myAttempts } = useCompetitionAttempts(competition.id, currentUserId, { enabled: canRunBase });
  // maxAttempts null = sin límite (confirmado por backend 2026-10-23) --
  // remainingAttempts queda Infinity en ese caso, nunca agota el cupo.
  const maxAttempts = competition.maxAttempts;
  const remainingAttempts = maxAttempts == null ? Infinity : maxAttempts - myAttempts.length;
  const attemptsLabel = maxAttempts == null ? 'sin límite' : `máx. ${maxAttempts} por corredor`;
  // Pedido real 2026-10-23: antes esto no chequeaba la fecha de inicio en
  // absoluto -- una competencia de ruta con `startAt` futuro igual
  // ofrecía "Correr esta trayectoria" como si ya se pudiera.
  const hasStarted = new Date(competition.startAt).getTime() <= now;
  const canPlayNow = hasStarted && remainingAttempts > 0;
  const runTooltipLabel = !hasStarted
    ? `Todavía no empezó (desde ${formatCompetitionDate(competition.startAt)})`
    : remainingAttempts > 0
      ? `Correr esta trayectoria (intento ${myAttempts.length + 1}${maxAttempts != null ? ` de ${maxAttempts}` : ''})`
      : 'Sin intentos disponibles';
  // Diagnóstico sin comportamiento (2026-10-31): el log que sigue fue lo
  // que confirmó el `hasStarted` roto de arriba (competencia recién creada
  // con `hasStarted=false` pese a horario de inicio ya pasado) -- se deja
  // puesto, sigue sirviendo para distinguir de entrada si un futuro "Play
  // no responde" es por fecha, por intentos agotados, o si en realidad da
  // `true` (en cuyo caso el problema está en otro lado, no acá).
  useEffect(() => {
    if (!canRunBase) return;
    logDebug(`competitions-tab competencia=${competition.id} canPlayNow=${canPlayNow} hasStarted=${hasStarted} attemptsUsados=${myAttempts.length} maxAttempts=${maxAttempts ?? 'sin límite'}`);
  }, [canRunBase, canPlayNow, hasStarted, myAttempts.length, maxAttempts, competition.id]);
  const canApproveReject = isTrainerView && competition.status === 'pending_approval';
  // Ranking: visible para CUALQUIERA que pueda ver la competencia mientras
  // esté activa O ya terminada -- a diferencia del resto de las acciones de
  // acá, no depende de rol ni de participación (pedido real, 2026-10-16;
  // ampliado a finalizadas 2026-11-07). `CompetitionRankingModal` y
  // `AttemptsListModal` no tienen lógica propia de status -- son puro
  // data-display sobre lo que reciben, así que esto es el único gate real.
  // Pendientes de aprobación y rechazadas quedan afuera: nunca corrieron,
  // no hay nada que rankear.
  const canViewRanking = competition.status === 'active' || competition.status === 'finished';
  const canViewParticipants = Boolean(competition);
  const participantCount = competition.participantUserIds?.length ?? 0;
  const canExpand = competition.type === 'route';
  const winner = competition.status === 'finished'
    ? resolveCompetitionWinner({ winnerUserIds: competition.winnerUserIds, members })
    : null;
  const datesLabel = competition.type === 'metric' ? buildCompetitionDatesLabel(competition) : null;
  const creatorName = resolveCompetitionCreatorName({ competition, members, ownerId, ownerName });
  const showRowMeta = !(expanded && competition.type === 'route');
  // El botón de Play (canRunBase) solo entra en el grupo de acciones ícono
  // en nativo -- en web `canRunBase` sigue true pero no hay botón, solo un
  // aviso informativo (más abajo), así que no cuenta para decidir si el
  // grupo de acciones se renderiza.
  const hasActions = canViewParticipants || canApproveReject || isOwnPendingProposal || canClose || canViewRanking || (canRunBase && !isWeb);

  return (
    <View className="rounded-xl border border-line-light bg-surface-light-2 p-3 dark:border-slate-700 dark:bg-slate-900" nativeID={idPrefix} testID={idPrefix}>
      <Animated.View
        nativeID={`${idPrefix}-highlight`}
        pointerEvents="none"
        style={[StyleSheet.absoluteFillObject, { backgroundColor: themeMode === 'dark' ? '#422006' : '#fef3c7', borderColor: themeMode === 'dark' ? '#b45309' : '#fcd34d', borderRadius: 12, borderWidth: 1 }, highlightStyle]}
        testID={`${idPrefix}-highlight`}
      />
      <Pressable className="flex-row items-start gap-2" disabled={!canExpand} nativeID={`${idPrefix}-header`} onPress={canExpand ? onToggleExpand : undefined} testID={`${idPrefix}-header`}>
        {canExpand ? <MaterialCommunityIcons color={colors.onSurfaceVariant} name={expanded ? 'chevron-down' : 'chevron-right'} size={18} style={{ marginTop: 2 }} /> : null}
        <View className="flex-1" nativeID={`${idPrefix}-header-text`} testID={`${idPrefix}-header-text`}>
          <View className="flex-row items-start gap-1.5" nativeID={`${idPrefix}-title-row`} testID={`${idPrefix}-title-row`}>
            <MaterialCommunityIcons color={colors.accent} name={COMPETITION_TYPE_ICON[competition.type] ?? 'trophy-variant'} size={16} style={{ marginTop: 1 }} />
            <Text className="flex-1 text-sm font-semibold text-on-light dark:text-white" nativeID={`${idPrefix}-name`} testID={`${idPrefix}-name`}>
              {competition.name ?? buildCompetitionName(competition)}
            </Text>
          </View>
          {datesLabel && (
            <View className="mt-1 flex-row items-center gap-1.5" nativeID={`${idPrefix}-dates`} testID={`${idPrefix}-dates`}>
              <MaterialCommunityIcons color={colors.onSurfaceVariant} name="calendar-range" size={13} />
              <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-dates-label`} testID={`${idPrefix}-dates-label`}>
                {datesLabel}
              </Text>
            </View>
          )}
          {competition.type === 'route' && (competition.status === 'active' || competition.status === 'finished') && (
            <View className="mt-1 flex-row flex-wrap items-center gap-x-3 gap-y-1" nativeID={`${idPrefix}-route-meta`} testID={`${idPrefix}-route-meta`}>
              {competition.status === 'active' && (
                <View className="flex-row items-center gap-1" nativeID={`${idPrefix}-route-meta-start`} testID={`${idPrefix}-route-meta-start`}>
                  <MaterialCommunityIcons color={colors.onSurfaceVariant} name="calendar-start" size={13} />
                  <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-route-meta-start-label`} testID={`${idPrefix}-route-meta-start-label`}>
                    Desde: {formatCompetitionDate(competition.startAt)}
                  </Text>
                </View>
              )}
              <View className="flex-row items-center gap-1" nativeID={`${idPrefix}-route-meta-attempts`} testID={`${idPrefix}-route-meta-attempts`}>
                <MaterialCommunityIcons color={colors.onSurfaceVariant} name="counter" size={13} />
                <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-route-meta-attempts-label`} testID={`${idPrefix}-route-meta-attempts-label`}>
                  Intentos: {attemptsLabel}
                </Text>
              </View>
            </View>
          )}
        </View>
      </Pressable>

      {/* `flex-wrap` -- en mobile, si el badge + los botones no entran en
          una línea, el badge baja a su propia línea en vez de quedar
          tapado por los botones (pedido real: "manejar bien el caso de
          mobile que el badge se vea encima del botón"). */}
      <View className="ml-6 mt-2 flex-row flex-wrap items-center justify-between gap-2" nativeID={`${idPrefix}-status-row`} testID={`${idPrefix}-status-row`}>
        {showRowMeta && (
          <View className="flex-row items-center gap-1.5" nativeID={`${idPrefix}-status-group`} testID={`${idPrefix}-status-group`}>
            <MaterialCommunityIcons color={colors.onSurfaceVariant} name="flag-outline" size={13} />
            <Text className="text-xs font-medium text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-status-caption`} testID={`${idPrefix}-status-caption`}>
              Estado:
            </Text>
            <View className={`rounded-full px-2 py-0.5 ${statusMeta.bg}`} nativeID={`${idPrefix}-status`} testID={`${idPrefix}-status`}>
              <Text className={`text-xs font-semibold ${statusMeta.text}`} nativeID={`${idPrefix}-status-label`} testID={`${idPrefix}-status-label`}>
                {statusMeta.label}
              </Text>
            </View>
          </View>
        )}

        {hasActions && (
          <View className="ml-auto flex-row items-center gap-1.5" nativeID={`${idPrefix}-actions`} testID={`${idPrefix}-actions`}>
            <IconTooltip align="end" idPrefix={`${idPrefix}-participants-tooltip`} label="Participantes" position="bottom">
              <Pressable className="h-8 flex-row items-center justify-center gap-1 rounded-xl bg-surface-light-2 px-2 active:opacity-70 dark:bg-slate-800" hitSlop={6} nativeID={`${idPrefix}-participants-button`} onPress={() => onOpenParticipants(competition)} testID={`${idPrefix}-participants-button`}>
                <MaterialCommunityIcons color={colors.onSurfaceVariant} name="account-group" size={18} />
                <Text className="text-xs font-semibold text-muted-light dark:text-slate-300" nativeID={`${idPrefix}-participants-count`} testID={`${idPrefix}-participants-count`}>
                  {participantCount}
                </Text>
              </Pressable>
            </IconTooltip>
            {canViewRanking && (
              <IconTooltip align="end" idPrefix={`${idPrefix}-ranking-tooltip`} label="Ver ranking" position="bottom">
                <Pressable className="h-8 w-8 items-center justify-center rounded-full bg-surface-light-2 active:opacity-70 dark:bg-slate-800" hitSlop={6} nativeID={`${idPrefix}-ranking-button`} onPress={() => onOpenRanking(competition)} testID={`${idPrefix}-ranking-button`}>
                  <MaterialCommunityIcons color={colors.onSurfaceVariant} name="podium" size={18} />
                </Pressable>
              </IconTooltip>
            )}
            {canViewRanking && competition.type === 'route' && (
              <IconTooltip align="end" idPrefix={`${idPrefix}-attempts-tooltip`} label="Ver todos los intentos" position="bottom">
                <Pressable className="h-8 w-8 items-center justify-center rounded-full bg-surface-light-2 active:opacity-70 dark:bg-slate-800" hitSlop={6} nativeID={`${idPrefix}-attempts-button`} onPress={() => onOpenAttempts(competition)} testID={`${idPrefix}-attempts-button`}>
                  <MaterialCommunityIcons color={colors.onSurfaceVariant} name="format-list-bulleted" size={18} />
                </Pressable>
              </IconTooltip>
            )}
            {canApproveReject && (
              <>
                <IconTooltip align="end" idPrefix={`${idPrefix}-approve-tooltip`} label="Aprobar" position="bottom">
                  <Pressable className="h-8 w-8 items-center justify-center rounded-full bg-emerald-100 active:opacity-70 disabled:opacity-60 dark:bg-emerald-900/30" disabled={busy} hitSlop={6} nativeID={`${idPrefix}-approve-button`} onPress={() => onApprove(competition.id)} testID={`${idPrefix}-approve-button`}>
                    {busyAction === 'approve' ? (
                      <ActivityIndicator color="#16a34a" size="small" />
                    ) : (
                      <MaterialCommunityIcons color="#16a34a" name="check" size={18} />
                    )}
                  </Pressable>
                </IconTooltip>
                <IconTooltip align="end" idPrefix={`${idPrefix}-reject-tooltip`} label="Rechazar" position="bottom">
                  <Pressable className="h-8 w-8 items-center justify-center rounded-full bg-rose-100 active:opacity-70 disabled:opacity-60 dark:bg-rose-900/30" disabled={busy} hitSlop={6} nativeID={`${idPrefix}-reject-button`} onPress={() => onReject(competition.id)} testID={`${idPrefix}-reject-button`}>
                    {busyAction === 'reject' ? (
                      <ActivityIndicator color="#ef4444" size="small" />
                    ) : (
                      <MaterialCommunityIcons color="#ef4444" name="close" size={18} />
                    )}
                  </Pressable>
                </IconTooltip>
              </>
            )}
            {isOwnPendingProposal && (
              <IconTooltip align="end" idPrefix={`${idPrefix}-cancel-tooltip`} label="Cancelar propuesta" position="bottom">
                <Pressable className="h-8 w-8 items-center justify-center rounded-full bg-rose-100 active:opacity-70 disabled:opacity-60 dark:bg-rose-900/30" disabled={busy} hitSlop={6} nativeID={`${idPrefix}-cancel-button`} onPress={() => onCancel(competition.id)} testID={`${idPrefix}-cancel-button`}>
                  {busyAction === 'cancel' ? (
                    <ActivityIndicator color="#ef4444" size="small" />
                  ) : (
                    <MaterialCommunityIcons color="#ef4444" name="close" size={18} />
                  )}
                </Pressable>
              </IconTooltip>
            )}
            {canClose && (
              <IconTooltip align="end" idPrefix={`${idPrefix}-close-tooltip`} label="Cerrar competencia" position="bottom">
                <Pressable className="h-8 w-8 items-center justify-center rounded-full bg-amber-100 active:opacity-70 disabled:opacity-60 dark:bg-amber-900/30" disabled={busy} hitSlop={6} nativeID={`${idPrefix}-close-button`} onPress={() => onClose(competition)} testID={`${idPrefix}-close-button`}>
                  {busyAction === 'close' ? (
                    <ActivityIndicator color="#d97706" size="small" />
                  ) : (
                    <MaterialCommunityIcons color="#d97706" name="flag-checkered" size={18} />
                  )}
                </Pressable>
              </IconTooltip>
            )}
            {canRunBase && !isWeb && (
              <IconTooltip align="end" idPrefix={`${idPrefix}-run-tooltip`} label={runTooltipLabel} position="bottom">
                <Pressable className="h-8 w-8 items-center justify-center rounded-full bg-primary-tint dark:bg-primary/15 active:opacity-70 disabled:opacity-60" disabled={busy || !canPlayNow} hitSlop={6} nativeID={`${idPrefix}-run-button`} onPress={() => onRun(competition)} testID={`${idPrefix}-run-button`}>
                  <MaterialCommunityIcons color={colors.accent} name="play" size={18} />
                </Pressable>
              </IconTooltip>
            )}
          </View>
        )}
      </View>

      {showRowMeta && creatorName && (
        <View className="ml-6 mt-1 flex-row items-center gap-1.5" nativeID={`${idPrefix}-creator`} testID={`${idPrefix}-creator`}>
          <MaterialCommunityIcons color={colors.onSurfaceVariant} name="account-edit-outline" size={14} />
          <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-creator-label`} testID={`${idPrefix}-creator-label`}>
            Creador: {creatorName}
          </Text>
        </View>
      )}

      {winner && competition.type === 'metric' && (
        <View className="ml-6 mt-1 flex-row items-center gap-1.5" nativeID={`${idPrefix}-winner`} testID={`${idPrefix}-winner`}>
          {winner.kind === 'winner' ? <MaterialCommunityIcons color="#d97706" name="trophy" size={14} /> : null}
          <Text className={`text-xs ${winner.kind === 'winner' ? 'font-semibold text-amber-700 dark:text-amber-400' : 'text-muted-light dark:text-slate-400'}`} nativeID={`${idPrefix}-winner-text`} testID={`${idPrefix}-winner-text`}>
            {winner.kind === 'winner' ? `Ganador: ${winner.text}` : winner.text}
          </Text>
        </View>
      )}

      {competition.type === 'route' ? (
        <Collapsible expanded={expanded} idPrefix={`${idPrefix}-route-detail`}>
          <RouteDetailSection competition={competition} creatorName={creatorName} idPrefix={idPrefix} members={members} />
        </Collapsible>
      ) : null}

      {canRunBase && isWeb && (
        <View className="mt-3 items-center justify-center" nativeID={`${idPrefix}-run-row`} testID={`${idPrefix}-run-row`}>
          <Text className="rounded-full bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400" nativeID={`${idPrefix}-run-web-notice`} testID={`${idPrefix}-run-web-notice`}>
            {!hasStarted
              ? `Todavía no empezó (desde ${formatCompetitionDate(competition.startAt)})`
              : remainingAttempts > 0
                ? `Correr una trayectoria solo está disponible en la app nativa (intento ${myAttempts.length + 1}${maxAttempts != null ? ` de ${maxAttempts}` : ''})`
                : 'Ya alcanzaste el máximo de intentos para esta competencia'}
          </Text>
        </View>
      )}
    </View>
  );
}

export function CompetitionsTab({ teamId, teamName, members, groups, ownerId, ownerName, isTrainerView, currentUserId, scrollViewRef, focusCompetitionId }) {
  const colors = useThemeColors();
  const router = useRouter();
  const setPendingSession = useSessionRuntimeStore((s) => s.setPendingSession);
  const { competitions, loading, error } = useCompetitions(teamId);
  const mutations = useCompetitionMutations(teamId);
  useSeedDynamicRouteCompetition();
  const { ackSection } = useGamificationBadge();
  const [createVisible, setCreateVisible] = useState(false);
  const [rejectTargetId, setRejectTargetId] = useState(null);
  const [rankingCompetition, setRankingCompetition] = useState(null);
  const [participantsCompetition, setParticipantsCompetition] = useState(null);
  const [participantsReturn, setParticipantsReturn] = useState(null);
  const [attemptsCompetition, setAttemptsCompetition] = useState(null);
  const [reopenAthleteId, setReopenAthleteId] = useState(null);
  const [closeTarget, setCloseTarget] = useState(null);
  const [approveTargetId, setApproveTargetId] = useState(null);
  const [cancelTargetId, setCancelTargetId] = useState(null);
  const [subTab, setSubTab] = useState('active');
  const [filterType, setFilterType] = useState('');
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');
  const filterCount = [filterType, filterFrom, filterTo].filter(Boolean).length;

  // Restaura el modal que estaba abierto antes de navegar al detalle de un
  // intento -- pedido real 2026-10-23. `router.back()` remonta este
  // componente desde cero en la versión web de Expo Router (bug real
  // confirmado en preview), así que sin este store (escrito por
  // competition-ranking-modal.jsx/attempts-list-modal.jsx justo antes de
  // navegar) no hay forma de saber qué reabrir.
  //
  // `useRef(initialValue)` -- NO `useCompetitionsUiStore(selector)` -- a
  // propósito: congela el valor del store tal como estaba en el PRIMER
  // render de ESTE montaje, ignorando cualquier escritura posterior. Bug
  // real encontrado en preview con el enfoque reactivo: este mismo
  // componente sigue montado en el momento en que el modal escribe
  // `setReopenModal` (todavía no navegamos a ningún lado) -- con un
  // selector reactivo, el efecto de abajo disparaba YA, en esa misma
  // instancia, consumiendo y limpiando el valor ANTES de llegar siquiera a
  // navegar. Al volver, el store ya estaba vacío. Con el valor congelado al
  // montar, una escritura mientras este componente ya existe no lo afecta
  // -- solo un montaje GENUINAMENTE nuevo (después del remount real) lee
  // el valor que se dejó justo antes de salir.
  const reopenModalRef = useRef(useCompetitionsUiStore.getState().reopenModal);
  const clearReopenModal = useCompetitionsUiStore((s) => s.clearReopenModal);
  const appliedReopenRef = useRef(false);
  useEffect(() => {
    const reopenModal = reopenModalRef.current;
    if (appliedReopenRef.current || !reopenModal || loading) return;
    const target = competitions.find((c) => c.id === reopenModal.competitionId);
    if (!target) {
      // Ya cargó y no está (se cerró/canceló entre medio) -- no hay nada
      // que reabrir, se descarta en vez de reintentar para siempre.
      appliedReopenRef.current = true;
      clearReopenModal();
      return;
    }
    appliedReopenRef.current = true;
    if (reopenModal.type === 'ranking') setRankingCompetition(target);
    else if (reopenModal.type === 'attempts') {
      setAttemptsCompetition(target);
      setReopenAthleteId(reopenModal.athleteId);
    }
    clearReopenModal();
  }, [competitions, loading, clearReopenModal]);
  // Expandidas por defecto, se recuerda cuál se colapsó -- pedido real,
  // 2026-10-17. Vive acá (no en el estado local de cada fila) porque
  // cambiar de subtab (Activas/Pendientes/Finalizadas) desmonta y
  // remonta las filas que no pertenecen a la lista filtrada actual; un
  // `useState` dentro de CompetitionRow perdería el colapso en ese
  // round-trip. Un Set de ids colapsados sobrevive a eso.
  const [collapsedIds, setCollapsedIds] = useState(() => new Set());
  const toggleExpanded = (id) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };
  useEffect(() => {
    ackSection('competitions', teamId);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al montar, mismo criterio que achievements-screen.jsx (Spec 1)
  }, []);

  useEffect(() => {
    if (!focusCompetitionId || loading) return;
    const target = competitions.find((c) => String(c.id) === String(focusCompetitionId));
    if (!target) return;
    const tabForStatus = target.status === 'pending_approval' ? 'pending' : target.status === 'active' ? 'active' : 'history';
    setSubTab(tabForStatus);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo cuando cambia el id de foco, no en cada fetch
  }, [focusCompetitionId, loading]);

  const handleApprove = async (id) => {
    setApproveTargetId(id);
    try {
      const result = await mutations.approveCompetition(id);
      if (result.success) { notifySuccess(); Toast.show({ type: 'success', text1: 'Competencia aprobada' }); }
      else { notifyError(); Toast.show({ type: 'error', text1: 'No pudimos aprobar la competencia', text2: result.error }); }
    } finally {
      setApproveTargetId(null);
    }
  };

  const handleRejectConfirm = async (reason) => {
    const result = await mutations.rejectCompetition(rejectTargetId, reason);
    setRejectTargetId(null);
    if (result.success) { notifySuccess(); Toast.show({ type: 'success', text1: 'Competencia rechazada' }); }
    else { notifyError(); Toast.show({ type: 'error', text1: 'No pudimos rechazar la competencia', text2: result.error }); }
  };

  const handleCancel = async (id) => {
    setCancelTargetId(id);
    try {
      const result = await mutations.cancelCompetition(id);
      if (result.success) { notifySuccess(); Toast.show({ type: 'success', text1: 'Propuesta cancelada' }); }
      else { notifyError(); Toast.show({ type: 'error', text1: 'No pudimos cancelar la propuesta', text2: result.error }); }
    } finally {
      setCancelTargetId(null);
    }
  };

  const handleRequestClose = (competition) => {
    notifyWarning();
    setCloseTarget(competition);
  };

  const handleConfirmClose = async () => {
    if (!closeTarget || mutations.isClosing) return;
    const result = await mutations.closeCompetition(closeTarget.id);
    if (result.success) {
      notifySuccess();
      Toast.show({ type: 'success', text1: 'Competencia cerrada' });
      setCloseTarget(null);
    } else {
      notifyError();
      Toast.show({ type: 'error', text1: 'No pudimos cerrar la competencia', text2: result.error });
    }
  };

  const handleCancelClose = () => {
    if (mutations.isClosing) return;
    setCloseTarget(null);
  };

  const handleOpenAttemptsFromParticipants = (competition, athleteId) => {
    setParticipantsReturn(competition);
    setParticipantsCompetition(null);
    setAttemptsCompetition(competition);
    setReopenAthleteId(athleteId);
  };

  const handleOpenAttempts = (competition) => {
    setReopenAthleteId(null);
    setAttemptsCompetition(competition);
  };

  const handleCloseAttempts = () => {
    setAttemptsCompetition(null);
    if (participantsReturn) {
      setParticipantsCompetition(participantsReturn);
      setParticipantsReturn(null);
    }
  };

  // El intake real (POST /competitions/{id}/attempts, sin reintentos v1 --
  // ver mockAttempts en el mock) se dispara desde el propio pre-start al
  // tocar Play, NO acá -- bug real reportado 2026-10-19: con el intake
  // acá, solo ENTRAR al pre-start y volver atrás sin jugar ya consumía el
  // único intento permitido, y con el gate de GPS nuevo (el corredor puede
  // tardar en llegar al punto de inicio, o directamente no llegar) eso
  // deja al corredor sin poder intentarlo nunca más. Acá solo navega --
  // nada que pueda fallar, así que ya no hace falta el estado de
  // "bloqueado localmente" que existía antes (ver route-attempt-pre-start-
  // screen.jsx para el manejo del error real).
  const handleRun = (competition) => {
    setPendingSession({
      teamId,
      teamName,
      date: new Date().toISOString().slice(0, 10),
      routeAttempt: { route: competition.route, acceptanceRadiusMeters: competition.acceptanceRadiusMeters, competitionId: competition.id, sessionInstanceId: competition.sessionInstanceId },
    });
    router.push('/route-attempt-pre-start');
  };

  const busyActionFor = (competitionId) => {
    const matches = (targetId) => targetId != null && String(targetId) === String(competitionId);
    if (mutations.isApproving && matches(approveTargetId)) return 'approve';
    if (mutations.isRejecting && matches(rejectTargetId)) return 'reject';
    if (mutations.isCancelling && matches(cancelTargetId)) return 'cancel';
    if (mutations.isClosing && matches(closeTarget?.id)) return 'close';
    return null;
  };

  const filteredCompetitions = filterCompetitionsByFields(competitions, { type: filterType, from: filterFrom, to: filterTo });
  const listByTab = {
    active: filteredCompetitions.filter((c) => c.status === 'active'),
    pending: filteredCompetitions.filter((c) => c.status === 'pending_approval'),
    history: filteredCompetitions.filter((c) => c.status === 'finished' || c.status === 'rejected'),
  };
  const visibleList = listByTab[subTab];
  // El hook se gatea con "el target ya está en la lista visible", no solo
  // con `focusCompetitionId` -- bug real encontrado en preview: al montar,
  // `competitions` todavía no cargó (o la subtab recién la está moviendo
  // el efecto de arriba) y la fila de destino no existe todavía, así que
  // `registerRow` nunca se llamó para ese id. Como el efecto del hook solo
  // depende de `targetId`, sin este gate dispara una única vez con la fila
  // ausente y nunca reintenta. Con `visibleList` en la condición, `target
  // InView` pasa de `false` a `true` justo en el render donde la fila ya
  // está montada (después de que la subtab cambió), y ESE cambio es lo que
  // vuelve a disparar el efecto.
  const targetInView = Boolean(focusCompetitionId) && !loading && visibleList.some((c) => c.id === focusCompetitionId);
  const { registerRow, highlightedId } = useScrollToHighlight(targetInView ? focusCompetitionId : null, scrollViewRef);

  return (
    // SectionCard (components/forms/section-card.jsx, usado por
    // Corredores/Solicitudes/etc. dentro de esta misma pantalla) unifica
    // fondo/ícono/header con el resto de las pestañas de team-detail-screen
    // -- pedido real, 2026-11-01. El botón de crear se mueve al
    // `headerRight` del SectionCard, junto al título, en vez de compartir
    // fila con las subtabs.
    <SectionCard
      headerRight={(
        <IconTooltip align="end" idPrefix="competitions-tab-create-tooltip" label="Nueva competencia" position="bottom">
          <Pressable className="h-9 w-9 items-center justify-center rounded-full bg-primary active:bg-primary-press" nativeID="competitions-tab-create-button" onPress={() => setCreateVisible(true)} testID="competitions-tab-create-button">
            <MaterialCommunityIcons color={colors.onPrimary} name="plus" size={20} />
          </Pressable>
        </IconTooltip>
      )}
      icon="sword-cross"
      scope="competitions-tab-root"
      title="Competencias"
      variant="nested"
    >
      <FilterableSubtabs
        active={subTab}
        badges={{ pending: listByTab.pending.length > 0 }}
        filterContent={(
          <>
            <ResponsiveSelectField dense hideErrorRow label="Tipo" onChange={setFilterType} options={[{ id: 'metric', name: 'Por métrica' }, { id: 'route', name: 'Por trayectoria' }]} placeholder="Todos los tipos" value={filterType} />
            <View className="mt-2 flex-row gap-3" nativeID="competitions-tab-date-range" testID="competitions-tab-date-range">
              <View className="flex-1" nativeID="competitions-tab-date-from" testID="competitions-tab-date-from">
                <DateField className="mb-0" dense hideErrorRow label="Desde" onChange={setFilterFrom} value={filterFrom} />
              </View>
              <View className="flex-1" nativeID="competitions-tab-date-to" testID="competitions-tab-date-to">
                <DateField className="mb-0" dense hideErrorRow label="Hasta" onChange={setFilterTo} value={filterTo} />
              </View>
            </View>
          </>
        )}
        filterCount={filterCount}
        onChange={setSubTab}
        scope="competitions-tab-subtabs"
        tabs={SUB_TABS}
      />

      {loading && (
        <SkeletonPulse className="gap-2" nativeID="competitions-tab-loading" testID="competitions-tab-loading">
          {[0, 1, 2].map((index) => (
            <View className="rounded-xl border border-line-light bg-surface-light-2 p-3 dark:border-slate-700 dark:bg-slate-900" key={index} nativeID={`competitions-tab-loading-row-${index}`} testID={`competitions-tab-loading-row-${index}`}>
              <View className="flex-row items-center gap-2" nativeID={`competitions-tab-loading-row-${index}-header`} testID={`competitions-tab-loading-row-${index}-header`}>
                <SkeletonBlock height={16} rounded="rounded-full" width={16} />
                <SkeletonBlock height={16} width="52%" />
                <View className="ml-auto" nativeID={`competitions-tab-loading-row-${index}-status`} testID={`competitions-tab-loading-row-${index}-status`}>
                  <SkeletonBlock height={24} rounded="rounded-full" width={56} />
                </View>
              </View>
              <SkeletonBlock className="mt-2" height={11} width="40%" />
              <View className="mt-3 flex-row gap-2" nativeID={`competitions-tab-loading-row-${index}-actions`} testID={`competitions-tab-loading-row-${index}-actions`}>
                <SkeletonBlock height={32} rounded="rounded-full" width={32} />
                <SkeletonBlock height={32} rounded="rounded-full" width={32} />
                <SkeletonBlock height={32} rounded="rounded-full" width={32} />
              </View>
            </View>
          ))}
        </SkeletonPulse>
      )}

      {!loading && error && (
        <Text className="text-sm text-muted-light dark:text-slate-400" nativeID="competitions-tab-error" testID="competitions-tab-error">
          No pudimos cargar las competencias.
        </Text>
      )}

      {!loading && !error && visibleList.length === 0 && (
        <Text className="text-sm text-muted-light dark:text-slate-400" nativeID="competitions-tab-empty" testID="competitions-tab-empty">
          {EMPTY_MESSAGE[subTab]}
        </Text>
      )}

      {!loading && !error && visibleList.length > 0 && (
        <View className="gap-3" nativeID="competitions-tab-list" testID="competitions-tab-list">
          {visibleList.map((competition) => (
            <View key={competition.id} nativeID={`competitions-tab-row-${competition.id}-wrap`} ref={registerRow(competition.id)} testID={`competitions-tab-row-${competition.id}-wrap`}>
              <CompetitionRow
                busyAction={busyActionFor(competition.id)}
                competition={competition}
                currentUserId={currentUserId}
                expanded={!collapsedIds.has(competition.id)}
                highlighted={competition.id === highlightedId}
                isTrainerView={isTrainerView}
                members={members}
                ownerId={ownerId}
                ownerName={ownerName}
                onApprove={handleApprove}
                onCancel={handleCancel}
                onClose={handleRequestClose}
                onRun={handleRun}
                onReject={setRejectTargetId}
                onOpenAttempts={handleOpenAttempts}
                onOpenParticipants={setParticipantsCompetition}
                onOpenRanking={setRankingCompetition}
                onToggleExpand={() => toggleExpanded(competition.id)}
              />
            </View>
          ))}
        </View>
      )}

      <CreateCompetitionModal
        groups={groups}
        members={members}
        onClose={() => setCreateVisible(false)}
        onSubmit={mutations.createCompetition}
        visible={createVisible}
      />
      <RejectCompetitionModal
        onClose={() => setRejectTargetId(null)}
        onConfirm={handleRejectConfirm}
        visible={rejectTargetId != null}
      />
      <CompetitionRankingModal
        competition={rankingCompetition}
        members={members}
        onClose={() => setRankingCompetition(null)}
        visible={rankingCompetition != null}
      />
      <CompetitionParticipantsModal
        competition={participantsCompetition}
        members={members}
        onClose={() => setParticipantsCompetition(null)}
        onOpenAttempts={handleOpenAttemptsFromParticipants}
        visible={participantsCompetition != null}
      />
      <AttemptsListModal
        competition={attemptsCompetition}
        currentUserId={currentUserId}
        initialAthleteId={reopenAthleteId}
        members={members}
        onClose={handleCloseAttempts}
        visible={attemptsCompetition != null}
      />
      <ConfirmDestructiveModal
        confirmLabel="Cerrar competencia"
        description="Al cerrar la competencia se calculan los resultados y pasa al historial. Esta acción no se puede deshacer."
        idPrefix="competition-close"
        loading={mutations.isClosing}
        onCancel={handleCancelClose}
        onConfirm={handleConfirmClose}
        title="Cerrar competencia"
        visible={closeTarget != null}
      />
    </SectionCard>
  );
}
