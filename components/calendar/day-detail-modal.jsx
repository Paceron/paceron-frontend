import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { isCalendarDayClosed } from '../../utils/calendar-day-closed.js';
import { formatDisplayDate } from '../../utils/format-date-display.js';
import { notifySuccess, notifyError } from '../../utils/haptics.js';
import { useGroupCalendarMutations } from '../../hooks/use-group-calendar.js';
import { StartSessionButton } from './start-session-button.jsx';
import { ConfirmDestructiveModal } from '../shared/confirm-destructive-modal.jsx';
import { useCalendarActivityStore } from '../../store/calendar-activity-store.js';
import { assignmentTimeRange, assignmentTitle, collisionText } from '../../utils/calendar-board.js';
import { openLocationInMaps } from '../../utils/maps-link.js';
import { shortPlaceLabel } from '../../utils/location-address-format.js';
import { sessionDayLabel } from '../session-runtime/session-hero.jsx';
import { SessionPlan, planSummary } from '../session-runtime/session-plan.jsx';
import { StatusTag } from '../shared/status-tag.jsx';
import { Button } from '../shared/button.jsx';

// Detalle de una asignación: cuándo y qué es arriba, el plan entero en el medio y
// lo que se puede hacer abajo, siempre a mano aunque el plan sea largo.
//
// `aggregated` y `role` son independientes: `aggregated` muestra equipo, grupo y
// horarios que se pisan (vale para los dos calendarios); `role` decide las
// acciones. Editar y Cancelar navegan; "Vaciar día" pide confirmación porque
// alcanza a todas las asignaciones de la fecha.
function AssignmentDetailPanel({ assignment, aggregated, role, onClose, onRequestClear, idPrefix = 'day-detail-modal-detail-panel' }) {
  const router = useRouter();
  const colors = useThemeColors();
  const closed = isCalendarDayClosed(assignment.date, {});
  const isCancelled = assignment.kind === 'cancelled';
  const isTraining = assignment.kind === 'training';

  const handleEdit = () => {
    onClose();
    router.push(`/teams/${assignment.teamId}/groups/${assignment.groupId}/calendar/${assignment.date}?assignmentId=${assignment.id}`);
  };
  const handleCancel = () => {
    onClose();
    router.push(`/teams/${assignment.teamId}/groups/${assignment.groupId}/calendar/${assignment.date}?action=cancel&assignmentId=${assignment.id}`);
  };

  const conflict = collisionText(assignment);

  const exercises = assignment.sessionInstance?.exercises ?? [];
  const scope = [aggregated ? assignment.teamName : null, aggregated ? assignment.groupName : null, assignment.isPresencial ? 'Presencial' : isTraining ? 'Asíncrona' : null].filter(Boolean).join(' · ');

  return (
    <View className="max-h-full w-full overflow-hidden rounded-2xl border border-line-light bg-surface-light dark:border-slate-700 dark:bg-surface" nativeID={idPrefix} testID={idPrefix}>
      <View className="flex-row items-start gap-3 bg-hero p-5" nativeID={`${idPrefix}-header`} testID={`${idPrefix}-header`}>
        <View className="min-w-0 flex-1" nativeID={`${idPrefix}-header-text`} testID={`${idPrefix}-header-text`}>
          <Text className="text-[13px] font-semibold text-on-hero" nativeID={`${idPrefix}-when`} testID={`${idPrefix}-when`}>{`${sessionDayLabel(assignment.date)}, ${assignmentTimeRange(assignment).toLowerCase()}`}</Text>
          <Text accessibilityRole="header" className={`mt-1 text-[22px] font-bold leading-7 text-on-hero ${isCancelled ? 'line-through' : ''}`} nativeID={`${idPrefix}-title`} testID={`${idPrefix}-title`}>{assignmentTitle(assignment)}</Text>
          {scope ? <Text className="mt-1 text-[13px] text-muted-hero" nativeID={`${idPrefix}-scope`} testID={`${idPrefix}-scope`}>{scope}</Text> : null}
          {assignment.isPresencial && assignment.location?.label ? (
            <Pressable accessibilityHint="Abre el mapa" accessibilityLabel={assignment.location.label} accessibilityRole="link" className="mt-1 min-h-[36px] flex-row items-center gap-1.5 self-start hover:opacity-80 active:opacity-70" nativeID={`${idPrefix}-place`} onPress={() => openLocationInMaps(assignment.location)} testID={`${idPrefix}-place`}>
              <MaterialCommunityIcons color="#f3faf5" name="map-marker-outline" size={16} />
              <Text className="shrink text-sm text-on-hero underline" nativeID={`${idPrefix}-place-label`} numberOfLines={2} testID={`${idPrefix}-place-label`}>{shortPlaceLabel(assignment.location.label)}</Text>
            </Pressable>
          ) : null}
        </View>
        <Pressable accessibilityLabel="Cerrar" accessibilityRole="button" className="h-11 w-11 items-center justify-center rounded-xl bg-[rgba(243,250,245,0.13)] hover:bg-[rgba(243,250,245,0.2)] active:bg-[rgba(243,250,245,0.28)]" nativeID={`${idPrefix}-close`} onPress={onClose} testID={`${idPrefix}-close`}>
          <MaterialCommunityIcons color="#f3faf5" name="close" size={20} />
        </Pressable>
      </View>
      {isCancelled || conflict || exercises.length ? (
        <ScrollView contentContainerClassName="gap-4 p-5" nativeID={`${idPrefix}-content`} style={{ flexGrow: 0, flexShrink: 1 }} testID={`${idPrefix}-content`}>
          {isCancelled ? (
            <View className="items-start gap-1.5" nativeID={`${idPrefix}-cancelled`} testID={`${idPrefix}-cancelled`}>
              <StatusTag idPrefix={`${idPrefix}-status`} label="Cancelada" tone="danger" />
              {assignment.cancelledReason ? <Text className="text-sm text-on-light dark:text-slate-200" nativeID={`${idPrefix}-reason`} testID={`${idPrefix}-reason`}>{assignment.cancelledReason}</Text> : null}
            </View>
          ) : null}
          {conflict ? <View className="flex-row items-start gap-1.5" nativeID={`${idPrefix}-collision`} testID={`${idPrefix}-collision`}><MaterialCommunityIcons color={colors.warn} name="alert-outline" size={17} /><Text className="shrink text-sm font-semibold text-amber-800 dark:text-amber-400" nativeID={`${idPrefix}-collision-label`} testID={`${idPrefix}-collision-label`}>{conflict}</Text></View> : null}
          {exercises.length ? (
            <>
              <Text className="text-sm font-semibold text-on-light dark:text-slate-200" nativeID={`${idPrefix}-summary`} testID={`${idPrefix}-summary`}>{planSummary(exercises)}</Text>
              <SessionPlan compact exercises={exercises} idPrefix={idPrefix} />
            </>
          ) : null}
        </ScrollView>
      ) : null}
      <View className="flex-row flex-wrap gap-2 border-t border-line-light px-5 py-4 dark:border-slate-800" nativeID={`${idPrefix}-actions`} testID={`${idPrefix}-actions`}>
        {isCancelled ? null : <StartSessionButton assignment={assignment} onNavigate={onClose} role={role} teamId={role === 'trainer' ? assignment.teamId : undefined} />}
        {role === 'trainer' ? <Button icon="pencil-outline" idPrefix={`${idPrefix}-edit`} label="Editar" onPress={handleEdit} size="sm" /> : null}
        {role === 'trainer' && isTraining ? <Button icon="calendar-remove-outline" idPrefix={`${idPrefix}-cancel`} label="Cancelar sesión" level="dangerQuiet" onPress={handleCancel} size="sm" /> : null}
        {role === 'trainer' && !closed ? <Button icon="trash-can-outline" idPrefix={`${idPrefix}-clear`} label="Vaciar día" level="dangerQuiet" onPress={() => onRequestClear(assignment)} size="sm" /> : null}
      </View>
    </View>
  );
}

