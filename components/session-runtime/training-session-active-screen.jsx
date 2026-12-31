import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { OverviewFooter, SeriesReadout, SetsOverview } from './live-parts.jsx';
import { CountdownOverlay } from './countdown-overlay.jsx';
import { HoldToCancelButton } from './hold-to-cancel-button.jsx';
import { LiveLoading } from './live-loading.jsx';
import { DRAG_VARIANTS } from './drag-variants.js';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { MobileOnlyRoute } from '../guards/platform-gate.jsx';
import { useThemeColors } from '../../theme/colors.js';
import { useSessionRuntimeStore } from '../../store/session-runtime-store.js';
import { useLiveSessionStore } from '../../store/live-session-store.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useSessionReviewStore } from '../../store/session-review-store.js';
import { useSessionSyncStore } from '../../store/session-sync-store.js';
import { buildFinishedSessionReviewSlot, buildReviewSlotNavParams } from '../../utils/review-slot-nav.js';
import { plannedTarget } from '../../utils/session-plan.js';
import { formatLapTime, toIsoUtc } from '../../utils/time.js';
import { acceptGpsLeg, formatMeters, smoothGpsPoint } from '../../utils/distance.js';
import { buildSetGpsResumeState } from '../../utils/live-session-resume.js';
import { appendTracePoint } from '../../utils/trace-points.js';
import { notifyError, notifySuccess, notifyWarning, tickStart } from '../../utils/haptics.js';
import {
  cancelRun,
  createRun,
  finalizeRun,
  finishSet,
  getActiveRun,
  getRun,
  getSetsForRun,
  getGpsPoints,
  initSessionDb,
  insertGpsPoint,
  interruptStartedSets,
  markSetInterrupted,
  markSetSkipped,
  markSetStarted,
  skipSetsForExercise,
  updateSetDistance,
  updateSetTimings,
} from '../../services/session-db.js';
import { syncRun } from '../../services/session-sync.js';
import { TIMING_SAVE_MS, useStopwatch } from '../../hooks/use-stopwatch.js';
import { useGpsTracker } from '../../hooks/use-gps-tracker.js';
import { useUser } from '../../hooks/use-user.js';
import { getUserInitials } from '../../utils/user-initials.js';
import { logDebug } from '../../utils/debug-log.js';
import { DebugLogPanel } from './debug-log-panel.jsx';
import { LiveSessionMapPanel } from './live-session-map-panel.jsx';
import { Button } from '../shared/button.jsx';

const countSeries = (n) => `${n} ${n === 1 ? 'serie' : 'series'}`;

const PHASE_LABEL = {
  ready: 'Lista para iniciar',
  countdown: 'Preparando…',
  running: 'En curso',
  paused: 'En pausa',
  finishing: 'Finalizando',
};

