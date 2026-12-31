import { useEffect, useMemo, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Camera, GeoJSONSource, Layer, Map, Marker } from '@maplibre/maplibre-react-native';
import { mapStyleFor } from '../../config/maps.js';
import { useThemeMode } from '../../providers/theme-provider.jsx';
import { computeBounds, expandBounds, hasBoundsArea } from '../../utils/map-bounds.js';
import { ROUTE_MARKER_META } from '../../utils/route-marker-meta.js';
import { AvatarPicker } from '../shared/avatar-picker.jsx';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const DEFAULT_CENTER = { lat: -34.6037, lng: -58.3816 };
// Mismo ancho de banda que RouteMarker en route-map-preview.jsx -- sin esto
// la etiqueta (absolute, no cuenta para el ancho intrínseco del Marker) se
// aplasta contra el ancho del dot (~18px), texto invisible aunque el fondo
// de color sí se vea (bug ya documentado ahí).
const LABEL_BAND_WIDTH = 200;
// Mismo criterio que DOT_HIT_PADDING_TOP en route-map-preview.jsx: padding
// solo arriba agranda la zona de toque sin mover el dot respecto de la
// coordenada real (`anchor="bottom"` ancla contra el borde inferior).
const DOT_HIT_PADDING_TOP = 14;

// Marcador con tooltip por tap -- mismo patrón que RouteMarker en
// route-map-preview.jsx, simplificado (label fijo, sin resolución de
// dirección -- acá no hace falta abrir Google Maps desde el tooltip).
// El dot pasa a tener un ícono adentro (pedido real 2026-10-24) --
// agrandado de 14 a 22px para que el ícono entre legible, mismo color
// de fondo que antes.
function TrajectoryMarker({ point, meta, idPrefix, active, onToggle, labelBelow }) {
  return (
    <Marker anchor="bottom" id={idPrefix} lngLat={point} onPress={onToggle}>
      <View className="items-center" nativeID={idPrefix} style={{ width: LABEL_BAND_WIDTH, paddingTop: DOT_HIT_PADDING_TOP }} testID={idPrefix}>
        <View
          className="items-center justify-center"
          nativeID={`${idPrefix}-dot`}
          style={{ backgroundColor: meta.color, borderColor: '#ffffff', borderRadius: 11, borderWidth: 2, height: 22, width: 22 }}
          testID={`${idPrefix}-dot`}
        >
          <MaterialCommunityIcons color="#ffffff" name={meta.icon} size={12} />
        </View>
        {active && (
          <View className="absolute left-0 right-0 items-center" nativeID={`${idPrefix}-label-wrap`} style={labelBelow ? { top: DOT_HIT_PADDING_TOP + 26 } : { bottom: 26 }} testID={`${idPrefix}-label-wrap`}>
            <View className="rounded-md px-2 py-1" nativeID={`${idPrefix}-label`} style={{ backgroundColor: meta.color }} testID={`${idPrefix}-label`}>
              <Text className="text-xs font-semibold text-white" nativeID={`${idPrefix}-label-text`} numberOfLines={1} testID={`${idPrefix}-label-text`}>{meta.label}</Text>
            </View>
          </View>
        )}
      </View>
    </Marker>
  );
}

// Marcador de "acá estoy" -- avatar de solo lectura (sin onPick/onRemove),
// mismo componente que el resto de la app usa para fotos ajenas. Borde
// blanco para distinguirse del fondo del mapa, mismo criterio que los
// dots de inicio/fin. Tamaño (24, bajado de 32 -- pedido real 2026-10-25)
// para que matchee con esos dots (22px + 2px de borde).
function CurrentPositionMarker({ point, photoUrl, initials }) {
  return (
    <Marker anchor="center" id="live-trajectory-map-current-position" lngLat={point}>
      <View className="overflow-hidden rounded-full border-2 border-white bg-tonal" nativeID="live-trajectory-map-current-position-ring" style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.3, shadowRadius: 3 }} testID="live-trajectory-map-current-position-ring">
        <AvatarPicker accessibilityLabel="Tu posición actual" fallbackIcon="account" idPrefix="live-trajectory-map-current-position-avatar" initials={initials} size={24} uri={photoUrl} />
      </View>
    </Marker>
  );
}

