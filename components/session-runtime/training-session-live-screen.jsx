import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SeriesReadout, SetsOverview } from './live-parts.jsx';
import { DRAG_VARIANTS } from './drag-variants.js';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { MobileOnlyRoute } from '../guards/platform-gate.jsx';
import { ScreenBackButton } from '../shared/screen-back-button.jsx';
import { useThemeColors } from '../../theme/colors.js';
import { useLiveSessionStore } from '../../store/live-session-store.js';
import { useSessionRuntimeStore } from '../../store/session-runtime-store.js';
import { useSessionReviewStore } from '../../store/session-review-store.js';
import { useSessionSyncStore } from '../../store/session-sync-store.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useTeam } from '../../hooks/use-teams.js';
import { useTeamRoster } from '../../hooks/use-team-roster.js';
import { useLiveSessionRuntime } from '../../hooks/use-live-session-runtime.js';
import { useSessionMessages, useSendSessionMessage } from '../../hooks/use-session-messages.js';
import { useUser } from '../../hooks/use-user.js';
import { SessionMessagesModal } from './session-messages-modal.jsx';
import { LiveSessionMapPanel } from './live-session-map-panel.jsx';
import { buildFinishedSessionReviewSlot, buildReviewSlotNavParams } from '../../utils/review-slot-nav.js';
import { plannedTarget } from '../../utils/session-plan.js';
import { formatStopwatch } from '../../utils/time.js';
import { formatMeters } from '../../utils/distance.js';
import { getUserInitials } from '../../utils/user-initials.js';
import { notifyError, notifySuccess, notifyWarning } from '../../utils/haptics.js';
import { isWeb } from '../../utils/platform.js';
import { logDebug } from '../../utils/debug-log.js';
import { syncRun } from '../../services/session-sync.js';
import { Button } from '../shared/button.jsx';

// Runtime de la sesión PRESENCIAL -- calca a propósito la experiencia de
// training-session-active-screen.jsx (asíncrona, sin tocar: overview con
// chips por serie, vista de serie a pantalla completa con cronómetro grande,
// deslizar para pausar/finalizar, mantener para cancelar). La diferencia real
// vive por detrás: el cronómetro/fase de la serie activa y el GPS continuo
// viven en use-live-session-runtime.js (no acá, no por fila), porque
// necesitan reaccionar a un control:session_paused remoto del entrenador y
// transmitir cada transición en vivo -- ver ese hook para el detalle.

const CONNECTION_META = {
  open: { label: 'En vivo', dot: 'bg-primary', text: 'text-on-primary-tint dark:text-primary' },
  connecting: { label: 'Conectando…', dot: 'bg-amber-400', text: 'text-amber-700 dark:text-amber-400' },
  reconnecting: { label: 'Reconectando…', dot: 'bg-amber-400', text: 'text-amber-700 dark:text-amber-400' },
  closed: { label: 'Sin conexión: se guarda en el teléfono', dot: 'bg-line-strong-light dark:bg-slate-400', text: 'text-muted-light dark:text-slate-400' },
};

function ConnectionBanner({ status }) {
  const meta = CONNECTION_META[status] ?? CONNECTION_META.closed;
  return (
    <View className="flex-row items-center gap-2 self-center rounded-full bg-surface-light-2 px-3 py-1 dark:bg-slate-800" nativeID="training-session-live-connection-banner" testID="training-session-live-connection-banner">
      <View className={`h-2 w-2 rounded-full ${meta.dot}`} nativeID="training-session-live-connection-dot" testID="training-session-live-connection-dot" />
      <Text className={`text-xs font-semibold ${meta.text}`} nativeID="training-session-live-connection-label" testID="training-session-live-connection-label">
        {meta.label}
      </Text>
    </View>
  );
}

// Acceso directo al escáner de asistencia (módulo aparte, ya construido en
// develop) -- la pantalla no necesita pasarle nada más que `returnTo`, el QR
// trae su propio contexto de sesión. Ver components/checkin/checkin-screen.jsx
// y destinationForOutcome en utils/checkin-outcome.js (sin `returnTo`, un
// escaneo exitoso sacaba al corredor de la sesión en curso -- bug real,
// 2026-10-01).
const HOLD_MS = 3000;

function HoldToCancelButton({ onTrigger, disabled, idPrefix }) {
  const colors = useThemeColors();
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const timerRef = useRef(null);
  const firedRef = useRef(false);

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  const stopHold = () => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    setHolding(false);
    setProgress(0);
  };

  const startHold = () => {
    if (disabled) return;
    firedRef.current = false;
    setHolding(true);
    setProgress(0);
    const startedAt = Date.now();
    timerRef.current = setInterval(() => {
      const next = Math.min(1, (Date.now() - startedAt) / HOLD_MS);
      setProgress(next);
      if (next >= 1) {
        stopHold();
        if (!firedRef.current) {
          firedRef.current = true;
          onTrigger();
        }
      }
    }, 40);
  };

  const handlePress = () => {
    if (isWeb) onTrigger();
  };

  return (
    <Pressable
      accessibilityHint="Mantené presionado para cancelar la sesión completa"
      accessibilityLabel="Cancelar sesión"
      className={`min-h-12 flex-row items-center justify-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 dark:border-rose-900/60 dark:bg-rose-950/40 ${disabled ? 'opacity-50' : ''}`}
      disabled={disabled}
      nativeID={`${idPrefix}-cancel-button`}
      onPress={handlePress}
      onPressIn={isWeb ? undefined : startHold}
      onPressOut={isWeb ? undefined : stopHold}
      testID={`${idPrefix}-cancel-button`}
    >
      {holding && (
        <View className="h-1.5 w-16 overflow-hidden rounded-full bg-rose-200 dark:bg-rose-950" nativeID={`${idPrefix}-cancel-progress-track`} testID={`${idPrefix}-cancel-progress-track`}>
          <View className="h-full rounded-full bg-rose-700" style={{ width: `${Math.round(progress * 100)}%` }} nativeID={`${idPrefix}-cancel-progress`} testID={`${idPrefix}-cancel-progress`} />
        </View>
      )}
      <MaterialCommunityIcons color={colors.error} name="stop-circle-outline" size={18} />
      <Text className="text-xs font-semibold text-rose-700 dark:text-rose-400" nativeID={`${idPrefix}-cancel-button-label`} testID={`${idPrefix}-cancel-button-label`}>
        {holding ? 'Seguí presionando' : isWeb ? 'Cancelar sesión' : 'Mantené para cancelar'}
      </Text>
    </Pressable>
  );
}

