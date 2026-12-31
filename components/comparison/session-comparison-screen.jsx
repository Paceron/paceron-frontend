import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { formatMeters } from '../../utils/distance.js';
import { formatClock } from '../../utils/time.js';
import { SessionHero } from '../session-runtime/session-hero.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { FigureStrip } from '../shared/figure-strip.jsx';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { isMobile, isWeb } from '../../utils/platform.js';
import { useIsNarrowWeb } from '../../hooks/use-is-narrow-web.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { useSessionComparison } from '../../hooks/use-activity-comparison.js';
import {
  formatComparisonDate,
  formatCompliance,
  formatPace,
  formatSchedule,
  kindLabel,
  NO_TARGET_LABEL,
  plannedExerciseLabel,
  roleLabel,
  sessionStatusLabel,
  setActualLabel,
  setDeviationLabel,
} from '../../utils/comparison-format.js';
import { buildSessionComparisonCsv, sessionComparisonFileName } from '../../utils/comparison-csv.js';
import { buildSessionComparisonHtml } from '../../utils/comparison-pdf-html.js';
import { RequireAuth } from '../guards/require-auth.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { SkeletonBlock, SkeletonPulse } from '../shared/skeleton.jsx';
import { ComplianceBadge } from './compliance-badge.jsx';
import { ComparisonExportButtons } from './comparison-export-buttons.jsx';

// Detalle "planificado vs realizado" de una sesión (Gap 35): cada ejercicio
// con su objetivo y cada serie con lo hecho, la desviación y su cumplimiento.
// Los parámetros van en la URL (sessionInstanceId, date) para que un F5 en web
// no pierda la pantalla. Se llega desde el resumen, desde el menú de una fila
// del historial o al terminar la ejecución.

const STATUS_ICON = { completed: 'check-circle-outline', skipped: 'skip-next-circle-outline', unregistered: 'circle-outline' };
const STATUS_COLOR = { completed: 'accent', skipped: 'onSurfaceVariant', unregistered: 'onSurfaceVariant' };

function SetRow({ set, planned, isWide, idPrefix, hideCompliance }) {
  const colors = useThemeColors();
  const id = `${idPrefix}-set-${set.setNumber}`;
  const deviation = setDeviationLabel(set);
  const pace = formatPace(set.paceSecPerKm);
  return (
    <View className={`border-t border-line-light py-2.5 dark:border-slate-800 ${isWide ? 'flex-row items-center gap-3' : 'gap-1'}`} nativeID={id} testID={id}>
      <View className={`flex-row items-center gap-2 ${isWide ? 'w-28' : ''}`} nativeID={`${id}-number`} testID={`${id}-number`}>
        <MaterialCommunityIcons color={colors[STATUS_COLOR[set.status] ?? 'onSurfaceVariant']} name={STATUS_ICON[set.status] ?? 'circle-outline'} size={16} />
        <Text className="text-sm font-semibold text-on-light dark:text-slate-100" nativeID={`${id}-number-text`} testID={`${id}-number-text`}>
          Serie {set.setNumber}{set.extra ? ' (extra)' : ''}
        </Text>
      </View>
      <View className={isWide ? 'w-32' : ''} nativeID={`${id}-planned`} testID={`${id}-planned`}>
        <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-planned-text`} testID={`${id}-planned-text`}>
          Planificado: {set.extra ? 'fuera del plan' : planned}
        </Text>
      </View>
      <View className={isWide ? 'min-w-0 flex-1' : ''} nativeID={`${id}-actual`} testID={`${id}-actual`}>
        <Text className="text-sm text-on-light dark:text-slate-100" nativeID={`${id}-actual-text`} testID={`${id}-actual-text`}>
          Realizado: {setActualLabel(set)}{pace ? ` · ${pace}` : ''}{set.rpe != null ? ` · RPE ${set.rpe}` : ''}
        </Text>
        {deviation ? (
          <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-deviation`} testID={`${id}-deviation`}>
            Desviación {deviation}
          </Text>
        ) : null}
      </View>
      {/* `hideCompliance` -- el único caso nuevo es el de un ejercicio con
          una sola serie real: el % de esa serie y el % del ejercicio (badge
          del header de ExerciseCard) son el mismo número, mostrado dos
          veces. `set.extra` ya ocultaba el propio por otro motivo (una
          serie fuera del plan no tiene cumplimiento que mostrar) -- acá se
          suma la segunda condición, sin tocar la primera. */}
      {set.extra || hideCompliance ? null : <ComplianceBadge idPrefix={id} pct={set.compliancePct} />}
    </View>
  );
}