// `clearTarget` queda a nivel del modal (no por fila) porque un solo
// ConfirmDestructiveModal alcanza para cualquiera de las cajas de la
// grilla -- mismo patrón que trainings-history-tab.jsx con su
// bulk-delete compartido. Vacía TODO el día (todas las asignaciones de
// esa fecha), no solo la asignación que se tocó -- mismo endpoint de
// siempre (clearDay), la decisión de "qué botón abre esta confirmación"
// es lo único que cambió con la grilla.
function ClearDayConfirm({ clearTarget, onCancel, onCleared }) {
  const queryClient = useQueryClient();
  const { clearDay, isClearingDay } = useGroupCalendarMutations(clearTarget?.groupId ?? null);
  const startActivity = useCalendarActivityStore((state) => state.startActivity);
  const finishActivity = useCalendarActivityStore((state) => state.finishActivity);

  const handleConfirm = async () => {
    startActivity(clearTarget?.groupId, [clearTarget?.date]);
    try {
      const result = await clearDay({ date: clearTarget.date });
      if (!result.success) {
        notifyError();
        Toast.show({ type: 'error', text1: 'No pudimos vaciar el día', text2: result.error });
        return;
      }
      // La query agregada (administered-calendar/member-calendar) es un
      // cache aparte del de group-calendar -- clearDay ya invalida este
      // último, acá se invalida el que de verdad alimenta este modal.
      queryClient.invalidateQueries({ queryKey: ['administered-calendar'] });
      queryClient.invalidateQueries({ queryKey: ['member-calendar'] });
      notifySuccess();
      Toast.show({ type: 'success', text1: 'Día vaciado' });
      onCleared();
    } finally {
      finishActivity(clearTarget?.groupId, [clearTarget?.date]);
    }
  };

  return (
    <ConfirmDestructiveModal
      confirmLabel="Vaciar"
      description={clearTarget ? `Vas a vaciar el día ${formatDisplayDate(clearTarget.date)} para ${clearTarget.groupName}. Esta acción no se puede deshacer.` : ''}
      idPrefix="day-detail-modal-clear-confirm"
      loading={isClearingDay}
      onCancel={onCancel}
      onConfirm={handleConfirm}
      title="Vaciar día"
      visible={Boolean(clearTarget)}
    />
  );
}

