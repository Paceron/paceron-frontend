import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { FormScroll } from '../shared/form-scroll.jsx';
import { useThemeColors } from '../../theme/colors.js';
import { isMobile } from '../../utils/platform.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { RequireAuth } from '../guards/require-auth.jsx';
import { buildReviewSlotNavParams, reviewSlotFromNavParams } from '../../utils/review-slot-nav.js';
import { useSessionReviewStore } from '../../store/session-review-store.js';
import { useSessionSyncStore } from '../../store/session-sync-store.js';
import { LoadingOverlay } from '../shared/loading-overlay.jsx';
import { useSessionFeedback, useSaveSetMutation, useFinishRunnerMutation, useSaveExerciseMutation, buildManualSetPayload } from '../../hooks/use-session-feedback.js';
import { useSessionInstance } from '../../hooks/use-session-instance.js';
import { useUser } from '../../hooks/use-user.js';
import { colorForUserId } from '../../utils/participant-color.js';
import { ParticipantAvatar } from './participant-avatar.jsx';
import { createRunnerSession } from '../../services/runnerSession.js';
import { createRunnerSessionEnsurer } from '../../utils/runner-session-ensure.js';
import { buildSessionReviewModel } from '../../services/normalizers.js';
import { useCompetitions } from '../../hooks/use-competitions.js';
import { findActiveMetricCompetitionId } from '../../utils/competition-match.js';
import { useFormDirty } from '../../hooks/use-form-dirty.js';
import { useUnsavedChangesGuard } from '../../hooks/use-unsaved-changes-guard.js';
import { DiscardChangesModal } from '../shared/discard-changes-modal.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { Reveal } from '../shared/reveal.jsx';
import { notifySuccess, notifyError } from '../../utils/haptics.js';
import { formatClock, formatDurationInput, parseClockToMs } from '../../utils/time.js';
import { formatMeters } from '../../utils/distance.js';
import { composeDateTime, deriveDurationMs, mirrorEndIfEmpty, splitDateTime } from '../../utils/datetime-parts.js';
import { Col, DateField, DurationField, InputField, TimeField, Row } from '../forms/fields.jsx';
import { SeriesTrajectoryMap } from './series-trajectory-map.jsx';
import { VoiceAnnotationControls } from './voice-annotation-controls.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { SectionCard } from '../forms/section-card.jsx';
import { ListRow } from '../shared/list-row.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';
import { StatusTag } from '../shared/status-tag.jsx';
import { SessionHero, sessionDayLabel } from './session-hero.jsx';
import { SubmitButton } from '../shared/submit-button.jsx';
import { Button } from '../shared/button.jsx';

const ROW_STATUS = {
  completed: { label: 'Completada', icon: 'check-circle-outline', color: 'accent' },
  skipped: { label: 'Salteada', icon: 'skip-next-circle-outline', color: 'onSurfaceVariant' },
  unregistered: { label: 'Sin registro', icon: 'circle-outline', color: 'onSurfaceVariant' },
};

const DASH = 'Sin dato';

const pad2 = (n) => String(n).padStart(2, '0');

const formatDayTime = (iso) => {
  if (!iso) return DASH;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return DASH;
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
};

// --- Guardado por ejercicio: una tanda de valores → varias series ---

