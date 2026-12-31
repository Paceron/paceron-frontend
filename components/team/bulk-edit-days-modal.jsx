import { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { useSessions } from '../../hooks/use-sessions.js';
import { useGroupCalendarMutations } from '../../hooks/use-group-calendar.js';
import { useFormDirty } from '../../hooks/use-form-dirty.js';
import { useUnsavedChangesGuard } from '../../hooks/use-unsaved-changes-guard.js';
import { DiscardChangesModal } from '../shared/discard-changes-modal.jsx';
import { CalendarDayFields } from './calendar-day-fields.jsx';
import { notifySuccess, notifyError } from '../../utils/haptics.js';
import { useCalendarActivityStore } from '../../store/calendar-activity-store.js';
import { Button } from '../shared/button.jsx';

// Modal de "editar en lote" — un solo kind/contenido aplicado a TODAS
// las fechas seleccionadas de una (mapea directo al bulk-assign del
// backend, ver docs/superpowers/specs/2026-09-21-calendar-multi-select-design.md
// §4). Nunca ofrece KEEP_CURRENT_SESSION en el selector de sesión — cada
// fecha del lote puede tener una sesión actual distinta o ninguna,
// "mantener la actual" no tiene un significado único acá.
export function BulkEditDaysModal({ visible, onClose, onSuccess, groupId, ownerId, dates }) {
  const { sessions } = useSessions(ownerId);
  const { bulkAssign, isBulkAssigning } = useGroupCalendarMutations(groupId);
  const startActivity = useCalendarActivityStore((state) => state.startActivity);
  const finishActivity = useCalendarActivityStore((state) => state.finishActivity);

  // 'training' en vez de 'rest' (Tarea 11, change multi-assignment-per-day):
  // 'rest' salió de KIND_OPTIONS (calendar-day-fields.jsx), así que ya no
  // hay ningún valor de ese nombre para preseleccionar acá.
  const [kind, setKind] = useState('training');
  const [otherName, setOtherName] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [isPresencial, setIsPresencial] = useState(false);
  const [presencialTimeFrom, setPresencialTimeFrom] = useState('');
  const [presencialTimeTo, setPresencialTimeTo] = useState('');
  const [presencialLocation, setPresencialLocation] = useState(null);
  const [error, setError] = useState(null);

  const resetKey = visible;
  const prevResetKeyRef = useRef(resetKey);
  if (resetKey !== prevResetKeyRef.current) {
    prevResetKeyRef.current = resetKey;
    setKind('training');
    setOtherName('');
    setSessionId('');
    setIsPresencial(false);
    setPresencialTimeFrom('');
    setPresencialTimeTo('');
    setPresencialLocation(null);
    setError(null);
  }

  const isDirty = useFormDirty({ kind, otherName, sessionId, isPresencial, presencialTimeFrom, presencialTimeTo, presencialLocation }, resetKey);
  const { confirmVisible, guardedClose, confirmDiscard, cancelDiscard } = useUnsavedChangesGuard(isDirty);

  const clearError = () => { if (error) setError(null); };
  const sessionOptions = sessions.map((s) => ({ id: s.id, name: s.name }));

  const handleSubmit = async () => {
    if (kind === 'other' && !otherName.trim()) {
      setError('Ingresá el nombre de la actividad.');
      return;
    }
    if (kind === 'training' && !sessionId) {
      setError('Elegí una sesión del catálogo.');
      return;
    }
    // Horario desacoplado de `kind`/presencialidad (Tarea 13/15, mismo
    // criterio que group-calendar-day-screen.jsx): el campo quedó visible
    // para cualquier `kind`, así que esta validación ya no puede vivir
    // solo adentro del `if (isPresencial)` — cargar un solo extremo de un
    // horario puramente informativo (async) también es un 422 del lado
    // del backend.
    if ((presencialTimeFrom && !presencialTimeTo) || (!presencialTimeFrom && presencialTimeTo)) {
      setError('Cargá el horario de inicio y fin, o dejá los dos vacíos.');
      return;
    }
    if (presencialTimeFrom && presencialTimeTo && presencialTimeTo <= presencialTimeFrom) {
      setError('El horario de fin debe ser posterior al de inicio.');
      return;
    }
    if (isPresencial) {
      if (!presencialTimeFrom || !presencialTimeTo) {
        setError('Cargá el horario de inicio y fin.');
        return;
      }
      if (!presencialLocation) {
        setError('Elegí la ubicación del encuentro.');
        return;
      }
    }
    setError(null);

    // toAssignmentPayload (vía toBulkAssignPayload) lee `timeFrom`/`timeTo`/
    // `location` -- nombres de campo del modelo de asignación (§7.2 de la
    // spec, horario desacoplado de la presencialidad), distintos de los
    // nombres locales `presencialTimeFrom`/`presencialTimeTo`/`presencialLocation`
    // que usa este archivo (mismos que la API de CalendarDayFields, que no
    // cambió). Sin este mapeo, el horario/ubicación se perdían en silencio
    // del payload de bulk-assign -- bug real encontrado al revisar
    // consumidores de toAssignmentPayload (Tarea 8, Ruling D).
    const day = { kind, otherName, sessionId, isPresencial, timeFrom: presencialTimeFrom, timeTo: presencialTimeTo, location: presencialLocation };
    startActivity(groupId, dates);
    try {
      const result = await bulkAssign({ dates, day });
      if (!result.success) {
        notifyError();
        Toast.show({ type: 'error', text1: 'No pudimos editar los días', text2: result.error });
        return;
      }
      notifySuccess();
      Toast.show({ type: 'success', text1: `${dates.length} día${dates.length === 1 ? '' : 's'} actualizados` });
      if (result.sameTeamWarnings?.length > 0) {
        Toast.show({ type: 'info', text1: 'Superposición con otro grupo', text2: 'Es del mismo equipo, así que se guardó igual.' });
      }
      onSuccess();
      onClose();
    } finally {
      finishActivity(groupId, dates);
    }
  };

  const handleClose = () => guardedClose(onClose);

  return (
    <>
      <Modal animationType="fade" nativeID="bulk-edit-days-modal" onRequestClose={handleClose} testID="bulk-edit-days-modal" transparent visible={visible}>
        <View className="flex-1 items-center justify-center px-4" nativeID="bulk-edit-days-modal-container" testID="bulk-edit-days-modal-container">
          <Pressable className="absolute inset-0 bg-black/50" nativeID="bulk-edit-days-modal-backdrop" onPress={handleClose} testID="bulk-edit-days-modal-backdrop" />
          <View className="max-h-[85%] w-full max-w-lg rounded-2xl border border-line-light bg-surface-light p-4 shadow-xl dark:border-slate-700 dark:bg-surface" nativeID="bulk-edit-days-modal-card" testID="bulk-edit-days-modal-card">
            <Text accessibilityRole="header" className="mb-2 text-lg font-bold text-on-light dark:text-white" nativeID="bulk-edit-days-modal-title" testID="bulk-edit-days-modal-title">
              Editar {dates.length} día{dates.length === 1 ? '' : 's'}
            </Text>
            <Text className="mb-3 text-xs text-muted-light dark:text-slate-400" nativeID="bulk-edit-days-modal-copy" testID="bulk-edit-days-modal-copy">
              Se agrega esta asignación a cada fecha elegida. Lo que ya tengan cargado no se toca.
            </Text>

            <ScrollView keyboardShouldPersistTaps="handled" nativeID="bulk-edit-days-modal-scroll" style={{ flexGrow: 0, flexShrink: 1 }} testID="bulk-edit-days-modal-scroll">
              <CalendarDayFields
                currentSessionInstance={null}
                disabled={isBulkAssigning}
                idPrefix="bulk-edit-days"
                isPresencial={isPresencial}
                kind={kind}
                onIsPresencialChange={setIsPresencial}
                onKindChange={(v) => { setKind(v); clearError(); }}
                onOtherNameChange={(text) => { setOtherName(text); clearError(); }}
                onPresencialLocationChange={(v) => { setPresencialLocation(v); clearError(); }}
                onPresencialTimeFromChange={(v) => { setPresencialTimeFrom(v); clearError(); }}
                onPresencialTimeToChange={(v) => { setPresencialTimeTo(v); clearError(); }}
                onSessionIdChange={(v) => { setSessionId(v); clearError(); }}
                otherName={otherName}
                presencialLocation={presencialLocation}
                presencialTimeFrom={presencialTimeFrom}
                presencialTimeTo={presencialTimeTo}
                sessionId={sessionId}
                sessionOptions={sessionOptions}
              />
            </ScrollView>

            {error && (
              <Text accessibilityLiveRegion="polite" className="mt-2 text-xs text-rose-700 dark:text-rose-400" nativeID="bulk-edit-days-modal-error" testID="bulk-edit-days-modal-error">{error}</Text>
            )}

            <View className="mt-3 flex-row gap-3" nativeID="bulk-edit-days-modal-actions" testID="bulk-edit-days-modal-actions">
              <Button className="flex-1" disabled={isBulkAssigning} idPrefix="bulk-edit-days-modal-cancel-button" label="Cancelar" onPress={handleClose} />
              <Button
                className="flex-1"
                idPrefix="bulk-edit-days-modal-save-button"
                label="Guardar"
                level="primary"
                loading={isBulkAssigning}
                onPress={handleSubmit}
              />
            </View>

            {isBulkAssigning && (
              <Text className="mt-2 text-center text-xs text-muted-light dark:text-slate-400" nativeID="bulk-edit-days-modal-processing-hint" testID="bulk-edit-days-modal-processing-hint">
                Procesando {dates.length} día{dates.length === 1 ? '' : 's'}… puede demorar unos segundos.
              </Text>
            )}
          </View>
        </View>
      </Modal>

      <DiscardChangesModal onCancel={cancelDiscard} onConfirm={confirmDiscard} visible={confirmVisible} />
    </>
  );
}
