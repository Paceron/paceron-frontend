import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useTrainingPlans } from '../../hooks/use-training-plans.js';
import { useSessions } from '../../hooks/use-sessions.js';
import { useGroupCalendar, useGroupCalendarMutations } from '../../hooks/use-group-calendar.js';
import { useFormDirty } from '../../hooks/use-form-dirty.js';
import { useUnsavedChangesGuard } from '../../hooks/use-unsaved-changes-guard.js';
import { DiscardChangesModal } from '../shared/discard-changes-modal.jsx';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { CalendarDayFields } from './calendar-day-fields.jsx';
import { buildStampDraft, addDaysISO } from '../../utils/build-stamp-draft.js';
import { formatDisplayDate, formatWeekdayLabel } from '../../utils/format-date-display.js';
import { notifySuccess, notifyError } from '../../utils/haptics.js';
import { useCalendarActivityStore } from '../../store/calendar-activity-store.js';
import { KIND_LABELS } from '../../utils/calendar-kind-colors.js';
import { validateCalendarDayFieldsTimeWindow } from '../../utils/calendar-day-fields-validation.js';

// Resumen de la fila colapsada: con N actividades (E18.4 — antes mostraba
// una sola, leída de un shape plano que ya no existe) se listan sus
// labels separadas por coma; sin ninguna, es un día de descanso del plan
// (§7.3/§8.4 de la spec — un sequence_no sin activities, no un kind
// 'rest' que ya no existe en ningún nivel).
function activitySummaryLabel(activity) {
  if (activity.kind === 'other') return activity.otherName || KIND_LABELS.other;
  return KIND_LABELS[activity.kind] ?? KIND_LABELS.other;
}

function daySummaryLabel(activities) {
  if (activities.length === 0) return 'Descanso';
  return activities.map(activitySummaryLabel).join(', ');
}