function ExerciseBulkSave({ exercise, onClose, slot, ensureRunnerSession }) {
  const sessionInstanceId = slot.sessionInstanceId ?? slot.sessionInstance?.id;
  const { mutate: saveExercise, isPending } = useSaveExerciseMutation({ sessionInstanceId, athleteUserId: slot.athleteUserId, ensureRunnerSession });

  const [durationText, setDurationText] = useState('');
  const [activeText, setActiveText] = useState('');
  const [distanceText, setDistanceText] = useState('');
  const [annotations, setAnnotations] = useState('');
  const [error, setError] = useState(null);

  // Solo tiene sentido cargar de una vez las series que aún no tienen registro.
  const targets = exercise.rows.filter((row) => row.status !== 'skipped');
  const targetIds = targets.map((r) => r.setNumber).join(',');
  const boxId = `session-review-bulk-${exercise.exerciseId}`;

  const handleSave = () => {
    setError(null);
    const durationMs = String(durationText).trim() ? parseClockToMs(durationText) : null;
    if (String(durationText).trim() && durationMs == null) {
      setError('Duración: usá el formato mm:ss (ej. 3:30).');
      return;
    }
    const activeDurationMs = String(activeText).trim() ? parseClockToMs(activeText) : null;
    if (String(activeText).trim() && activeDurationMs == null) {
      setError('Tiempo activo: usá el formato mm:ss (ej. 3:30).');
      return;
    }
    let distanceMeters = null;
    if (String(distanceText).trim()) {
      const parsed = Number(distanceText);
      if (!Number.isFinite(parsed) || parsed < 0) {
        setError('Distancia: ingresá un número de metros.');
        return;
      }
      distanceMeters = parsed;
    }

    saveExercise(
      { slot, exerciseId: exercise.exerciseId, targets, values: { durationMs, activeDurationMs, distanceMeters, annotations: annotations.trim() || null } },
      {
        onSuccess: (saved) => {
          notifySuccess();
          Toast.show({ type: 'success', text1: 'Ejercicio guardado', text2: `${saved.length} serie(s) actualizadas.` });
          onClose();
        },
        onError: (err) => {
          notifyError();
          Toast.show({ type: 'error', text1: 'No pudimos guardar el ejercicio', text2: err?.message ?? '' });
        },
      },
    );
  };

  return (
    <View className="mb-3 mt-1 rounded-xl bg-surface-light-2 p-4 dark:bg-surface-2" key={targetIds} nativeID={boxId} testID={boxId}>
      <Text className="mb-3 text-[13px] leading-[18px] text-muted-light dark:text-slate-300" nativeID={`${boxId}-label`} testID={`${boxId}-label`}>
        Se guardan los mismos valores en las {targets.length} series de {exercise.exerciseName}. Lo que dejes vacío no se cambia.
      </Text>
      <Row>
        <Col><DurationField label="Duración" onChange={setDurationText} placeholder="mm:ss" value={durationText} /></Col>
        <Col><DurationField label="Tiempo activo" onChange={setActiveText} placeholder="mm:ss" value={activeText} /></Col>
        <Col><InputField keyboardType="number-pad" label="Distancia en metros" onChange={setDistanceText} placeholder="Ej. 1200" value={distanceText} /></Col>
      </Row>
      <InputField label="Anotaciones (opcional)" multiline numberOfLines={3} onChange={setAnnotations} value={annotations} />
      {error ? <Text className="mb-3 text-[13px] text-rose-700 dark:text-rose-400" nativeID={`${boxId}-error`} testID={`${boxId}-error`}>{error}</Text> : null}
      <View className="flex-row justify-end gap-2" nativeID={`${boxId}-actions`} testID={`${boxId}-actions`}>
        <Button disabled={isPending} idPrefix={`${boxId}-cancel`} label="Cancelar" onPress={onClose} />
        <Button idPrefix={`${boxId}-save`} label={`Guardar ${targets.length} series`} level="primary" loading={isPending} onPress={handleSave} />
      </View>
    </View>
  );
}

// --- Vista A: lista de ejercicios/series ---

// Los ejercicios de una sola serie van juntos en una tarjeta, uno por renglón:
// una tarjeta con título para cada uno era casi todo aire. Los de varias series
// siguen con la suya.
function groupReviewBlocks(model) {
  return model.reduce((blocks, exercise) => {
    const last = blocks[blocks.length - 1];
    if (exercise.rows.length === 1 && last?.[0].rows.length === 1) last.push(exercise);
    else blocks.push([exercise]);
    return blocks;
  }, []);
}

