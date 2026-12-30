import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { isCalendarDayClosed } from '../../utils/calendar-day-closed.js';
import { formatDisplayDate, formatWeekdayLabel } from '../../utils/format-date-display.js';
import { notifySuccess, notifyError } from '../../utils/haptics.js';
import { useGroupCalendarMutations } from '../../hooks/use-group-calendar.js';
import { StartSessionButton } from './start-session-button.jsx';
import { ConfirmDestructiveModal } from '../shared/confirm-destructive-modal.jsx';
import { IconButton } from '../shared/icon-button.jsx';
import { useCalendarActivityStore } from '../../store/calendar-activity-store.js';
import { assignmentTimeRange, assignmentTitle, collisionText } from '../../utils/calendar-board.js';
import { openLocationInMaps } from '../../utils/maps-link.js';
import { StatusTag } from '../shared/status-tag.jsx';
import { Button } from '../shared/button.jsx';

// Panel de detalle de UNA asignación -- se abre al tocar una caja de la
// grilla (DayGrid no tiene más un botón "..." por fila: sus cajas son de
// 38px/hora y no entra un ícono de menú propio ahí). Editar/Cancelar
// NAVEGAN (mismo destino que ya usaba day-detail-modal.jsx) -- "Vaciar"
// es la única mutación inline, con confirmación porque vacía TODO el día,
// no solo esta asignación (mismo endpoint de siempre, ver ClearDayConfirm
// más abajo).
//
// `aggregated` y `role` son dos ejes independientes, no un solo
// `variant` (ver nota de day-grid.jsx para el bug que causó). `aggregated`
// decide si se muestra el meta de equipo/grupo y la colisión -- vale
// true para LAS DOS vistas agregadas (administered del entrenador Y
// member del corredor), porque un usuario puede pertenecer a varios
// grupos sea cual sea su rol. `role` decide el set de acciones: 'runner'
// (Iniciar entrenamiento) o 'trainer' (Iniciar/Editar/Vaciar/Cancelar).
function AssignmentDetailPanel({ assignment, aggregated, role, onClose, onRequestClear, idPrefix = 'day-detail-modal-detail-panel' }) {
  const router = useRouter();
  const colors = useThemeColors();
  const closed = isCalendarDayClosed(assignment.date, {});
  const isCancelled = assignment.kind === 'cancelled';
  const isTraining = assignment.kind === 'training';
  const exerciseCount = assignment.sessionInstance?.exercises?.length ?? 0;

  const handleEdit = () => {
    onClose();
    router.push(`/teams/${assignment.teamId}/groups/${assignment.groupId}/calendar/${assignment.date}?assignmentId=${assignment.id}`);
  };
  const handleCancel = () => {
    onClose();
    router.push(`/teams/${assignment.teamId}/groups/${assignment.groupId}/calendar/${assignment.date}?action=cancel&assignmentId=${assignment.id}`);
  };

  const conflict = collisionText(assignment);

  return (
    <View className="w-full max-w-md rounded-2xl border border-line-light bg-surface-light p-5 dark:border-slate-700 dark:bg-surface" nativeID={idPrefix} testID={idPrefix}>
      <View className="flex-row items-start gap-3" nativeID={`${idPrefix}-header`} testID={`${idPrefix}-header`}>
        <View className="min-w-0 flex-1" nativeID={`${idPrefix}-header-text`} testID={`${idPrefix}-header-text`}>
          <Text className="text-[13px] font-semibold text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-when`} testID={`${idPrefix}-when`}>{`${formatWeekdayLabel(assignment.date)} ${formatDisplayDate(assignment.date)}, ${assignmentTimeRange(assignment).toLowerCase()}`}</Text>
          <Text accessibilityRole="header" className={`mt-0.5 text-lg font-bold text-on-light dark:text-white ${isCancelled ? 'line-through' : ''}`} nativeID={`${idPrefix}-title`} testID={`${idPrefix}-title`}>{assignmentTitle(assignment)}</Text>
        </View>
        <IconButton icon="close" idPrefix={`${idPrefix}-close`} label="Cerrar" onPress={onClose} />
      </View>
      <View className="mt-2 gap-1.5" nativeID={`${idPrefix}-content`} testID={`${idPrefix}-content`}>
        {isCancelled ? <StatusTag idPrefix={`${idPrefix}-status`} label="Cancelada" tone="danger" /> : null}
        {isCancelled && assignment.cancelledReason ? <Text className="text-sm text-on-light dark:text-slate-200" nativeID={`${idPrefix}-reason`} testID={`${idPrefix}-reason`}>{assignment.cancelledReason}</Text> : null}
        {aggregated ? <Text className="text-sm text-on-light dark:text-slate-200" nativeID={`${idPrefix}-scope`} testID={`${idPrefix}-scope`}>{[assignment.teamName, assignment.groupName].filter(Boolean).join(', ')}</Text> : null}
        <Text className="text-sm text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-mode`} testID={`${idPrefix}-mode`}>
          {[assignment.isPresencial ? 'Presencial' : isTraining ? 'Asíncrona' : null, exerciseCount ? `${exerciseCount} ${exerciseCount === 1 ? 'ejercicio' : 'ejercicios'}` : null].filter(Boolean).join(', ')}
        </Text>
        {assignment.isPresencial && assignment.location?.label ? (
          <Pressable accessibilityLabel={`Abrir ${assignment.location.label} en el mapa`} accessibilityRole="link" className="min-h-[36px] flex-row items-center gap-1.5 self-start active:opacity-70" nativeID={`${idPrefix}-place`} onPress={() => openLocationInMaps(assignment.location)} testID={`${idPrefix}-place`}>
            <MaterialCommunityIcons color={colors.accent} name="map-marker-outline" size={16} />
            <Text className="shrink text-sm font-semibold text-accent-deep dark:text-primary" nativeID={`${idPrefix}-place-label`} testID={`${idPrefix}-place-label`}>{assignment.location.label}</Text>
          </Pressable>
        ) : null}
        {conflict ? <View className="flex-row items-start gap-1.5" nativeID={`${idPrefix}-collision`} testID={`${idPrefix}-collision`}><MaterialCommunityIcons color={colors.warn} name="alert-outline" size={17} /><Text className="shrink text-sm font-semibold text-amber-800 dark:text-amber-400" nativeID={`${idPrefix}-collision-label`} testID={`${idPrefix}-collision-label`}>{conflict}</Text></View> : null}
      </View>
      <View className="mt-4 flex-row flex-wrap gap-2" nativeID={`${idPrefix}-actions`} testID={`${idPrefix}-actions`}>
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
      <View className="relative flex-1 items-center justify-center px-4" nativeID="assignment-detail-modal-overlay" testID="assignment-detail-modal-overlay">
        <Pressable className="absolute inset-0 bg-black/50" nativeID="assignment-detail-modal-backdrop" onPress={handleClose} testID="assignment-detail-modal-backdrop" />
        <View className="relative w-full max-w-md" nativeID="assignment-detail-modal-card" testID="assignment-detail-modal-card">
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