// Una fila expandida por `sequence_no` del plan, con una instancia de
// CalendarDayFields por ACTIVIDAD (no una sola) — cada actividad del
// mismo día se edita por separado, con su propio idPrefix único
// (`${idPrefix}-activity-${position}`) para que nativeID/testID no
// colisionen entre actividades de la misma fila.
function StampPreviewRow({ day, onToggleExpand, expanded, sessionOptions, onChangeActivity, existingDay, onToggleExclude }) {
  const colors = useThemeColors();
  const idPrefix = `stamp-plan-day-${day.sequenceNo}`;
  const excluded = Boolean(day.excluded);
  const hasActivities = day.activities.length > 0;

  return (
    <View className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-900" nativeID={idPrefix} testID={idPrefix}>
      <View className="flex-row items-center gap-2" nativeID={`${idPrefix}-row`} testID={`${idPrefix}-row`}>
        <Pressable
          accessibilityRole="button"
          className="flex-1 flex-row items-center gap-2 active:opacity-80"
          disabled={excluded || !hasActivities}
          nativeID={`${idPrefix}-toggle`}
          onPress={onToggleExpand}
          testID={`${idPrefix}-toggle`}
        >
          <Text className="w-28 shrink-0 text-xs font-semibold text-slate-500 dark:text-slate-400" nativeID={`${idPrefix}-date`} testID={`${idPrefix}-date`}>
            {formatWeekdayLabel(day.date, { short: true })} {formatDisplayDate(day.date)}
          </Text>
          <Text className="flex-1 text-sm text-slate-900 dark:text-white" nativeID={`${idPrefix}-summary`} testID={`${idPrefix}-summary`}>
            {daySummaryLabel(day.activities)}
          </Text>
          {!excluded && hasActivities && <MaterialCommunityIcons color={colors.onSurfaceVariant} name={expanded ? 'chevron-up' : 'chevron-down'} size={20} />}
        </Pressable>
        {existingDay && (
          <Pressable
            accessibilityLabel={excluded ? 'Conservar el contenido actual' : 'Se va a pisar — tocar para conservar'}
            className={`rounded-full px-2 py-0.5 ${excluded ? 'bg-slate-200 dark:bg-slate-700' : 'bg-amber-100 dark:bg-amber-900/30'}`}
            nativeID={`${idPrefix}-conflict-badge`}
            onPress={() => onToggleExclude(day.sequenceNo)}
            testID={`${idPrefix}-conflict-badge`}
          >
            <Text
              className={`text-[10px] font-semibold ${excluded ? 'text-slate-600 dark:text-slate-300' : 'text-amber-700 dark:text-amber-400'}`}
              nativeID={`${idPrefix}-conflict-badge-label`}
              testID={`${idPrefix}-conflict-badge-label`}
            >
              {excluded ? 'Se conserva' : 'Se pisa'}
            </Text>
          </Pressable>
        )}
      </View>

      {expanded && !excluded && hasActivities && (
        <View className="mt-2 gap-3" nativeID={`${idPrefix}-expanded`} testID={`${idPrefix}-expanded`}>
          {day.activities.map((activity, activityIndex) => {
            const activityIdPrefix = `${idPrefix}-activity-${activity.position}`;
            return (
              <View key={activity.position} nativeID={activityIdPrefix} testID={activityIdPrefix}>
                {day.activities.length > 1 && (
                  <Text className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500" nativeID={`${activityIdPrefix}-label`} testID={`${activityIdPrefix}-label`}>
                    Actividad {activityIndex + 1} de {day.activities.length}
                  </Text>
                )}
                <CalendarDayFields
                  currentSessionInstance={null}
                  disabled={false}
                  idPrefix={activityIdPrefix}
                  isPresencial={activity.isPresencial}
                  kind={activity.kind}
                  onIsPresencialChange={(v) => onChangeActivity(day.sequenceNo, activity.position, { isPresencial: v, touched: true })}
                  onKindChange={(v) => onChangeActivity(day.sequenceNo, activity.position, { kind: v, touched: true })}
                  onOtherNameChange={(text) => onChangeActivity(day.sequenceNo, activity.position, { otherName: text, touched: true })}
                  onPresencialLocationChange={(v) => onChangeActivity(day.sequenceNo, activity.position, { presencialLocation: v, touched: true })}
                  onPresencialTimeFromChange={(v) => onChangeActivity(day.sequenceNo, activity.position, { presencialTimeFrom: v, touched: true })}
                  onPresencialTimeToChange={(v) => onChangeActivity(day.sequenceNo, activity.position, { presencialTimeTo: v, touched: true })}
                  onSessionIdChange={(v) => onChangeActivity(day.sequenceNo, activity.position, { sessionId: v, touched: true })}
                  otherName={activity.otherName ?? ''}
                  presencialLocation={activity.presencialLocation}
                  presencialTimeFrom={activity.presencialTimeFrom ?? ''}
                  presencialTimeTo={activity.presencialTimeTo ?? ''}
                  sessionId={activity.sessionId ?? ''}
                  sessionOptions={sessionOptions}
                />
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

// `startDate` es fijo — siempre viene del día clickeado en el menú del
// calendario (CalendarDayMenu → "Estampar plan"), no hay selector de
// fecha propio: si el entrenador se equivocó de día, cierra y vuelve a
// abrir desde el día correcto. Al elegir un plan se arma el preview de
// una — no hay paso "Continuar" separado, el selector de plan queda fijo
// arriba y el preview aparece scrolleable debajo apenas hay un plan.
export function StampPlanModal({ visible, onClose, groupId, ownerId, startDate }) {
  const colors = useThemeColors();
  const { plans } = useTrainingPlans(ownerId);
  const { sessions } = useSessions(ownerId);
  const { clearDay, createAssignment, stampPlan, isStamping } = useGroupCalendarMutations(groupId);
  const startActivity = useCalendarActivityStore((state) => state.startActivity);
  const finishActivity = useCalendarActivityStore((state) => state.finishActivity);

  const [planId, setPlanId] = useState('');
  const [draftDays, setDraftDays] = useState([]);
  const [expandedSeq, setExpandedSeq] = useState(null);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  // Progreso real (no inventado) solo para el loop de días tocados a mano
  // abajo -- cada uno es su propia request secuencial, así que hay una
  // cuenta real de "cuántos van". El stampPlan en sí es una sola request
  // atómica del lado del backend, sin granularidad que mostrar.
  const [touchedProgress, setTouchedProgress] = useState(null);

  const plan = plans.find((p) => p.id === planId) ?? null;
  // `plan.dayCount`, NO `plan.days.length`: §8.6 hace equivalentes mandar un
  // slot con `activities: []` y omitirlo del array, así que `plan.days` puede
  // venir con huecos. Con el length del array sparse, un plan de 7 días cuyos
  // sequence_no 6 y 7 están vacíos pedía el calendario solo hasta startDate+4
  // — esas dos fechas quedaban sin consultar, el badge "Se pisa" no aparecía y
  // `hasConflicts`/`force` salían false aunque el backend tuviera contenido
  // ahí, terminando en un 409 que la UI no podía explicar. Mismo dayCount que
  // usa buildStampDraft para densificar el preview.
  const planDayCount = plan ? (plan.dayCount ?? plan.days.length) : 0;
  const rangeEnd = plan && startDate ? addDaysISO(startDate, planDayCount - 1) : null;
  const { assignments: existingDays } = useGroupCalendar(groupId, startDate || null, rangeEnd);
  // Map is presence-only: collapses several assignments per date into one, keeping the last.
  // Safe here because existingByDate is only ever used as a Boolean presence test
  // (line ~175: `Boolean(existingByDate[d.date])` to decide hasConflicts), never for content.
  // Mostrar N activities por plan day en el preview (la foto propuesta por
  // el plan, antes de guardar) ya está hecho -- ver StampPreviewRow arriba.
  // Esto sigue siendo presence-only porque es sobre el OTRO lado: cuántas
  // asignaciones YA existen en esa fecha en el grupo, solo para decidir
  // "Se pisa"/"Se conserva" por fecha -- no hace falta su contenido.
  const existingByDate = useMemo(() => Object.fromEntries(existingDays.map((d) => [d.date, d])), [existingDays]);
  // `existingByDate` es una query en vivo -- el stampPlan de handleSave
  // invalida ['group-calendar', groupId] en su onSuccess, y ESE refetch
  // trae de vuelta los días que esta misma operación recién escribió,
  // mostrando "Se pisa" contra su propia escritura a mitad de guardado
  // (2026-11-10). Se congela la foto al arrancar el guardado y se usa esa
  // foto SOLO mientras `saving` es true -- antes de apretar Guardar, el
  // preview sigue viva (cambiar de plan o alternar "Se pisa"/"Se conserva"
  // tiene que seguir reflejando datos reales).
  const frozenExistingByDateRef = useRef(null);
  const effectiveExistingByDate = saving ? (frozenExistingByDateRef.current ?? existingByDate) : existingByDate;

  const isDirty = useFormDirty({ planId, draftDays }, visible);
  const { confirmVisible, guardedClose, confirmDiscard, cancelDiscard, bypassGuard } = useUnsavedChangesGuard(isDirty);

  const resetKey = visible;
  const prevResetKeyRef = useRef(resetKey);
  if (resetKey !== prevResetKeyRef.current) {
    prevResetKeyRef.current = resetKey;
    setPlanId('');
    setDraftDays([]);
    setExpandedSeq(null);
    setError(null);
    frozenExistingByDateRef.current = null;
  }

  const prevPlanIdRef = useRef(planId);
  if (planId !== prevPlanIdRef.current) {
    prevPlanIdRef.current = planId;
    setDraftDays(plan ? buildStampDraft(plan, startDate) : []);
    setExpandedSeq(null);
    setError(null);
  }

  if (!startDate) return null;

  const sessionOptions = sessions.map((s) => ({ id: s.id, name: s.name }));

  const handleClose = () => guardedClose(onClose);

  // Actualiza UNA actividad (identificada por `position` dentro de su
  // `sequenceNo`), no el día entero -- con N actividades por sequence_no
  // (E18.4) editar una no puede pisar las demás.
  const handleChangeActivity = (sequenceNo, position, updates) => {
    setDraftDays((prev) => prev.map((d) => (
      d.sequenceNo === sequenceNo
        ? { ...d, activities: d.activities.map((a) => (a.position === position ? { ...a, ...updates } : a)) }
        : d
    )));
  };

  const handleToggleExclude = (sequenceNo) => {
    setDraftDays((prev) => prev.map((d) => (d.sequenceNo === sequenceNo ? { ...d, excluded: !d.excluded } : d)));
    setExpandedSeq((prev) => (prev === sequenceNo ? null : prev));
  };

  const handleSave = async () => {
    // Paridad con bulk-edit-days-modal.jsx#handleSubmit (E18.4 — stamp no
    // tenía ninguna validación de horario, el cuarto consumidor de
    // CalendarDayFields que la Tarea 15 dejó pendiente). Se valida cada
    // actividad de cada día NO excluido, sin importar si se tocó o no: una
    // actividad sin editar viene del plan (ya debería estar bien formada),
    // pero si el entrenador la tocó y la dejó en un estado inválido
    // (un solo extremo del horario, fin antes que inicio, presencial sin
    // ubicación) hay que avisarle antes de mandar nada, no después de que
    // el stamp ya escribió el plan en el backend.
    for (const day of draftDays) {
      if (day.excluded) continue;
      for (const activity of day.activities) {
        const message = validateCalendarDayFieldsTimeWindow({
          isPresencial: activity.isPresencial,
          timeFrom: activity.presencialTimeFrom,
          timeTo: activity.presencialTimeTo,
          location: activity.presencialLocation,
        });
        if (message) {
          setError(`${formatDisplayDate(day.date)}: ${message}`);
          return;
        }
      }
    }
    setError(null);

    frozenExistingByDateRef.current = existingByDate;
    const affectedDates = draftDays.filter((d) => !d.excluded).map((d) => d.date);
    startActivity(groupId, affectedDates);
    setSaving(true);
    try {
      const excludeDates = draftDays.filter((d) => d.excluded).map((d) => d.date);
      const hasConflicts = draftDays.some((d) => !d.excluded && Boolean(existingByDate[d.date]));
      const stampResult = await stampPlan({ planId, startDate, force: hasConflicts, excludeDates });
      if (!stampResult.success) {
        notifyError();
        if (stampResult.presencialCollision) {
          Toast.show({ type: 'error', text1: 'Colisión presencial', text2: stampResult.message ?? 'Choca con un grupo de otro equipo.' });
        } else if (stampResult.conflict) {
          Toast.show({ type: 'error', text1: 'El calendario cambió', text2: 'Volvé a revisar el preview antes de guardar.' });
        } else {
          Toast.show({ type: 'error', text1: 'No pudimos estampar el plan', text2: stampResult.error });
        }
        return;
      }

      // "Tocado" ahora es por ACTIVIDAD (día.activities[i].touched), no por
      // día -- un día cuenta como tocado si alguna de sus N actividades se
      // editó a mano en el preview.
      const touchedDays = draftDays.filter((d) => !d.excluded && d.activities.some((a) => a.touched));
      if (touchedDays.length > 0) setTouchedProgress({ done: 0, total: touchedDays.length });
      // El stamp en sí ya salió bien (es atómico del lado del backend); este
      // loop es "además aplicá mis ediciones del preview", y cada paso puede
      // fallar por separado. Con N asignaciones por fecha un fallo a mitad de
      // camino deja el día parcial, así que no se puede avisar "Plan estampado"
      // a secas: sin este flag, el Toast de éxito se mostraba igual encima de
      // los de error y el entrenador se iba creyendo que quedó todo aplicado.
      let touchedFailed = false;
      for (let i = 0; i < touchedDays.length; i += 1) {
        const day = touchedDays[i];
        // stampPlan ya escribió el contenido del plan en esta fecha -- este
        // loop aplica la edición del trainer en el preview POR ENCIMA de eso.
        // Bajo multi-assignment-per-day una fecha puede tener N asignaciones,
        // así que no hay un "upsert" de una sola fila: hace falta vaciar la
        // fecha (clearDay) y recién ahí crear UNA asignación POR CADA
        // actividad del sequence_no, en orden de `position` -- igual que ya
        // hace stampPlan con `force`, pero acá con N filas en vez de una
        // (E18.3: el loop anterior creaba exactamente una asignación por
        // día tocado, perdiendo todas las actividades salvo la primera). Si
        // clearDay falla, no seguir a createAssignment -- quedaría la
        // asignación de stamp MÁS la nueva en vez de reemplazarla.
        const clearResult = await clearDay({ date: day.date });
        if (!clearResult.success) {
          touchedFailed = true;
          notifyError();
          Toast.show({ type: 'error', text1: `No pudimos ajustar el día ${day.date}`, text2: clearResult.error });
          setTouchedProgress({ done: i + 1, total: touchedDays.length });
          continue;
        }
        for (const activity of day.activities) {
          // toAssignmentPayload (vía createAssignment) lee `timeFrom`/
          // `timeTo`/`location` -- nombres de campo del modelo de
          // asignación (§7.2 de la spec), distintos de los nombres de
          // dominio de plan (`presencialTimeFrom`/`presencialTimeTo`/
          // `presencialLocation`) que usa cada activity del draft. Mismo
          // mapeo que bulk-edit-days-modal.jsx#handleSubmit.
          const assignment = {
            date: day.date,
            kind: activity.kind,
            otherName: activity.otherName,
            sessionId: activity.sessionId,
            isPresencial: activity.isPresencial,
            timeFrom: activity.presencialTimeFrom,
            timeTo: activity.presencialTimeTo,
            location: activity.presencialLocation,
          };
          const result = await createAssignment({ assignment });
          if (!result.success) {
            // No se corta el loop: la fecha ya quedó vacía por el clearDay de
            // arriba, así que seguir intentando las actividades restantes deja
            // el día lo más completo posible. Cortar acá lo dejaría más roto.
            touchedFailed = true;
            notifyError();
            Toast.show({ type: 'error', text1: `No pudimos ajustar el día ${day.date}`, text2: result.error });
          }
        }
        setTouchedProgress({ done: i + 1, total: touchedDays.length });
      }

      if (touchedFailed) {
        Toast.show({ type: 'info', text1: 'Plan estampado con ajustes pendientes', text2: 'Revisá los días que no pudimos ajustar.' });
      } else {
        notifySuccess();
        Toast.show({ type: 'success', text1: 'Plan estampado' });
      }
      if (stampResult.sameTeamWarnings?.length > 0) {
        Toast.show({ type: 'info', text1: 'Superposición con otro grupo', text2: 'Mismo equipo — se guardó igual.' });
      }
      bypassGuard(onClose);
    } finally {
      setTouchedProgress(null);
      setSaving(false);
      finishActivity(groupId, affectedDates);
    }
  };

  return (
    <>
      <Modal animationType="fade" nativeID="stamp-plan-modal" onRequestClose={handleClose} testID="stamp-plan-modal" transparent visible={visible}>
        <View className="flex-1 items-center justify-center bg-black/50 px-4" nativeID="stamp-plan-modal-container" testID="stamp-plan-modal-container">
          <Pressable className="absolute inset-0" nativeID="stamp-plan-modal-backdrop" onPress={handleClose} testID="stamp-plan-modal-backdrop" />
          <View
            className="max-h-[85%] w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-surface"
            nativeID="stamp-plan-modal-card"
            testID="stamp-plan-modal-card"
          >
            <Text className="mb-2 text-lg font-bold text-slate-900 dark:text-white" nativeID="stamp-plan-modal-title" testID="stamp-plan-modal-title">
              Estampar plan desde {formatDisplayDate(startDate)}
            </Text>
            <Text className="mb-3 text-xs text-slate-500 dark:text-slate-400" nativeID="stamp-plan-modal-copy" testID="stamp-plan-modal-copy">
              Una fecha marcada &ldquo;Se pisa&rdquo; se vacía por completo antes de escribir el contenido del plan — no se fusiona con lo que ya tenía. Un día del plan sin actividades (Descanso) no toca ni limpia esa fecha del grupo.
            </Text>

            {error && (
              <Text className="mb-2 text-xs text-red-600 dark:text-red-400" nativeID="stamp-plan-modal-error" testID="stamp-plan-modal-error">{error}</Text>
            )}

            <ResponsiveSelectField
              dense
              label="Plan"
              onChange={setPlanId}
              options={plans.map((p) => ({ id: p.id, name: p.name }))}
              placeholder="Elegí un plan"
              value={planId}
            />

            {plan ? (
              <>
                <ScrollView className="mt-3 max-h-96" nativeID="stamp-plan-modal-preview-scroll" testID="stamp-plan-modal-preview-scroll">
                  <View className="gap-2" nativeID="stamp-plan-modal-preview-list" testID="stamp-plan-modal-preview-list">
                    {draftDays.map((day) => (
                      <StampPreviewRow
                        day={day}
                        existingDay={effectiveExistingByDate[day.date] ?? null}
                        expanded={expandedSeq === day.sequenceNo}
                        key={day.sequenceNo}
                        onChangeActivity={handleChangeActivity}
                        onToggleExclude={handleToggleExclude}
                        onToggleExpand={() => setExpandedSeq((prev) => (prev === day.sequenceNo ? null : day.sequenceNo))}
                        sessionOptions={sessionOptions}
                      />
                    ))}
                  </View>
                </ScrollView>
                <View className="mt-4 flex-row gap-3" nativeID="stamp-plan-modal-preview-actions" testID="stamp-plan-modal-preview-actions">
                  <Pressable
                    className="h-11 flex-1 items-center justify-center rounded-full border border-slate-200 hover:bg-slate-100 active:opacity-70 dark:border-slate-700 dark:hover:bg-slate-800"
                    nativeID="stamp-plan-modal-cancel-button"
                    onPress={handleClose}
                    testID="stamp-plan-modal-cancel-button"
                  >
                    <Text className="text-sm font-semibold text-slate-700 dark:text-slate-200" nativeID="stamp-plan-modal-cancel-button-label" testID="stamp-plan-modal-cancel-button-label">
                      Cancelar
                    </Text>
                  </Pressable>
                  <Pressable
                    className={`h-11 flex-1 flex-row items-center justify-center gap-2 rounded-full bg-primary hover:opacity-90 active:opacity-80 ${saving || isStamping ? 'opacity-60' : ''}`}
                    disabled={saving || isStamping}
                    nativeID="stamp-plan-modal-save-button"
                    onPress={handleSave}
                    testID="stamp-plan-modal-save-button"
                  >
                    {saving || isStamping ? (
                      <ActivityIndicator color={colors.onPrimary} size="small" />
                    ) : (
                      <Text className="text-sm font-semibold uppercase tracking-wide text-[#111518]" nativeID="stamp-plan-modal-save-button-label" testID="stamp-plan-modal-save-button-label">
                        Guardar
                      </Text>
                    )}
                  </Pressable>
                </View>

                {(saving || isStamping) && (
                  <Text className="mt-2 text-center text-xs text-slate-500 dark:text-slate-400" nativeID="stamp-plan-modal-processing-hint" testID="stamp-plan-modal-processing-hint">
                    {touchedProgress
                      ? `Ajustando día ${touchedProgress.done} de ${touchedProgress.total}…`
                      : `Estampando ${draftDays.length} día${draftDays.length === 1 ? '' : 's'}… puede demorar unos segundos.`}
                  </Text>
                )}
              </>
            ) : (
              <Text className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400" nativeID="stamp-plan-modal-empty-hint" testID="stamp-plan-modal-empty-hint">
                Elegí un plan para ver el preview de los días.
              </Text>
            )}
          </View>
        </View>
      </Modal>

      <DiscardChangesModal onCancel={cancelDiscard} onConfirm={confirmDiscard} visible={confirmVisible} />
    </>
  );
}