// Mapa real con la trayectoria recorrida (y opcionalmente una ruta de
// referencia marcada) -- diseñado genérico a propósito (Spec 4c): esta
// spec solo lo usa para intentos de competencia de ruta, pero no le
// hardcodea nada de ese dominio (el caller decide si pasa `referenceRoute`
// o no). Pensado para reusarse en la mejora futura de "trayectoria de toda
// la sesión" (sin ruta de referencia, solo lo recorrido).
//
// `data` (no `shape`) en GeoJSONSource y `padding` como objeto (no número)
// en Camera -- ver CLAUDE.md, sección maplibre-react-native, para el crash
// nativo real que motivó encontrar estos dos bugs en route-map-preview.jsx
// (mismo componente de librería).
//
// Llena su contenedor (`h-full w-full`, el `Map` con `flex: 1`) en vez de
// forzar una altura fija -- bug real 2026-10-19: el caller decide cuánto
// espacio darle (antes 256px fijos, pensados para convivir con un
// cronómetro gigante que ya no existe en los callers reales de hoy).
// Estilo "limpio" (`mapStyleFor`, claro u oscuro según el tema) para que
// coincida con route-map-preview.jsx/route-draw-picker.jsx -- antes usaba
// el estilo con más detalle visual, pedido real: "el estilo del mapa debe
// ser limpio como los demás casos". Markers de inicio/fin de
// `referenceRoute` (dot simple, sin tooltip -- esto es una vista en vivo o
// un resumen estático, no necesita tap-to-toggle) -- antes no tenía
// ninguno, bug real reportado.
//
// `currentPosition`/`currentUserPhotoUrl`/`currentUserInitials` (pedido
// real 2026-10-24) -- ícono de "acá estoy" con la foto de perfil del
// usuario, fallback a iniciales. `currentPosition` ya viene SUAVIZADO
// (ver utils/distance.js#smoothGpsPoint) por el caller -- este
// componente no sabe ni le importa de dónde salió el punto, solo lo
// dibuja.
export function LiveTrajectoryMap({ traveledPoints, referenceRoute, currentPosition, currentUserPhotoUrl, currentUserInitials, hideReferenceLine = false, followUser = false, onUserMoveMap, onMapTouchStart, onMapTouchEnd, interactive = true }) {
  const { colorScheme } = useThemeMode();
  const cameraRef = useRef(null);
  const [activeMarker, setActiveMarker] = useState(null);
  // Mismo guard que RouteMapPreview -- Marker.onPress no consume el tap
  // para el Map.onPress de abajo (los dos disparan para el mismo toque),
  // así que sin esto el tap-afuera-cierra se come su propio toggle.
  const suppressMapCloseRef = useRef(false);
  const handleMarkerToggle = (id) => {
    suppressMapCloseRef.current = true;
    setActiveMarker((v) => (v === id ? null : id));
  };

  const traveledGeojson = {
    type: 'Feature',
    geometry: { type: 'LineString', coordinates: (traveledPoints ?? []).map((p) => [p.longitude, p.latitude]) },
    properties: {},
  };

  const boundsSource = [
    ...(traveledPoints ?? []),
    ...(referenceRoute?.coordinates ?? []).map(([lng, lat]) => ({ latitude: lat, longitude: lng })),
  ];
  const bounds = computeBounds(boundsSource);
  const initialCenter = traveledPoints?.[0]
    ? [traveledPoints[0].longitude, traveledPoints[0].latitude]
    : [DEFAULT_CENTER.lng, DEFAULT_CENTER.lat];
  const referenceCoords = referenceRoute?.coordinates ?? [];
  // Mitad norte de los bounds -- mismo criterio que RouteMarker en
  // route-map-preview.jsx para decidir si la etiqueta crece hacia arriba o
  // abajo sin cortarse contra el borde de la preview. bounds es
  // [west, south, east, north].
  const midLat = bounds ? (bounds[1] + bounds[3]) / 2 : null;
  const startLabelBelow = midLat != null && referenceCoords[0] ? referenceCoords[0][1] > midLat : false;
  const endLabelBelow = midLat != null && referenceCoords[referenceCoords.length - 1] ? referenceCoords[referenceCoords.length - 1][1] > midLat : false;
  // useMemo (no un literal plano) -- un array nuevo en cada render, aunque
  // lat/lng no cambien, haría que los dos efectos de abajo (foco inicial y
  // el de seguir al corredor) lo vean como "cambiado" en cada render y disparen de
  // más (warning real de exhaustive-deps, no solo cosmético acá: el efecto
  // de foco inicial de abajo depende de esto para no repetirse).
  const currentPositionLngLat = useMemo(
    () => (currentPosition ? [currentPosition.longitude, currentPosition.latitude] : null),
    // Deliberadamente lat/lng sueltos, no el objeto `currentPosition`
    // entero -- el caller reconstruye ese objeto en cada punto GPS nuevo,
    // así que memoizar contra la referencia completa anularía el propósito
    // (un array "nuevo" en cada GPS fix de nuevo, el problema que esto
    // existe para evitar).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currentPosition?.longitude, currentPosition?.latitude]
  );

  // La cámara se mueve recién con el mapa cargado y desde un efecto: una orden
  // dada antes, o adentro de `onDidFinishLoadingMap`, el módulo nativo la pierde
  // y el mapa quedaba en el centro por defecto.
  const [mapReady, setMapReady] = useState(false);
  const didInitialFitRef = useRef(false);
  const wasFollowingRef = useRef(false);

  // Encuadre inicial, una sola vez: la ruta entera si hay, o el corredor.
  useEffect(() => {
    if (!mapReady || didInitialFitRef.current) return;
    if (hasBoundsArea(bounds)) {
      didInitialFitRef.current = true;
      cameraRef.current?.fitBounds(bounds, { duration: 0, padding: { bottom: 40, left: 40, right: 40, top: 40 } });
    } else if (currentPositionLngLat) {
      didInitialFitRef.current = true;
      cameraRef.current?.flyTo({ center: currentPositionLngLat, duration: 400, zoom: 16.5 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, currentPositionLngLat]);

  // Límite de la zona navegable, para no perderse por el mundo. Sale del punto de
  // partida y de la ruta, no de cada punto nuevo, y se pone después del encuadre:
  // cambiarlo cancela el movimiento de cámara que esté en curso.
  const [fitted, setFitted] = useState(false);
  const hasPlace = bounds != null;
  useEffect(() => {
    if (!mapReady || !hasPlace || fitted) return undefined;
    const timer = setTimeout(() => setFitted(true), 1200);
    return () => clearTimeout(timer);
  }, [fitted, hasPlace, mapReady]);
  const firstPoint = traveledPoints?.[0] ?? null;
  const maxBounds = useMemo(() => {
    if (!fitted) return undefined;
    const base = computeBounds([
      ...(firstPoint ? [firstPoint] : []),
      ...(referenceRoute?.coordinates ?? []).map(([lng, lat]) => ({ latitude: lat, longitude: lng })),
    ]);
    return base ? expandBounds(base, { marginRatio: 3, minMarginMeters: 20000 }) : undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitted]);

  // Seguir al corredor: la cámara acompaña cada punto nuevo. Se corta cuando
  // mueve el mapa con el dedo (`onUserMoveMap`) y vuelve con el botón, así no
  // compite con quien está explorando el recorrido.
  useEffect(() => {
    if (!mapReady || !currentPositionLngLat) return;
    const starting = followUser && !wasFollowingRef.current;
    wasFollowingRef.current = followUser;
    if (!followUser) return;
    if (starting) cameraRef.current?.flyTo({ center: currentPositionLngLat, duration: 500, zoom: 16.5 });
    else cameraRef.current?.easeTo({ center: currentPositionLngLat, duration: 450 });
  }, [currentPositionLngLat, followUser, mapReady]);

  return (
    <View
      className="h-full w-full overflow-hidden rounded-2xl border-2 border-line-light dark:border-slate-800"
      nativeID="live-trajectory-map-wrapper"
      onTouchCancel={onMapTouchEnd}
      onTouchEnd={onMapTouchEnd}
      onTouchStart={onMapTouchStart}
      testID="live-trajectory-map-wrapper"
    >
      <Map
        attribution={false}
        // `interactive` (pedido real 2026-11-08, mismo prop y mismo
        // mecanismo que ya usa RouteMapPreview): el mapa de la trayectoria
        // de una serie ya cerrada (SeriesTrajectoryMap) es una vista de
        // solo lectura con el encuadre fijo (fitBounds de abajo) -- no
        // tiene sentido poder arrastrarlo/pellizcarlo, y arrastrarlo
        // corría contra el scroll de la pantalla de revisión que lo
        // contiene. Default `true` preserva el comportamiento de los
        // demás callers (sesión/intento en vivo), que sí necesitan
        // explorar la trayectoria mientras corren.
        doubleTapHoldZoom={interactive}
        doubleTapZoom={interactive}
        dragPan={interactive}
        logo={false}
        mapStyle={mapStyleFor(colorScheme)}
        nativeID="live-trajectory-map"
        // El encuadre es imperativo y no un `bounds` en `<Camera>`: ahí se
        // vuelve a mandar en cada render y pelea con el zoom de la persona.
        onDidFinishLoadingMap={() => setMapReady(true)}
        onRegionWillChange={(event) => { if (event.nativeEvent.userInteraction) onUserMoveMap?.(); }}
        onPress={() => {
          if (suppressMapCloseRef.current) { suppressMapCloseRef.current = false; return; }
          setActiveMarker(null);
        }}
        style={{ flex: 1 }}
        testID="live-trajectory-map"
        touchPitch={interactive}
        touchRotate={interactive}
        touchZoom={interactive}
      >
        {/* minZoom explícito de nuevo -- pedido real 2026-10-21 (3ra vuelta):
            con el pan ya acotado por maxBounds, el zoom-out seguía sin
            límite ("hasta ver el mapa del mundo completo"). A diferencia de
            maplibre-gl en web, que deriva un minZoom efectivo del tamaño de
            maxBounds, el SDK nativo de maplibre-react-native SOLO usa
            maxBounds para limitar el centro de la cámara -- no toca el
            zoom. Sin minZoom propio, no hay ningún límite de zoom-out en
            absoluto. 12, no 10 -- valor cercano al que el maxBounds (mismo
            margen que el de arriba) ya termina clampeando de forma natural
            en la versión web, para que las dos plataformas se sientan
            parecidas. */}
        <Camera initialViewState={{ center: initialCenter, zoom: 14 }} maxBounds={maxBounds} maxZoom={18} minZoom={12} ref={cameraRef} />
        {!hideReferenceLine && referenceCoords.length > 1 && (
          <GeoJSONSource data={{ type: 'Feature', geometry: referenceRoute, properties: {} }} id="live-trajectory-map-reference-source">
            <Layer id="live-trajectory-map-reference-layer" style={{ lineColor: '#94a3b8', lineWidth: 3, lineDasharray: [2, 2] }} type="line" />
          </GeoJSONSource>
        )}
        {traveledPoints?.length > 1 && (
          <GeoJSONSource data={traveledGeojson} id="live-trajectory-map-traveled-source">
            <Layer id="live-trajectory-map-traveled-layer" style={{ lineColor: '#8cc63e', lineWidth: 4 }} type="line" />
          </GeoJSONSource>
        )}
        {referenceCoords.length >= 1 && (
          <TrajectoryMarker
            active={activeMarker === 'start'}
            idPrefix="live-trajectory-map-start-marker"
            labelBelow={startLabelBelow}
            meta={ROUTE_MARKER_META.start}
            onToggle={() => handleMarkerToggle('start')}
            point={referenceCoords[0]}
          />
        )}
        {referenceCoords.length >= 2 && (
          <TrajectoryMarker
            active={activeMarker === 'end'}
            idPrefix="live-trajectory-map-end-marker"
            labelBelow={endLabelBelow}
            meta={ROUTE_MARKER_META.end}
            onToggle={() => handleMarkerToggle('end')}
            point={referenceCoords[referenceCoords.length - 1]}
          />
        )}
        {currentPositionLngLat && (
          <CurrentPositionMarker initials={currentUserInitials} photoUrl={currentUserPhotoUrl} point={currentPositionLngLat} />
        )}
      </Map>
    </View>
  );
}