function ReviewListView({ slot, reviewModel, loading, completing, onOpenRow, refreshing, onRefresh, ensureRunnerSession }) {
  const colors = useThemeColors();
  const router = useRouter();
  const showBadge = slot.mode === 'review';
  // Gap 19: 'review' cubre TANTO finished como interrupted (y el manual que
  // acaba de autocompletarse, sin completionStatus seteado) -- sin esto, una
  // sesión cancelada a mitad de camino mostraba igual el badge verde
  // "Sesión completada", contradiciendo el badge rojo que ya se veía en el
  // pre-start para el mismo estado (bug real, 2026-10-04).
  const isInterrupted = slot.completionStatus === 'interrupted';
  const [bulkExerciseId, setBulkExerciseId] = useState(null);
  // El entrenador ve los registros de OTRO (slot.athleteUserId nunca es el
  // suyo en este modo) -- sin el nombre a la vista, la fila del back queda
  // vacía y toca adivinar de quién son estos registros hasta scrollear. Un
  // chip con avatar (mismo patrón que trainer-session-review-screen.jsx),
  // no solo texto -- un label suelto se perdía en el espacio vacío de la
  // fila (feedback real, 2026-10-05).
  const { user: athleteUser } = useUser(slot.role === 'trainer' ? slot.athleteUserId : null);
  const rows = reviewModel.flatMap((exercise) => exercise.rows);
  const done = rows.filter((row) => row.status === 'completed').length;
  const skipped = rows.filter((row) => row.status === 'skipped').length;
  const missing = rows.length - done - skipped;
  const athleteFullName = athleteUser ? `${athleteUser.name ?? ''} ${athleteUser.surname ?? ''}`.trim() : null;

  const renderRow = (exercise, row, first, title) => {
    const meta = ROW_STATUS[row.status] ?? ROW_STATUS.unregistered;
    const { durationMs, distanceMeters } = row.feedback ?? {};
    const figures = [durationMs != null ? formatClock(durationMs) : null, distanceMeters != null ? formatMeters(distanceMeters) : null].filter(Boolean);
    return (
      <ListRow
        accessibilityLabel={`${exercise.exerciseName}, serie ${row.setNumber}, ${meta.label}`}
        detail={figures.length ? figures.join(', ') : meta.label}
        first={first}
        idPrefix={`session-review-exercise-${exercise.exerciseId}-set-${row.setNumber}`}
        key={`${exercise.exerciseId}-${row.setNumber}`}
        leading={<MaterialCommunityIcons color={colors[meta.color]} name={meta.icon} size={20} />}
        onPress={() => onOpenRow({ exerciseId: exercise.exerciseId, exerciseName: exercise.exerciseName, setNumber: row.setNumber, row })}
        title={title}
      />
    );
  };

  return (
    <View className="flex-1 bg-paper dark:bg-ink" nativeID="session-review-screen-root" testID="session-review-screen-root">
      {/* El `max-w-3xl`/`self-center` vivían en el ScrollView -- eso hacía
          que su propio ancho (el panel que realmente scrollea) quedara
          angosto y centrado, inset del borde real de `session-review-
          screen-root`. El ScrollView ahora ocupa el ancho completo
          (`flex-1` solo) y el límite de ancho se aplica adentro, en el
          content container (`items-center` centra al hijo) + este wrapper
          (`max-w-3xl`) -- pedido real 2026-10-30. */}
      <ScrollView className="flex-1" contentContainerClassName="px-4 py-6" nativeID="session-review-screen-scroll" refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.accent} /> : undefined} showsVerticalScrollIndicator={false} testID="session-review-screen-scroll">
      <ScreenCard nativeID="session-review-screen-content" testID="session-review-screen-content">
        <ScreenHeader
          actions={<Button icon="chart-line" idPrefix="session-review-screen-comparison-button" label="Ver comparación" level="tonal" onPress={() => router.push({ pathname: '/training-comparison/session', params: { sessionInstanceId: slot.sessionInstanceId ?? slot.sessionInstance?.id, ...(slot.role === 'trainer' ? { athleteUserId: slot.athleteUserId } : null) } })} />}
          backLabel="Volver"
          idPrefix="session-review-screen"
          onBack={() => router.back()}
          title="Registro de sesión"
        />
        <SessionHero
          figure={`${done}/${rows.length}`}
          figureDetail={[skipped ? `${skipped} ${skipped === 1 ? 'salteada' : 'salteadas'}` : null, missing ? `${missing} sin registro` : null].filter(Boolean).join(', ') || 'Todas registradas'}
          idPrefix="session-review-screen"
          label="Series registradas"
          name={slot.sessionName ?? slot.sessionInstance?.name ?? 'Sesión'}
          note={completing ? 'Completando la sesión…' : null}
          scope={[sessionDayLabel(slot.date), slot.teamName, slot.groupName]}
          status={showBadge ? <StatusTag icon={isInterrupted ? 'alert-circle-outline' : 'check'} idPrefix="session-review-screen-completed-badge" label={isInterrupted ? 'Sesión interrumpida' : 'Sesión completada'} tone={isInterrupted ? 'warn' : 'accent'} /> : null}
        />

        {/* Solo el entrenador ve de quién es el registro. */}
        {athleteFullName ? (
          <SectionCard scope="session-review-screen-athlete" title="Corredor">
            <ListRow first idPrefix="session-review-screen-athlete-row" leading={<ParticipantAvatar color={colorForUserId(slot.athleteUserId)} idPrefix="session-review-screen-athlete" name={athleteFullName} photoUrl={athleteUser.photoUrl} size={40} />} title={athleteFullName} />
          </SectionCard>
        ) : null}

        {loading && reviewModel.length === 0 ? (
          <View className="items-center justify-center py-12" nativeID="session-review-screen-loading" testID="session-review-screen-loading">
            <ActivityIndicator color={colors.accent} />
          </View>
        ) : groupReviewBlocks(reviewModel).map((block) => {
          const first = block[0];
          const exerciseId = `session-review-exercise-${first.exerciseId}`;
          if (first.rows.length === 1) {
            return (
              <View className="mb-5 rounded-2xl border border-line-light bg-surface-light px-4 py-1.5 dark:border-slate-800 dark:bg-surface" key={first.exerciseId} nativeID={`${exerciseId}-singles`} testID={`${exerciseId}-singles`}>
                {block.map((exercise, index) => renderRow(exercise, exercise.rows[0], index === 0, exercise.exerciseName))}
              </View>
            );
          }
          const canBulkSave = first.rows.filter((row) => row.status === 'completed' || row.status === 'unregistered').length > 1;
          const bulkOpen = bulkExerciseId === first.exerciseId;
          return (
            <SectionCard
              action={canBulkSave && !bulkOpen ? <Button idPrefix={`${exerciseId}-bulk-toggle`} label="Cargar todas juntas" onPress={() => setBulkExerciseId(first.exerciseId)} size="sm" /> : null}
              key={first.exerciseId}
              scope={exerciseId}
              title={first.exerciseName}
            >
              {bulkOpen ? <Reveal idPrefix={`${exerciseId}-bulk-reveal`}><ExerciseBulkSave ensureRunnerSession={ensureRunnerSession} exercise={first} onClose={() => setBulkExerciseId(null)} slot={slot} /></Reveal> : null}
              {first.rows.map((row, index) => renderRow(first, row, index === 0, `Serie ${row.setNumber}`))}
            </SectionCard>
          );
        })}
      </ScreenCard>
      </ScrollView>
    </View>
  );
}