// Modal de UNA sola asignación. La vista Día ya muestra la grilla del día,
// así que abrir DayDetailModal desde ahí duplicaba la grilla y encima
// apilaba el panel de detalle: dos capas para la misma información. Acá el
// panel ES la tarjeta, con la misma confirmación de "Vaciar día" que usa
// DayDetailModal (vaciar es del DÍA, no de la asignación).
export function AssignmentDetailModal({ assignment, aggregated, onClose, role }) {
  const [clearTarget, setClearTarget] = useState(null);
  // La asignación se retiene mientras el panel está abierto: el botón
  // "Vaciar día" cierra el detalle ANTES de pedir la confirmación (así lo
  // hace AssignmentDetailPanel para los tres roles), y sin retenerla la
  // confirmación quedaría dentro de un Modal ya cerrado.
  const [retained, setRetained] = useState(assignment ?? null);
  const displayed = assignment ?? retained;
  const visible = Boolean(assignment) || Boolean(clearTarget);

  useEffect(() => {
    if (assignment) setRetained(assignment);
  }, [assignment]);

  const handleClose = () => {
    setClearTarget(null);
    onClose();
  };

  return (
    <Modal animationType="fade" nativeID="assignment-detail-modal" onRequestClose={handleClose} testID="assignment-detail-modal" transparent visible={visible}>
      <View className="relative flex-1 items-center justify-center px-4 py-8" nativeID="assignment-detail-modal-overlay" testID="assignment-detail-modal-overlay">
        <Pressable className="absolute inset-0 bg-black/50" nativeID="assignment-detail-modal-backdrop" onPress={handleClose} testID="assignment-detail-modal-backdrop" />
        <View className="relative max-h-full w-full max-w-lg" nativeID="assignment-detail-modal-card" testID="assignment-detail-modal-card">
          {displayed ? (
            <AssignmentDetailPanel
              aggregated={aggregated}
              assignment={displayed}
              idPrefix="assignment-detail-modal-panel"
              onClose={handleClose}
              onRequestClear={setClearTarget}
              role={role}
            />
          ) : null}
        </View>
      </View>
      <ClearDayConfirm
        clearTarget={clearTarget}
        onCancel={() => setClearTarget(null)}
        onCleared={() => {
          setClearTarget(null);
          handleClose();
        }}
      />
    </Modal>
  );
}
