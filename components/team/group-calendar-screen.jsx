import { useMemo, useRef, useState } from 'react';
import { RefreshControl, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { useToday } from '../../hooks/use-today.js';
import { dateOfDay } from '../../utils/calendar-today.js';
import { useThemeColors } from '../../theme/colors.js';
import { isMobile } from '../../utils/platform.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useGroups } from '../../hooks/use-groups.js';
import { usePermissions } from '../../hooks/use-user.js';
import { useGroupCalendar, useGroupCalendarMutations, usePrefetchAdjacentGroupCalendar } from '../../hooks/use-group-calendar.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { isCalendarDayClosed } from '../../utils/calendar-day-closed.js';
import { canAddToSelection } from '../../utils/calendar-selection.js';
import { hasAssignments } from '../../utils/calendar-day-content.js';
import { monthRange } from '../../utils/calendar-month-range.js';
import { isCalendarDatePending, useCalendarActivityStore } from '../../store/calendar-activity-store.js';
import { StampPlanModal } from './stamp-plan-modal.jsx';
import { ShiftDayModal } from './shift-day-modal.jsx';
import { CalendarDayMenu } from './calendar-day-menu.jsx';
import { GroupDayContentModal } from './group-day-content-modal.jsx';
import { BulkEditDaysModal } from './bulk-edit-days-modal.jsx';
import { AnimatedDropdown } from '../shared/animated-dropdown.jsx';
import { notifySuccess, notifyError, notifyWarning } from '../../utils/haptics.js';
import { RequireAuth } from '../guards/require-auth.jsx';
import { CalendarToolbar } from '../calendar/calendar-toolbar.jsx';
import { MonthBoard } from '../calendar/calendar-boards.jsx';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { ScreenCard } from '../shared/screen-card.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { Button } from '../shared/button.jsx';
import { ConfirmDestructiveModal } from '../shared/confirm-destructive-modal.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { Reveal } from '../shared/reveal.jsx';
import { formatDisplayDate } from '../../utils/format-date-display.js';

// Alto del menú de un día vacío. En la última semana no entra hacia abajo, así
// que se abre hacia arriba.
const DAY_MENU_HEIGHT = 192;

function GroupCalendarScreenContent({ teamId, groupId }) {
  const router = useRouter();
  const colors = useThemeColors();
  const queryClient = useQueryClient();
  // userId sale directo del auth store (sincrónico) en vez de esperar
  // useUser(userId) — evita una vuelta de red extra antes de poder
  // arrancar el fetch de grupos, mismo valor (ver store/auth-store.js).
  const userId = useAuthStore((s) => s.userId);
  const activeRole = useAuthStore((s) => s.activeRole);
  const { roles } = usePermissions(userId);
  // Mismo criterio que canManageTeam en team-detail-screen.jsx — no hay
  // modelo de dueño de equipo a nivel de UI todavía, cualquier usuario
  // viendo la app como entrenador activo puede administrar. No se
  // restringe más (a "administra ESTE grupo puntual") porque eso
  // requeriría resolver team.ownerId contra este grupo, dato no
  // disponible hoy sin una consulta extra — replica el criterio ya
  // vigente en el resto de la app en vez de inventar uno más estricto.
  const hasTrainerRole = roles.some((r) => r.name === 'entrenador');
  const canManage = hasTrainerRole && activeRole === 'trainer';
  const { groups, loading: loadingGroups, error: groupsError, refetch: refetchGroups } = useGroups(teamId, userId);
  const group = groups.find((g) => g.id === groupId);

  const todayIso = useToday();
  const today = dateOfDay(todayIso);
  const [visibleYear, setVisibleYear] = useState(today.getFullYear());
  const [visibleMonth, setVisibleMonth] = useState(today.getMonth() + 1);
  const [stampTargetDate, setStampTargetDate] = useState(null);
  const [shiftTargetDate, setShiftTargetDate] = useState(null);
  const { from, to } = useMemo(() => monthRange(visibleYear, visibleMonth), [visibleYear, visibleMonth]);
  const { assignments, loading: loadingDays, error: daysError, refetch: refetchDays } = useGroupCalendar(groupId, from, to);
  usePrefetchAdjacentGroupCalendar(groupId, visibleYear, visibleMonth);
  const { clearDay, bulkClear, isBulkClearing } = useGroupCalendarMutations(groupId);
  const activityByScope = useCalendarActivityStore((state) => state.activityByScope);
  const wide = useContentIsWide();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const goToMonth = (year, month) => {
    setVisibleYear(year);
    setVisibleMonth(month);
  };
  const startActivity = useCalendarActivityStore((state) => state.startActivity);
  const finishActivity = useCalendarActivityStore((state) => state.finishActivity);
  const screenRootRef = useRef(null);
  const [openDayMenu, setOpenDayMenu] = useState(null);
  const [openDayContent, setOpenDayContent] = useState(null);
  const [selectedDates, setSelectedDates] = useState(new Set());
  const [selectionClosedClass, setSelectionClosedClass] = useState(null);
  const [bulkEditModalVisible, setBulkEditModalVisible] = useState(false);
  const selectionActive = selectedDates.size > 0;
  // { type: 'day', date } o { type: 'bulk' }, mientras se confirma el vaciado.
  const [pendingClear, setPendingClear] = useState(null);

  // assignmentsByDate reemplaza a markingsByDate (change
  // multi-assignment-per-day) -- cada fecha agrupa un array de N
  // asignaciones en vez de a lo sumo un `marking`. `reduce` en vez de
  // `Object.groupBy` (ES2024): no hay garantía de soporte en la versión de
  // Hermes que corre en nativo, y esta pantalla también renderiza ahí.
  const assignmentsByDate = useMemo(
    () => assignments.reduce((acc, a) => {
      (acc[a.date] ??= []).push({ ...a, groupId });
      return acc;
    }, {}),
    [assignments],
  );
  const shiftActivityDates = useMemo(() => {
    if (!shiftTargetDate) return [];
    return [...new Set(assignments.filter((a) => a.date >= shiftTargetDate).map((a) => a.date))];
  }, [assignments, shiftTargetDate]);

  // Los días pasados van atenuados y con candado. Mientras se eligen varios, los
  // que no se pueden sumar a la selección también se atenúan.
  const cellState = (date) => {
    const closed = isCalendarDayClosed(date);
    const selected = selectedDates.has(date);
    return {
      dimmed: selectionActive ? !selected && !canAddToSelection(selectionClosedClass, closed) : date < todayIso,
      locked: closed,
      pending: isCalendarDatePending(activityByScope, groupId, date),
      selected: selected || openDayMenu?.date === date,
    };
  };

  const handleDayPress = (date, node) => {
    if (!canManage) return;
    if (selectionActive) {
      if (selectedDates.has(date) || canAddToSelection(selectionClosedClass, isCalendarDayClosed(date))) handleToggleDaySelection(date);
      return;
    }
    if (hasAssignments(assignmentsByDate[date])) {
      setOpenDayContent(date);
      return;
    }
    screenRootRef.current?.measureInWindow((containerX, containerY) => {
      node?.measureInWindow((x, y, width, height) => setOpenDayMenu({ date, anchor: { x: x - containerX, y: y - containerY, width, height } }));
    });
  };

  const handleCloseDayMenu = () => setOpenDayMenu(null);

  const handleCloseDayContent = () => setOpenDayContent(null);

  // Parametrizados por `date` (en vez de leer openDayMenu.date del
  // closure) para que los use tanto el dropdown anclado (CalendarDayMenu,
  // días vacíos/descanso) como el modal centrado (GroupDayContentModal,
  // días con contenido) -- cada caller decide cuándo cerrar su propia UI
  // antes de invocar la acción (ver los dos call sites más abajo).
  const handleAssignOrEdit = (date) => {
    router.push(`/teams/${teamId}/groups/${groupId}/calendar/${date}`);
  };

  const handleClearDay = async (date) => {
    startActivity(groupId, [date]);
    try {
      const result = await clearDay({ date });
      if (!result.success) {
        notifyError();
        Toast.show({ type: 'error', text1: 'No pudimos vaciar el día', text2: result.error });
        return;
      }
      notifySuccess();
      Toast.show({ type: 'success', text1: 'Día vaciado' });
    } finally {
      finishActivity(groupId, [date]);
    }
  };

  // `assignmentId` opcional: CalendarDayMenu (día vacío, sin contenido
  // elegido todavía) sigue llamando con el date solo -- ahí no hay
  // ninguna asignación puntual que cancelar. GroupDayContentModal (día
  // CON contenido, ahora mostrado como grilla, Tarea 8) pasa el id de la
  // asignación que se tocó, porque con N por día "cancelar sesión" ya no
  // identifica nada por sí solo (Ruling 2 del brief de la Tarea 8).
  const handleCancelSession = (date, assignmentId) => {
    const suffix = assignmentId ? `&assignmentId=${assignmentId}` : '';
    router.push(`/teams/${teamId}/groups/${groupId}/calendar/${date}?action=cancel${suffix}`);
  };

  const handleSelectDay = (date) => {
    setSelectedDates(new Set([date]));
    setSelectionClosedClass(isCalendarDayClosed(date));
  };

  const handleStampFromDay = (date) => {
    setStampTargetDate(date);
  };

  const handleShiftFromDay = (date) => {
    setShiftTargetDate(date);
  };

  const handleToggleDaySelection = (date) => {
    setSelectedDates((prev) => {
      const next = new Set(prev);
      if (next.has(date)) {
        next.delete(date);
      } else {
        next.add(date);
      }
      if (next.size === 0) setSelectionClosedClass(null);
      return next;
    });
  };

  const handleExitSelection = () => {
    setSelectedDates(new Set());
    setSelectionClosedClass(null);
  };

  const handleBulkClear = async () => {
    const dates = Array.from(selectedDates);
    startActivity(groupId, dates);
    handleExitSelection();
    // handleExitSelection ya cerró el modo selección -- sin este toast
    // persistente, una operación de varios minutos (vaciar muchos días)
    // queda sin NINGÚN indicio visible de que sigue en curso (bug real
    // reportado, 2026-10-10). autoHide:false + Toast.hide() manual en vez
    // de un timeout fijo, porque no sabemos cuánto va a tardar.
    Toast.show({ type: 'info', text1: `Vaciando ${dates.length} día${dates.length === 1 ? '' : 's'}…`, text2: 'Puede demorar unos minutos.', autoHide: false });
    try {
      const result = await bulkClear({ dates });
      Toast.hide();
      if (!result.success) {
        notifyError();
        Toast.show({ type: 'error', text1: 'No pudimos vaciar los días', text2: result.error });
        return;
      }
      notifySuccess();
      Toast.show({ type: 'success', text1: `${dates.length} día${dates.length === 1 ? '' : 's'} vaciados` });
    } finally {
      finishActivity(groupId, dates);
    }
  };

  const askClear = (target) => {
    notifyWarning();
    setPendingClear(target);
  };

  const handleConfirmClear = () => {
    const target = pendingClear;
    setPendingClear(null);
    if (target?.type === 'day') handleClearDay(target.date);
    if (target?.type === 'bulk') handleBulkClear();
  };

  const clearDescription = () => {
    if (pendingClear?.type === 'day') {
      const count = assignmentsByDate[pendingClear.date]?.length ?? 0;
      return `Vas a borrar ${count === 1 ? 'la asignación' : `las ${count} asignaciones`} del ${formatDisplayDate(pendingClear.date)} (1 día). No se puede deshacer.`;
    }
    const days = selectedDates.size;
    return `Vas a borrar todo lo asignado en ${days === 1 ? '1 día' : `${days} días`}. No se puede deshacer.`;
  };

  const openDayAssignments = openDayMenu ? assignmentsByDate[openDayMenu.date] ?? [] : [];
  // Sin segundo argumento: isCalendarDayClosed ya resuelve bien un día sin
  // asignaciones (solo compara la fecha contra "hoy" en Argentina, Ruling
  // C de la Tarea 6: el segundo argumento era vestigial) -- el ternario
  // viejo hardcodeaba `false` sin mirar la fecha, así que "Estampar plan"
  // en CalendarDayMenu quedaba habilitado para un día que el backend iba a
  // rechazar con 422 (2026-11-12).
  const openClosed = openDayMenu ? isCalendarDayClosed(openDayMenu.date) : false;

  // GroupDayContentModal muestra la grilla del día entero (Tarea 8,
  // §10.3) -- ya no necesita una asignación "representativa" (ver
  // pickRepresentativeAssignment, que sigue vigente para
  // CalendarDayCell más arriba, un caso distinto: el color de fondo de
  // una celda de mes sí necesita elegir UN kind).
  const openContentAssignments = openDayContent ? assignmentsByDate[openDayContent] ?? [] : [];
  const openContentClosed = openDayContent ? isCalendarDayClosed(openDayContent) : false;

  const { refreshing, onRefresh } = usePullToRefresh(() => (
    queryClient.invalidateQueries({ queryKey: ['group-calendar', groupId] })
  ));

  // Nunca desmontar el <Calendar> por loading — react-native-calendars
  // no es controlado por default, así que desmontarlo y volver a montarlo
  // le hace perder la navegación y vuelve siempre al mes actual (bug real
  // reportado). `current` (controlado por nuestro propio estado) blinda
  // la posición incluso si algo lo remonta igual.
  if (groupsError && !group) {
    return (
      <View className="flex-1 justify-center gap-3 bg-paper px-6 dark:bg-ink" nativeID="group-calendar-load-error" testID="group-calendar-load-error">
        <ErrorState idPrefix="group-calendar-groups-error" message="No pudimos cargar el grupo." onRetry={refetchGroups} />
        <Button className="self-center" idPrefix="group-calendar-load-error-back-button" label="Volver" onPress={() => router.back()} />
      </View>
    );
  }

  if (!loadingGroups && !group) {
    return (
      <View className="flex-1 items-center justify-center bg-paper px-6 dark:bg-ink" nativeID="group-calendar-not-found" testID="group-calendar-not-found">
        <Text className="mb-4 text-center text-sm text-muted-light dark:text-slate-400" nativeID="group-calendar-not-found-label" testID="group-calendar-not-found-label">
          No encontramos este grupo.
        </Text>
        <Button idPrefix="group-calendar-not-found-back-button" label="Volver" level="primary" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <View className="relative flex-1" nativeID="group-calendar-screen-root" ref={screenRootRef} testID="group-calendar-screen-root">
      <PageReveal idPrefix="group-calendar-screen-page-reveal">
      <ScrollView
        className="flex-1 bg-paper dark:bg-ink"
        contentContainerClassName="px-4 py-6"
        nativeID="group-calendar-screen-scroll"
        refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.accent} /> : undefined}
        showsVerticalScrollIndicator={false}
        testID="group-calendar-screen-scroll"
      >
      <ScreenCard maxWidthClassName="max-w-[1280px]" nativeID="group-calendar-screen-container" testID="group-calendar-screen-container">
        <ScreenHeader
          actions={canManage ? <Button icon="clipboard-text-outline" idPrefix="group-calendar-catalog-link" label="Catálogo" onPress={() => router.push('/training-plans')} /> : null}
          backLabel="Equipo"
          idPrefix="group-calendar-screen"
          onBack={() => router.back()}
          subtitle={canManage ? 'Tocá un día para asignarle algo o ver lo que tiene. Los días pasados no se editan.' : null}
          title={group?.name ?? 'Calendario'}
        />

        <CalendarToolbar
          idPrefix="group-calendar"
          month={visibleMonth}
          onMonthChange={goToMonth}
          onShift={(amount) => {
            const next = new Date(visibleYear, visibleMonth - 1 + amount, 1);
            goToMonth(next.getFullYear(), next.getMonth() + 1);
          }}
          onToday={() => goToMonth(today.getFullYear(), today.getMonth() + 1)}
          year={visibleYear}
        >
          {groups.length > 1 ? (
            <View className={wide ? 'ml-auto w-60' : 'w-full'} nativeID="group-calendar-switch-group" testID="group-calendar-switch-group">
              <ResponsiveSelectField className="mb-0" hideErrorRow hideLabel label="Grupo" onChange={(id) => router.replace(`/teams/${teamId}/groups/${id}/calendar`)} options={groups.map((g) => ({ id: g.id, name: g.name }))} required value={groupId} />
            </View>
          ) : null}
        </CalendarToolbar>

        {selectionActive ? (
          <Reveal idPrefix="group-calendar-screen-selection-reveal">
          <View className="mb-4 flex-row flex-wrap items-center gap-2 rounded-2xl border border-line-light bg-surface-light px-4 py-2.5 dark:border-slate-800 dark:bg-surface" nativeID="group-calendar-screen-selection-bar" testID="group-calendar-screen-selection-bar">
            <Text className="mr-auto text-sm font-bold text-on-light dark:text-white" nativeID="group-calendar-screen-selection-count" testID="group-calendar-screen-selection-count">{selectedDates.size === 1 ? '1 día elegido' : `${selectedDates.size} días elegidos`}</Text>
            <Button disabled={selectionClosedClass === true} icon="pencil-outline" idPrefix="group-calendar-screen-bulk-edit-button" label="Editar" level="tonal" onPress={() => setBulkEditModalVisible(true)} />
            <Button disabled={selectionClosedClass === true} icon="trash-can-outline" idPrefix="group-calendar-screen-bulk-clear-button" label="Vaciar" level="dangerQuiet" loading={isBulkClearing} onPress={() => askClear({ type: 'bulk' })} />
            <Button idPrefix="group-calendar-screen-selection-exit-button" label="Cancelar" onPress={handleExitSelection} />
          </View>
          </Reveal>
        ) : null}

        {daysError && assignments.length === 0 ? (
          <View className="mb-4" nativeID="group-calendar-days-error-wrap" testID="group-calendar-days-error-wrap">
            <ErrorState idPrefix="group-calendar-days-error" message="No pudimos cargar el calendario." onRetry={refetchDays} />
          </View>
        ) : null}

        <MonthBoard
          cellState={cellState}
          daysByDate={assignmentsByDate}
          groups={groups}
          loading={loadingDays}
          month={visibleMonth}
          onDayPress={handleDayPress}
          selectedDate={null}
          showGroups={false}
          todayIso={todayIso}
          year={visibleYear}
        />
      </ScreenCard>
      </ScrollView>
      </PageReveal>

      <AnimatedDropdown
        anchorStyle={openDayMenu ? { left: Math.max(8, Math.min(openDayMenu.anchor.x, windowWidth - 260)), top: openDayMenu.anchor.y + openDayMenu.anchor.height + DAY_MENU_HEIGHT > windowHeight - 80 ? openDayMenu.anchor.y - DAY_MENU_HEIGHT : openDayMenu.anchor.y + openDayMenu.anchor.height + 4 } : {}}
        onClose={handleCloseDayMenu}
        open={Boolean(openDayMenu)}
      >
        {openDayMenu && (
          <CalendarDayMenu
            closed={openClosed}
            hasContent={hasAssignments(openDayAssignments)}
            // A propósito NO usa la asignación representativa: "Cancelar
            // sesión" (CalendarDayOverflowActions) navega por `date`, no
            // por un id de asignación (ver handleCancelSession), así que
            // la pregunta correcta es "¿hay algún training este día?",
            // sobre todo el array -- no sobre la que se elige para
            // mostrar contenido en el modal.
            isTraining={openDayAssignments.some((a) => a.kind === 'training')}
            onAssignOrEdit={() => { handleCloseDayMenu(); handleAssignOrEdit(openDayMenu.date); }}
            onCancel={() => { handleCloseDayMenu(); handleCancelSession(openDayMenu.date); }}
            onClear={() => { handleCloseDayMenu(); askClear({ type: 'day', date: openDayMenu.date }); }}
            onSelect={() => { handleCloseDayMenu(); handleSelectDay(openDayMenu.date); }}
            onShift={() => { handleCloseDayMenu(); handleShiftFromDay(openDayMenu.date); }}
            onStamp={() => { handleCloseDayMenu(); handleStampFromDay(openDayMenu.date); }}
          />
        )}
      </AnimatedDropdown>

      <GroupDayContentModal
        groups={groups}
        assignments={openContentAssignments}
        closed={openContentClosed}
        date={openDayContent}
        groupId={groupId}
        onCancel={handleCancelSession}
        onClear={(date) => askClear({ type: 'day', date })}
        onClose={handleCloseDayContent}
        onSelect={handleSelectDay}
        onShift={handleShiftFromDay}
        onStamp={handleStampFromDay}
        teamId={teamId}
        visible={Boolean(openDayContent)}
      />

      <ConfirmDestructiveModal
        confirmLabel={pendingClear?.type === 'day' ? 'Vaciar día' : 'Vaciar días'}
        description={clearDescription()}
        idPrefix="group-calendar-clear-confirm"
        onCancel={() => setPendingClear(null)}
        onConfirm={handleConfirmClear}
        title={pendingClear?.type === 'day' ? '¿Vaciar el día?' : '¿Vaciar los días elegidos?'}
        visible={pendingClear !== null}
      />

      <StampPlanModal
        groupId={groupId}
        onClose={() => setStampTargetDate(null)}
        ownerId={userId}
        startDate={stampTargetDate}
        visible={Boolean(stampTargetDate)}
      />

      <ShiftDayModal
        activityDates={shiftActivityDates}
        fromDate={shiftTargetDate}
        groupId={groupId}
        onClose={() => setShiftTargetDate(null)}
        visible={Boolean(shiftTargetDate)}
      />

      <BulkEditDaysModal
        dates={Array.from(selectedDates)}
        groupId={groupId}
        onClose={() => setBulkEditModalVisible(false)}
        onSuccess={handleExitSelection}
        ownerId={userId}
        visible={bulkEditModalVisible}
      />
    </View>
  );
}

export function GroupCalendarScreen({ teamId, groupId }) {
  return (
    <RequireAuth>
      <GroupCalendarScreenContent teamId={teamId} groupId={groupId} />
    </RequireAuth>
  );
}
