import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useGroups } from '../../hooks/use-groups.js';
import { useSessions } from '../../hooks/use-sessions.js';
import { useGroupCalendar, useGroupCalendarMutations } from '../../hooks/use-group-calendar.js';
import { useFormDirty } from '../../hooks/use-form-dirty.js';
import { useUnsavedChangesGuard } from '../../hooks/use-unsaved-changes-guard.js';
import { isSameId } from '../../utils/id-match.js';
import { SectionCard } from '../forms/section-card.jsx';
import { InputField } from '../forms/fields.jsx';
import { CalendarDayFields } from './calendar-day-fields.jsx';
import { DayGrid } from '../calendar/day-grid.jsx';
import { DiscardChangesModal } from '../shared/discard-changes-modal.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { FormScreenSkeleton } from '../shared/form-screen-skeleton.jsx';
import { RequireAuth } from '../guards/require-auth.jsx';
import { RequireRole } from '../guards/require-role.jsx';
import { notifySuccess, notifyError, notifyWarning } from '../../utils/haptics.js';
import { isCalendarDayClosed } from '../../utils/calendar-day-closed.js';
import { formatDisplayDate, formatWeekdayLabel } from '../../utils/format-date-display.js';
import { StartSessionButton } from '../calendar/start-session-button.jsx';
import { KEEP_CURRENT_SESSION } from '../../services/normalizers.js';

const EMPTY_FORM = {
  kind: 'training',
  otherName: '',
  sessionId: '',
  isPresencial: false,
  timeFrom: '',
  timeTo: '',
  location: null,
};