// Un dato ya guardado, para leer.
function Datum({ id, label, value, first = false }) {
  return (
    <View className={`flex-row justify-between gap-4 border-line-light py-3 dark:border-slate-800 ${first ? '' : 'border-t'}`} nativeID={id} testID={id}>
      <Text className="text-sm text-muted-light dark:text-slate-400" nativeID={`${id}-label`} testID={`${id}-label`}>{label}</Text>
      <Text className="min-w-0 shrink text-right text-sm font-semibold text-on-light dark:text-white" nativeID={`${id}-value`} testID={`${id}-value`}>{value}</Text>
    </View>
  );
}

function SetDetailView({ slot, exerciseId, exerciseName, row, onBack, onSeriesSaved, ensureRunnerSession }) {
  const wide = useContentIsWide();
  const feedback = row.feedback;
  // Mismo workaround que create-competition-screen.jsx/RouteDrawPicker para
  // el mapa dentro de un ScrollView (ver CLAUDE.md, sección maplibre-react-
  // native): en nativo, un pan/pinch sobre el mapa queda atrapado por el
  // ScrollView ancestro sin esto -- apaga el scroll mientras el dedo está
  // sobre el mapa, para que no compita por el gesto.
  const [mapInteracting, setMapInteracting] = useState(false);

  // "Sin registro" es editable en AMBOS modos, no solo en manual: una sesión
  // puede estar `finished` (todas las series completadas o salteadas) y aun así
  // quedarle alguna serie sin fila de feedback — por ejemplo una que el
  // corredor salteó y después quiere cargar igual. Guardarla crea la fila
  // (POST, no PATCH) vía buildManualSetPayload; ver useSaveSetMutation.
  const editable = row.status === 'completed' || row.status === 'unregistered';

  // Sin registro no hay nada para leer: se abre directo para cargar.
  const [editing, setEditing] = useState(row.status === 'unregistered');
  const [durationText, setDurationText] = useState(feedback?.durationMs != null ? formatDurationInput(String(feedback.durationMs)) : '');
  const [activeText, setActiveText] = useState(feedback?.activeDurationMs != null ? formatDurationInput(String(feedback.activeDurationMs)) : '');
  const [distanceText, setDistanceText] = useState(feedback?.distanceMeters != null ? String(Math.round(feedback.distanceMeters)) : '');
  // Fecha y hora van en los dos formatos que ya manejan DateField/TimeField
  // (DD/MM/AAAA y HH:mm); se componen a ISO recién en handleSave.
  const initialStart = useMemo(() => splitDateTime(feedback?.startedAt), [feedback?.startedAt]);
  const initialEnd = useMemo(() => splitDateTime(feedback?.endedAt), [feedback?.endedAt]);
  const [startedDate, setStartedDate] = useState(initialStart.date);
  const [startedTime, setStartedTime] = useState(initialStart.time);
  const [endedDate, setEndedDate] = useState(initialEnd.date);
  const [endedTime, setEndedTime] = useState(initialEnd.time);
  const [annotations, setAnnotations] = useState(feedback?.annotations ?? '');
  const [error, setError] = useState(null);

  const sessionInstanceId = slot.sessionInstanceId ?? slot.sessionInstance?.id;
  const { mutate: saveSet, isPending: saving } = useSaveSetMutation({ sessionInstanceId, athleteUserId: slot.athleteUserId, ensureRunnerSession });

  const isDirty = useFormDirty({ durationText, activeText, distanceText, startedDate, startedTime, endedDate, endedTime, annotations }, `${exerciseId}-${row.setNumber}`);
  const { confirmVisible, guardedClose, confirmDiscard, cancelDiscard } = useUnsavedChangesGuard(isDirty);

  // --- Editores de fecha/hora: espejo inicio→fin + duración derivada ---
  // Las dos reglas viven en utils/datetime-parts.js para que sean testeables
  // sin renderizar. Se aplican JUNTAS y en un solo lugar porque comparten el
  // mismo estado: tocar la fecha de inicio primero espeja el fin (quedaría
  // end==start) y después calcula la duración 0 → que deriveDurationMs
  // rechaza, así que recién cuando llega la hora del fin se completa sola.
  const applyDateTimeChange = (part, value) => {
    const next = { startedDate, startedTime, endedDate, endedTime, [part]: value };

    const isStartPart = part === 'startedDate' || part === 'startedTime';
    const mirrored = mirrorEndIfEmpty({
      startChanged: isStartPart,
      nextStartValue: value,
      currentEndValue: isStartPart ? next.endedDate : next.endedTime,
    });
    if (mirrored != null) {
      if (part === 'startedDate') next.endedDate = mirrored;
      else next.endedTime = mirrored;
    }

    // Solo autocompleta si el campo duración sigue vacío.
    const derived = deriveDurationMs({ durationText, ...next });
    if (derived != null) setDurationText(formatDurationInput(String(derived)));

    setStartedDate(next.startedDate);
    setStartedTime(next.startedTime);
    setEndedDate(next.endedDate);
    setEndedTime(next.endedTime);
  };

  const handleStartDateChange = (v) => applyDateTimeChange('startedDate', v);
  const handleStartTimeChange = (v) => applyDateTimeChange('startedTime', v);
  const handleEndDateChange = (v) => applyDateTimeChange('endedDate', v);
  const handleEndTimeChange = (v) => applyDateTimeChange('endedTime', v);

  const parseDuration = (text, label) => {
    const trimmed = String(text ?? '').trim();
    if (!trimmed) return null;
    const ms = parseClockToMs(trimmed);
    if (ms == null) {
      setError(`${label}: escribí solo números, por ejemplo 330 para 3:30.`);
      return undefined;
    }
    return ms;
  };

  const handleSave = () => {
    setError(null);

    const durationParsed = parseDuration(durationText, 'Duración');
    if (durationParsed === undefined) return;
    const activeParsed = parseDuration(activeText, 'Tiempo activo');
    if (activeParsed === undefined) return;

    const durationMs = durationParsed ?? feedback?.durationMs ?? null;
    const activeDurationMs = activeParsed ?? feedback?.activeDurationMs ?? null;

    let distanceMeters = feedback?.distanceMeters ?? null;
    if (String(distanceText ?? '').trim()) {
      const parsed = Number(distanceText);
      if (!Number.isFinite(parsed) || parsed < 0) {
        setError('Distancia: ingresá un número de metros.');
        return;
      }
      distanceMeters = parsed;
    }

    // Inicio/fin: fecha y hora se componen juntas. Si la fecha está vacía pero
    // la hora no (o al revés) se considera inválido — a medio escribir no se guarda.
    const resolveDateTime = (dateText, timeText, fallbackIso, label) => {
      const hasDate = Boolean(String(dateText).trim());
      const hasTime = Boolean(String(timeText).trim());
      if (!hasDate && !hasTime) return { value: fallbackIso ?? null };
      if (!hasDate || !hasTime) {
        setError(`${label}: cargá fecha y hora, o ninguna de las dos.`);
        return { invalid: true };
      }
      const composed = composeDateTime(dateText, timeText);
      if (!composed) {
        setError(`${label}: fecha u hora inválida.`);
        return { invalid: true };
      }
      return { value: composed.toISOString() };
    };

    const start = resolveDateTime(startedDate, startedTime, feedback?.startedAt, 'Inicio');
    if (start.invalid) return;
    const end = resolveDateTime(endedDate, endedTime, feedback?.endedAt, 'Fin');
    if (end.invalid) return;

    if (start.value && end.value && new Date(end.value) < new Date(start.value)) {
      setError('El fin no puede ser anterior al inicio.');
      return;
    }

    const editValues = {
      startedAt: start.value ?? null,
      endedAt: end.value ?? null,
      durationMs,
      activeDurationMs,
      distanceMeters,
      annotations: annotations.trim() || null,
    };
    const createPayload = buildManualSetPayload({ slot, exerciseId, setNumber: row.setNumber, values: editValues });
    saveSet(
      { feedback, editValues, createPayload },
      {
        onSuccess: () => {
          onSeriesSaved();
          notifySuccess();
          Toast.show({ type: 'success', text1: 'Serie guardada' });
          // Vuelve al listado: la serie ya quedó persista y el detalle ya no
          // tiene nada pendiente. El effect que completa la sesión vive en
          // ReviewFlow (que sigue montado), así que el PATCH finished igual
          // dispara aunque salgamos del detalle en el mismo tick.
          onBack();
        },
        onError: (err) => {
          notifyError();
          Toast.show({ type: 'error', text1: 'No pudimos guardar la serie', text2: err?.message ?? '' });
        },
      },
    );
  };

  const handleBack = () => guardedClose(() => onBack());

  const displayDuration = (ms) => {
    if (ms == null) return DASH;
    return formatClock(ms);
  };

  // El input muestra mm:ss pero lo que se guarda (y lo que el backend llama
  // duration_ms) son milisegundos. Mostrar el equivalente abajo del valor
  // evita la confusión de un label que decía "ms" sobre un campo "mm:ss".

  const meta = ROW_STATUS[row.status] ?? ROW_STATUS.unregistered;
  const fieldId = `session-review-detail-field-${row.setNumber}`;

  return (
    <View className="flex-1 bg-paper dark:bg-ink" nativeID="session-review-detail-root" testID="session-review-detail-root">
      <FormScroll className="flex-1" contentContainerClassName="px-4 py-6" nativeID="session-review-detail-scroll" scrollEnabled={!mapInteracting} showsVerticalScrollIndicator={false} testID="session-review-detail-scroll">
      <ScreenCard maxWidthClassName="max-w-[1100px]" nativeID="session-review-detail-card" testID="session-review-detail-card">
        <ScreenHeader
          actions={editable && !editing ? <Button icon="pencil-outline" idPrefix="session-review-detail-edit-button" label="Editar" level="tonal" onPress={() => setEditing(true)} /> : null}
          backLabel="Registro de sesión"
          idPrefix="session-review-detail"
          onBack={handleBack}
          subtitle={`${exerciseName}, ${meta.label.toLowerCase()}`}
          title={`Serie ${row.setNumber}`}
        />

        <View className={feedback && wide ? 'flex-row items-start gap-5' : ''} nativeID="session-review-detail-columns" testID="session-review-detail-columns">
          <View className={feedback && wide ? 'min-w-0 flex-1' : ''} nativeID="session-review-detail-data" testID="session-review-detail-data">
            <SectionCard scope="session-review-detail-fields" title={editing ? 'Datos de la serie' : 'Lo que quedó registrado'}>
              {row.status === 'skipped' ? (
                <Text className="text-sm leading-5 text-muted-light dark:text-slate-400" nativeID="session-review-detail-skipped-note" testID="session-review-detail-skipped-note">Esta serie se salteó, así que no tiene datos para editar.</Text>
              ) : editing ? (
                <Reveal idPrefix="session-review-detail-edit-reveal">
                  <Row>
                    <Col><DateField disableFutureLimit label="Fecha de inicio" onChange={handleStartDateChange} value={startedDate} /></Col>
                    <Col><TimeField label="Hora de inicio" onChange={handleStartTimeChange} value={startedTime} /></Col>
                  </Row>
                  <Row>
                    <Col><DateField disableFutureLimit label="Fecha de fin" onChange={handleEndDateChange} value={endedDate} /></Col>
                    <Col><TimeField label="Hora de fin" onChange={handleEndTimeChange} value={endedTime} /></Col>
                  </Row>
                  <Row>
                    <Col><DurationField label="Duración" onChange={setDurationText} placeholder="mm:ss" value={durationText} /></Col>
                    <Col><DurationField label="Tiempo activo" onChange={setActiveText} placeholder="mm:ss" value={activeText} /></Col>
                  </Row>
                  <InputField keyboardType="number-pad" label="Distancia en metros" onChange={setDistanceText} placeholder="Ej. 1200" value={distanceText} />
                  <InputField hideErrorRow label="Anotaciones (opcional)" multiline numberOfLines={4} onChange={setAnnotations} value={annotations} />
                  <VoiceAnnotationControls onAppendText={setAnnotations} text={annotations} />
                  {error ? <Text accessibilityLiveRegion="polite" className="mt-3 text-[13px] text-rose-700 dark:text-rose-400" nativeID="session-review-detail-error" testID="session-review-detail-error">{error}</Text> : null}
                  <SubmitButton className="mt-4" idPrefix="session-review-detail-save-button" label="Guardar serie" loading={saving} onPress={handleSave} />
                </Reveal>
              ) : (
                <>
                  <Datum first id={`${fieldId}-duration`} label="Duración" value={displayDuration(feedback?.durationMs)} />
                  <Datum id={`${fieldId}-active`} label="Tiempo activo" value={displayDuration(feedback?.activeDurationMs)} />
                  <Datum id={`${fieldId}-distance`} label="Distancia" value={feedback?.distanceMeters != null ? formatMeters(feedback.distanceMeters) : DASH} />
                  <Datum id={`${fieldId}-started`} label="Inicio" value={formatDayTime(feedback?.startedAt)} />
                  <Datum id={`${fieldId}-ended`} label="Fin" value={formatDayTime(feedback?.endedAt)} />
                  {feedback?.reportSource ? <Datum id={`${fieldId}-source`} label="Cargado por" value={feedback.reportSource === 'entrenador' ? 'El entrenador' : 'El corredor'} /> : null}
                  {feedback?.annotations ? <Datum id={`${fieldId}-annotations`} label="Anotaciones" value={feedback.annotations} /> : null}
                </>
              )}
            </SectionCard>
          </View>

          {feedback ? (
            <View className={wide ? 'w-[440px]' : ''} nativeID="session-review-detail-map" testID="session-review-detail-map">
              <SectionCard action={<Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID="session-review-detail-points" testID="session-review-detail-points">{feedback.pointsCount > 0 ? `${feedback.pointsCount} puntos de GPS` : 'Sin GPS'}</Text>} scope="session-review-detail-trajectory" title="Trayectoria">
                <SeriesTrajectoryMap feedbackId={feedback.id} onMapTouchEnd={() => setMapInteracting(false)} onMapTouchStart={() => setMapInteracting(true)} pointsCount={feedback.pointsCount} />
              </SectionCard>
            </View>
          ) : null}
        </View>
      </ScreenCard>
      </FormScroll>

      <DiscardChangesModal onCancel={cancelDiscard} onConfirm={confirmDiscard} visible={confirmVisible} />
    </View>
  );
}