function DragToFinishButton({ onTrigger, disabled, idPrefix, label, icon = 'flag-checkered', variant = 'finish' }) {
  const THUMB_SIZE = 56;
  const colors = DRAG_VARIANTS[variant] || DRAG_VARIANTS.finish;
  const translateX = useSharedValue(0);
  const widthSV = useSharedValue(120);
  const triggerRef = useRef(onTrigger);
  const triggeredRef = useRef(false);
  triggerRef.current = onTrigger;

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
      .onStart(() => { triggeredRef.current = false; })
      .onUpdate((e) => {
        if (triggeredRef.current) return;
        const maxX = (widthSV.value || 120) - THUMB_SIZE;
        translateX.value = Math.max(0, Math.min(maxX, e.translationX));
        if (e.translationX >= maxX) {
          triggeredRef.current = true;
          triggerRef.current();
        }
      })
      .onEnd((e) => {
        if (triggeredRef.current) return;
        const maxX = (widthSV.value || 120) - THUMB_SIZE;
        if (e.translationX >= maxX) {
          triggeredRef.current = true;
          triggerRef.current();
        } else {
          translateX.value = withSpring(0, { damping: 14, stiffness: 200 });
        }
      })
      .onFinalize(() => {
        if (!triggeredRef.current) translateX.value = withSpring(0, { damping: 14, stiffness: 200 });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled]);

  return (
    <GestureDetector gesture={pan}>
      <View
        accessibilityHint="Arrastrá hasta el final para confirmar"
        accessibilityLabel={label}
        className={`h-20 flex-1 rounded-full border ${colors.trackBg} ${colors.trackBorder} ${disabled ? 'opacity-50' : ''}`}
        nativeID={`${idPrefix}-drag-track`}
        onLayout={(event) => { widthSV.value = Math.round(event.nativeEvent.layout.width); }}
        testID={`${idPrefix}-drag-track`}
      >
        <Animated.View className={`absolute inset-y-0 left-0 rounded-full ${colors.fill}`} nativeID={`${idPrefix}-drag-fill`} style={fillStyle} testID={`${idPrefix}-drag-fill`} />
        <Animated.View className={`absolute left-0.5 top-3 h-14 w-14 items-center justify-center rounded-full ${colors.thumb}`} nativeID={`${idPrefix}-drag-thumb`} style={thumbStyle} testID={`${idPrefix}-drag-thumb`}>
          <MaterialCommunityIcons color={colors.iconColor} name={icon} size={24} />
        </Animated.View>
        {/* Padding asimétrico -- ver route-attempt-live-screen.jsx para el detalle
            del bug (padding simétrico truncaba el label a "..." en el layout de
            dos sliders lado a lado, pausar+finalizar comparten fila). */}
        <View className="absolute inset-0 items-center justify-center pl-16 pr-3" nativeID={`${idPrefix}-drag-content`} pointerEvents="none" testID={`${idPrefix}-drag-content`}>
          {/* Hint ANTES del texto, en el mismo flex-row -- ver
              route-attempt-live-screen.jsx para el detalle del bug (quedaba
              encima del label al estar absolute aparte). */}
          <View className="flex-row items-center gap-1" nativeID={`${idPrefix}-drag-label-row`} testID={`${idPrefix}-drag-label-row`}>
            <Animated.View nativeID={`${idPrefix}-drag-hint`} style={hintStyle} testID={`${idPrefix}-drag-hint`}>
              <MaterialCommunityIcons color={colors.hintColor} name="chevron-double-right" size={16} />
            </Animated.View>
            <Text className={`text-center text-base font-bold ${colors.label}`} nativeID={`${idPrefix}-drag-label`} numberOfLines={1} testID={`${idPrefix}-drag-label`}>
              {label}
            </Text>
          </View>
        </View>
      </View>
    </GestureDetector>
  );
}

function CountdownOverlay({ value, onCancelCountdown }) {
  return (
    <View className="absolute inset-0 z-20 items-center justify-center rounded-3xl bg-black/70" nativeID="training-session-live-countdown-overlay" testID="training-session-live-countdown-overlay">
      <Text className="text-base font-semibold text-white/80" nativeID="training-session-live-countdown-label" testID="training-session-live-countdown-label">Empezamos en</Text>
      <Text className="mt-2 text-8xl font-extrabold text-white" style={{ fontVariant: ['tabular-nums'] }} nativeID="training-session-live-countdown-value" testID="training-session-live-countdown-value">{value}</Text>
      <Pressable className="mt-6 h-11 items-center justify-center rounded-xl border border-white/40 px-5" nativeID="training-session-live-countdown-cancel" onPress={onCancelCountdown} testID="training-session-live-countdown-cancel">
        <Text className="text-xs font-semibold text-white" nativeID="training-session-live-countdown-cancel-label" testID="training-session-live-countdown-cancel-label">Cancelar inicio</Text>
      </Pressable>
    </View>
  );
}