function GroupCalendarDayScreenContent({ teamId, groupId, date, action, assignmentId }) {
  const router = useRouter();
  const colors = useThemeColors();
  // userId sale directo del auth store (sincrónico), sin esperar
  // useUser(userId) — evita una vuelta de red extra antes de poder
  // arrancar el fetch de grupos/sesiones, mismo valor.
  const userId = useAuthStore((s) => s.userId);
  const { groups, loading: loadingGroups } = useGroups(teamId, userId);
  const group = groups.find((g) => g.id === groupId);
  const { sessions } = useSessions(userId);
  const { assignments, loading: loadingDay } = useGroupCalendar(groupId, date, date);
  const { createAssignment, isCreating, updateAssignment, isUpdating, deleteAssignment, isDeleting, clearDay, isClearingDay } = useGroupCalendarMutations(groupId);
  const isUpserting = isCreating || isUpdating;

  // `assignmentId` de la URL identifica UNA asignación puntual de las N
  // del día (deep link desde el menú de fila de la vista agregada, el
  // banner del Home, o el detalle de la grilla) -- se resuelve con
  // isSameId, nunca con ===: lo que llega de la URL es siempre string, lo
  // que llega de la API es number (Review Focus 5). Sin assignmentId, la
  // pantalla arranca sin ninguna selección: el entrenador elige una caja
  // de la grilla o crea una nueva.
  const [selectedId, setSelectedId] = useState(null);
  // Solo resuelve el deep link UNA vez -- sin este guard, cualquier
  // refetch posterior de `assignments` (ej. después de guardar otra
  // asignación del mismo día) reejecutaría el efecto: pisaría la
  // selección manual que el entrenador ya hizo después de abrir la
  // pantalla (volviendo siempre a la asignación del link original), y en
  // la rama de "no existe" repetiría el Toast en cada refetch.
  const deepLinkResolvedRef = useRef(false);

  useEffect(() => {
    if (loadingDay || !assignmentId || deepLinkResolvedRef.current) return;
    deepLinkResolvedRef.current = true;
    const match = assignments.find((a) => isSameId(a.id, assignmentId));
    if (match) {
      setSelectedId(match.id);
      return;
    }
    // El deep link puede haberse pintado cuando la asignación todavía
    // existía (ej. un entrenador tenía abierta la vista agregada con un
    // link viejo, y mientras tanto alguien la borró) -- mostrar la
    // grilla igual, con un aviso, nunca una pantalla en blanco ni
    // navegar por su cuenta (Ruling B del brief de la Tarea 8). El ref
    // de arriba ya asegura que esto corra una sola vez, así que el Toast
    // también dispara UNA sola vez.
    Toast.show({ type: 'error', text1: 'Esa asignación ya no existe' });
  }, [loadingDay, assignmentId, assignments]);

  const selectedAssignment = selectedId ? assignments.find((a) => a.id === selectedId) ?? null : null;
  const isCreatingNew = selectedId === null;

  const [kind, setKind] = useState(EMPTY_FORM.kind);
  const [otherName, setOtherName] = useState(EMPTY_FORM.otherName);
  const [sessionId, setSessionId] = useState(EMPTY_FORM.sessionId);
  const [isPresencial, setIsPresencial] = useState(EMPTY_FORM.isPresencial);
  const [timeFrom, setTimeFrom] = useState(EMPTY_FORM.timeFrom);
  const [timeTo, setTimeTo] = useState(EMPTY_FORM.timeTo);
  const [location, setLocation] = useState(EMPTY_FORM.location);
  const [error, setError] = useState(null);
  // Conflictos estructurados del 409 de colisión presencial intra-grupo
  // (Tarea 14/15) -- `error` sigue siendo el mensaje genérico para
  // cualquier otra falla; `collisionConflicts` es el array con el horario
  // de cada asignación con la que choca, solo distinto de null cuando la
  // mutación devolvió `presencialCollision`. Se limpia junto con `error`
  // (clearError) en cualquier edición del form.
  const [collisionConflicts, setCollisionConflicts] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelPromptVisible, setCancelPromptVisible] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  // Sembrado único por asignación elegida -- resetKey = selectedId (o
  // 'new' para alta) hace que useFormDirty recapture el snapshot base
  // cada vez que se elige otra caja de la grilla o se pasa a "nueva",
  // sin que el componente se desmonte (mismo patrón que
  // create-session-modal.jsx con su resetKey, ver CLAUDE.md). ANTES
  // sembraba desde `existingDay` (el único día, `days[0] ?? null`); con
  // N asignaciones por fecha siembra desde la asignación ELEGIDA.
  const seededRef = useRef(null);
  useEffect(() => {
    if (loadingDay) return;
    if (seededRef.current === selectedId) return;
    seededRef.current = selectedId;
    if (selectedAssignment) {
      setKind(selectedAssignment.kind === 'cancelled' ? 'training' : selectedAssignment.kind);
      setOtherName(selectedAssignment.otherName ?? '');
      setSessionId(selectedAssignment.sessionInstance ? KEEP_CURRENT_SESSION : '');
      setIsPresencial(selectedAssignment.isPresencial);
      setTimeFrom(selectedAssignment.timeFrom ?? '');
      setTimeTo(selectedAssignment.timeTo ?? '');
      setLocation(selectedAssignment.location ?? null);
      if (action === 'cancel' && selectedAssignment.kind === 'training') {
        setCancelPromptVisible(true);
      }
    } else {
      setKind(EMPTY_FORM.kind);
      setOtherName(EMPTY_FORM.otherName);
      setSessionId(EMPTY_FORM.sessionId);
      setIsPresencial(EMPTY_FORM.isPresencial);
      setTimeFrom(EMPTY_FORM.timeFrom);
      setTimeTo(EMPTY_FORM.timeTo);
      setLocation(EMPTY_FORM.location);
    }
  }, [loadingDay, selectedId, selectedAssignment, action]);

  // `saveVersion` se suma al resetKey (no solo `selectedId`) para que un
  // guardado exitoso SOBRE LA MISMA asignación (updateAssignment, sin
  // cambio de selectedId) también recapture el snapshot base. Sin esto,
  // bypassGuard() dejaría `isDirty` en true para siempre después de un
  // guardado que no navega (acá nos quedamos en la pantalla a propósito,
  // ver handleSubmit) -- useUnsavedChangesGuard solo destraba `bypassing`
  // cuando `isDirty` pasa a false (ver su propio comentario), y sin
  // recapturar el baseline eso nunca ocurriría.
  const [saveVersion, setSaveVersion] = useState(0);
  const isDirty = useFormDirty({ kind, otherName, sessionId, isPresencial, timeFrom, timeTo, location }, `${selectedId ?? 'new'}:${saveVersion}`);
  const { confirmVisible, guardedClose, confirmDiscard, cancelDiscard, bypassGuard } = useUnsavedChangesGuard(isDirty);

  const clearError = () => {
    if (error) setError(null);
    if (collisionConflicts) setCollisionConflicts(null);
  };

  const handleSelectAssignment = (assignment) => {
    setSelectedId(assignment.id);
    setError(null);
    setCollisionConflicts(null);
  };

  const handleStartNew = () => {
    setSelectedId(null);
    setError(null);
    setCollisionConflicts(null);
  };

  const handleSubmit = async () => {
    if (isUpserting) return;
    if (kind === 'other' && !otherName.trim()) {
      setError('Ingresá el nombre de la actividad.');
      return;
    }
    if (kind === 'training' && !sessionId) {
      setError('Elegí una sesión del catálogo.');
      return;
    }
    // Horario desacoplado de `kind`/presencialidad (Tarea 13, ya vigente
    // en el backend) — el campo quedó visible para cualquier `kind` (Tarea
    // 15, Step 1), así que esta validación ya NO puede vivir solo adentro
    // del `if (isPresencial)`: cargar un solo extremo de un horario
    // puramente informativo (async) también es un 422 del lado del
    // backend, mismo criterio que antes solo se chequeaba para presencial.
    if ((timeFrom && !timeTo) || (!timeFrom && timeTo)) {
      setError('Cargá el horario de inicio y fin, o dejá los dos vacíos.');
      return;
    }
    if (timeFrom && timeTo && timeTo <= timeFrom) {
      setError('El horario de fin debe ser posterior al de inicio.');
      return;
    }
    if (isPresencial) {
      if (!timeFrom || !timeTo) {
        setError('Cargá el horario de inicio y fin.');
        return;
      }
      if (!location) {
        setError('Elegí la ubicación del encuentro.');
        return;
      }
    }
    setError(null);
    setCollisionConflicts(null);

    const payload = { kind, otherName, sessionId, isPresencial, timeFrom: timeFrom || null, timeTo: timeTo || null, location };
    const result = isCreatingNew
      ? await createAssignment({ assignment: { ...payload, date } })
      : await updateAssignment({ assignmentId: selectedId, assignment: payload });

    if (!result.success) {
      notifyError();
      // Colisión presencial intra-grupo (Tarea 14/15): el entrenador
      // necesita leer CON QUÉ horario choca, no el `message` pelado — un
      // Toast desaparece y no alcanza para eso (Ruling E15.3). Se muestra
      // la tarjeta estructurada más abajo (cerca de donde ya renderizaba
      // `error`) en vez de un segundo Toast con el detalle.
      if (result.conflict && result.presencialCollision) {
        setCollisionConflicts(result.conflicts ?? []);
        Toast.show({ type: 'error', text1: 'La asignación se superpone con otra presencial' });
        return;
      }
      Toast.show({ type: 'error', text1: 'No pudimos guardar la asignación', text2: result.error });
      return;
    }
    notifySuccess();
    Toast.show({ type: 'success', text1: 'Asignación guardada' });
    if (result.sameTeamWarnings?.length > 0) {
      Toast.show({ type: 'info', text1: 'Superposición con otro grupo', text2: 'Mismo equipo — se guardó igual.' });
    }
    // Deja la asignación recién creada/editada seleccionada en vez de
    // volver atrás -- con N asignaciones por día, "guardar y volver"
    // tiraría al entrenador fuera de la pantalla aunque quisiera seguir
    // agregando asignaciones al mismo día (comportamiento viejo, de
    // cuando un día tenía a lo sumo una asignación). Se siembra el form
    // DIRECTO desde `result.assignment` (mismo mapeo de campos que el
    // efecto de arriba usa para `selectedAssignment`) en vez de depender
    // de que el efecto reaplique tras un refetch: `useGroupCalendar` no
    // usa `keepPreviousData`, así que en el render síncrono inmediato
    // después de `setSelectedId` el caché de `assignments` todavía no
    // tiene la fila nueva/actualizada -- el efecto correría con esa
    // condición de carrera y pisaría el form con `EMPTY_FORM` o con los
    // valores viejos, y para cuando el refetch real llega ya no vuelve a
    // correr (`seededRef.current === selectedId` ya es cierto). Sembrando
    // acá y fijando `seededRef.current` al mismo id que `selectedId`, el
    // efecto hace early-return en el próximo render y no pisa nada.
    if (result.assignment) {
      const saved = result.assignment;
      setKind(saved.kind === 'cancelled' ? 'training' : saved.kind);
      setOtherName(saved.otherName ?? '');
      setSessionId(saved.sessionInstance ? KEEP_CURRENT_SESSION : '');
      setIsPresencial(saved.isPresencial);
      setTimeFrom(saved.timeFrom ?? '');
      setTimeTo(saved.timeTo ?? '');
      setLocation(saved.location ?? null);
      seededRef.current = saved.id;
      setSelectedId(saved.id);
    }
    // No navega -- bypassGuard solo destraba el guard (ver comentario de
    // saveVersion arriba), no hay ninguna acción pendiente real.
    setSaveVersion((v) => v + 1);
    bypassGuard(() => {});
  };

  const handleDeleteSelected = async () => {
    if (!selectedId || isDeleting) return;
    const result = await deleteAssignment({ assignmentId: selectedId });
    if (!result.success) {
      notifyError();
      Toast.show({ type: 'error', text1: 'No pudimos borrar la asignación', text2: result.error });
      return;
    }
    notifySuccess();
    Toast.show({ type: 'success', text1: 'Asignación borrada' });
    bypassGuard(() => setSelectedId(null));
  };

  const handleClearDay = async () => {
    const result = await clearDay({ date });
    if (!result.success) {
      notifyError();
      Toast.show({ type: 'error', text1: 'No pudimos vaciar el día', text2: result.error });
      return;
    }
    notifySuccess();
    Toast.show({ type: 'success', text1: 'Día vaciado' });
    bypassGuard(() => router.back());
  };

  const handleOpenCancelPrompt = () => {
    notifyWarning();
    setCancelPromptVisible(true);
  };

  const handleConfirmCancel = async () => {
    if (!cancelReason.trim() || !selectedId) return;
    setCancelling(true);
    const result = await updateAssignment({ assignmentId: selectedId, assignment: { kind: 'cancelled', cancelledReason: cancelReason.trim() } });
    setCancelling(false);
    setCancelPromptVisible(false);
    if (!result.success) {
      notifyError();
      Toast.show({ type: 'error', text1: 'No pudimos cancelar la sesión', text2: result.error });
      return;
    }
    notifySuccess();
    Toast.show({ type: 'success', text1: 'Sesión cancelada' });
    bypassGuard(() => router.back());
  };

  const sessionOptions = selectedAssignment?.sessionInstance
    ? [{ id: KEEP_CURRENT_SESSION, name: 'Mantener sesión actual (sin cambios)' }, ...sessions.map((s) => ({ id: s.id, name: s.name }))]
    : sessions.map((s) => ({ id: s.id, name: s.name }));
  const canCancelSession = selectedAssignment?.kind === 'training';
  // Mismo criterio que el backend (calendar_service.go#isCalendarDayClosed,
  // ver utils/calendar-day-closed.js) -- solo mira la fecha, el segundo
  // argumento es vestigial (Ruling C de la Tarea 6).
  const closed = isCalendarDayClosed(date);

  if (loadingGroups || loadingDay) {
    return <FormScreenSkeleton idPrefix="group-calendar-day" onBack={() => router.back()} />;
  }

  if (!group) {
    return (
      <View className="flex-1 items-center justify-center bg-paper px-6 dark:bg-ink" nativeID="group-calendar-day-not-found" testID="group-calendar-day-not-found">
        <Text className="mb-4 text-center text-sm text-slate-500 dark:text-slate-400" nativeID="group-calendar-day-not-found-label" testID="group-calendar-day-not-found-label">
          No encontramos este grupo.
        </Text>
        <Pressable
          className="h-11 flex-row items-center gap-2 rounded-full bg-primary px-6 active:opacity-80"
          nativeID="group-calendar-day-not-found-back-button"
          onPress={() => router.back()}
          testID="group-calendar-day-not-found-back-button"
        >
          <Text className="text-sm font-semibold uppercase tracking-wide text-[#111518]" nativeID="group-calendar-day-not-found-back-button-label" testID="group-calendar-day-not-found-back-button-label">
            Volver
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <>
      <PageReveal idPrefix="group-calendar-day-screen-page-reveal">
      <ScrollView
        className="flex-1 bg-paper dark:bg-ink"
        contentContainerClassName="px-4 py-6"
        nativeID="group-calendar-day-screen-scroll"
        showsVerticalScrollIndicator={false}
        testID="group-calendar-day-screen-scroll"
      >
        <ScreenCard nativeID="group-calendar-day-screen-container" testID="group-calendar-day-screen-container">
          <View className="mb-6 flex-row items-center gap-2" nativeID="group-calendar-day-screen-header" testID="group-calendar-day-screen-header">
            <Pressable
              className="flex-row items-center gap-1.5 py-1 pr-1 hover:opacity-70 active:opacity-70"
              nativeID="group-calendar-day-screen-back-button"
              onPress={() => guardedClose(() => router.back())}
              testID="group-calendar-day-screen-back-button"
            >
              <MaterialCommunityIcons color={colors.onSurfaceVariant} name="arrow-left" size={18} />
            </Pressable>
            <Text className="text-xl text-slate-900 dark:text-white" nativeID="group-calendar-day-screen-title" style={{ fontFamily: 'Orbitron_700Bold' }} testID="group-calendar-day-screen-title">
              {formatWeekdayLabel(date)}, {formatDisplayDate(date)}
            </Text>
          </View>

          <SectionCard icon="calendar-blank-outline" title={`Asignaciones de ${group.name}`} variant="nested">
            <DayGrid assignments={assignments} onSelectAssignment={handleSelectAssignment} />

            <View className="mt-4 flex-row gap-3" nativeID="group-calendar-day-screen-toolbar" testID="group-calendar-day-screen-toolbar">
              <Pressable
                className={`h-10 flex-1 flex-row items-center justify-center gap-1.5 rounded-full border border-primary px-3 hover:bg-primary-tint active:opacity-70 dark:hover:bg-primary/15 ${!isCreatingNew ? '' : 'bg-primary-tint dark:bg-primary/15'}`}
                nativeID="group-calendar-day-screen-add-button"
                onPress={handleStartNew}
                testID="group-calendar-day-screen-add-button"
              >
                <MaterialCommunityIcons color={colors.primary} name="plus" size={16} />
                <Text className="text-xs font-semibold uppercase tracking-wide text-primary" nativeID="group-calendar-day-screen-add-button-label" testID="group-calendar-day-screen-add-button-label">
                  Nueva asignación
                </Text>
              </Pressable>
              {assignments.length > 0 && !closed && (
                <Pressable
                  className={`h-10 flex-1 flex-row items-center justify-center gap-1.5 rounded-full border border-red-300 hover:bg-red-50 active:opacity-70 dark:border-red-800 dark:hover:bg-red-900/20 ${isClearingDay ? 'opacity-60' : ''}`}
                  disabled={isClearingDay}
                  nativeID="group-calendar-day-clear-button"
                  onPress={handleClearDay}
                  testID="group-calendar-day-clear-button"
                >
                  {isClearingDay ? (
                    <ActivityIndicator color="#ef4444" size="small" />
                  ) : (
                    <>
                      <MaterialCommunityIcons color="#ef4444" name="trash-can-outline" size={16} />
                      <Text className="text-xs font-semibold uppercase tracking-wide text-red-600 dark:text-red-400" nativeID="group-calendar-day-clear-button-label" testID="group-calendar-day-clear-button-label">
                        Vaciar día
                      </Text>
                    </>
                  )}
                </Pressable>
              )}
            </View>
          </SectionCard>

          <View className="mt-4" nativeID="group-calendar-day-screen-editor-spacer" testID="group-calendar-day-screen-editor-spacer">
            <SectionCard icon={isCreatingNew ? 'plus-circle-outline' : 'pencil-outline'} title={isCreatingNew ? 'Nueva asignación' : 'Editar asignación'} variant="nested">
              {!isCreatingNew && (
                <View className="mb-4" nativeID="group-calendar-day-screen-start-session-button" testID="group-calendar-day-screen-start-session-button">
                  <StartSessionButton assignment={selectedAssignment} role="trainer" teamId={teamId} />
                </View>
              )}

              {closed && (
                <View
                  className="mb-4 flex-row items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900"
                  nativeID="group-calendar-day-closed-banner"
                  testID="group-calendar-day-closed-banner"
                >
                  <MaterialCommunityIcons color={colors.onSurfaceVariant} name="lock-outline" size={16} />
                  <Text
                    className="flex-1 text-xs text-slate-500 dark:text-slate-400"
                    nativeID="group-calendar-day-closed-banner-label"
                    testID="group-calendar-day-closed-banner-label"
                  >
                    Este día ya pasó (o ya arrancó) — queda como historial, no se puede editar ni vaciar.
                    {canCancelSession ? ' Podés cancelar la sesión asignada si hace falta.' : ''}
                  </Text>
                </View>
              )}

              {error && (
                <Text className="mb-4 text-xs text-red-500 dark:text-red-400" nativeID="group-calendar-day-error" testID="group-calendar-day-error">{error}</Text>
              )}

              {collisionConflicts && (
                // Tarjeta de colisión presencial intra-grupo (Tarea 15,
                // Ruling E15.3) -- mismo formato visual que la tarjeta de
                // colisión de day-detail-modal.jsx (fondo rojo suave,
                // mismo texto "Colisiona con") pero NO es el mismo
                // componente: ahí el shape sale del GET
                // (presencialCollision.conflicts, camelCase, SIN horario)
                // y acá sale del 409 de la Tarea 14 (snake_case,
                // group_name/team_name/presencial_time_from/_to) -- el
                // entrenador necesita el horario de cada choque, por eso
                // no se reusa un componente compartido.
                <View
                  className="mb-4 rounded-lg bg-red-50 px-3 py-2 dark:bg-red-900/20"
                  nativeID="group-calendar-day-collision"
                  testID="group-calendar-day-collision"
                >
                  <Text
                    className="text-xs font-semibold text-red-700 dark:text-red-400"
                    nativeID="group-calendar-day-collision-label"
                    testID="group-calendar-day-collision-label"
                  >
                    {collisionConflicts.length > 0
                      ? `Colisiona con ${collisionConflicts
                          .map((c) => `${c.group_name} (${c.team_name}), ${c.presencial_time_from}–${c.presencial_time_to}`)
                          .join('; ')}`
                      : 'La asignación se superpone con otra presencial del mismo grupo.'}
                  </Text>
                </View>
              )}

              <CalendarDayFields
                currentSessionInstance={selectedAssignment?.sessionInstance ?? null}
                disabled={isUpserting || closed}
                idPrefix="group-calendar-day"
                isPresencial={isPresencial}
                kind={kind}
                onIsPresencialChange={setIsPresencial}
                onKindChange={(v) => { setKind(v); clearError(); }}
                onOtherNameChange={(text) => { setOtherName(text); clearError(); }}
                onPresencialLocationChange={(v) => { setLocation(v); clearError(); }}
                onPresencialTimeFromChange={(v) => { setTimeFrom(v); clearError(); }}
                onPresencialTimeToChange={(v) => { setTimeTo(v); clearError(); }}
                onSessionIdChange={(v) => { setSessionId(v); clearError(); }}
                otherName={otherName}
                presencialLocation={location}
                presencialTimeFrom={timeFrom}
                presencialTimeTo={timeTo}
                sessionId={sessionId}
                sessionOptions={sessionOptions}
              />

              <Pressable
                className={`h-12 flex-row items-center justify-center gap-2 rounded-full bg-primary hover:opacity-90 active:opacity-80 ${isUpserting || closed ? 'opacity-60' : ''}`}
                disabled={isUpserting || closed}
                nativeID="group-calendar-day-save-button"
                onPress={handleSubmit}
                testID="group-calendar-day-save-button"
              >
                {isUpserting ? (
                  <ActivityIndicator color={colors.onPrimary} />
                ) : (
                  <>
                    <MaterialCommunityIcons color={colors.onPrimary} name="check" size={18} />
                    <Text className="text-sm font-semibold uppercase tracking-wide text-[#111518]" nativeID="group-calendar-day-save-button-label" testID="group-calendar-day-save-button-label">
                      Guardar
                    </Text>
                  </>
                )}
              </Pressable>

              {canCancelSession && (
                <Pressable
                  className="mt-3 h-12 flex-row items-center justify-center gap-2 rounded-full border border-amber-400 hover:bg-amber-50 active:opacity-80 dark:border-amber-700 dark:hover:bg-amber-900/20"
                  nativeID="group-calendar-day-cancel-session-button"
                  onPress={handleOpenCancelPrompt}
                  testID="group-calendar-day-cancel-session-button"
                >
                  <MaterialCommunityIcons color="#d97706" name="calendar-remove-outline" size={18} />
                  <Text className="text-sm font-semibold text-amber-700 dark:text-amber-400" nativeID="group-calendar-day-cancel-session-button-label" testID="group-calendar-day-cancel-session-button-label">
                    Cancelar esta sesión
                  </Text>
                </Pressable>
              )}

              {!isCreatingNew && (
                <Pressable
                  className={`mt-3 h-12 flex-row items-center justify-center gap-2 rounded-full border border-red-300 hover:bg-red-50 active:opacity-80 dark:border-red-800 dark:hover:bg-red-900/20 ${isDeleting || closed ? 'opacity-60' : ''}`}
                  disabled={isDeleting || closed}
                  nativeID="group-calendar-day-delete-button"
                  onPress={handleDeleteSelected}
                  testID="group-calendar-day-delete-button"
                >
                  {isDeleting ? (
                    <ActivityIndicator color="#ef4444" />
                  ) : (
                    <>
                      <MaterialCommunityIcons color="#ef4444" name="trash-can-outline" size={18} />
                      <Text className="text-sm font-semibold text-red-600 dark:text-red-400" nativeID="group-calendar-day-delete-button-label" testID="group-calendar-day-delete-button-label">
                        Borrar esta asignación
                      </Text>
                    </>
                  )}
                </Pressable>
              )}
            </SectionCard>
          </View>
        </ScreenCard>
      </ScrollView>
      </PageReveal>

      <Modal
        animationType="fade"
        nativeID="group-calendar-day-cancel-prompt-modal"
        onRequestClose={() => setCancelPromptVisible(false)}
        testID="group-calendar-day-cancel-prompt-modal"
        transparent
        visible={cancelPromptVisible}
      >
        <Pressable
          className="flex-1 items-center justify-center bg-black/50 px-4"
          nativeID="group-calendar-day-cancel-prompt-backdrop"
          onPress={() => setCancelPromptVisible(false)}
          testID="group-calendar-day-cancel-prompt-backdrop"
        >
          <Pressable
            className="w-full max-w-md rounded-2xl border border-amber-300 bg-white p-6 shadow-xl dark:border-amber-900/50 dark:bg-surface"
            nativeID="group-calendar-day-cancel-prompt-card"
            onPress={() => {}}
            testID="group-calendar-day-cancel-prompt-card"
          >
            <Text className="mb-3 text-lg font-bold text-amber-700 dark:text-amber-400" nativeID="group-calendar-day-cancel-prompt-title" testID="group-calendar-day-cancel-prompt-title">
              Cancelar sesión
            </Text>
            <InputField dense label="Motivo" multiline numberOfLines={2} onChange={setCancelReason} placeholder="Ej. Lluvia" value={cancelReason} />
            <View className="flex-row gap-3" nativeID="group-calendar-day-cancel-prompt-actions" testID="group-calendar-day-cancel-prompt-actions">
              <Pressable
                className="h-11 flex-1 items-center justify-center rounded-full border border-slate-200 hover:bg-slate-100 active:opacity-70 dark:border-slate-700 dark:hover:bg-slate-800"
                nativeID="group-calendar-day-cancel-prompt-cancel-button"
                onPress={() => setCancelPromptVisible(false)}
                testID="group-calendar-day-cancel-prompt-cancel-button"
              >
                <Text className="text-sm font-semibold text-slate-700 dark:text-slate-200" nativeID="group-calendar-day-cancel-prompt-cancel-label" testID="group-calendar-day-cancel-prompt-cancel-label">
                  Volver
                </Text>
              </Pressable>
              <Pressable
                className={`h-11 flex-1 items-center justify-center rounded-full bg-amber-600 hover:opacity-90 active:opacity-80 ${cancelling || !cancelReason.trim() ? 'opacity-60' : ''}`}
                disabled={cancelling || !cancelReason.trim()}
                nativeID="group-calendar-day-cancel-prompt-confirm-button"
                onPress={handleConfirmCancel}
                testID="group-calendar-day-cancel-prompt-confirm-button"
              >
                {cancelling ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text className="text-sm font-semibold uppercase tracking-wide text-white" nativeID="group-calendar-day-cancel-prompt-confirm-label" testID="group-calendar-day-cancel-prompt-confirm-label">
                    Confirmar
                  </Text>
                )}
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <DiscardChangesModal onCancel={cancelDiscard} onConfirm={confirmDiscard} visible={confirmVisible} />
    </>
  );
}

export function GroupCalendarDayScreen({ teamId, groupId, date, action, assignmentId }) {
  return (
    <RequireAuth>
      <RequireRole redirectHref="/calendar" role="trainer">
        <GroupCalendarDayScreenContent action={action} assignmentId={assignmentId} date={date} groupId={groupId} teamId={teamId} />
      </RequireRole>
    </RequireAuth>
  );
}
