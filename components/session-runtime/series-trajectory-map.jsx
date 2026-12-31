import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useThemeColors } from '../../theme/colors.js';
import { getWorkoutFeedbackPoints } from '../../services/runnerSession.js';
import { LiveTrajectoryMap } from './live-trajectory-map';
import { Button } from '../shared/button.jsx';

// Mapa de una serie ya registrada. Los puntos se piden recién al abrirla (GET
// /workout-feedback/:id/points): la lista de feedback solo trae `points_count`.
//
// `hideReferenceLine` siempre activo -- no hay "ruta planificada" que
// mostrar acá, solo lo que pasó. Inicio Y fin SIEMPRE presentes (a
// diferencia del mapa en vivo de las pantallas de sesión, acá la serie ya
// terminó, nunca hay un "todavía no se sabe el fin"). Sin `currentPosition`
// -- no hay avatar de posición en vivo, es historial. `interactive={false}`
// (pedido real 2026-11-08) -- vista de solo lectura con el encuadre fijo
// sobre la trayectoria, sin poder arrastrarla/pellizcarla (competía con el
// scroll de la pantalla de revisión que la contiene).
export function SeriesTrajectoryMap({ feedbackId, pointsCount, onMapTouchStart, onMapTouchEnd }) {
  const colors = useThemeColors();
  const [state, setState] = useState({ loading: false, points: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!feedbackId || !pointsCount) return;
    let cancelled = false;
    setState({ loading: true, points: null, error: null });
    getWorkoutFeedbackPoints(feedbackId)
      .then((res) => {
        if (cancelled) return;
        setState({ loading: false, points: res?.data ?? [], error: null });
      })
      .catch((error) => {
        if (cancelled) return;
        setState({ loading: false, points: null, error });
      });
    return () => {
      cancelled = true;
    };
  }, [feedbackId, pointsCount, attempt]);

  if (!pointsCount) {
    return (
      <View className="mt-3" nativeID="session-review-trajectory" testID="session-review-trajectory">
        <Text className="text-xs text-muted-light dark:text-slate-400" nativeID="session-review-trajectory-empty" testID="session-review-trajectory-empty">
          Esta serie se registró sin GPS, no hay trayectoria para dibujar.
        </Text>
      </View>
    );
  }

  if (state.loading) {
    return (
      <View className="items-center justify-center py-10" nativeID="session-review-trajectory-loading" testID="session-review-trajectory-loading">
        <ActivityIndicator color={colors.accent} size="small" />
      </View>
    );
  }

  if (state.error || !state.points || state.points.length < 2) {
    return (
      <View className="mt-3" nativeID="session-review-trajectory-error" testID="session-review-trajectory-error">
        <Text className="text-xs text-amber-700 dark:text-amber-400" nativeID="session-review-trajectory-error-label" testID="session-review-trajectory-error-label">
          No pudimos dibujar la trayectoria.
        </Text>
        <Button className="mt-2 self-start" icon="refresh" idPrefix="session-review-trajectory-retry" label="Reintentar" onPress={() => setAttempt((v) => v + 1)} size="sm" />
      </View>
    );
  }

  const startPoint = state.points[0];
  const endPoint = state.points[state.points.length - 1];
  const referenceRoute = {
    type: 'LineString',
    coordinates: [
      [startPoint.longitude, startPoint.latitude],
      [endPoint.longitude, endPoint.latitude],
    ],
  };

  return (
    <View className="mt-3 h-60" nativeID="session-review-trajectory" testID="session-review-trajectory">
      <LiveTrajectoryMap hideReferenceLine interactive={false} onMapTouchEnd={onMapTouchEnd} onMapTouchStart={onMapTouchStart} referenceRoute={referenceRoute} traveledPoints={state.points} />
    </View>
  );
}
