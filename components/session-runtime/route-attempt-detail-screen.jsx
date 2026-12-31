import { Text, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { ErrorState } from '../shared/error-state.jsx';
import { SkeletonBlock, SkeletonPulse } from '../shared/skeleton.jsx';
import { FigureStrip } from '../shared/figure-strip.jsx';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { RequireAuth } from '../guards/require-auth.jsx';
import { useAttemptDetail } from '../../hooks/use-attempt-detail.js';
import { useTeam } from '../../hooks/use-teams.js';
import { useUser } from '../../hooks/use-user.js';
import { formatMeters } from '../../utils/distance.js';
import { formatStopwatch } from '../../utils/time.js';
import { LiveTrajectoryMap } from './live-trajectory-map';
import { ScreenCard } from '../shared/screen-card.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { Button } from '../shared/button.jsx';

const pad2 = (n) => String(n).padStart(2, '0');
// % de cumplimiento (tiempo dentro del radio de aceptación) desde el que se
// considera "cumplido" -- pedido real 2026-10-21, reemplaza el criterio
// anterior (distancia lograda vs. esperada con tolerancia del 5%): más fiel
// a qué tan apegado estuvo el corredor a la ruta marcada, no solo si
// completó una distancia similar por cualquier camino.
const COMPLIANCE_MET_THRESHOLD = 90;

// Local, no el `formatPace` de leaderboard-metric-format.js -- pedido real
// 2026-10-21: "ritmo no tiene bien la unidad min/km" (ese formatter da
// "6:13 /km", sin el "min" que aclara qué es el número de la izquierda).
// No se toca el formatter compartido para no alterar el leaderboard, que
// nadie pidió cambiar.
function formatPaceMinPerKm(minutesPerKm) {
  if (minutesPerKm == null || !Number.isFinite(minutesPerKm)) return 'Sin dato';
  const totalSeconds = Math.round(minutesPerKm * 60);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')} por km`;
}

// Timestamp completo DD/MM/AAAA HH:mm -- mismo patrón sin exportar que
// `formatDayTime` en session-review-screen.jsx, no hay un formatter
// exportado para esto (solo para fecha sola YYYY-MM-DD).
function formatAttemptDate(iso) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

// Pantalla de detalle de un intento de competencia de ruta -- genérica
// (busca por competitionId+athleteUserId, no asume "el único intento" ni
// "el que recién terminó"), multiplataforma, reusable fuera del flujo
// post-intento (ver ranking de la competencia, cualquier participante es
// visible con el mismo criterio que el ranking ya usa). Reemplaza a
// route-attempt-result-screen.jsx. Sin SafeAreaView/shell propio -- vive
// bajo app/(tabs)/, que ya envuelve con AppWebShell/AppMobileShell.
//
// Layout sin scroll -- pedido real 2026-10-21: columna con el mapa en
// `flex-1` (toma el alto que las stats, de alto fijo/natural, no usan) en
// vez de un ScrollView que dejaba medio mapa vacío y un espacio enorme
// debajo. Mismo esquema en mobile y web.
function RouteAttemptDetailScreenContent() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const retry = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['attempt-detail-runner-session'] }),
    queryClient.invalidateQueries({ queryKey: ['attempt-detail-feedback'] }),
  ]);
  const params = useLocalSearchParams();
  const detail = useAttemptDetail({
    competitionId: params.competitionId,
    athleteUserId: params.athleteUserId,
    setId: params.setId,
    distanceMeters: params.distanceMeters,
    durationMs: params.durationMs,
    startedAt: params.startedAt,
    // Gap 36 -- presente solo cuando se navega desde AttemptsListModal (un
    // intento puntual, no necesariamente el mejor); ausente desde el
    // ranking, que sigue resolviendo el mejor intento del atleta por su
    // cuenta (ver hooks/use-attempt-detail.js).
    sessionInstanceId: params.sessionInstanceId,
  });
  const { team } = useTeam(detail.teamId);
  const { user: athlete } = useUser(params.athleteUserId);
  const athleteName = athlete ? `${athlete.name ?? ''} ${athlete.surname ?? ''}`.trim() : null;

  const justFinished = Boolean(params.setId);
  const attemptDate = formatAttemptDate(detail.startedAt);
  const met = detail.complianceRatio != null ? detail.complianceRatio >= COMPLIANCE_MET_THRESHOLD : null;
  const paceMinPerKm = detail.durationMs > 0 && detail.distanceMeters > 0
    ? (detail.durationMs / 60_000) / (detail.distanceMeters / 1000)
    : null;

  // Dos caminos de entrada distintos, pedido real 2026-10-23: "volver"
  // tiene que preservar la posición/modal anterior cuando corresponde, no
  // siempre aterrizar en una vista de competencias en blanco.
  //
  // - Abierto desde el ranking/modal de intentos (NO justFinished): el
  //   team-detail YA está en el stack, un paso atrás (esta pantalla se
  //   llegó con `router.push`). `router.back()` vuelve a ESA instancia --
  //   mismo scroll, mismo estado de React -- en vez de `replace`, que
  //   descartaba esa instancia y montaba una nueva en blanco (bug real:
  //   perdía la posición y cualquier modal que hubiera estado abierto).
  // - Recién terminado (justFinished): se llegó acá vía pre-start → en
  //   vivo (con un `replace` intermedio, ver route-attempt-live-screen.jsx),
  //   así que `back()` aterrizaría en el pre-start, no en competencias. No
  //   hay "posición anterior" real que preservar en este camino (el
  //   usuario estaba corriendo, no navegando la lista) -- sigue yendo
  //   directo al tab, como antes.
  const goToCompetitions = () => {
    if (justFinished) {
      if (detail.teamId) {
        router.replace({ pathname: `/teams/${detail.teamId}`, params: { tab: 'competencias' } });
      } else {
        router.back();
      }
      return;
    }
    router.back();
  };

  return (
    <View className="flex-1 bg-paper dark:bg-ink" nativeID="route-attempt-detail-screen-root" testID="route-attempt-detail-screen-root">
      <PageReveal idPrefix="route-attempt-detail-page-reveal">
      <ScreenCard nativeID="route-attempt-detail-screen-container" style={{ flex: 1 }} testID="route-attempt-detail-screen-container">
      <ScreenHeader
        backLabel="Competencia"
        idPrefix="route-attempt-detail-screen"
        onBack={justFinished ? undefined : goToCompetitions}
        subtitle={[athleteName, team?.name, attemptDate].filter(Boolean).join(' · ') || null}
        title={justFinished ? '¡Terminaste!' : 'Intento'}
      />

      {detail.loading && (
        <SkeletonPulse className="flex-1 gap-3" nativeID="route-attempt-detail-screen-loading" testID="route-attempt-detail-screen-loading">
          <SkeletonBlock height={96} width="100%" />
          <SkeletonBlock height={260} width="100%" />
        </SkeletonPulse>
      )}

      {!detail.loading && detail.status === 'pending' && (
        <View className="flex-1 justify-center" nativeID="route-attempt-detail-screen-pending" testID="route-attempt-detail-screen-pending">
          <ErrorState idPrefix="route-attempt-detail-screen-pending-state" message="Este intento todavía no terminó o no se sincronizó." onRetry={retry} />
        </View>
      )}

      {!detail.loading && detail.status === 'not_found' && (
        <View className="flex-1 items-center justify-center" nativeID="route-attempt-detail-screen-not-found" testID="route-attempt-detail-screen-not-found">
          <Text className="text-center text-sm text-muted-light dark:text-slate-400" nativeID="route-attempt-detail-screen-not-found-label" testID="route-attempt-detail-screen-not-found-label">
            Este participante no tiene un intento registrado en esta competencia.
          </Text>
        </View>
      )}

      {!detail.loading && (detail.status === 'local' || detail.status === 'synced') && (
        <View className="flex-1 gap-3" nativeID="route-attempt-detail-screen-content" testID="route-attempt-detail-screen-content">
          <FigureStrip
            className=""
            emphasis
            idPrefix="route-attempt-detail-screen-figures"
            items={[
              { id: 'compliance', label: 'Cumplimiento', value: detail.complianceRatio != null ? `${Math.round(detail.complianceRatio)} %` : 'Sin dato', detail: met == null ? null : met ? 'Ruta completa' : `Hace falta ${COMPLIANCE_MET_THRESHOLD} % para completarla` },
              { id: 'distance', label: 'Recorrido', value: formatMeters(detail.distanceMeters ?? 0), detail: detail.expectedMeters != null ? `de ${formatMeters(detail.expectedMeters)}` : null },
              { id: 'duration', label: 'Tiempo', value: formatStopwatch(detail.durationMs ?? 0) },
              { id: 'pace', label: 'Ritmo', value: formatPaceMinPerKm(paceMinPerKm) },
            ]}
          />

          <View className="flex-1 w-full" nativeID="route-attempt-detail-screen-map-wrap" testID="route-attempt-detail-screen-map-wrap">
            <LiveTrajectoryMap referenceRoute={detail.referenceRoute} traveledPoints={detail.traveledPoints} />
          </View>
        </View>
      )}

      {justFinished && (
        <Button
          className="mt-3"
          icon="check"
          idPrefix="route-attempt-detail-screen-close-button"
          label="Listo"
          level="primary"
          onPress={goToCompetitions}
          size="lg"
        />
      )}
      </ScreenCard>
      </PageReveal>
    </View>
  );
}

export function RouteAttemptDetailScreen() {
  return (
    <RequireAuth>
      <RouteAttemptDetailScreenContent />
    </RequireAuth>
  );
}
