import { useCallback, useRef } from 'react';
import * as Location from 'expo-location';

// Sampleo continuo de posición mientras dura una serie. NO pide permisos —
// eso ya se resolvió una sola vez por sesión en el pre-start (ver
// session-pre-start-screen.jsx); si `enabled` es falso, no hace nada.
export function useGpsTracker(enabled) {
  const subscriptionRef = useRef(null);
  const startedRef = useRef(false);
  const generationRef = useRef(0);

  // Punto inicial de la serie (al terminar el countdown). Fallback a
  // lastKnownPosition como en use-location-picker.js. Devuelve null si el
  // GPS no está disponible — la toma sigue sin distancias.
  const getInitialPoint = useCallback(async () => {
    try {
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.BestForNavigation });
      if (position?.coords) {
        return { latitude: position.coords.latitude, longitude: position.coords.longitude, timestamp: position.timestamp };
      }
    } catch {
      // fallthrough al fallback de caché
    }
    try {
      const last = await Location.getLastKnownPositionAsync();
      if (last?.coords) {
        return { latitude: last.coords.latitude, longitude: last.coords.longitude, timestamp: last.timestamp };
      }
    } catch {
      // nada que hacer — sin punto inicial
    }
    return null;
  }, []);

  const stop = useCallback(async () => {
    generationRef.current += 1;
    const subscription = subscriptionRef.current;
    subscriptionRef.current = null;
    startedRef.current = false;
    if (subscription) await subscription.remove();
  }, []);

  const start = useCallback(
    async ({ onPoint } = {}) => {
      if (!enabled || startedRef.current) return;
      startedRef.current = true;
      generationRef.current += 1;
      const generation = generationRef.current;
      try {
        const subscription = await Location.watchPositionAsync(
          {
            // High es el punto medio Deliberado. Antes Balanced (Android
            // estrangula a ~1/seg con radio ~100m → distancia "pegada") y en
            // un intento se probó BestForNavigation con intervalos en 0 (más
            // fresco pero JItter de GPS accumulating: el contador subía solo
            // estando quieto, por eso ahora acceptGpsLeg descarta por accuracy
            // y velocidad). High = alta precisión sin pedir la tasa máxima del
            // hardware, que es la que dispara el ruido.
            accuracy: Location.Accuracy.High,
            // 500ms / 1m: con el suavizado por accuracy (ver utils/distance.js#smoothGpsPoint,
            // que atenúa el ruido de muestras más frecuentes) tiene sentido pedir el
            // doble de densidad que antes para un trazo/ícono más fluidos. Los
            // filtros de acceptGpsLeg siguen siendo la primera barrera para el
            // ruido, el suavizado es la segunda, solo para lo que se dibuja.
            timeInterval: 500,
            distanceInterval: 1,
          },
          (position) => {
            onPoint?.({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              timestamp: position.timestamp,
              // Necesario para el filtro de calidad: sin esto no se puede
              // distinguir "punto preciso" de "punto con radio de 100m".
              accuracy: position.coords.accuracy,
            });
          },
        );
        if (generation !== generationRef.current) {
          await subscription.remove();
          return;
        }
        subscriptionRef.current = subscription;
      } catch {
        // GPS indisponible — se sigue sin distancias (startedRef se resetea
        // para permitir reintentar la próxima serie)
        if (generation === generationRef.current) startedRef.current = false;
      }
    },
    [enabled],
  );

  return { start, stop, getInitialPoint };
}