function DragToFinishButton({
  onFinish,
  onTrigger,
  disabled,
  idPrefix,
  label = 'Deslizá para finalizar',
  icon = 'flag-checkered',
  variant = 'finish',
}) {
  const THUMB_SIZE = 64;
  // Mismo motor que el drag-and-drop del catálogo (GestureDetector +
  // Gesture.Pan + shared values de reanimated) — el PanResponder de RN no
  // capturaba el gesto de forma confiable en este screen. El gesto se memoiza
  // (no reconstruirlo en cada render — la lección del dossier 2026-09-16) y
  // el callback se lee vía ref para no disfrazar deps que cambian por render.
  const trigger = onTrigger || onFinish;
  const colors = DRAG_VARIANTS[variant] || DRAG_VARIANTS.danger;
  const translateX = useSharedValue(0);
  const widthSV = useSharedValue(120);
  const triggerRef = useRef(trigger);
  const triggeredRef = useRef(false);
  const lastLoggedRef = useRef(0);
  triggerRef.current = trigger;

  const fillStyle = useAnimatedStyle(() => ({ width: translateX.value }));
  const thumbStyle = useAnimatedStyle(() => ({ transform: [{ translateX: translateX.value }] }));

  // Hint de "esto se arrastra" -- ver route-attempt-live-screen.jsx para el
  // detalle. Chevrones en loop sutil, se apagan apenas el drag real arranca.
  const hintX = useSharedValue(0);
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    hintX.value = reducedMotion ? 0 : withRepeat(withTiming(8, { duration: 550, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, [hintX, reducedMotion]);
  const hintStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: hintX.value }],
    opacity: interpolate(translateX.value, [0, 24], [1, 0], 'clamp'),
  }));

  const pan = useMemo(() => {
    let p = Gesture.Pan().runOnJS(true);
    if (disabled) p = p.enabled(false);
    return p
      .onStart(() => {
        triggeredRef.current = false;
        logDebug(`drag-finish grant width=${Math.round(widthSV.value)}`);
      })
      .onUpdate((e) => {
        if (triggeredRef.current) return;
        const maxX = (widthSV.value || 120) - THUMB_SIZE;
        // Solo dispara con el pulgar pegado al borde derecho (barra llena) —
        // sin grsaa por position del dedo (disparaba antes de tiempo si el
        // toque arrancaba cerca del extremo derecho, barra a media llenar).
        translateX.value = Math.max(0, Math.min(maxX, e.translationX));
        if (e.translationX >= maxX) {
          triggeredRef.current = true;
          logDebug(`drag-finish TRIGGER(drag) dx=${Math.round(e.translationX)} maxX=${Math.round(maxX)}`);
          triggerRef.current();
        } else if (Math.abs(e.translationX - lastLoggedRef.current) > 16) {
          lastLoggedRef.current = e.translationX;
          logDebug(`drag-finish move dx=${Math.round(e.translationX)} maxX=${Math.round(maxX)}`);
        }
      })
      .onEnd((e) => {
        if (triggeredRef.current) return;
        const maxX = (widthSV.value || 120) - THUMB_SIZE;
        if (e.translationX >= maxX) {
          triggeredRef.current = true;
          logDebug(`drag-finish TRIGGER(release) dx=${Math.round(e.translationX)} maxX=${Math.round(maxX)}`);
          triggerRef.current();
        } else {
          translateX.value = withSpring(0, { damping: 14, stiffness: 200 });
        }
      })
      .onFinalize(() => {
        if (!triggeredRef.current) {
          translateX.value = withSpring(0, { damping: 14, stiffness: 200 });
        }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled]);

  return (
    <GestureDetector gesture={pan}>
      <View
        accessibilityHint="Arrastrá hasta el final para confirmar"
        accessibilityLabel={label}
        className={`h-24 flex-1 rounded-full border ${colors.trackBg} ${colors.trackBorder} ${disabled ? 'opacity-50' : ''}`}
        nativeID={`${idPrefix}-drag-track`}
        onLayout={(event) => {
          widthSV.value = Math.round(event.nativeEvent.layout.width);
        }}
        testID={`${idPrefix}-drag-track`}
      >
        <Animated.View
          className={`absolute inset-y-0 left-0 rounded-full ${colors.fill}`}
          nativeID={`${idPrefix}-drag-fill`}
          style={fillStyle}
          testID={`${idPrefix}-drag-fill`}
        />
        <Animated.View
          className={`absolute left-0.5 top-4 h-16 w-16 items-center justify-center rounded-full ${colors.thumb}`}
          nativeID={`${idPrefix}-drag-thumb`}
          style={thumbStyle}
          testID={`${idPrefix}-drag-thumb`}
        >
          <MaterialCommunityIcons color={colors.iconColor} name={icon} size={26} />
        </Animated.View>
        {/* El label va DESPUÉS del thumb a propósito: en RN los hermanos
            absolutos se pintan en orden, así que el texto queda por encima del
            deslizador y se lee durante todo el recorrido (antes el thumb
            opaco lo tapaba al pasar por el medio). Por eso también es
            absolute — un hijo normal quedaría siempre debajo.
            Padding asimétrico (no px-20 simétrico): el thumb solo descansa a
            la izquierda, pl-20 le da margen ahí; pr-3 alcanza a la derecha.
            Bug real 2026-10-20: con padding simétrico, en el layout de dos
            sliders lado a lado (pausar+finalizar) el padding solo ya
            consumía casi todo el ancho y el label truncaba a "...".
            Hint ANTES del texto, en el mismo flex-row -- ver
            route-attempt-live-screen.jsx para el detalle del bug (quedaba
            encima del label al estar absolute aparte). */}
        <View
          className="absolute inset-0 items-center justify-center pl-20 pr-3"
          nativeID={`${idPrefix}-drag-content`}
          pointerEvents="none"
          testID={`${idPrefix}-drag-content`}
        >
          <View className="flex-row items-center gap-1" nativeID={`${idPrefix}-drag-label-row`} testID={`${idPrefix}-drag-label-row`}>
            <Animated.View nativeID={`${idPrefix}-drag-hint`} style={hintStyle} testID={`${idPrefix}-drag-hint`}>
              <MaterialCommunityIcons color={colors.hintColor} name="chevron-double-right" size={16} />
            </Animated.View>
            <Text
              className={`text-center text-base font-bold ${colors.label}`}
              nativeID={`${idPrefix}-drag-label`}
              numberOfLines={1}
              testID={`${idPrefix}-drag-label`}
            >
              {label}
            </Text>
          </View>
        </View>
      </View>
    </GestureDetector>
  );
}

function ConfirmCancelModal({ visible, onCancel, onConfirm }) {
  const colors = useThemeColors();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible) notifyWarning();
  }, [visible]);

  const handleConfirm = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await onConfirm();
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (loading) return;
    onCancel();
  };

  return (
    <Modal animationType="fade" nativeID="cancel-session-modal" onRequestClose={handleCancel} testID="cancel-session-modal" transparent visible={visible}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-4" nativeID="cancel-session-modal-backdrop" onPress={handleCancel} testID="cancel-session-modal-backdrop">
        <Pressable className="w-full max-w-md rounded-2xl border border-rose-300 bg-surface-light p-6 shadow-xl dark:border-rose-900/50 dark:bg-surface" nativeID="cancel-session-modal-card" onPress={() => {}} testID="cancel-session-modal-card">
          <View className="mb-3 flex-row items-center gap-2" nativeID="cancel-session-modal-header" testID="cancel-session-modal-header">
            <MaterialCommunityIcons color={colors.error} name="stop-circle-outline" size={20} />
            <Text className="text-lg font-bold text-rose-700 dark:text-rose-400" nativeID="cancel-session-modal-title" testID="cancel-session-modal-title">Cancelar sesión</Text>
          </View>
          <Text className="text-sm leading-5 text-muted-light dark:text-slate-300" nativeID="cancel-session-modal-description" testID="cancel-session-modal-description">
            Vas a cancelar toda la sesión. Las series completadas o salteadas quedan guardadas; la que esté en curso se descarta.
          </Text>
          <View className="mt-5 flex-row gap-3" nativeID="cancel-session-modal-actions" testID="cancel-session-modal-actions">
            <Button className="flex-1" disabled={loading} idPrefix="cancel-session-modal-cancel-button" label="Seguir entrenando" onPress={handleCancel} />
            <Button
              className="flex-1"
              idPrefix="cancel-session-modal-confirm-button"
              label="Cancelar sesión"
              level="danger"
              loading={loading}
              onPress={handleConfirm}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function SkipMenuModal({ visible, onCancel, onSkipSeries, onSkipExercise, busy, onlySeries = false }) {
  return (
    <Modal animationType="fade" nativeID="skip-set-modal" onRequestClose={onCancel} testID="skip-set-modal" transparent visible={visible}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-4" nativeID="skip-set-modal-backdrop" onPress={onCancel} testID="skip-set-modal-backdrop">
        <Pressable className="w-full max-w-md rounded-2xl border border-line-light bg-surface-light p-6 shadow-xl dark:border-slate-700 dark:bg-surface" nativeID="skip-set-modal-card" onPress={() => {}} testID="skip-set-modal-card">
          <Text className="text-lg font-bold text-on-light dark:text-white" nativeID="skip-set-modal-title" testID="skip-set-modal-title">{onlySeries ? '¿Saltear esta serie?' : '¿Qué querés saltear?'}</Text>
          <Text className="mt-1 text-sm text-muted-light dark:text-slate-400" nativeID="skip-set-modal-subtitle" testID="skip-set-modal-subtitle">
            Lo que saltees queda registrado como salteado.
          </Text>
          <View className="mt-4 gap-3" nativeID="skip-set-modal-options" testID="skip-set-modal-options">
            <Button disabled={busy} idPrefix="skip-set-modal-series-button" label="Saltear esta serie" level="outline" onPress={onSkipSeries} />
            {onlySeries ? null : <Button disabled={busy} idPrefix="skip-set-modal-exercise-button" label="Saltear todo el ejercicio" level="outline" onPress={onSkipExercise} />}
            <Button idPrefix="skip-set-modal-cancel-button" label="Cancelar" onPress={onCancel} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function FinishSummaryModal({ summary, onClose, visible }) {
  return (
    <Modal animationType="fade" nativeID="finish-set-modal" onRequestClose={onClose} testID="finish-set-modal" transparent visible={visible}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-4" nativeID="finish-set-modal-backdrop" onPress={onClose} testID="finish-set-modal-backdrop">
        <Pressable className="w-full max-w-md rounded-2xl border border-line-light bg-surface-light p-6 shadow-xl dark:border-slate-700 dark:bg-surface" nativeID="finish-set-modal-card" onPress={() => {}} testID="finish-set-modal-card">
          <View className="mb-4 flex-row items-center gap-2" nativeID="finish-set-modal-header" testID="finish-set-modal-header">
            <Text className="text-lg font-bold text-on-light dark:text-white" nativeID="finish-set-modal-title" testID="finish-set-modal-title">Serie finalizada</Text>
          </View>
          <View className="gap-2" nativeID="finish-set-modal-rows" testID="finish-set-modal-rows">
            <View className="flex-row items-center justify-between rounded-xl bg-surface-light-2 px-4 py-3 dark:bg-slate-900/60" nativeID="finish-set-modal-wall" testID="finish-set-modal-wall">
              <Text className="text-sm text-muted-light dark:text-slate-400" nativeID="finish-set-modal-wall-label" testID="finish-set-modal-wall-label">Tiempo total</Text>
              <Text className="text-sm font-bold text-on-light dark:text-white" style={{ fontVariant: ['tabular-nums'] }} nativeID="finish-set-modal-wall-value" testID="finish-set-modal-wall-value">{formatLapTime(summary.wallMs)}</Text>
            </View>
            <View className="flex-row items-center justify-between rounded-xl bg-surface-light-2 px-4 py-3 dark:bg-slate-900/60" nativeID="finish-set-modal-active" testID="finish-set-modal-active">
              <Text className="text-sm text-muted-light dark:text-slate-400" nativeID="finish-set-modal-active-label" testID="finish-set-modal-active-label">Tiempo activo</Text>
              <Text className="text-sm font-bold text-on-light dark:text-white" style={{ fontVariant: ['tabular-nums'] }} nativeID="finish-set-modal-active-value" testID="finish-set-modal-active-value">{formatLapTime(summary.activeMs)}</Text>
            </View>
            {summary.distanceMeters != null && (
              <View className="flex-row items-center justify-between rounded-xl bg-surface-light-2 px-4 py-3 dark:bg-slate-900/60" nativeID="finish-set-modal-distance" testID="finish-set-modal-distance">
                <Text className="text-sm text-muted-light dark:text-slate-400" nativeID="finish-set-modal-distance-label" testID="finish-set-modal-distance-label">Distancia</Text>
                <Text className="text-sm font-bold text-on-light dark:text-white" nativeID="finish-set-modal-distance-value" testID="finish-set-modal-distance-value">{formatMeters(summary.distanceMeters)}</Text>
              </View>
            )}
          </View>
          <Button className="mt-5 self-stretch" idPrefix="finish-set-modal-next-button" label="Siguiente" level="primary" onPress={onClose} size="lg" />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// `onCompare` abre la comparación planificado vs realizado (Gap 35). Se ofrece
// recién cuando la sincronización terminó sin errores: el detalle se arma con
// lo que ya llegó al backend, y con series sin subir mostraría de menos.
function SessionCompleteModal({ visible, runId, sessionInstanceId, counts, onClose, onCompare }) {
  const colors = useThemeColors();
  const [syncing, setSyncing] = useState(false);
  const [result, setResult] = useState(null);
  const startedRef = useRef(false);
  const startSync = useSessionSyncStore((s) => s.startSync);
  const finishSync = useSessionSyncStore((s) => s.finishSync);

  const runSync = async () => {
    if (syncing) return;
    setSyncing(true);
    startSync(sessionInstanceId);
    try {
      const syncResult = await syncRun(runId);
      setResult(syncResult);
      if (syncResult.errors.length) {
        notifyError();
        Toast.show({ type: 'warning', text1: 'Sincronización incompleta', text2: `Faltan ${countSeries(syncResult.errors.length)}. Quedaron guardadas en el teléfono.` });
      } else {
        notifySuccess();
        Toast.show({ type: 'success', text1: 'Sesión sincronizada', text2: `Se subieron ${countSeries(syncResult.synced)}.` });
      }
    } catch (error) {
      notifyError();
      setResult({ synced: 0, conflicts: 0, errors: [{ error }] });
      Toast.show({ type: 'error', text1: 'Error de conexión', text2: 'No pudimos sincronizar. Reintentá o salí: los datos quedaron guardados en el teléfono.' });
    } finally {
      finishSync(sessionInstanceId);
      setSyncing(false);
    }
  };

  useEffect(() => {
    if (visible && !startedRef.current) {
      startedRef.current = true;
      runSync();
    }
  }, [visible]);

  const hasErrors = (result?.errors?.length ?? 0) > 0;

  return (
    <Modal animationType="fade" nativeID="session-complete-modal" onRequestClose={onClose} testID="session-complete-modal" transparent visible={visible}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-4" nativeID="session-complete-modal-backdrop" onPress={onClose} testID="session-complete-modal-backdrop">
        <Pressable className="w-full max-w-md rounded-2xl border border-line-light bg-surface-light p-6 shadow-xl dark:border-slate-700 dark:bg-surface" nativeID="session-complete-modal-card" onPress={() => {}} testID="session-complete-modal-card">
          <View className="mb-3 items-center" nativeID="session-complete-modal-header" testID="session-complete-modal-header">
            <MaterialCommunityIcons color={colors.accent} name="check-decagram" size={40} />
            <Text className="mt-2 text-xl font-bold text-on-light dark:text-white" nativeID="session-complete-modal-title" testID="session-complete-modal-title">¡Sesión completada!</Text>
          </View>
          <Text className="text-center text-sm text-muted-light dark:text-slate-400" nativeID="session-complete-modal-subtitle" testID="session-complete-modal-subtitle">
            Completaste {countSeries(counts.finished)}{counts.skipped ? ` y salteaste ${counts.skipped}` : ''}.
          </Text>

          <View className="mt-4 h-11 items-center justify-center rounded-xl bg-surface-light-2 dark:bg-slate-900/60" nativeID="session-complete-modal-sync-status" testID="session-complete-modal-sync-status">
            {syncing ? (
              <View className="flex-row items-center gap-2" nativeID="session-complete-modal-sync-progress" testID="session-complete-modal-sync-progress">
                <ActivityIndicator color={colors.accent} size="small" />
                <Text className="text-sm font-medium text-muted-light dark:text-slate-300" nativeID="session-complete-modal-sync-progress-label" testID="session-complete-modal-sync-progress-label">Sincronizando…</Text>
              </View>
            ) : result ? (
              hasErrors ? (
                <Text className="text-center px-2 text-sm font-medium text-amber-700 dark:text-amber-400" nativeID="session-complete-modal-sync-error" testID="session-complete-modal-sync-error">
                  Falta subir {countSeries(result.errors.length)}
                </Text>
              ) : (
                <Text className="text-sm font-medium text-on-primary-tint dark:text-primary" nativeID="session-complete-modal-sync-ok" testID="session-complete-modal-sync-ok">
                  El registro ya está subido
                </Text>
              )
            ) : (
              <Text className="text-sm font-medium text-muted-light dark:text-slate-400" nativeID="session-complete-modal-sync-idle" testID="session-complete-modal-sync-idle">Esperando sincronización</Text>
            )}
          </View>

          {result && !hasErrors && onCompare ? (
            <Button className="mt-4" disabled={syncing} icon="scale-balance" idPrefix="session-complete-modal-compare-button" label="Comparar con lo planificado" level="tonal" onPress={onCompare} />
          ) : null}

          <View className="mt-5 flex-row gap-3" nativeID="session-complete-modal-actions" testID="session-complete-modal-actions">
            {hasErrors && (
              <Button className="flex-1" disabled={syncing} idPrefix="session-complete-modal-retry-button" label="Reintentar" onPress={runSync} size="lg" />
            )}
            <Button
              className="flex-1"
              idPrefix="session-complete-modal-close-button"
              label={hasErrors ? 'Salir igualmente' : 'Terminar'}
              level="primary"
              onPress={onClose}
              size="lg"
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function OverviewView({ sets, run, onOpenSet, onCancel }) {
  const [cancelVisible, setCancelVisible] = useState(false);
  // Salir de una serie corriendo la deja en pausa: hay que poder retomarla.
  const pausedSetId = sets.find((set) => set.status === 'started')?.id ?? null;
  return (
    <View className="flex-1" nativeID="session-overview-container" testID="session-overview-container">
      <ScrollView contentContainerClassName="p-4" nativeID="session-overview-scroll" testID="session-overview-scroll">
        <SetsOverview activeSetId={pausedSetId} idPrefix="session-overview" onOpenSet={onOpenSet} run={run} sets={sets} />
      </ScrollView>

      <OverviewFooter activeSetId={pausedSetId} idPrefix="session-overview" onCancel={() => setCancelVisible(true)} onOpenSet={onOpenSet} sets={sets} />

      <ConfirmCancelModal visible={cancelVisible} onCancel={() => setCancelVisible(false)} onConfirm={onCancel} />
    </View>
  );
}

function SeriesView({ set, target, runId, gpsEnabled, distance, getCurrentDistance, totalSeriesForExercise, onAdvance, onBack, onCancelConfirmed, onDataChanged, onPhaseChange, compact = false }) {
  const stopwatch = useStopwatch();
  const [phase, setPhase] = useState(() => (set.status === 'started' && !set.ended_at ? 'paused' : 'ready'));
  const [countdown, setCountdown] = useState(3);
  const [skipVisible, setSkipVisible] = useState(false);
  const [summary, setSummary] = useState(null);
  const [cancelVisible, setCancelVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [gpsWarning, setGpsWarning] = useState(false);

  const savedTimingsRef = useRef({ wallMs: set.duration_ms ?? 0, activeMs: set.active_duration_ms ?? 0 });
  const countdownRef = useRef(3);
  const countdownTimerRef = useRef(null);
  const gpsGraceTimerRef = useRef(null);
  const latestDistanceRef = useRef(distance);
  latestDistanceRef.current = distance;

  const clearGpsGrace = () => {
    if (gpsGraceTimerRef.current) {
      clearTimeout(gpsGraceTimerRef.current);
      gpsGraceTimerRef.current = null;
    }
  };

  // Dame 5s desde el arranque de la serie para que llegue el primer punto GPS;
  // recién si pasó sin señal se muestra el aviso.
  const armGpsGrace = () => {
    if (!gpsEnabled) return;
    clearGpsGrace();
    setGpsWarning(false);
    gpsGraceTimerRef.current = setTimeout(() => {
      gpsGraceTimerRef.current = null;
      if (latestDistanceRef.current == null) setGpsWarning(true);
    }, 5000);
  };

  useEffect(() => {
    logDebug(`SeriesView montado set=${set.id} nombre="${set.exercise_name}" serie=${set.set_number + 1} status="${set.status}" wallMs=${set.duration_ms} activeMs=${set.active_duration_ms} dist=${set.distance_meters}`);
    return () => { if (countdownTimerRef.current) clearInterval(countdownTimerRef.current); clearGpsGrace(); };
  }, []);

  useEffect(() => {
    onPhaseChange(phase);
  }, [phase, onPhaseChange]);

  // Guarda el tiempo cada tanto, no solo al pausar: si el teléfono cierra la app
  // en plena serie se pierden segundos y no la serie entera.
  const savedSlice = Math.floor(stopwatch.wallMs / TIMING_SAVE_MS);
  useEffect(() => {
    if (phase !== 'running' || savedSlice === 0) return;
    updateSetTimings(set.id, { durationMs: stopwatch.wallMs, activeDurationMs: stopwatch.activeMs }).catch((error) => logDebug('no se guardó el tiempo de la serie', error));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedSlice]);

  const setCountdownValue = (value) => {
    countdownRef.current = value;
    setCountdown(value);
  };

  const beginSet = async () => {
    logDebug(`beginSet set=${set.id} gps=${gpsEnabled}`);
    try {
      await markSetStarted(set.id, toIsoUtc());
      logDebug(`markSetStarted set=${set.id} ok`);
      savedTimingsRef.current = { wallMs: 0, activeMs: 0 };
      stopwatch.start();
      tickStart();
      setPhase('running');
      await onDataChanged();
      if (gpsEnabled) armGpsGrace();
    } catch (error) {
      logDebug('beginSet error', error);
      notifyError();
      Toast.show({ type: 'error', text1: 'No pudimos iniciar la serie', text2: error.message });
    } finally {
      setBusy(false);
    }
  };

  const startCountdown = () => {
    setPhase('countdown');
    setCountdownValue(3);
    countdownTimerRef.current = setInterval(() => {
      const remaining = countdownRef.current - 1;
      if (remaining <= 0) {
        if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
        setBusy(true);
        beginSet();
      } else {
        setCountdownValue(remaining);
      }
    }, 1000);
  };

  const cancelCountdown = () => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setPhase('ready');
    setCountdownValue(3);
  };

  const handlePlay = async () => {
    logDebug(`handlePlay set=${set.id} phase=${phase}`);
    if (busy) return;
    if (phase === 'ready') {
      startCountdown();
      return;
    }
    if (phase === 'paused') {
      setBusy(true);
      try {
        stopwatch.resumeFrom(savedTimingsRef.current);
        setPhase('running');
        if (gpsEnabled && distance == null) armGpsGrace();
      } finally {
        setBusy(false);
      }
    }
  };

  const handlePause = async () => {
    logDebug(`handlePause set=${set.id}`);
    if (phase !== 'running' || busy) return;
    setBusy(true);
    try {
      const snap = stopwatch.pause();
      savedTimingsRef.current = { wallMs: snap.wallMs, activeMs: snap.activeMs };
      await updateSetTimings(set.id, { durationMs: snap.wallMs, activeDurationMs: snap.activeMs });
      clearGpsGrace();
      setGpsWarning(false);
      setPhase('paused');
      await onDataChanged();
    } finally {
      setBusy(false);
    }
  };

  const handleFinish = async () => {
    logDebug(`handleFinish set=${set.id} phase=${phase}`);
    if ((phase !== 'running' && phase !== 'paused') || busy) return;
    setBusy(true);
    try {
      const snap = phase === 'running' ? stopwatch.pause() : savedTimingsRef.current;
      // Fresca, no la prop `distance` (va un render detrás del acumulador real
      // del padre) -- bug real encontrado en la revisión final de esta rama.
      const finalDistance = getCurrentDistance();
      clearGpsGrace();
      setGpsWarning(false);
      await finishSet(set.id, {
        endedAtIso: toIsoUtc(),
        durationMs: snap.wallMs,
        activeDurationMs: snap.activeMs,
        distanceMeters: finalDistance,
      });
      logDebug(`finishSet set=${set.id} persistido wall=${snap.wallMs} active=${snap.activeMs} dist=${finalDistance}`);
      setSummary({ wallMs: snap.wallMs, activeMs: snap.activeMs, distanceMeters: finalDistance });
      setPhase('finishing');
      await onDataChanged();
    } catch (error) {
      logDebug('handleFinish error', error);
      notifyError();
      Toast.show({ type: 'error', text1: 'No pudimos finalizar la serie', text2: error.message });
    } finally {
      setBusy(false);
    }
  };

  const skipSeries = async () => {
    logDebug(`skipSeries set=${set.id}`);
    if (busy) return;
    setBusy(true);
    try {
      clearGpsGrace();
      setGpsWarning(false);
      await markSetSkipped(set.id);
      setSkipVisible(false);
      await onDataChanged();
      onAdvance();
    } finally {
      setBusy(false);
    }
  };

  const skipExercise = async () => {
    logDebug(`skipExercise set=${set.id}`);
    if (busy) return;
    setBusy(true);
    try {
      clearGpsGrace();
      setGpsWarning(false);
      await skipSetsForExercise(runId, set.exercise_instance_id);
      setSkipVisible(false);
      await onDataChanged();
      onAdvance();
    } finally {
      setBusy(false);
    }
  };

  const handleExit = async () => {
    logDebug(`handleExit set=${set.id} phase=${phase}`);
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    if (phase === 'running') {
      const snap = stopwatch.pause();
      savedTimingsRef.current = { wallMs: snap.wallMs, activeMs: snap.activeMs };
      await updateSetTimings(set.id, { durationMs: snap.wallMs, activeDurationMs: snap.activeMs });
    }
    clearGpsGrace();
    setGpsWarning(false);
    await onDataChanged();
    onBack();
  };

  const prepareCancel = async () => {
    logDebug(`prepareCancel set=${set.id} phase=${phase}`);
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    const finalDistance = getCurrentDistance();
    if (phase === 'running') {
      const snap = stopwatch.pause();
      savedTimingsRef.current = { wallMs: snap.wallMs, activeMs: snap.activeMs };
      await markSetInterrupted(set.id, {
        endedAtIso: toIsoUtc(),
        durationMs: snap.wallMs,
        activeDurationMs: snap.activeMs,
        distanceMeters: finalDistance,
      });
    } else if (phase === 'paused') {
      await markSetInterrupted(set.id, {
        endedAtIso: toIsoUtc(),
        durationMs: savedTimingsRef.current.wallMs,
        activeDurationMs: savedTimingsRef.current.activeMs,
        distanceMeters: finalDistance,
      });
    }
    clearGpsGrace();
    setGpsWarning(false);
    await onDataChanged();
  };

  const idPrefix = `series-${set.id}`;

  return (
    <View className="px-4 pb-3 pt-3" nativeID={`${idPrefix}-container`} testID={`${idPrefix}-container`}>
      <SeriesReadout
        compact={compact}
        distance={distance}
        exerciseName={set.exercise_name}
        idPrefix={idPrefix}
        ms={phase === 'paused' ? savedTimingsRef.current.wallMs : phase === 'ready' || phase === 'countdown' ? 0 : stopwatch.wallMs}
        number={set.set_number + 1}
        onBack={handleExit}
        phase={PHASE_LABEL[phase]}
        showDistance={gpsEnabled}
        target={target}
        total={totalSeriesForExercise}
        warning={gpsEnabled && gpsWarning && distance == null && phase !== 'ready' ? 'Sin señal de GPS: esta serie no registra distancia.' : null}
      />

      {compact ? null : (
        <View className="mt-3 gap-3" nativeID={`${idPrefix}-controls`} testID={`${idPrefix}-controls`}>
          {phase === 'ready' || phase === 'countdown' ? (
            <Button disabled={phase === 'countdown'} icon="play" idPrefix={`${idPrefix}-play-button`} label="Iniciar serie" level="primary" onPress={handlePlay} size="lg" />
          ) : null}

          {phase === 'paused' ? (
            <View className="flex-row gap-3" nativeID={`${idPrefix}-secondary-controls`} testID={`${idPrefix}-secondary-controls`}>
              <DragToFinishButton icon="play" idPrefix={`${idPrefix}-resume`} label="Reanudar" onTrigger={handlePlay} variant="resume" />
              <DragToFinishButton disabled={false} idPrefix={idPrefix} label="Finalizar" onTrigger={handleFinish} />
            </View>
          ) : null}

          {phase === 'running' ? (
            <View className="flex-row gap-3" nativeID={`${idPrefix}-running-controls`} testID={`${idPrefix}-running-controls`}>
              <DragToFinishButton idPrefix={`${idPrefix}-pause`} icon="pause" label="Pausar" onTrigger={handlePause} variant="neutral" />
              <DragToFinishButton disabled={false} idPrefix={idPrefix} label="Finalizar" onTrigger={handleFinish} />
            </View>
          ) : null}

          {/* Corriendo no se ofrecen: primero se pausa. */}
          {phase === 'ready' || phase === 'paused' ? (
            <View className="flex-row gap-3" nativeID={`${idPrefix}-exit-controls`} testID={`${idPrefix}-exit-controls`}>
              <Button className="min-h-12 flex-1" disabled={busy} icon="debug-step-over" idPrefix={`${idPrefix}-skip-button`} label="Saltear" onPress={() => setSkipVisible(true)} />
              <HoldToCancelButton className="flex-1" disabled={busy} idPrefix={idPrefix} label="Cancelar sesión" onTrigger={() => setCancelVisible(true)} />
            </View>
          ) : null}
        </View>
      )}

      <CountdownOverlay
        context={`Serie ${set.set_number + 1} de ${totalSeriesForExercise}`}
        idPrefix={`${idPrefix}-countdown`}
        onCancel={cancelCountdown}
        target={target}
        title={set.exercise_name}
        value={countdown}
        visible={phase === 'countdown'}
      />

      <SkipMenuModal onlySeries={totalSeriesForExercise === 1} visible={skipVisible} onCancel={() => setSkipVisible(false)} onSkipSeries={skipSeries} onSkipExercise={skipExercise} busy={busy} />
      <FinishSummaryModal summary={summary ?? { wallMs: 0, activeMs: 0 }} onClose={onAdvance} visible={summary != null && phase === 'finishing'} />
      <ConfirmCancelModal
        visible={cancelVisible}
        onCancel={() => setCancelVisible(false)}
        onConfirm={async () => {
          await prepareCancel();
          await onCancelConfirmed();
        }}
      />
    </View>
  );
}

function TrainingSessionActiveScreenContent() {
  useKeepAwake('training-session-active');
  const router = useRouter();
  const pendingSession = useSessionRuntimeStore((s) => s.pendingSession);
  const storeRunId = useLiveSessionStore((s) => s.runId);
  const storeGpsEnabled = useLiveSessionStore((s) => s.gpsEnabled);
  const setSessionStarted = useLiveSessionStore((s) => s.setSessionStarted);
  const clearLiveSession = useLiveSessionStore((s) => s.clearLiveSession);
  const setReviewSlot = useSessionReviewStore((s) => s.setReviewSlot);
  const userId = useAuthStore((s) => s.userId);

  const [booted, setBooted] = useState(false);
  const [bootError, setBootError] = useState(null);
  const [run, setRun] = useState(null);
  const [sets, setSets] = useState([]);
  const [mode, setMode] = useState('overview');
  const [currentSetId, setCurrentSetId] = useState(null);
  const [sessionCompleteVisible, setSessionCompleteVisible] = useState(false);
  const [distanceBySetId, setDistanceBySetId] = useState(new Map());
  const [tracePoints, setTracePoints] = useState([]);
  const [fullscreenMap, setFullscreenMap] = useState(false);
  const { user } = useUser(userId);
  const activeSetIdRef = useRef(null);
  const activePhaseRef = useRef('idle');
  const lastPointRef = useRef(null);
  const pointOrderRef = useRef(0);
  const distanceRef = useRef(new Map());
  const lastSmoothedPointRef = useRef(null);
  const gps = useGpsTracker(storeGpsEnabled);

  // `currentSet` se deriva ACÁ, antes de cualquier early-return (`if
  // (!pendingSession)`/`if (!booted)` más abajo) -- los hooks de React no
  // pueden depender de un valor calculado después de un return condicional,
  // y los dos efectos de GPS de abajo necesitan `currentSet?.id` en cada
  // render, booteado o no. Solo depende de `mode`/`currentSetId`/`sets`, ya
  // disponibles en este punto.
  const currentSet = mode === 'series' ? sets.find((s) => s.id === currentSetId) : null;

  const bootstrap = async () => {
    try {
      await initSessionDb();
      const sessionInstance = pendingSession.sessionInstance;
      const sessionDate = pendingSession.date;
      let runRow = storeRunId ? await getRun(storeRunId) : null;
      if (runRow) {
        // Evita reusar un run de otro usuario (store in-memory persiste entre logins).
        if (runRow.athlete_user_id != null && Number(runRow.athlete_user_id) !== Number(userId)) {
          logDebug(`bootstrap: runId=${storeRunId} pertenece a otro atleta (${runRow.athlete_user_id} vs ${userId}), descartado`);
          runRow = null;
        } else {
          logDebug(`bootstrap: reuso run por storeRunId=${storeRunId}`);
        }
      }
      if (!runRow) runRow = await getActiveRun(sessionInstance.id, sessionDate, userId);
      if (runRow && !storeRunId) logDebug('bootstrap: reuso run por getActiveRun');
      if (!runRow) {
        const createdId = await createRun({
          sessionInstanceId: sessionInstance.id,
          sessionName: sessionInstance.name ?? 'Entrenamiento',
          sessionDate,
          teamId: pendingSession.teamId,
          userId,
          gpsEnabled: storeGpsEnabled,
          exercises: sessionInstance.exercises ?? [],
        });
        runRow = await getRun(createdId);
        setSessionStarted(createdId, storeGpsEnabled);
        logDebug(`bootstrap: run creado id=${createdId}`);
      } else {
        setSessionStarted(runRow.id, Boolean(runRow.gps_enabled));
      }
      setRun(runRow);
      const bootSets = await getSetsForRun(runRow.id);
      setSets(bootSets);
      for (const s of bootSets) {
        if (s.distance_meters != null) distanceRef.current.set(s.id, Number(s.distance_meters));
      }
      setDistanceBySetId(new Map(distanceRef.current));
      logDebug(`bootstrap ok run=${runRow.id} status="${runRow.status}" gps=${Boolean(runRow.gps_enabled)} sets=${bootSets.length}`);
      for (const s of bootSets) {
        logDebug(`  set id=${s.id} "${s.exercise_name}" #${s.set_number + 1} status="${s.status}" wall=${s.duration_ms} active=${s.active_duration_ms} dist=${s.distance_meters}`);
      }
      setBooted(true);
    } catch (error) {
      logDebug('bootstrap error', error);
      notifyError();
      setBootError(error);
    }
  };

  useEffect(() => {
    if (pendingSession) bootstrap();
  }, [pendingSession]);

  const reloadSets = async () => {
    if (run) setSets(await getSetsForRun(run.id));
  };

  // Mismo patrón que use-live-session-runtime.js (presencial) -- el GPS
  // corre continuo de punta a punta, la distancia por serie se gatea aparte
  // (activePhaseRef/activeSetIdRef), y el trazo para el mapa se acumula
  // SIEMPRE, sin importar si hay una serie corriendo. `smoothGpsPoint`
  // nunca toca el cálculo de distancia, que sigue sobre puntos crudos.
  const handleGpsPoint = async (point) => {
    const smoothed = smoothGpsPoint(lastSmoothedPointRef.current, point);
    lastSmoothedPointRef.current = smoothed;
    setTracePoints((prev) => appendTracePoint(prev, smoothed));

    const setId = activeSetIdRef.current;
    if (!setId || activePhaseRef.current !== 'running') return;

    if (!lastPointRef.current) {
      lastPointRef.current = point;
      await insertGpsPoint(setId, pointOrderRef.current, point.latitude, point.longitude, point.timestamp ?? Date.now());
      // Al retomar ya hay distancia: el primer punto solo fija desde dónde medir.
      if (!distanceRef.current.has(setId)) {
        distanceRef.current.set(setId, 0);
        setDistanceBySetId(new Map(distanceRef.current));
        await updateSetDistance(setId, 0);
      }
      return;
    }
    const leg = acceptGpsLeg({ from: lastPointRef.current, to: point });
    if (leg == null) return;
    lastPointRef.current = point;
    pointOrderRef.current += 1;
    await insertGpsPoint(setId, pointOrderRef.current, point.latitude, point.longitude, point.timestamp ?? Date.now());
    if (leg > 0) {
      const nextTotal = (distanceRef.current.get(setId) ?? 0) + leg;
      distanceRef.current.set(setId, nextTotal);
      setDistanceBySetId(new Map(distanceRef.current));
      await updateSetDistance(setId, nextTotal);
    }
  };

  // Arranca una sola vez, al bootear -- nunca se detiene por pausar o
  // cambiar de serie (mismo criterio que la presencial).
  useEffect(() => {
    if (!booted) return undefined;
    gps.start({ onPoint: handleGpsPoint });
    return () => { gps.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booted]);

  // `currentSet` (no el `currentSetId` crudo) -- se vuelve null también al
  // volver al Overview, no solo al cambiar de serie, así que un punto
  // perdido mientras no hay ninguna serie abierta no se le atribuye a la
  // última que estuvo activa.
  // Los puntos de una serie retomada siguen el orden de los que ya tenía: con el
  // mismo número se descartarían.
  useEffect(() => {
    const setId = currentSet?.id ?? null;
    activeSetIdRef.current = null;
    lastPointRef.current = null;
    pointOrderRef.current = 0;
    if (setId == null) return undefined;
    let active = true;
    getGpsPoints(setId)
      .then((points) => { if (active) pointOrderRef.current = buildSetGpsResumeState(null, points).nextPointOrder; })
      .catch((error) => logDebug('puntos de la serie no disponibles', error))
      .finally(() => { if (active) activeSetIdRef.current = setId; });
    return () => { active = false; };
  }, [currentSet?.id]);

  // Lo que se camine en pausa no cuenta: al reanudar se mide desde el punto nuevo.
  const handlePhaseChange = (phase) => {
    activePhaseRef.current = phase;
    if (phase !== 'running' && lastPointRef.current) {
      lastPointRef.current = null;
      pointOrderRef.current += 1;
    }
  };

  const handleOpenSet = (set) => {
    logDebug(`handleOpenSet set=${set?.id} status="${set?.status}"`);
    if (!set) return;
    setCurrentSetId(set.id);
    setMode('series');
  };

  const handleAdvance = async () => {
    if (!run) return;
    try {
      const all = await getSetsForRun(run.id);
      setSets(all);
      const next = all.find((s) => s.status === 'pending');
      logDebug(`handleAdvance run=${run.id} actual=${currentSetId} next=${next ? next.id : 'ninguno'}`);
      if (next) {
        if (next.id === currentSetId) {
          logDebug('handleAdvance: la serie actual sigue pendiente — finish no persistio, vuelvo a overview');
          setMode('overview');
          return;
        }
        setCurrentSetId(next.id);
        setMode('series');
      } else {
        await finalizeRun(run.id);
        logDebug('handleAdvance: sin series pendientes — finalizo run');
        setMode('overview');
        setSessionCompleteVisible(true);
      }
    } catch (error) {
      logDebug('handleAdvance error', error);
      notifyError();
      Toast.show({ type: 'error', text1: 'No pudimos avanzar de serie', text2: error.message });
    }
  };

  const handleCancelConfirmed = async () => {
    if (!run) return;
    try {
      await interruptStartedSets(run.id);
      await cancelRun(run.id);
      const result = await syncRun(run.id);
      const total = result.synced + result.conflicts;
      if (result.errors.length) {
        notifyError();
        Toast.show({ type: 'warning', text1: 'Sesión cancelada', text2: 'Algunos datos no se pudieron subir. Quedaron guardados en el teléfono.' });
      } else if (total) {
        notifySuccess();
        Toast.show({ type: 'success', text1: 'Sesión cancelada', text2: `Se guardaron ${countSeries(total)}.` });
      } else {
        Toast.show({ type: 'info', text1: 'Sesión cancelada' });
      }
    } catch (error) {
      notifyError();
      Toast.show({ type: 'error', text1: 'No pudimos cancelar la sesión', text2: error.message });
      return;
    }
    clearLiveSession();
    router.back();
  };

  const handleFinishSession = () => {
    const slot = buildFinishedSessionReviewSlot({ run, pendingSession, athleteUserId: userId });
    if (!slot) return;
    setReviewSlot(slot);
    clearLiveSession();
    router.replace({ pathname: '/training-session-review', params: buildReviewSlotNavParams(slot) });
  };

  if (!pendingSession) {
    return (
      <MobileOnlyRoute>
        <View className="flex-1 items-center justify-center bg-paper dark:bg-ink" nativeID="training-session-active-screen-empty" testID="training-session-active-screen-empty">
          <Text className="text-sm text-muted-light dark:text-slate-400" nativeID="training-session-active-screen-empty-label" testID="training-session-active-screen-empty-label">No hay sesión en curso.</Text>
          <Button className="mt-4" idPrefix="training-session-active-screen-empty-back" label="Volver" onPress={() => router.replace('/')} />
        </View>
      </MobileOnlyRoute>
    );
  }

  if (bootError) {
    return (
      <MobileOnlyRoute>
        <View className="flex-1 items-center justify-center bg-paper px-6 dark:bg-ink" nativeID="training-session-active-screen-error" testID="training-session-active-screen-error">
          <Text className="text-center text-base text-rose-700 dark:text-rose-400" nativeID="training-session-active-screen-error-label" testID="training-session-active-screen-error-label">
            No pudimos preparar la sesión local. {bootError.message}
          </Text>
          <Button className="mt-4" idPrefix="training-session-active-screen-error-back" label="Volver" onPress={() => router.back()} />
        </View>
      </MobileOnlyRoute>
    );
  }

  if (!booted) {
    return (
      <MobileOnlyRoute>
        <LiveLoading idPrefix="training-session-active-screen" />
      </MobileOnlyRoute>
    );
  }

  return (
    <MobileOnlyRoute>
      <SafeAreaView className="flex-1 bg-paper dark:bg-ink" edges={['top', 'bottom']} nativeID="training-session-active-screen-root" testID="training-session-active-screen-root">
        {__DEV__ && <DebugLogPanel />}
        <View className="flex-1 px-4 pt-2" nativeID="training-session-active-screen-map-wrap" testID="training-session-active-screen-map-wrap">
          <LiveSessionMapPanel
            currentUserInitials={getUserInitials(user)}
            currentUserPhotoUrl={user?.photoUrl ?? null}
            finished={sessionCompleteVisible}
            fullscreen={fullscreenMap}
            gpsEnabled={storeGpsEnabled}
            onToggleFullscreen={() => setFullscreenMap((v) => !v)}
            tracePoints={tracePoints}
          />
        </View>
        {/* Con una serie abierta ocupa lo que necesita y el mapa toma el resto;
            con el mapa grande queda solo el tiempo (`compact`).
            Nunca se desmonta. SeriesView guarda su cronómetro/fase como
            estado local sin persistencia periódica (solo en pausa/fin
            explícitos) -- desmontarlo a mitad de una serie corriendo
            perdía en silencio todo el tiempo transcurrido desde la
            última pausa (bug real, encontrado en la revisión final de
            esta rama). */}
        <View nativeID="training-session-active-screen-content-wrap" style={currentSet ? undefined : fullscreenMap ? { display: 'none' } : { flex: 1.3 }} testID="training-session-active-screen-content-wrap">
          {currentSet ? (
            <SeriesView
              compact={fullscreenMap}
              distance={distanceBySetId.get(currentSet.id) ?? null}
              getCurrentDistance={() => distanceRef.current.get(currentSet.id) ?? null}
              gpsEnabled={storeGpsEnabled}
              key={currentSet.id}
              onAdvance={handleAdvance}
              onBack={() => setMode('overview')}
              onCancelConfirmed={handleCancelConfirmed}
              onDataChanged={reloadSets}
              onPhaseChange={handlePhaseChange}
              runId={run.id}
              set={currentSet}
              target={plannedTarget(pendingSession, currentSet)}
              totalSeriesForExercise={sets.filter((s) => s.exercise_instance_id === currentSet.exercise_instance_id).length}
            />
          ) : (
            <OverviewView onCancel={handleCancelConfirmed} onOpenSet={handleOpenSet} run={run} sets={sets} />
          )}
        </View>

        <SessionCompleteModal
          counts={{ finished: sets.filter((s) => s.status === 'finished').length, skipped: sets.filter((s) => s.status === 'skipped').length }}
          onClose={handleFinishSession}
          onCompare={() => {
            clearLiveSession();
            router.replace({ pathname: '/training-comparison/session', params: { sessionInstanceId: run.session_instance_id, date: run.session_date } });
          }}
          runId={run.id}
          sessionInstanceId={run.session_instance_id}
          visible={sessionCompleteVisible}
        />
      </SafeAreaView>
    </MobileOnlyRoute>
  );
}

export function TrainingSessionActiveScreen() {
  return (
    <MobileOnlyRoute>
      <TrainingSessionActiveScreenContent />
    </MobileOnlyRoute>
  );
}