// --- Flujo (Vista A ↔ Vista B) ---

function ReviewFlow({ slot, initialExerciseId, initialSetNumber }) {
  const router = useRouter();
  const [selected, setSelected] = useState(null);
  const [completedNow, setCompletedNow] = useState(false);
  // Resuelve la serie abierta por URL UNA sola vez al cargar (F5/entrada
  // directa) -- el ref evita que vuelva a disparar después de que el propio
  // onOpenRow/onBack de abajo actualicen esos mismos params.
  const autoSelectedRef = useRef(false);

  const sessionInstanceId = slot.sessionInstanceId ?? slot.sessionInstance?.id;
  const { sessionInstance: fetchedSessionInstance, loading: instanceLoading } = useSessionInstance(sessionInstanceId, !slot.sessionInstance);
  const sessionInstance = slot.sessionInstance ?? fetchedSessionInstance;
  const { groups, loading, error: feedbackError, refetch: refetchFeedback } = useSessionFeedback(sessionInstanceId, slot.athleteUserId);
  const syncing = useSessionSyncStore((s) => Boolean(s.syncingBySessionId[String(sessionInstanceId)]));
  const wasSyncingRef = useRef(false);
  useEffect(() => {
    if (wasSyncingRef.current && !syncing) refetchFeedback();
    wasSyncingRef.current = syncing;
  }, [syncing, refetchFeedback]);
  const { refreshing, onRefresh } = usePullToRefresh(refetchFeedback);
  // Spec 4b (Gap 33 punto 29) -- mismo criterio que session-pre-start-screen.jsx:
  // un ingreso manual (retroactivo) también cuenta si cae dentro de la ventana
  // de una competencia type='metric' activa del atleta en cuestión.
  const { competitions: activeMetricCompetitions } = useCompetitions(slot.teamId, { status: 'active' });

  // Una sesión manual sin runner_session solo lo crea cuando hay un guardado
  // real: entrar a ver el registro no debe marcar al atleta como "sin cerrar".
  const ensureRunnerSession = useMemo(() => {
    if (slot.mode !== 'manual') return null;
    return createRunnerSessionEnsurer(() => {
      const competitionId = findActiveMetricCompetitionId(activeMetricCompetitions, slot.athleteUserId, slot.date);
      return createRunnerSession(sessionInstanceId, { startDate: new Date().toISOString(), athleteUserId: slot.athleteUserId, competitionId });
    });
  }, [slot.mode, sessionInstanceId, slot.athleteUserId, slot.date, activeMetricCompetitions]);

  // Completar la sesión (PATCH finished) vive ACÁ y no en el detalle: al
  // guardar una serie se vuelve al listado, el detalle se desmonta, y el
  // effect igual tiene que correr. Solo dispara si hubo al menos un guardado
  // en esta visita (no al entrar a una sesión que ya venía completa).
  const { mutate: finishRunner, isPending: finishing } = useFinishRunnerMutation({ sessionInstanceId, athleteUserId: slot.athleteUserId });
  const saveCountRef = useRef(0);
  const finishedRef = useRef(false);
  useEffect(() => {
    if (slot.mode !== 'manual' || saveCountRef.current === 0 || finishedRef.current) return;
    const all = buildSessionReviewModel(sessionInstance ?? {}, groups);
    const total = all.reduce((acc, exercise) => acc + exercise.rows.length, 0);
    const registered = all.reduce((acc, exercise) => acc + exercise.rows.filter((r) => r.status === 'completed').length, 0);
    if (registered === total && total > 0) {
      finishedRef.current = true;
      finishRunner(undefined, { onSuccess: () => setCompletedNow(true) });
    }
  }, [groups, slot.mode, sessionInstance, finishRunner]);

  const reviewModel = useMemo(() => buildSessionReviewModel(sessionInstance ?? {}, groups), [sessionInstance, groups]);
  const sessionName = slot.sessionName ?? sessionInstance?.name;

  // F5/entrada directa con una serie abierta -- antes siempre volvía al
  // listado, porque "cuál serie está abierta" solo vivía en `selected`
  // (estado local), nunca en la URL (pedido real, 2026-10-29). Reconstruye
  // la selección inicial apenas el modelo está listo, una sola vez.
  useEffect(() => {
    if (autoSelectedRef.current || !initialExerciseId || !initialSetNumber || reviewModel.length === 0) return;
    autoSelectedRef.current = true;
    const exercise = reviewModel.find((e) => String(e.exerciseId) === String(initialExerciseId));
    const row = exercise?.rows.find((r) => String(r.setNumber) === String(initialSetNumber));
    if (exercise && row) {
      setSelected({ exerciseId: exercise.exerciseId, exerciseName: exercise.exerciseName, setNumber: row.setNumber, row });
    }
  }, [reviewModel, initialExerciseId, initialSetNumber]);

  // El segundo término evita el flash de "Sin registro" mientras el fetch de
  // feedback todavía está en vuelo -- buildSessionReviewModel ya corre con
  // `groups` en su default vacío ([]) antes de que la respuesta llegue, así
  // que sin este gate se ve (por un instante) como si nada estuviera
  // registrado y después "aparece" la info real (bug real reportado
  // 2026-09-30). Solo bloquea el PRIMER fetch (groups.length === 0) -- un
  // refetch de fondo con datos ya mostrados no debería tapar la pantalla.
  if ((instanceLoading && !sessionInstance) || (loading && groups.length === 0)) {
    return (
      <View className="flex-1 bg-paper dark:bg-ink" nativeID="session-review-loading-root" testID="session-review-loading-root">
        <LoadingOverlay
          fullScreen
          id="session-review-loading"
          label={syncing ? 'Sincronizando el registro…' : 'Cargando el registro…'}
          visible
        />
      </View>
    );
  }

  // Sin esto, un fallo se vería como si no hubiera nada registrado.
  if (feedbackError && groups.length === 0) {
    return (
      <View className="flex-1 justify-center bg-paper px-4 dark:bg-ink" nativeID="session-review-error-root" testID="session-review-error-root">
        <ErrorState idPrefix="session-review-error" message="No pudimos cargar el registro." onRetry={() => refetchFeedback()} />
        <Button className="mt-3 self-center" idPrefix="session-review-error-back-button" label="Volver" onPress={() => router.back()} />
      </View>
    );
  }

  if (!sessionInstance?.exercises?.length) {
    return (
      <View className="flex-1 items-center justify-center bg-paper px-6 dark:bg-ink" nativeID="session-review-empty-root" testID="session-review-empty-root">
        <Text className="mb-4 text-center text-sm text-muted-light dark:text-slate-400" nativeID="session-review-empty-label" testID="session-review-empty-label">
          Esta sesión no tiene ejercicios para revisar.
        </Text>
        <Button idPrefix="session-review-empty-back-button" label="Volver" level="primary" onPress={() => router.back()} />
      </View>
    );
  }

  const navSlot = { ...slot, sessionName, sessionInstance, mode: completedNow ? 'review' : slot.mode };
  const baseNavParams = buildReviewSlotNavParams(navSlot);

  if (selected) {
    return (
      <View className="flex-1" nativeID="session-review-sync-detail-root" testID="session-review-sync-detail-root">
        <SetDetailView
          ensureRunnerSession={ensureRunnerSession}
          exerciseId={selected.exerciseId}
          exerciseName={selected.exerciseName}
          key={`${selected.exerciseId}-${selected.setNumber}`}
          onBack={() => {
            setSelected(null);
            router.replace({ params: baseNavParams, pathname: '/training-session-review' });
          }}
          onSeriesSaved={() => {
            saveCountRef.current += 1;
          }}
          row={selected.row}
          slot={{ ...slot, sessionName, sessionInstance }}
        />
        <LoadingOverlay fullScreen id="session-review-sync" label="Sincronizando el registro…" visible={syncing} />
      </View>
    );
  }

  return (
    <View className="flex-1" nativeID="session-review-sync-list-root" testID="session-review-sync-list-root">
      <PageReveal idPrefix="session-review-page-reveal">
      <ReviewListView
        completing={finishing}
        ensureRunnerSession={ensureRunnerSession}
        loading={loading}
        onOpenRow={(payload) => {
          setSelected(payload);
          router.replace({ params: { ...baseNavParams, exerciseId: String(payload.exerciseId), setNumber: String(payload.setNumber) }, pathname: '/training-session-review' });
        }}
        onRefresh={onRefresh}
        refreshing={refreshing}
        reviewModel={reviewModel}
        slot={navSlot}
      />
      </PageReveal>
      <LoadingOverlay fullScreen id="session-review-sync" label="Sincronizando el registro…" visible={syncing} />
    </View>
  );
}

export function SessionReviewScreen() {
  return (
    <RequireAuth>
      <SessionReviewScreenContent />
    </RequireAuth>
  );
}

function SessionReviewScreenContent() {
  // El store (Zustand, sin persist) es el camino rápido -- siempre
  // preferido, cero requests extra. Un F5 en web lo vacía (bug real,
  // 2026-10-05): ahí se reconstruye desde los params de la URL (puestos por
  // start-session-button.jsx/session-pre-start-screen.jsx/trainer-session-
  // review-screen.jsx) -- `ReviewFlow` ya sabe pedir `sessionInstance` por
  // REST cuando no vino en el slot, así que acá alcanza con los IDs.
  const navParams = useLocalSearchParams();
  const storeReviewSlot = useSessionReviewStore((s) => s.reviewSlot);
  const reviewSlot = storeReviewSlot ?? reviewSlotFromNavParams(navParams);
  if (!reviewSlot) return <Redirect href="/" />;
  return (
    <ReviewFlow
      initialExerciseId={navParams.exerciseId}
      initialSetNumber={navParams.setNumber}
      key={`${reviewSlot.sessionInstanceId}-${reviewSlot.athleteUserId}-${reviewSlot.mode}`}
      slot={reviewSlot}
    />
  );
}
