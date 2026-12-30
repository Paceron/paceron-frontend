import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, TextInput, View } from 'react-native';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { OPENFREEMAP_STYLE_URL } from '../../config/maps.js';
import { useLocationPicker } from '../../hooks/use-location-picker.js';
import { formatAddressLines, getAddressDetailRows } from '../../utils/location-address-format.js';
import { IconTooltip } from './icon-tooltip.jsx';
import { LocationDetailModal } from './location-detail-modal.jsx';

function MiniMap({ lat, lng }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: OPENFREEMAP_STYLE_URL,
      center: [lng, lat],
      zoom: 14,
      interactive: false,
      attributionControl: false,
    });
    new maplibregl.Marker({ color: '#8cc63e' }).setLngLat([lng, lat]).addTo(map);
    // maplibre-gl mide el contenedor en el momento exacto de la
    // construcción -- si el layout flex todavía no terminó de asentar el
    // tamaño final (64px o 144px según variant) en ESE instante, el mapa
    // queda inicializado con un canvas de tamaño incorrecto (a veces 0),
    // vacío hasta que algo más fuerce un resize. `resize()` en el próximo
    // frame lo corrige sin esperar ningún evento de layout externo.
    requestAnimationFrame(() => map.resize());
    return () => map.remove();
  }, [lat, lng]);

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />;
}

// Ver el comentario de la misma función en location-picker.jsx -- se repite
// acá porque es la contraparte web, no hay forma de compartir el bloque
// sin romper el split de plataforma.
function PreviewActions({ colors, hasDetail, onShowDetail, onEdit, onClear, alignEnd, tooltipPosition = 'bottom' }) {
  return (
    <View className={`flex-row items-center gap-1 ${alignEnd ? 'justify-end' : ''}`} nativeID="location-picker-preview-actions" testID="location-picker-preview-actions">
      {hasDetail && (
        <IconTooltip idPrefix="location-picker-preview-detail-button-tooltip" label="Ver detalle" position={tooltipPosition}>
          <Pressable
            accessibilityLabel="Ver detalle"
            className="h-9 w-9 items-center justify-center rounded-full hover:bg-surface-light-3 active:opacity-60 dark:hover:bg-slate-700"
            nativeID="location-picker-preview-detail-button"
            onPress={onShowDetail}
            testID="location-picker-preview-detail-button"
          >
            <MaterialCommunityIcons color={colors.onSurfaceVariant} name="information-outline" size={18} />
          </Pressable>
        </IconTooltip>
      )}
      <IconTooltip idPrefix="location-picker-preview-edit-button-tooltip" label="Cambiar ubicación" position={tooltipPosition}>
        <Pressable
          accessibilityLabel="Cambiar ubicación"
          className="h-9 w-9 items-center justify-center rounded-full hover:bg-surface-light-3 active:opacity-60 dark:hover:bg-slate-700"
          nativeID="location-picker-preview-edit-button"
          onPress={onEdit}
          testID="location-picker-preview-edit-button"
        >
          <MaterialCommunityIcons color={colors.onSurfaceVariant} name="pencil-outline" size={18} />
        </Pressable>
      </IconTooltip>
      <IconTooltip idPrefix="location-picker-preview-clear-button-tooltip" label="Quitar ubicación" position={tooltipPosition}>
        <Pressable
          accessibilityLabel="Quitar ubicación"
          className="h-9 w-9 items-center justify-center rounded-full hover:bg-surface-light-3 active:opacity-60 dark:hover:bg-slate-700"
          nativeID="location-picker-preview-clear-button"
          onPress={onClear}
          testID="location-picker-preview-clear-button"
        >
          <MaterialCommunityIcons color={colors.onSurfaceVariant} name="trash-can-outline" size={18} />
        </Pressable>
      </IconTooltip>
    </View>
  );
}

