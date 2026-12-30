import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { KIND_CARD_CLASS, KIND_LABELS } from '../../utils/calendar-kind-colors.js';
import { isCalendarDayClosed } from '../../utils/calendar-day-closed.js';
import { formatDisplayDate, formatWeekdayLabel } from '../../utils/format-date-display.js';
import { notifySuccess, notifyError } from '../../utils/haptics.js';
import { useGroupCalendarMutations } from '../../hooks/use-group-calendar.js';
import { DayGrid } from './day-grid.jsx';
import { StartSessionButton } from './start-session-button.jsx';
import { ConfirmDestructiveModal } from '../shared/confirm-destructive-modal.jsx';
import { IconButton } from '../shared/icon-button.jsx';
import { AssignmentDetailOverlay } from './assignment-detail-overlay.jsx';
import { useCalendarActivityStore } from '../../store/calendar-activity-store.js';

// Mismo lookup que day-grid.jsx -- `rest` sigue siendo un kind vivo
// (eliminarlo es tarea de otra etapa, ver CLAUDE.md §7.3) y esta función
// había perdido esa rama en la reescritura: caía siempre a
// 'Entrenamiento', así que un entrenador que tocaba un día de descanso
// veía el título de una sesión de entrenamiento inventada.
function kindLabel(assignment) {
  if (assignment.kind === 'other') return assignment.otherName || KIND_LABELS.other;
  return KIND_LABELS[assignment.kind] ?? KIND_LABELS.other;
}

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
  const title = isCancelled ? 'Sesión cancelada' : (assignment.sessionInstance?.name || kindLabel(assignment));

  const handleEdit = () => {
    onClose();
    router.push(`/teams/${assignment.teamId}/groups/${assignment.groupId}/calendar/${assignment.date}?assignmentId=${assignment.id}`);
  };
  const handleCancel = () => {
    onClose();
    router.push(`/teams/${assignment.teamId}/groups/${assignment.groupId}/calendar/${assignment.date}?action=cancel&assignmentId=${assignment.id}`);
  };

  return (
    <View className="w-full max-w-md overflow-hidden rounded-xl border border-line-light bg-surface-light shadow-2xl dark:border-slate-700 dark:bg-surface-2" nativeID={idPrefix} testID={idPrefix}>
      <View className={`p-3 ${KIND_CARD_CLASS[assignment.kind] ?? KIND_CARD_CLASS.other}`} nativeID={`${idPrefix}-content`} testID={`${idPrefix}-content`}>
        <View className="flex-row items-start gap-2" nativeID={`${idPrefix}-header`} testID={`${idPrefix}-header`}>
          <Text className={`flex-1 text-sm font-bold text-on-light dark:text-white ${isCancelled ? 'line-through' : ''}`} nativeID={`${idPrefix}-title`} numberOfLines={2} testID={`${idPrefix}-title`}>
            {title}
          </Text>
          <IconButton icon="close" idPrefix={`${idPrefix}-close`} label="Cerrar detalle" onPress={onClose} size={28} variant="neutral" />
        </View>
        {isCancelled && assignment.cancelledReason && (
          <Text className="mt-1 text-xs text-rose-700 dark:text-rose-300" nativeID={`${idPrefix}-reason`} testID={`${idPrefix}-reason`}>
            {assignment.cancelledReason}
          </Text>
        )}
        {!isCancelled && exerciseCount > 0 && (
          <Text className="mt-0.5 text-xs text-muted-light dark:text-slate-300" nativeID={`${idPrefix}-session-count`} testID={`${idPrefix}-session-count`}>
            {exerciseCount} ejercicio{exerciseCount === 1 ? '' : 's'}
          </Text>
        )}
        {aggregated && (
          <View className="mt-1.5 flex-row flex-wrap items-center gap-x-3 gap-y-0.5" nativeID={`${idPrefix}-scope`} testID={`${idPrefix}-scope`}>
            <Text className="text-xs font-semibold text-muted-light dark:text-slate-300" nativeID={`${idPrefix}-team-label`} testID={`${idPrefix}-team-label`}>
              {assignment.teamName}
            </Text>
            <Text className="text-xs font-medium text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-group-label`} testID={`${idPrefix}-group-label`}>
              {assignment.groupName}
            </Text>
          </View>
        )}
        {assignment.isPresencial && (
          <View className="mt-1.5 flex-row items-center gap-1.5" nativeID={`${idPrefix}-presencial`} testID={`${idPrefix}-presencial`}>
            <MaterialCommunityIcons color={colors.onSurfaceVariant} name="map-marker-outline" size={14} />
            <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-presencial-label`} testID={`${idPrefix}-presencial-label`}>
              {assignment.timeFrom}–{assignment.timeTo}
              {assignment.location?.label ? ` · ${assignment.location.label}` : ''}
            </Text>
          </View>
        )}
        {aggregated && assignment.presencialCollision && (
          <View className="mt-2 rounded-lg bg-rose-50 px-2 py-1.5 dark:bg-rose-900/20" nativeID={`${idPrefix}-collision`} testID={`${idPrefix}-collision`}>
            <Text className="text-[11px] font-semibold text-rose-700 dark:text-rose-400" nativeID={`${idPrefix}-collision-label`} testID={`${idPrefix}-collision-label`}>
              Colisiona con {assignment.presencialCollision.conflicts.map((c) => `${c.group_name} (${c.team_name})`).join(', ')}
            </Text>
          </View>
        )}
      </View>

      <View className="gap-1.5 p-2" nativeID={`${idPrefix}-actions`} testID={`${idPrefix}-actions`}>
        {role === 'runner' && (
          <View className="px-2 py-1.5" nativeID={`${idPrefix}-start-session-slot`} testID={`${idPrefix}-start-session-slot`}>
            <StartSessionButton assignment={assignment} role="runner" />
          </View>
        )}
        {role === 'trainer' && (
          <>
            <View className="px-2 py-1.5" nativeID={`${idPrefix}-start-session-slot`} testID={`${idPrefix}-start-session-slot`}>
              <StartSessionButton assignment={assignment} role="trainer" teamId={assignment.teamId} />
            </View>
            <Pressable accessibilityRole="button" className="flex-row items-center gap-2 rounded-lg bg-surface-light-2 px-3 py-2 active:opacity-70 dark:bg-slate-800" nativeID={`${idPrefix}-edit`} onPress={handleEdit} testID={`${idPrefix}-edit`}>
              <MaterialCommunityIcons color="#64748b" name="pencil-outline" size={16} />
              <Text className="text-sm text-on-light dark:text-slate-200" nativeID={`${idPrefix}-edit-label`} testID={`${idPrefix}-edit-label`}>Editar</Text>
            </Pressable>
            {!closed && (
              <Pressable accessibilityRole="button" className="flex-row items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 active:opacity-70 dark:bg-rose-900/20" nativeID={`${idPrefix}-clear`} onPress={() => { onClose(); onRequestClear(assignment); }} testID={`${idPrefix}-clear`}>
                <MaterialCommunityIcons color="#ef4444" name="trash-can-outline" size={16} />
                <Text className="text-sm text-rose-700 dark:text-rose-400" nativeID={`${idPrefix}-clear-label`} testID={`${idPrefix}-clear-label`}>Vaciar día</Text>
              </Pressable>
            )}
            {isTraining && (
              <Pressable accessibilityRole="button" className="flex-row items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 active:opacity-70 dark:bg-amber-900/20" nativeID={`${idPrefix}-cancel`} onPress={handleCancel} testID={`${idPrefix}-cancel`}>
                <MaterialCommunityIcons color="#d97706" name="calendar-remove-outline" size={16} />
                <Text className="text-sm text-amber-700 dark:text-amber-400" nativeID={`${idPrefix}-cancel-label`} testID={`${idPrefix}-cancel-label`}>Cancelar sesión</Text>
              </Pressable>
            )}
          </>
        )}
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

export function DayDetailModal({ visible, onClose, date, assignments, aggregated, role, loading, initialAssignmentId = null }) {
  const colors = useThemeColors();
  const [detailPanel, setDetailPanel] = useState(null);
  const [clearTarget, setClearTarget] = useState(null);

  useEffect(() => {
    if (!visible) {
      setDetailPanel(null);
      return;
    }
    if (!initialAssignmentId) return;
    const match = assignments.find((assignment) => String(assignment.id) === String(initialAssignmentId));
    if (match) setDetailPanel(match);
  }, [assignments, initialAssignmentId, visible]);

  const handleCloseDetailPanel = () => setDetailPanel(null);

  const handleSelectAssignment = (assignment) => setDetailPanel(assignment);

  const handleClose = () => {
    handleCloseDetailPanel();
    onClose();
  };

  return (
    <Modal animationType="fade" nativeID="day-detail-modal" onRequestClose={handleClose} testID="day-detail-modal" transparent visible={visible}>
      {/* Backdrop y card como HERMANOS, no backdrop envolviendo card --
          mismo patrón (y mismo motivo) que group-day-content-modal.jsx:
          DayGrid trae un ScrollView horizontal activo en nativo, y con
          el card como HIJO del backdrop (como estaba acá antes) el card
          reclama el responder en touch-down de todos los toques y corta
          el pipeline nativo antes de que ese ScrollView pueda interceptar
          el pan -- un swipe lento nunca scrollea. Con backdrop y card en
          posición absoluta como hermanos, un touch sobre el card nunca
          llega al backdrop por z-order nativo, sin ningún reclamo de
          responder de por medio. Ver CLAUDE.md, sección "Modales". */}
      <View className="relative flex-1 items-center justify-center px-4" nativeID="day-detail-modal-overlay" testID="day-detail-modal-overlay">
        <Pressable className="absolute inset-0 bg-black/50" nativeID="day-detail-modal-backdrop" onPress={handleClose} testID="day-detail-modal-backdrop" />
        <View
          className="relative max-h-[80%] w-full max-w-lg rounded-2xl border border-line-light bg-surface-light p-4 shadow-xl dark:border-slate-700 dark:bg-surface"
          nativeID="day-detail-modal-card"
          testID="day-detail-modal-card"
        >
          <View className="relative" nativeID="day-detail-modal-card-inner" testID="day-detail-modal-card-inner">
            <View className="mb-3 flex-row items-center justify-between gap-2" nativeID="day-detail-modal-header" testID="day-detail-modal-header">
              <Text className="flex-1 text-lg font-bold text-on-light dark:text-white" nativeID="day-detail-modal-title" testID="day-detail-modal-title">
                {formatWeekdayLabel(date)}, {formatDisplayDate(date)}
              </Text>
              <IconButton icon="close" idPrefix="day-detail-modal-close" label="Cerrar" onPress={handleClose} size={36} variant="ghost" />
            </View>
            {loading ? (
              <View className="items-center justify-center py-6" nativeID="day-detail-modal-loading" testID="day-detail-modal-loading">
                <ActivityIndicator color={colors.accent} nativeID="day-detail-modal-loading-indicator" testID="day-detail-modal-loading-indicator" />
              </View>
            ) : (
              <DayGrid aggregated={aggregated} assignments={assignments} onSelectAssignment={handleSelectAssignment} />
            )}

          </View>
        </View>

        <AssignmentDetailOverlay
          assignment={detailPanel}
          idPrefix="day-detail-modal-detail"
          onClose={handleCloseDetailPanel}
          renderPanel={(assignment) => (
            <AssignmentDetailPanel aggregated={aggregated} assignment={assignment} onClose={handleCloseDetailPanel} onRequestClear={setClearTarget} role={role} />
          )}
        />
      </View>

      <ClearDayConfirm clearTarget={clearTarget} onCancel={() => setClearTarget(null)} onCleared={() => setClearTarget(null)} />
    </Modal>
  );
}
