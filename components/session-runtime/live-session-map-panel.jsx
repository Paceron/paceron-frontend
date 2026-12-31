import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { haversineMeters } from '../../utils/distance.js';
import { LiveTrajectoryMap } from './live-trajectory-map';

// Botón redondo sobre un mapa. `active` es un estado prendido, no una acción.
export function MapButton({ id, icon, label, onPress, active = false, disabled = false }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled, selected: active }}
      aria-pressed={active}
      className={`h-12 w-12 items-center justify-center rounded-full border ${active ? 'border-primary bg-primary' : 'border-line-strong-light bg-surface-light active:bg-surface-light-3 dark:border-slate-600 dark:bg-surface dark:active:bg-surface-3'} ${disabled ? 'opacity-60' : ''}`}
      disabled={disabled}
      nativeID={id}
      onPress={onPress}
      testID={id}
    >
      <MaterialCommunityIcons color={active ? '#111518' : colors.onSurface} name={icon} size={24} />
    </Pressable>
  );
}

function MapNote({ id, label, busy = false }) {
  const colors = useThemeColors();
  return (
    <View className="flex-row items-center gap-2 self-start rounded-full bg-surface-light px-3 py-1.5 dark:bg-surface" nativeID={id} testID={id}>
      {busy ? <ActivityIndicator color={colors.accent} size="small" /> : null}
      <Text accessibilityLiveRegion="polite" className="text-[13px] font-semibold text-on-light dark:text-slate-200" nativeID={`${id}-label`} testID={`${id}-label`}>{label}</Text>
    </View>
  );
}

// El mapa de la sesión en vivo, para entrenamientos y para competencias de ruta.
// Sigue a quien corre hasta que mueve el mapa con el dedo; el botón de la mira
// vuelve a seguirlo. `badge` es lo que cada pantalla quiera decir arriba a la
// izquierda. Sin `referenceRoute` marca el inicio y, al terminar, el final.
export function LiveSessionMapPanel({
  tracePoints,
  currentUserPhotoUrl,
  currentUserInitials,
  finished = false,
  fullscreen = false,
  onToggleFullscreen,
  gpsEnabled = true,
  referenceRoute = null,
  followFromStart = true,
  waitingLabel = 'Buscando tu posición…',
  badge = null,
}) {
  const [following, setFollowing] = useState(followFromStart);

  const lastPoint = tracePoints?.[tracePoints.length - 1] ?? null;
  // En el lugar de partida, la marca de inicio taparía la foto.
  const first = tracePoints?.[0] ?? null;
  const startPoint = first && haversineMeters(first.latitude, first.longitude, lastPoint.latitude, lastPoint.longitude) > 25 ? first : null;
  const endPoint = finished ? lastPoint : null;
  const ownRoute = {
    type: 'LineString',
    coordinates: startPoint
      ? [[startPoint.longitude, startPoint.latitude], ...(endPoint ? [[endPoint.longitude, endPoint.latitude]] : [])]
      : [],
  };
  const currentPosition = finished ? null : lastPoint;
  const canFollow = currentPosition != null;

  return (
    <View className="flex-1 overflow-hidden" nativeID="live-session-map-panel" testID="live-session-map-panel">
      <LiveTrajectoryMap
        currentPosition={currentPosition}
        currentUserInitials={currentUserInitials}
        currentUserPhotoUrl={currentUserPhotoUrl}
        followUser={following && canFollow}
        hideReferenceLine={referenceRoute == null}
        onUserMoveMap={() => setFollowing(false)}
        referenceRoute={referenceRoute ?? ownRoute}
        traveledPoints={tracePoints ?? []}
      />
      <View className="absolute left-3 right-[72px] top-3 gap-2" nativeID="live-session-map-panel-notes" pointerEvents="box-none" testID="live-session-map-panel-notes">
        {badge}
        {finished ? null : !gpsEnabled ? <MapNote id="live-session-map-panel-gps-off" label="Sin GPS: no se registra el recorrido" /> : canFollow || !waitingLabel ? null : <MapNote busy id="live-session-map-panel-gps-waiting" label={waitingLabel} />}
      </View>
      <View className="absolute right-3 top-3 gap-2" nativeID="live-session-map-panel-buttons" testID="live-session-map-panel-buttons">
        {onToggleFullscreen ? <MapButton icon={fullscreen ? 'arrow-collapse' : 'arrow-expand'} id="live-session-map-panel-fullscreen-button" label={fullscreen ? 'Achicar el mapa' : 'Agrandar el mapa'} onPress={onToggleFullscreen} /> : null}
        {finished || !gpsEnabled ? null : <MapButton active={following && canFollow} disabled={!canFollow} icon={following && canFollow ? 'crosshairs-gps' : 'crosshairs'} id="live-session-map-panel-recenter-button" label="Centrar el mapa en mi posición" onPress={() => setFollowing(true)} />}
      </View>
    </View>
  );
}