export function LocationPicker({ value, onChange, variant = 'compact' }) {
  const colors = useThemeColors();
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const picker = useLocationPicker({ value, onChange });
  const [detailVisible, setDetailVisible] = useState(false);
  const addressLines = formatAddressLines(value);
  const hasDetail = getAddressDetailRows(value).length > 0;
  const isCard = variant === 'card';

  useEffect(() => {
    if (!picker.visible || mapRef.current) return;
    const initialCenter = value ? [value.lng, value.lat] : [picker.defaultCenter.lng, picker.defaultCenter.lat];
    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: OPENFREEMAP_STYLE_URL,
      center: initialCenter,
      zoom: value ? 15 : 12,
      attributionControl: false,
    });
    // Mantener presionado (no click simple) para marcar el pin — deja el
    // doble-click nativo de maplibre-gl libre para hacer zoom, y evita que
    // un click accidental (o el primer click de un doble-click) mueva el
    // pin. Mismo umbral (450ms) que ya usa el resto de la app para
    // "hold-and-drag" (ver session-drag-and-drop.jsx).
    let holdTimer = null;
    const clearHoldTimer = () => {
      if (!holdTimer) return;
      clearTimeout(holdTimer);
      holdTimer = null;
    };
    const handlePressStart = (e) => {
      clearHoldTimer();
      const { lat, lng } = e.lngLat;
      holdTimer = setTimeout(() => {
        holdTimer = null;
        picker.selectPoint(lat, lng);
      }, 450);
    };
    map.on('mousedown', handlePressStart);
    map.on('touchstart', handlePressStart);
    map.on('mouseup', clearHoldTimer);
    map.on('touchend', clearHoldTimer);
    map.on('dragstart', clearHoldTimer);
    mapRef.current = map;
    return () => {
      clearHoldTimer();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picker.visible]);

  useEffect(() => {
    if (!mapRef.current || !picker.pin) return;
    const map = mapRef.current;
    if (!markerRef.current) {
      markerRef.current = new maplibregl.Marker({ color: '#ef4444' }).setLngLat([picker.pin.lng, picker.pin.lat]).addTo(map);
    } else {
      markerRef.current.setLngLat([picker.pin.lng, picker.pin.lat]);
    }
    map.flyTo({ center: [picker.pin.lng, picker.pin.lat], duration: 400 });
  }, [picker.pin]);

  return (
    <>
      {value ? (
        <View
          className={isCard
            ? 'max-h-36 flex-row rounded-xl border border-line-light bg-surface-light-2 dark:border-slate-700 dark:bg-slate-900'
            : 'flex-row items-center gap-3 rounded-xl border border-line-light bg-surface-light-2 p-3 dark:border-slate-700 dark:bg-slate-900'}
          nativeID="location-picker-preview"
          testID="location-picker-preview"
        >
          {/* overflow-hidden en el mapa solo -- ver comentario en
              location-picker.jsx (misma causa de fondo). */}
          <View className={isCard ? 'h-full flex-1 overflow-hidden rounded-l-xl' : 'h-16 w-16 overflow-hidden rounded-lg'} nativeID="location-picker-preview-map" testID="location-picker-preview-map">
            <MiniMap lat={value.lat} lng={value.lng} />
          </View>
          <View className={isCard ? 'flex-1 justify-between p-3' : 'flex-1'} nativeID="location-picker-preview-info" testID="location-picker-preview-info">
            {/* Un solo Text con hijos Text anidados -- fluye y comparte
                línea cuando el ancho alcanza (caso típico en web ancho),
                solo baja a una segunda línea cuando no entra. */}
            <Text className="text-sm" nativeID="location-picker-preview-text" numberOfLines={2} testID="location-picker-preview-text">
              <Text
                className="font-medium text-on-light dark:text-white"
                nativeID="location-picker-preview-primary"
                testID="location-picker-preview-primary"
              >
                {addressLines.primary}
              </Text>
              {addressLines.secondary && (
                <Text
                  className="text-xs text-muted-light dark:text-slate-400"
                  nativeID="location-picker-preview-secondary"
                  testID="location-picker-preview-secondary"
                >
                  {`, ${addressLines.secondary}`}
                </Text>
              )}
            </Text>
            {isCard && (
              <PreviewActions alignEnd colors={colors} hasDetail={hasDetail} onClear={() => onChange(null)} onEdit={picker.open} onShowDetail={() => setDetailVisible(true)} tooltipPosition="top" />
            )}
          </View>
          {!isCard && (
            <PreviewActions colors={colors} hasDetail={hasDetail} onClear={() => onChange(null)} onEdit={picker.open} onShowDetail={() => setDetailVisible(true)} />
          )}
        </View>
      ) : (
        <Pressable
          className={isCard
            ? 'h-36 items-center justify-center gap-2 rounded-xl border border-line-strong-light hover:bg-surface-light-2 dark:border-slate-600 dark:hover:bg-slate-800'
            : 'h-12 flex-row items-center justify-center gap-2 rounded-full border border-line-strong-light hover:bg-surface-light-2 dark:border-slate-600 dark:hover:bg-slate-800'}
          nativeID="location-picker-open-button"
          onPress={picker.open}
          testID="location-picker-open-button"
        >
          <MaterialCommunityIcons color={colors.onSurfaceVariant} name="map-marker-outline" size={isCard ? 28 : 18} />
          <Text
            className="text-sm font-semibold text-on-light dark:text-slate-200"
            nativeID="location-picker-open-button-label"
            testID="location-picker-open-button-label"
          >
            Elegir ubicación
          </Text>
        </Pressable>
      )}

      <Modal animationType="fade" nativeID="location-picker-modal" onRequestClose={picker.close} testID="location-picker-modal" transparent visible={picker.visible}>
        <Pressable
          className="flex-1 items-center justify-center bg-black/50 px-4"
          nativeID="location-picker-modal-backdrop"
          onPress={picker.close}
          testID="location-picker-modal-backdrop"
        >
          <Pressable
            className="w-full max-w-2xl gap-3 rounded-2xl border border-line-light bg-surface-light p-4 shadow-xl dark:border-slate-700 dark:bg-surface"
            nativeID="location-picker-modal-card"
            onPress={() => {}}
            testID="location-picker-modal-card"
          >
            <View className="flex-row items-center gap-2" nativeID="location-picker-modal-header" testID="location-picker-modal-header">
              <TextInput
                className="h-10 flex-1 rounded-full border border-line-light bg-surface-light-2 px-4 text-sm outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                nativeID="location-picker-search-input"
                onChangeText={picker.setSearchQuery}
                onSubmitEditing={picker.runSearch}
                placeholder="Buscar dirección"
                placeholderTextColor={colors.onSurfaceVariant}
                returnKeyType="search"
                testID="location-picker-search-input"
                value={picker.searchQuery}
              />
              <Pressable disabled={picker.searching} nativeID="location-picker-search-button" onPress={picker.runSearch} testID="location-picker-search-button">
                {picker.searching
                  ? <ActivityIndicator color={colors.accent} size="small" />
                  : <MaterialCommunityIcons color={colors.onSurfaceVariant} name="magnify" size={22} />}
              </Pressable>
              <Pressable nativeID="location-picker-modal-close-button" onPress={picker.close} testID="location-picker-modal-close-button">
                <MaterialCommunityIcons color={colors.onSurfaceVariant} name="close" size={22} />
              </Pressable>
            </View>

            <View className="h-[420px] overflow-hidden rounded-xl" nativeID="location-picker-map-wrapper" testID="location-picker-map-wrapper">
              <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />
              <Pressable
                className="absolute bottom-4 right-4 h-12 w-12 items-center justify-center rounded-full bg-surface-light dark:bg-surface"
                nativeID="location-picker-my-location-button"
                onPress={picker.useMyLocation}
                testID="location-picker-my-location-button"
              >
                <MaterialCommunityIcons color={colors.accent} name="crosshairs-gps" size={22} />
              </Pressable>
            </View>

            {picker.error && (
              <Text className="text-xs text-rose-700 dark:text-rose-400" nativeID="location-picker-error" testID="location-picker-error">
                {picker.error}
              </Text>
            )}
            {/* Antes solo el placeholder decía "Resolviendo..." -- invisible
                si `label` ya tenía texto de antes (ej. editar un punto ya
                confirmado). Esta fila es visible siempre. */}
            {picker.resolving ? (
              <View className="h-11 flex-row items-center gap-2 rounded-lg border border-line-light bg-surface-light-2 px-3 dark:border-slate-700 dark:bg-slate-900" nativeID="location-picker-resolving-indicator" testID="location-picker-resolving-indicator">
                <ActivityIndicator color={colors.accent} size="small" />
                <Text className="text-sm text-muted-light dark:text-slate-400" nativeID="location-picker-resolving-indicator-label" testID="location-picker-resolving-indicator-label">
                  Resolviendo dirección…
                </Text>
              </View>
            ) : (
              <TextInput
                className="h-11 rounded-lg border border-line-light bg-surface-light-2 px-3 text-sm outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                nativeID="location-picker-label-input"
                onChangeText={picker.setLabel}
                placeholder="Descripción del lugar (opcional)"
                placeholderTextColor={colors.onSurfaceVariant}
                testID="location-picker-label-input"
                value={picker.label}
              />
            )}
            <Pressable
              className={`h-12 items-center justify-center rounded-full bg-primary hover:bg-primary-hover ${!picker.pin ? 'opacity-40' : ''}`}
              disabled={!picker.pin}
              nativeID="location-picker-confirm-button"
              onPress={picker.confirm}
              testID="location-picker-confirm-button"
            >
              <Text
                className="text-sm font-semibold text-on-primary"
                nativeID="location-picker-confirm-button-label"
                testID="location-picker-confirm-button-label"
              >
                Confirmar
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      <LocationDetailModal onClose={() => setDetailVisible(false)} value={value} visible={detailVisible} />
    </>
  );
}
