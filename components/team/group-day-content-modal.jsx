import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useIsNarrowWeb } from '../../hooks/use-is-narrow-web.js';
import { isWeb } from '../../utils/platform.js';
import { formatDisplayDate, formatWeekdayLabel } from '../../utils/format-date-display.js';
import { KIND_CARD_CLASS, KIND_LABELS } from '../../utils/calendar-kind-colors.js';
import { hasAssignments } from '../../utils/calendar-day-content.js';
import { StartSessionButton } from '../calendar/start-session-button.jsx';
import { DayGrid } from '../calendar/day-grid.jsx';
import { CalendarDayOverflowActions } from './calendar-day-overflow-actions.jsx';
import { IconButton } from '../shared/icon-button.jsx';
import { AssignmentDetailOverlay } from '../calendar/assignment-detail-overlay.jsx';

const idPrefix = 'group-day-content-modal';
const PILL_TEXT_CLASS = 'text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-200';

// Mismo lookup que day-grid.jsx/day-detail-modal.jsx -- `rest` sigue
// siendo un kind vivo (ver CLAUDE.md §7.3) y esta función había perdido
// esa rama en la reescritura, cayendo siempre a 'Entrenamiento'.
function kindLabelFor(assignment) {
  if (assignment.kind === 'other') return assignment.otherName || KIND_LABELS.other;
  return KIND_LABELS[assignment.kind] ?? KIND_LABELS.other;
}

// Detalle de la asignación tocada en la grilla, centrado sobre el modal
// en vez de quedar fijo debajo del carril. "Editar" y "Cancelar" son las
// dos acciones que pasan a ser por asignación (§10.3) -- "Vaciar",
// "Estampar" y "Desplazar" siguen siendo del día entero y viven en el
// pie del modal, no acá.
function SelectedAssignmentPanel({ assignment, teamId, closed, onEdit, onCancel, onClose }) {
  const colors = useThemeColors();
  const panelId = `${idPrefix}-selected`;
  const isCancelled = assignment.kind === 'cancelled';
  const isTraining = assignment.kind === 'training';
  const exerciseCount = assignment.sessionInstance?.exercises?.length ?? 0;

  return (
    <View className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-surface" nativeID={panelId} testID={panelId}>
      <View className={`p-3 ${KIND_CARD_CLASS[assignment.kind] ?? KIND_CARD_CLASS.other}`} nativeID={`${panelId}-content`} testID={`${panelId}-content`}>
      <View className="flex-row items-start gap-2" nativeID={`${panelId}-header`} testID={`${panelId}-header`}>
        <Text className={`flex-1 text-sm font-bold text-slate-900 dark:text-white ${isCancelled ? 'line-through' : ''}`} nativeID={`${panelId}-title`} testID={`${panelId}-title`}>
          {isCancelled ? 'Sesión cancelada' : (assignment.sessionInstance?.name || kindLabelFor(assignment))}
        </Text>
        <IconButton icon="close" idPrefix={`${panelId}-close`} label="Cerrar detalle" onPress={onClose} size={28} variant="neutral" />
      </View>
      {isCancelled && assignment.cancelledReason && (
        <Text className="mt-1 text-xs text-red-700 dark:text-red-300" nativeID={`${panelId}-reason`} testID={`${panelId}-reason`}>
          {assignment.cancelledReason}
        </Text>
      )}
      {!isCancelled && exerciseCount > 0 && (
        <Text className="mt-0.5 text-xs text-slate-600 dark:text-slate-300" nativeID={`${panelId}-session-count`} testID={`${panelId}-session-count`}>
          {exerciseCount} ejercicio{exerciseCount === 1 ? '' : 's'}
        </Text>
      )}
      {assignment.isPresencial && (
        <View className="mt-2 flex-row items-center gap-1.5" nativeID={`${panelId}-presencial`} testID={`${panelId}-presencial`}>
          <MaterialCommunityIcons color={colors.onSurfaceVariant} name="map-marker-outline" size={14} />
          <Text className="text-xs text-slate-600 dark:text-slate-300" nativeID={`${panelId}-presencial-label`} testID={`${panelId}-presencial-label`}>
            {assignment.timeFrom}–{assignment.timeTo}
            {assignment.location?.label ? ` · ${assignment.location.label}` : ''}
          </Text>
        </View>
      )}
      </View>

      <View className="gap-2 border-t border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-surface" nativeID={`${panelId}-action-section`} testID={`${panelId}-action-section`}>
      <View className="w-full" nativeID={`${panelId}-start-session-slot`} testID={`${panelId}-start-session-slot`}>
        <StartSessionButton assignment={assignment} role="trainer" teamId={teamId} />
      </View>

      <View className="flex-row gap-2" nativeID={`${panelId}-actions`} testID={`${panelId}-actions`}>
        <Pressable
          accessibilityRole="button"
          className="h-9 flex-1 flex-row items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2 active:opacity-70 dark:border-slate-700 dark:bg-slate-800"
          nativeID={`${panelId}-edit`}
          onPress={() => onEdit(assignment)}
          testID={`${panelId}-edit`}
        >
          <MaterialCommunityIcons color={colors.onSurfaceVariant} name="pencil-outline" size={14} />
          <Text className={PILL_TEXT_CLASS} nativeID={`${panelId}-edit-label`} numberOfLines={1} testID={`${panelId}-edit-label`}>
            Editar
          </Text>
        </Pressable>
        {isTraining && !closed && (
          <Pressable
            accessibilityRole="button"
            className="h-9 flex-1 flex-row items-center justify-center gap-1.5 rounded-full border border-amber-200 bg-amber-100 px-2 active:opacity-70 dark:border-amber-800 dark:bg-amber-900/30"
            nativeID={`${panelId}-cancel`}
            onPress={() => onCancel(assignment)}
            testID={`${panelId}-cancel`}
          >
            <MaterialCommunityIcons color="#d97706" name="calendar-remove-outline" size={14} />
            <Text className="text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400" nativeID={`${panelId}-cancel-label`} numberOfLines={1} testID={`${panelId}-cancel-label`}>
              Cancelar sesión
            </Text>
          </Pressable>
        )}
      </View>
      </View>
    </View>
  );
}