function ExerciseCard({ exercise, isWide, index }) {
  const id = `session-comparison-exercise-${index}`;
  const plannedSet = exercise.hasTarget ? plannedExerciseLabel(exercise.planned).replace(/^\d+ × /, '') : NO_TARGET_LABEL;
  const extras = [kindLabel(exercise.kind), exercise.planned.paceSecPerKm ? `ritmo ${formatPace(exercise.planned.paceSecPerKm)}` : null, exercise.intensity ? `intensidad ${exercise.intensity}` : null].filter(Boolean);
  // Con una sola serie real, su % y el del ejercicio (badge de arriba) son
  // el mismo número -- se oculta el de la fila para no repetirlo.
  const hasSingleRealSet = exercise.sets.filter((s) => !s.extra).length === 1;
  return (
    <View className="rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-800 dark:bg-surface" nativeID={id} testID={id}>
      <View className="mb-3 flex-row items-start justify-between gap-3" nativeID={`${id}-header`} testID={`${id}-header`}>
        <View className="min-w-0 flex-1" nativeID={`${id}-title`} testID={`${id}-title`}>
          <Text className="text-xs font-semibold text-muted-light dark:text-slate-400" nativeID={`${id}-role`} testID={`${id}-role`}>
            {roleLabel(exercise.role)}
          </Text>
          <Text className="text-base font-semibold text-on-light dark:text-white" nativeID={`${id}-name`} testID={`${id}-name`}>
            {exercise.name}
          </Text>
          <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-plan`} testID={`${id}-plan`}>
            Plan: {plannedExerciseLabel(exercise.planned)}{extras.length ? ` · ${extras.join(' · ')}` : ''}
          </Text>
        </View>
        <ComplianceBadge idPrefix={id} pct={exercise.compliancePct} />
      </View>
      {exercise.sets.map((set) => (
        <SetRow hideCompliance={hasSingleRealSet} idPrefix={id} isWide={isWide} key={`${set.setNumber}-${set.extra}`} planned={plannedSet} set={set} />
      ))}
    </View>
  );
}

function SessionComparisonContent() {
  const router = useRouter();
  const colors = useThemeColors();
  const isNarrowWeb = useIsNarrowWeb();
  const isWide = isWeb && !isNarrowWeb;
  const { sessionInstanceId, athleteUserId } = useLocalSearchParams();
  const { comparison, loading, error, refetch } = useSessionComparison(sessionInstanceId, { athleteUserId });
  const { refreshing, onRefresh } = usePullToRefresh(() => refetch());

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/training-comparison'));
  const schedule = comparison ? formatSchedule(comparison.startedAt, comparison.endedAt) : null;
  const notFound = error?.status === 404;

  return (
    <PageReveal idPrefix="session-comparison-page-reveal">
    <ScrollView
      className="flex-1 bg-paper dark:bg-ink"
      contentContainerClassName="px-4 py-6"
      nativeID="session-comparison-scroll"
      refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.accent} /> : undefined}
      showsVerticalScrollIndicator={false}
      testID="session-comparison-scroll"
    >
      <ScreenCard maxWidthClassName="max-w-[1000px]" nativeID="session-comparison-container" testID="session-comparison-container">
        <ScreenHeader
          actions={comparison ? (
            <ComparisonExportButtons
              buildCsv={() => buildSessionComparisonCsv(comparison)}
              buildPdfHtml={() => buildSessionComparisonHtml(comparison)}
              fileBaseName={sessionComparisonFileName(comparison, '').replace(/\.$/, '')}
              idPrefix="session-comparison-export"
            />
          ) : null}
          backLabel="Comparación"
          idPrefix="session-comparison"
          onBack={goBack}
          title="Plan y realidad"
        />

        {loading ? (
          <SkeletonPulse className="gap-4" nativeID="session-comparison-loading" testID="session-comparison-loading">
            <View className="rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-800 dark:bg-surface" nativeID="session-comparison-loading-summary" testID="session-comparison-loading-summary">
              <SkeletonBlock height={11} width="48%" />
              <SkeletonBlock className="mt-2" height={20} width="64%" />
              <SkeletonBlock className="mt-3" height={12} width="82%" />
              <SkeletonBlock className="mt-2" height={12} width="70%" />
            </View>
            {[0, 1].map((index) => (
              <View className="rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-700 dark:bg-surface" key={index} nativeID={`session-comparison-loading-exercise-${index}`} testID={`session-comparison-loading-exercise-${index}`}>
                <SkeletonBlock height={16} width="58%" />
                <SkeletonBlock className="mt-2" height={11} width="38%" />
                <SkeletonBlock className="mt-3" height={36} />
                <SkeletonBlock className="mt-2" height={36} />
              </View>
            ))}
          </SkeletonPulse>
        ) : error ? (
          <ErrorState idPrefix="session-comparison-error" message={notFound ? 'No encontramos esta sesión. Puede que se haya reasignado o borrado.' : 'No pudimos armar la comparación. Revisá tu conexión y reintentá.'} onRetry={notFound ? undefined : () => refetch()} />
        ) : comparison ? (
          <View className="gap-4" nativeID="session-comparison-content" testID="session-comparison-content">
            <SessionHero
              figure={formatCompliance(comparison.compliancePct)}
              idPrefix="session-comparison"
              label="Cumplimiento"
              name={comparison.sessionName}
              note={`${formatComparisonDate(comparison.date)}${schedule ? `, ${schedule}` : ''}. ${sessionStatusLabel(comparison.status)}.`}
              scope={[comparison.teamName, comparison.groupName, comparison.kinds.map(kindLabel).join(', ')]}
            />
            <FigureStrip
              className="-mt-1"
              idPrefix="session-comparison-totals"
              items={[
                { id: 'duration', label: 'Duración', value: formatClock(comparison.totals.actualDurationMs ?? 0), detail: comparison.totals.plannedDurationMs != null ? `Plan: ${formatClock(comparison.totals.plannedDurationMs)}` : null },
                { id: 'distance', label: 'Distancia', value: comparison.totals.plannedDistanceM == null && comparison.totals.actualDistanceM === 0 ? 'No aplica' : formatMeters(comparison.totals.actualDistanceM ?? 0), detail: comparison.totals.plannedDistanceM != null ? `Plan: ${formatMeters(comparison.totals.plannedDistanceM)}` : null },
                { id: 'sets', label: 'Series completadas', value: `${comparison.totals.completedSets}/${comparison.totals.plannedSets}`, detail: [comparison.totals.skippedSets ? `${comparison.totals.skippedSets} ${comparison.totals.skippedSets === 1 ? 'salteada' : 'salteadas'}` : null, comparison.totals.unregisteredSets ? `${comparison.totals.unregisteredSets} sin registro` : null].filter(Boolean).join(', ') || null },
              ]}
            />

            {comparison.exercises.map((exercise, index) => (
              <ExerciseCard exercise={exercise} index={index} isWide={isWide} key={exercise.exerciseInstanceId} />
            ))}
          </View>
        ) : null}
      </ScreenCard>
    </ScrollView>
    </PageReveal>
  );
}

export function SessionComparisonScreen() {
  return (
    <RequireAuth>
      <SessionComparisonContent />
    </RequireAuth>
  );
}