function ConfirmCancelModal({ visible, onCancel, onConfirm }) {
  const colors = useThemeColors();
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (visible) notifyWarning(); }, [visible]);

  const handleConfirm = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await onConfirm();
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => { if (!loading) onCancel(); };

  return (
    <Modal animationType="fade" nativeID="training-session-live-cancel-modal" onRequestClose={handleCancel} testID="training-session-live-cancel-modal" transparent visible={visible}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-4" nativeID="training-session-live-cancel-modal-backdrop" onPress={handleCancel} testID="training-session-live-cancel-modal-backdrop">
        <Pressable className="w-full max-w-md rounded-2xl border border-rose-300 bg-surface-light p-6 shadow-xl dark:border-rose-900/50 dark:bg-surface" nativeID="training-session-live-cancel-modal-card" onPress={() => {}} testID="training-session-live-cancel-modal-card">
          <View className="mb-3 flex-row items-center gap-2" nativeID="training-session-live-cancel-modal-header" testID="training-session-live-cancel-modal-header">
            <MaterialCommunityIcons color={colors.error} name="stop-circle-outline" size={20} />
            <Text className="text-lg font-bold text-rose-700 dark:text-rose-400" nativeID="training-session-live-cancel-modal-title" testID="training-session-live-cancel-modal-title">Cancelar sesión</Text>
          </View>
          <Text className="text-sm leading-5 text-muted-light dark:text-slate-300" nativeID="training-session-live-cancel-modal-description" testID="training-session-live-cancel-modal-description">
            Vas a cancelar toda la sesión. Las series completadas o salteadas quedan guardadas; la que esté en curso se descarta.
          </Text>
          <View className="mt-5 flex-row gap-3" nativeID="training-session-live-cancel-modal-actions" testID="training-session-live-cancel-modal-actions">
            <Button
              className="flex-1"
              disabled={loading}
              idPrefix="training-session-live-cancel-modal-cancel-button"
              label="Seguir entrenando"
              onPress={handleCancel}
            />
            <Button
              className="flex-1"
              idPrefix="training-session-live-cancel-modal-confirm-button"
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

function SkipMenuModal({ visible, onCancel, onSkipSeries, onSkipExercise }) {
  return (
    <Modal animationType="fade" nativeID="training-session-live-skip-modal" onRequestClose={onCancel} testID="training-session-live-skip-modal" transparent visible={visible}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-4" nativeID="training-session-live-skip-modal-backdrop" onPress={onCancel} testID="training-session-live-skip-modal-backdrop">
        <Pressable className="w-full max-w-md rounded-2xl border border-line-light bg-surface-light p-6 shadow-xl dark:border-slate-700 dark:bg-surface" nativeID="training-session-live-skip-modal-card" onPress={() => {}} testID="training-session-live-skip-modal-card">
          <Text className="text-lg font-bold text-on-light dark:text-white" nativeID="training-session-live-skip-modal-title" testID="training-session-live-skip-modal-title">¿Qué querés saltear?</Text>
          <View className="mt-4 gap-3" nativeID="training-session-live-skip-modal-options" testID="training-session-live-skip-modal-options">
            <Button idPrefix="training-session-live-skip-modal-series-button" label="Saltear esta serie" level="outline" onPress={onSkipSeries} />
            <Button idPrefix="training-session-live-skip-modal-exercise-button" label="Saltear todo el ejercicio" level="outline" onPress={onSkipExercise} />
            <Button idPrefix="training-session-live-skip-modal-cancel-button" label="Cancelar" onPress={onCancel} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function FinishSummaryModal({ summary, onClose, visible }) {
  return (
    <Modal animationType="fade" nativeID="training-session-live-finish-set-modal" onRequestClose={onClose} testID="training-session-live-finish-set-modal" transparent visible={visible}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-4" nativeID="training-session-live-finish-set-modal-backdrop" onPress={onClose} testID="training-session-live-finish-set-modal-backdrop">
        <Pressable className="w-full max-w-md rounded-2xl border border-line-light bg-surface-light p-6 shadow-xl dark:border-slate-700 dark:bg-surface" nativeID="training-session-live-finish-set-modal-card" onPress={() => {}} testID="training-session-live-finish-set-modal-card">
          <View className="mb-4 flex-row items-center gap-2" nativeID="training-session-live-finish-set-modal-header" testID="training-session-live-finish-set-modal-header">
            <Text className="text-lg font-bold text-on-light dark:text-white" nativeID="training-session-live-finish-set-modal-title" testID="training-session-live-finish-set-modal-title">Serie finalizada</Text>
          </View>
          <View className="gap-2" nativeID="training-session-live-finish-set-modal-rows" testID="training-session-live-finish-set-modal-rows">
            <View className="flex-row items-center justify-between rounded-xl bg-surface-light-2 px-4 py-3 dark:bg-slate-900/60" nativeID="training-session-live-finish-set-modal-wall" testID="training-session-live-finish-set-modal-wall">
              <Text className="text-sm text-muted-light dark:text-slate-400" nativeID="training-session-live-finish-set-modal-wall-label" testID="training-session-live-finish-set-modal-wall-label">Tiempo total</Text>
              <Text className="text-sm font-bold text-on-light dark:text-white" style={{ fontVariant: ['tabular-nums'] }} nativeID="training-session-live-finish-set-modal-wall-value" testID="training-session-live-finish-set-modal-wall-value">{formatStopwatch(summary.wallMs)}</Text>
            </View>
            <View className="flex-row items-center justify-between rounded-xl bg-surface-light-2 px-4 py-3 dark:bg-slate-900/60" nativeID="training-session-live-finish-set-modal-active" testID="training-session-live-finish-set-modal-active">
              <Text className="text-sm text-muted-light dark:text-slate-400" nativeID="training-session-live-finish-set-modal-active-label" testID="training-session-live-finish-set-modal-active-label">Tiempo activo</Text>
              <Text className="text-sm font-bold text-on-light dark:text-white" style={{ fontVariant: ['tabular-nums'] }} nativeID="training-session-live-finish-set-modal-active-value" testID="training-session-live-finish-set-modal-active-value">{formatStopwatch(summary.activeMs)}</Text>
            </View>
            {summary.distanceMeters != null && (
              <View className="flex-row items-center justify-between rounded-xl bg-surface-light-2 px-4 py-3 dark:bg-slate-900/60" nativeID="training-session-live-finish-set-modal-distance" testID="training-session-live-finish-set-modal-distance">
                <Text className="text-sm text-muted-light dark:text-slate-400" nativeID="training-session-live-finish-set-modal-distance-label" testID="training-session-live-finish-set-modal-distance-label">Distancia</Text>
                <Text className="text-sm font-bold text-on-light dark:text-white" nativeID="training-session-live-finish-set-modal-distance-value" testID="training-session-live-finish-set-modal-distance-value">{formatMeters(summary.distanceMeters)}</Text>
              </View>
            )}
          </View>
          <Button
            className="mt-5 self-stretch"
            idPrefix="training-session-live-finish-set-modal-next-button"
            label="Siguiente"
            level="primary"
            onPress={onClose}
            size="lg"
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function LiveOverviewView({ sets, run, activeSetId, onOpenSet, onCancel, onOpenMessages, router }) {
  const [cancelVisible, setCancelVisible] = useState(false);
  return (
    <View className="flex-1" nativeID="training-session-live-overview-container" testID="training-session-live-overview-container">
      <ScrollView contentContainerClassName="p-4" nativeID="training-session-live-overview-scroll" testID="training-session-live-overview-scroll">
        <SetsOverview activeSetId={activeSetId} idPrefix="training-session-live-overview" onOpenSet={onOpenSet} run={run} sets={sets} />
        <View className="mt-4 flex-row flex-wrap gap-2" nativeID="training-session-live-overview-actions" testID="training-session-live-overview-actions">
          <Button className="flex-1" icon="message-text-outline" idPrefix="training-session-live-overview-messages-button" label="Mensajes" onPress={onOpenMessages} />
          <Button className="flex-1" icon="qrcode-scan" idPrefix="training-session-live-overview-attendance-button" label="Asistencia" onPress={() => router.push({ pathname: '/attendance/register', params: { returnTo: '/training-session-live' } })} />
        </View>
      </ScrollView>

      <View className="border-t border-line-light p-4 dark:border-slate-800" nativeID="training-session-live-overview-footer" testID="training-session-live-overview-footer">
        <HoldToCancelButton disabled={false} idPrefix="training-session-live-overview" onTrigger={() => setCancelVisible(true)} />
      </View>

      <ConfirmCancelModal onCancel={() => setCancelVisible(false)} onConfirm={onCancel} visible={cancelVisible} />
    </View>
  );
}

function LiveSeriesView({
  target,
  set,
  totalSeriesForExercise,
  activePhase,
  wallMs,
  distance,
  onStart,
  onPause,
  onResume,
  onFinish,
  onSkipSeries,
  onSkipExercise,
  onBack,
  onAdvance,
  onCancelConfirmed,
}) {
  const [countdown, setCountdown] = useState(null); // null = sin countdown corriendo
  const [skipVisible, setSkipVisible] = useState(false);
  const [summary, setSummary] = useState(null);
  const [cancelVisible, setCancelVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const countdownTimerRef = useRef(null);
  const gpsEnabled = useLiveSessionStore((s) => s.gpsEnabled);
  // Solo el aviso: 5 s de margen para que llegue el primer punto.
  const [gpsGraceOver, setGpsGraceOver] = useState(false);
  const counting = activePhase === 'running' && set.status === 'started';

  useEffect(() => {
    setGpsGraceOver(false);
    if (!counting) return undefined;
    const timer = setTimeout(() => setGpsGraceOver(true), 5000);
    return () => clearTimeout(timer);
  }, [counting]);

  useEffect(() => {
    logDebug(`LiveSeriesView montado set=${set.id} nombre="${set.exercise_name}" serie=${set.set_number + 1} status="${set.status}"`);
    return () => { if (countdownTimerRef.current) clearInterval(countdownTimerRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const beginAfterCountdown = async () => {
    try {
      await onStart(set.id);
    } catch (error) {
      notifyError();
      Toast.show({ type: 'error', text1: 'No pudimos iniciar la serie', text2: error.message });
    } finally {
      setBusy(false);
    }
  };

  // OJO acá: nunca llamar a beginAfterCountdown() (que termina disparando un
  // setState del HOOK PADRE vía onStart) desde DENTRO de un updater funcional
  // de setState de ESTE componente -- React lo rechaza con "Cannot update a
  // component while rendering a different component" (bug real, encontrado
  // en dispositivo 2026-09-29). Por eso el conteo se lleva en una variable
  // plana del closure del intervalo, no en el `prev` del updater -- mismo
  // patrón que ya usa el countdown de la pantalla asíncrona.
  const startCountdown = () => {
    let remaining = 3;
    setCountdown(remaining);
    countdownTimerRef.current = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        if (countdownTimerRef.current) { clearInterval(countdownTimerRef.current); countdownTimerRef.current = null; }
        setCountdown(null);
        setBusy(true);
        beginAfterCountdown();
      } else {
        setCountdown(remaining);
      }
    }, 1000);
  };

  const cancelCountdown = () => {
    if (countdownTimerRef.current) { clearInterval(countdownTimerRef.current); countdownTimerRef.current = null; }
    setCountdown(null);
  };

  const handlePlay = () => {
    if (busy) return;
    if (set.status === 'pending') { startCountdown(); return; }
    if (activePhase === 'paused') {
      setBusy(true);
      onResume().finally(() => setBusy(false));
    }
  };

  const handlePause = async () => {
    if (activePhase !== 'running' || busy) return;
    setBusy(true);
    try {
      await onPause();
    } finally {
      setBusy(false);
    }
  };

  const handleFinish = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const snap = await onFinish(set.id);
      setSummary(snap);
    } catch (error) {
      notifyError();
      Toast.show({ type: 'error', text1: 'No pudimos finalizar la serie', text2: error.message });
    } finally {
      setBusy(false);
    }
  };

  // onSkipSeries/onSkipExercise ya deciden y aplican la navegación (siguiente
  // serie o overview/finalizar) del lado del padre -- llamar a onBack() acá
  // encima pisaba esa decisión y siempre forzaba volver a overview, aunque
  // el padre hubiera elegido saltar directo a la próxima serie.
  const skipSeries = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onSkipSeries(set.id);
      setSkipVisible(false);
    } finally {
      setBusy(false);
    }
  };

  const skipExercise = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onSkipExercise(set.exercise_instance_id);
      setSkipVisible(false);
    } finally {
      setBusy(false);
    }
  };

  const running = activePhase === 'running' && set.status === 'started';
  const paused = activePhase === 'paused' && set.status === 'started';
  const showSkip = set.status === 'pending' || paused;
  const showTimer = running || paused;
  const idPrefix = `training-session-live-series-${set.id}`;
  const phaseLabel = running ? 'En curso' : paused ? 'En pausa' : countdown != null ? 'Preparando…' : 'Lista para iniciar';

  return (
    <View className="flex-1 p-4" nativeID={`${idPrefix}-container`} testID={`${idPrefix}-container`}>
      <View className="flex-1" nativeID={`${idPrefix}-card`} testID={`${idPrefix}-card`}>
        <View className="mb-3 min-h-[44px] flex-row items-center justify-between" nativeID={`${idPrefix}-header`} testID={`${idPrefix}-header`}>
          {/* Con la serie corriendo o en pausa no se puede salir: hay que
              terminarla, saltearla o cancelar. */}
          {running || paused ? <View nativeID={`${idPrefix}-back-placeholder`} testID={`${idPrefix}-back-placeholder`} /> : <ScreenBackButton idPrefix={`${idPrefix}-back`} label="Ejercicios" onPress={onBack} />}
          {showSkip ? <Button disabled={busy} icon="debug-step-over" idPrefix={`${idPrefix}-skip-button`} label="Saltear" onPress={() => setSkipVisible(true)} size="sm" /> : null}
        </View>

        <SeriesReadout
          distance={distance}
          exerciseName={set.exercise_name}
          target={target}
          hint={set.status === 'pending' ? 'Al iniciar hay una cuenta de 3 segundos.' : null}
          idPrefix={idPrefix}
          number={set.set_number + 1}
          phase={phaseLabel}
          timer={showTimer ? formatStopwatch(wallMs) : '00:00:00'}
          total={totalSeriesForExercise}
          warning={gpsEnabled && gpsGraceOver && distance == null && counting ? 'Sin señal de GPS: esta serie no registra distancia.' : null}
        />

        <View className="mt-4 gap-3" nativeID={`${idPrefix}-controls`} testID={`${idPrefix}-controls`}>
          {set.status === 'pending' && countdown == null && (
            <Button icon="play" idPrefix={`${idPrefix}-play-button`} label="Iniciar serie" level="primary" onPress={handlePlay} size="lg" />
          )}

          {paused && (
            <View className="flex-row gap-3" nativeID={`${idPrefix}-secondary-controls`} testID={`${idPrefix}-secondary-controls`}>
              <DragToFinishButton icon="play" idPrefix={`${idPrefix}-resume`} label="Reanudar" onTrigger={handlePlay} variant="resume" />
              <DragToFinishButton disabled={false} idPrefix={idPrefix} label="Finalizar" onTrigger={handleFinish} />
            </View>
          )}

          {running && (
            <View className="flex-row gap-3" nativeID={`${idPrefix}-running-controls`} testID={`${idPrefix}-running-controls`}>
              <DragToFinishButton icon="pause" idPrefix={`${idPrefix}-pause`} label="Pausar" onTrigger={handlePause} variant="neutral" />
              <DragToFinishButton disabled={false} idPrefix={idPrefix} label="Finalizar" onTrigger={handleFinish} />
            </View>
          )}
        </View>

        <View className="mt-4" nativeID={`${idPrefix}-cancel-zone`} testID={`${idPrefix}-cancel-zone`}>
          <HoldToCancelButton disabled={busy} idPrefix={idPrefix} onTrigger={() => setCancelVisible(true)} />
        </View>
      </View>

      {countdown != null && <CountdownOverlay onCancelCountdown={cancelCountdown} value={countdown} />}

      <SkipMenuModal onCancel={() => setSkipVisible(false)} onSkipExercise={skipExercise} onSkipSeries={skipSeries} visible={skipVisible} />
      <FinishSummaryModal onClose={() => { setSummary(null); onAdvance(); }} summary={summary ?? { wallMs: 0, activeMs: 0 }} visible={summary != null} />
      <ConfirmCancelModal
        onCancel={() => setCancelVisible(false)}
        onConfirm={async () => { await onCancelConfirmed(); }}
        visible={cancelVisible}
      />
    </View>
  );
}

function TrainingSessionLiveScreenContent() {
  useKeepAwake('training-session-live');
  const router = useRouter();
  const colors = useThemeColors();
  const clearLiveSession = useLiveSessionStore((s) => s.clearLiveSession);
  const pendingSession = useSessionRuntimeStore((s) => s.pendingSession);
  const setReviewSlot = useSessionReviewStore((s) => s.setReviewSlot);
  const myUserId = useAuthStore((s) => s.userId);
  const { user: myUser } = useUser(myUserId);
  const {
    booted,
    bootError,
    run,
    sets,
    connectionStatus,
    connectedPeerIds,
    pendingControl,
    clearPendingControl,
    distanceBySetId,
    tracePoints,
    activeSetId,
    activePhase,
    stopwatchWallMs,
    startSet,
    pauseSet,
    resumeSet,
    finishSet,
    skipSet,
    skipExercise,
    cancelSession,
    finalizeSession,
  } = useLiveSessionRuntime();
  const syncing = useSessionSyncStore((state) => (
    run?.session_instance_id != null && Boolean(state.syncingBySessionId[String(run.session_instance_id)])
  ));
  const [mode, setMode] = useState('overview'); // 'overview' | 'series'
  const [currentSetId, setCurrentSetId] = useState(null);
  const [finishing, setFinishing] = useState(false);
  const [sessionComplete, setSessionComplete] = useState(false);
  const [openingComparison, setOpeningComparison] = useState(false);
  const [fullscreenMap, setFullscreenMap] = useState(false);

  // "Ver comparación" (Gap 35): en presencial las series se suben de a una en
  // segundo plano y finalizeSession no espera la última. Antes de abrir la
  // comparación se fuerza un syncRun (idempotente: lo ya subido vuelve como
  // conflicto) para no mostrar la sesión con una serie de menos.
  const handleOpenComparison = async () => {
    if (openingComparison || !run) return;
    setOpeningComparison(true);
    await syncRun(run.id).catch((error) => logDebug(`[live] syncRun antes de comparar ERROR ${error.message}`));
    const params = { sessionInstanceId: run.session_instance_id, date: run.session_date };
    clearLiveSession();
    router.replace({ pathname: '/training-comparison/session', params });
  };

  const handleFinishSession = () => {
    const slot = buildFinishedSessionReviewSlot({ run, pendingSession, athleteUserId: myUserId });
    if (!slot) {
      clearLiveSession();
      router.back();
      return;
    }
    setReviewSlot(slot);
    clearLiveSession();
    router.replace({ pathname: '/training-session-review', params: buildReviewSlotNavParams(slot) });
  };

  // `run` recién existe después del bootstrap -- antes de eso, `teamId` es
  // null y los dos hooks de abajo simplemente no piden nada todavía (su
  // propio `enabled` interno por id, mismo patrón que el resto del repo).
  const teamId = run?.team_id ?? null;
  const { team } = useTeam(teamId);
  const { members: rosterMembers } = useTeamRoster(teamId);
  const trainerUserId = team?.ownerId ?? null;
  const trainerName = rosterMembers.find((m) => String(m.userId) === String(trainerUserId))?.name ?? null;
  const peerMembers = rosterMembers.filter((m) => String(m.userId) !== String(myUserId) && String(m.userId) !== String(trainerUserId));

  const [messagesVisible, setMessagesVisible] = useState(false);
  // String(...) -- misma key que usa la invalidación por WS en
  // use-live-session-runtime.js, ver el comentario ahí.
  const sessionInstanceId = run?.session_instance_id != null ? String(run.session_instance_id) : null;
  const { messages } = useSessionMessages(sessionInstanceId);
  const { sendMessage, isSending } = useSendSessionMessage(sessionInstanceId);
  const finalizeTriggeredRef = useRef(false);

  // Detecta que no queda ninguna serie pendiente y finaliza -- reacciona a
  // `sets` (no a un chequeo puntual dentro de advance()) para cubrir DOS
  // casos con el mismo código: (1) se acaba de terminar/saltear la última
  // serie de la sesión, y (2) el corredor RE-ENTRA a una sesión que ya
  // había quedado sin pendientes de una vuelta anterior (antes no pasaba
  // nada visible en este caso -- bug real reportado 2026-09-29). También
  // evita el problema de leer `sets` desde un closure potencialmente
  // obsoleto justo después de un await (advance() lo hacía antes) -- acá
  // siempre corre con el `sets` ya confirmado por React.
  useEffect(() => {
    if (!booted || sets.length === 0 || finalizeTriggeredRef.current) return;
    // "pending" no alcanza -- una serie recién iniciada (status "started")
    // tampoco es "pending" pero sigue en curso, no resuelta. Con solo chequear
    // "sin pending" bastaba con arrancar el conteo regresivo de la ÚLTIMA
    // serie de la sesión para que este efecto la diera por terminada de
    // inmediato (bug real, 2026-09-30: la sesión se cortaba sola apenas
    // arrancaba la última serie, sin completarla ni saltearla, esa serie
    // quedaba sin ended_at/duración -- nunca la toma getSetsForSync, por eso
    // aparecía "Sin registro" solo para esa). El criterio correcto es que
    // TODAS las series estén en un estado terminal.
    const allResolved = sets.every((s) => s.status === 'finished' || s.status === 'skipped' || s.status === 'interrupted');
    if (!allResolved) return;
    finalizeTriggeredRef.current = true;
    finalizeSession()
      .then(() => { notifySuccess(); setSessionComplete(true); })
      .catch(() => { notifyError(); finalizeTriggeredRef.current = false; });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sets, booted]);

  useEffect(() => {
    if (!pendingControl) return;
    if (pendingControl.event === 'announcement') {
      Toast.show({ type: 'info', text1: 'Aviso del entrenador', text2: pendingControl.payload?.message ?? '' });
      clearPendingControl();
      return;
    }
    if (pendingControl.event === 'session_paused') {
      // La pausa en sí ya la aplica el hook apenas llega el mensaje -- acá
      // solo se avisa.
      Toast.show({ type: 'info', text1: 'El entrenador pausó tu serie en curso' });
      clearPendingControl();
      return;
    }
    if (pendingControl.event === 'session_finished' && !finishing) {
      setFinishing(true);
      // El entrenador cierra la sesión PARA TODOS -- si este corredor ya
      // había resuelto todas sus series por su cuenta (el efecto de arriba ya
      // disparó finalizeSession), esto es un cierre legítimo, no se toca
      // nada más. Si NO había terminado, es una terminación temprana
      // EXTERNA (el corredor no la pidió) -- misma semántica que cancelar a
      // mano (interruptStartedSets + cancelRun + sync), para que el
      // registro quede con lo hecho hasta acá y lo demás "sin registro",
      // y el badge sea el rojo de interrumpida, no el verde de completada
      // (bug real, 2026-10-04: alguien que ni había arrancado un ejercicio
      // quedaba con la sesión colgada hasta que el entrenador insistía).
      if (finalizeTriggeredRef.current || sessionComplete) {
        handleFinishSession();
        return;
      }
      Toast.show({ type: 'info', text1: 'El entrenador finalizó la sesión' });
      cancelSession().finally(() => {
        clearLiveSession();
        router.back();
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingControl]);

  if (bootError) {
    return (
      <MobileOnlyRoute>
        <View className="flex-1 items-center justify-center bg-paper px-6 dark:bg-ink" nativeID="training-session-live-error" testID="training-session-live-error">
          <Text className="text-center text-base text-rose-700 dark:text-rose-400" nativeID="training-session-live-error-label" testID="training-session-live-error-label">
            No pudimos preparar la sesión.
          </Text>
          <Button className="mt-4" idPrefix="training-session-live-error-back" label="Volver" onPress={() => router.back()} />
        </View>
      </MobileOnlyRoute>
    );
  }

  if (!booted) {
    return (
      <MobileOnlyRoute>
        <View className="flex-1 items-center justify-center bg-paper dark:bg-ink" nativeID="training-session-live-loading" testID="training-session-live-loading">
          <ActivityIndicator color={colors.accent} size="large" />
          <Text className="mt-3 text-sm text-muted-light dark:text-slate-400" nativeID="training-session-live-loading-label" testID="training-session-live-loading-label">
            Preparando la sesión…
          </Text>
        </View>
      </MobileOnlyRoute>
    );
  }

  const handleOpenSet = (set) => {
    if (!set) return;
    setCurrentSetId(set.id);
    setMode('series');
  };

  // Igual que el flujo asíncrono: al terminar/saltear una serie se salta
  // directo a la próxima (sin volver a overview en el medio). La detección
  // de "no queda ninguna pendiente -> finalizar" vive aparte, en el efecto
  // de arriba (reacciona a `sets` ya confirmado, no a este closure).
  // `sourceSets` opcional: cuando el caller ya tiene un array más fresco que
  // el `sets` de este render (ver skipSet/skipExercise en el hook -- su
  // propio reloadSets recién resuelto), se usa ese en vez del closure de acá.
  const advance = (sourceSets) => {
    const list = sourceSets ?? sets;
    const next = list.find((s) => s.status === 'pending');
    if (next) {
      setCurrentSetId(next.id);
      setMode('series');
      return;
    }
    setMode('overview');
  };

  const handleFinishSet = async (setId) => {
    const snap = await finishSet(setId);
    return snap;
  };

  const handleSkipSet = async (setId) => {
    const updated = await skipSet(setId);
    advance(updated);
  };

  const handleSkipExercise = async (exerciseInstanceId) => {
    const updated = await skipExercise(exerciseInstanceId);
    advance(updated);
  };

  const handleCancelConfirmed = async () => {
    try {
      await cancelSession();
      notifySuccess();
    } catch {
      notifyError();
    } finally {
      clearLiveSession();
      router.back();
    }
  };

  const currentSet = mode === 'series' ? sets.find((s) => s.id === currentSetId) : null;

  return (
    <MobileOnlyRoute>
      <SafeAreaView className="flex-1 bg-paper dark:bg-ink" edges={['top', 'bottom']} nativeID="training-session-live-root" testID="training-session-live-root">
        <View className="items-center py-2" nativeID="training-session-live-banner-container" testID="training-session-live-banner-container">
          {connectionStatus && <ConnectionBanner status={connectionStatus} />}
        </View>

        <View className="flex-1 px-4" nativeID="training-session-live-map-wrap" testID="training-session-live-map-wrap">
          <LiveSessionMapPanel
            currentUserInitials={getUserInitials(myUser)}
            currentUserPhotoUrl={myUser?.photoUrl ?? null}
            finished={sessionComplete}
            fullscreen={fullscreenMap}
            onToggleFullscreen={() => setFullscreenMap((v) => !v)}
            tracePoints={tracePoints}
          />
        </View>

        {/* Nunca se desmonta -- se oculta con `display: 'none'` en vez de
            sacarlo del árbol, mismo criterio que training-session-active-screen.jsx
            (ahí sí era un bug real de pérdida de tiempo; acá el estado local de
            LiveSeriesView es solo de UI -- cronómetro/fase viven en el hook, no en
            este componente -- pero se unifica el mecanismo en las dos pantallas). */}
        <View className="flex-1" nativeID="training-session-live-content-wrap" style={fullscreenMap ? { display: 'none' } : undefined} testID="training-session-live-content-wrap">
          {currentSet ? (
            <LiveSeriesView
              activePhase={activePhase}
              distance={distanceBySetId.get(currentSet.id)}
              key={currentSet.id}
              onAdvance={advance}
              onBack={() => setMode('overview')}
              onCancelConfirmed={handleCancelConfirmed}
              onFinish={async (setId) => {
                const snap = await handleFinishSet(setId);
                return snap;
              }}
              onPause={pauseSet}
              onResume={resumeSet}
              onSkipExercise={handleSkipExercise}
              onSkipSeries={handleSkipSet}
              onStart={startSet}
              set={currentSet}
              target={plannedTarget(pendingSession, currentSet)}
              totalSeriesForExercise={sets.filter((s) => s.exercise_instance_id === currentSet.exercise_instance_id).length}
              wallMs={stopwatchWallMs}
            />
          ) : (
            <LiveOverviewView
              activePhase={activePhase}
              activeSetId={activeSetId}
              onCancel={handleCancelConfirmed}
              onOpenMessages={() => setMessagesVisible(true)}
              onOpenSet={handleOpenSet}
              router={router}
              run={run}
              sets={sets}
            />
          )}
        </View>

        <Modal animationType="fade" nativeID="training-session-live-complete-modal" onRequestClose={handleFinishSession} testID="training-session-live-complete-modal" transparent visible={sessionComplete}>
          <Pressable
            className="flex-1 items-center justify-center bg-black/50 px-4"
            nativeID="training-session-live-complete-modal-backdrop"
            onPress={handleFinishSession}
            testID="training-session-live-complete-modal-backdrop"
          >
            <Pressable className="w-full max-w-md items-center rounded-2xl border border-line-light bg-surface-light p-6 shadow-xl dark:border-slate-700 dark:bg-surface" nativeID="training-session-live-complete-modal-card" onPress={() => {}} testID="training-session-live-complete-modal-card">
              <MaterialCommunityIcons color={colors.accent} name="check-decagram" size={40} />
              <Text className="mt-2 text-xl font-bold text-on-light dark:text-white" nativeID="training-session-live-complete-modal-title" testID="training-session-live-complete-modal-title">¡Sesión completada!</Text>
              <Text className="mt-1 text-center text-sm text-muted-light dark:text-slate-400" nativeID="training-session-live-complete-modal-subtitle" testID="training-session-live-complete-modal-subtitle">
                Completaste todos los ejercicios de la sesión.
              </Text>
              {syncing && (
                <View className="mt-3 flex-row items-center gap-2" nativeID="training-session-live-complete-modal-syncing" testID="training-session-live-complete-modal-syncing">
                  <ActivityIndicator color={colors.accent} size="small" />
                  <Text accessibilityLiveRegion="polite" className="text-xs font-semibold text-muted-light dark:text-slate-400" nativeID="training-session-live-complete-modal-syncing-label" testID="training-session-live-complete-modal-syncing-label">
                    Sincronizando el registro…
                  </Text>
                </View>
              )}
              <Button className="mt-5 w-full" icon="scale-balance" idPrefix="training-session-live-complete-modal-compare-button" label="Comparar con lo planificado" level="tonal" loading={openingComparison} onPress={handleOpenComparison} />
              <Button
                className="mt-3 w-full"
                idPrefix="training-session-live-complete-modal-close-button"
                label="Terminar"
                level="primary"
                onPress={handleFinishSession}
                size="lg"
              />
            </Pressable>
          </Pressable>
        </Modal>

        <SessionMessagesModal
          connectedPeerIds={connectedPeerIds}
          idPrefix="training-session-live-messages-modal"
          isSending={isSending}
          myUserId={myUserId}
          onClose={() => setMessagesVisible(false)}
          onSend={sendMessage}
          messages={messages}
          role="runner"
          rosterMembers={peerMembers}
          trainerName={trainerName}
          trainerUserId={trainerUserId != null ? String(trainerUserId) : null}
          visible={messagesVisible}
        />
      </SafeAreaView>
    </MobileOnlyRoute>
  );
}

export function TrainingSessionLiveScreen() {
  return (
    <MobileOnlyRoute>
      <TrainingSessionLiveScreenContent />
    </MobileOnlyRoute>
  );
}