// Modal centrado con la grilla del día + acciones -- reemplaza a
// CalendarDayMenu solo para días con contenido (ver group-calendar-screen.jsx).
// Hasta la Tarea 8 mostraba UNA tarjeta asumiendo una sola asignación por
// fecha; ahora muestra DayGrid (misma grilla que la vista agregada, ver
// day-grid.jsx) y, al tocar una caja, el detalle de esa asignación
// puntual aparece fijo debajo (SelectedAssignmentPanel) -- "Editar" y
// "Cancelar" pasan a ser por asignación ahí. "Vaciar día", "Estampar
// plan" y "Desplazar desde acá" siguen siendo del día completo y viven
// en el pie, igual que antes (§10.3 de la spec).
export function GroupDayContentModal({ visible, assignments, date, teamId, groupId, closed, onClose, onClear, onCancel, onSelect, onShift, onStamp }) {
  const router = useRouter();
  const isNarrowWeb = useIsNarrowWeb();
  const isWideLayout = isWeb && !isNarrowWeb;
  const pillWidthClass = isWideLayout ? 'w-[48%]' : 'w-full';
  const pillClass = `${pillWidthClass} h-9 flex-row items-center justify-center gap-1.5 rounded-full border border-slate-200 px-2 hover:bg-slate-100 active:opacity-70 dark:border-slate-700 dark:hover:bg-slate-800`;
  const [selected, setSelected] = useState(null);

  const list = assignments ?? [];

  if (!date) return null;

  const handleClose = () => {
    setSelected(null);
    onClose();
  };

  const handleEditAssignment = (assignment) => {
    handleClose();
    router.push(`/teams/${teamId}/groups/${groupId}/calendar/${date}?assignmentId=${assignment.id}`);
  };

  const handleCancelAssignment = (assignment) => {
    handleClose();
    onCancel(date, assignment.id);
  };

  const handleStamp = () => {
    handleClose();
    onStamp(date);
  };

  const handleSecondaryAction = (action) => {
    handleClose();
    action(date);
  };

  return (
    <Modal animationType="fade" nativeID={idPrefix} onRequestClose={handleClose} testID={idPrefix} transparent visible={visible}>
      {/* Backdrop y card como HERMANOS, no backdrop envolviendo card --
          la grilla trae un ScrollView (horizontal, DayGrid) y acá además
          el contenido completo puede necesitar scroll vertical si la
          ventana de horas es larga. Con el card como HIJO del backdrop
          (el patrón que usaba la versión anterior de este modal, que no
          tenía nada scrolleable adentro) el card reclama el responder en
          touch-down de todos los toques y corta el pipeline nativo antes
          de que cualquier ScrollView pueda interceptar el pan -- bug real
          documentado en session-messages-modal.jsx (2026-10-09, ver
          CLAUDE.md). Con backdrop y card en posición absoluta como
          hermanos, un touch sobre el card nunca llega al backdrop por
          z-order nativo, sin ningún reclamo de responder de por medio. */}
      <View className="relative flex-1 items-center justify-center px-4" nativeID={`${idPrefix}-overlay`} testID={`${idPrefix}-overlay`}>
        <Pressable className="absolute inset-0 bg-black/50" nativeID={`${idPrefix}-backdrop`} onPress={handleClose} testID={`${idPrefix}-backdrop`} />
        <View
          className={`relative max-h-[85%] w-full rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-surface ${isWideLayout ? 'max-w-xl' : 'max-w-md'}`}
          nativeID={`${idPrefix}-card`}
          testID={`${idPrefix}-card`}
        >
          <ScrollView contentContainerClassName="gap-2 p-4" nativeID={`${idPrefix}-scroll`} testID={`${idPrefix}-scroll`}>
            <Text className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400" nativeID={`${idPrefix}-kicker`} testID={`${idPrefix}-kicker`}>
              {formatWeekdayLabel(date, { short: true })}, {formatDisplayDate(date)}
            </Text>

            <DayGrid assignments={list} onSelectAssignment={setSelected} />

            <View className={`mt-2 gap-2 ${isWideLayout ? 'flex-row flex-wrap' : ''}`} nativeID={`${idPrefix}-actions-grid`} testID={`${idPrefix}-actions-grid`}>
              {!closed && (
                <Pressable
                  className={pillClass}
                  nativeID={`${idPrefix}-stamp`}
                  onPress={handleStamp}
                  testID={`${idPrefix}-stamp`}
                >
                  <MaterialCommunityIcons color="#64748b" name="stamper" size={14} />
                  <Text className={PILL_TEXT_CLASS} nativeID={`${idPrefix}-stamp-label`} numberOfLines={1} testID={`${idPrefix}-stamp-label`}>
                    Estampar plan
                  </Text>
                </Pressable>
              )}
              <CalendarDayOverflowActions
                closed={closed}
                hasContent={hasAssignments(list)}
                idPrefix={`${idPrefix}-action`}
                isTraining={false}
                onCancel={() => {}}
                onClear={() => handleSecondaryAction(onClear)}
                onSelect={() => handleSecondaryAction(onSelect)}
                onShift={() => handleSecondaryAction(onShift)}
                pillWidthClass={pillWidthClass}
                variant="pill"
              />
            </View>
          </ScrollView>
        </View>

        <AssignmentDetailOverlay
          assignment={selected}
          idPrefix={`${idPrefix}-detail`}
          onClose={() => setSelected(null)}
          renderPanel={(assignment) => (
            <SelectedAssignmentPanel
              assignment={assignment}
              closed={closed}
              onCancel={handleCancelAssignment}
              onClose={() => setSelected(null)}
              onEdit={handleEditAssignment}
              teamId={teamId}
            />
          )}
        />
      </View>
    </Modal>
  );
}
