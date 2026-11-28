import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { Calendar } from 'react-native-calendars';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import '../../config/calendarLocale.js';
import { computeTodayIso } from '../../utils/calendar-today.js';
import { useThemeColors } from '../../theme/colors.js';
import { useThemeMode } from '../../providers/theme-provider.jsx';
import { isMobile } from '../../utils/platform.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useGroups } from '../../hooks/use-groups.js';
import { usePermissions } from '../../hooks/use-user.js';
import { useGroupCalendar, useGroupCalendarMutations, usePrefetchAdjacentGroupCalendar } from '../../hooks/use-group-calendar.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { isCalendarDayClosed } from '../../utils/calendar-day-closed.js';
import { canAddToSelection } from '../../utils/calendar-selection.js';
import { KIND_DOT_COLORS } from '../../utils/calendar-kind-colors.js';
import { buildDayTooltipLabel } from '../../utils/calendar-day-tooltip.js';
import { hasAssignments } from '../../utils/calendar-day-content.js';
import { pickRepresentativeAssignment } from '../../utils/calendar-representative-assignment.js';
import { summarizeMonthAssignments } from '../../utils/calendar-month-summary.js';
import { monthRange, pad2 } from '../../utils/calendar-month-range.js';
import { useCalendarActivityStore, useCalendarDateActivity } from '../../store/calendar-activity-store.js';
import { CalendarAssignmentDots } from '../calendar/calendar-assignment-dots.jsx';
import { CalendarKindLegend } from '../calendar/calendar-kind-legend.jsx';
import { StampPlanModal } from './stamp-plan-modal.jsx';
import { ShiftDayModal } from './shift-day-modal.jsx';
import { CalendarDayMenu } from './calendar-day-menu.jsx';
import { GroupDayContentModal } from './group-day-content-modal.jsx';
import { BulkEditDaysModal } from './bulk-edit-days-modal.jsx';
import { AnimatedDropdown } from '../shared/animated-dropdown.jsx';
import { CalendarMonthYearHeader } from '../calendar/calendar-month-year-header.jsx';
import { CalendarFadeIn } from '../calendar/calendar-fade-in.jsx';
import { CalendarLoadingSkeleton } from '../calendar/calendar-loading-skeleton.jsx';
import { notifySuccess, notifyError } from '../../utils/haptics.js';
import { RequireAuth } from '../guards/require-auth.jsx';
import { IconTooltip } from '../shared/icon-tooltip.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';

// Mismos ids/iconos que TABS en training-plans-screen.jsx -- ahí es donde
// `?tab=` termina resolviendo.
const CATALOG_QUICK_LINKS = [
  { id: 'planes', label: 'Planes', icon: 'clipboard-text-outline' },
  { id: 'sesiones', label: 'Sesiones', icon: 'clipboard-plus-outline' },
  { id: 'ejercicios', label: 'Ejercicios', icon: 'dumbbell' },
];

const EMPTY_ASSIGNMENTS = [];

// Celda rellena (hay asignaciones, día ni hoy ni seleccionado ni con el
// menú abierto -- esos tres ya tienen su propio tratamiento, sin tocar) --
// color sólido alusivo al kind de la asignación representativa, borde más
// claro que el relleno para marcar que está ocupada (pedido real
// 2026-11-09). Vacía sigue igual que siempre (border-slate-200/bg-slate-100,
// en el branch default de abajo).
const KIND_FILLED_CLASS = {
  training: 'border-green-300 bg-green-200 dark:border-green-700 dark:bg-green-800',
  other: 'border-amber-300 bg-amber-200 dark:border-amber-700 dark:bg-amber-800',
  cancelled: 'border-rose-300 bg-rose-200 dark:border-rose-700 dark:bg-rose-800',
};

function CalendarDayCell({ date, state, isToday, isPast, assignments, containerRef, groupId, onOpenMenu, onOpenContent, isMenuOpen, selectionActive, selectionClosedClass, selected, onToggleSelect, canManage }) {
  const colors = useThemeColors();
  const { themeMode } = useThemeMode();
  const isDark = themeMode === 'dark';
  const cellRef = useRef(null);
  const isOtherMonth = state === 'disabled';
  const pending = useCalendarDateActivity(groupId, date.dateString);
  const hasContent = hasAssignments(assignments);
  // La asignación "representativa" del día decide el color de fondo
  // relleno (KIND_FILLED_CLASS más abajo, un solo color por celda) cuando
  // hay varias con distinto kind -- ver pickRepresentativeAssignment para
  // la prioridad y por qué es una sola función compartida.
  const representative = pickRepresentativeAssignment(assignments);
  // Único cómputo de "cerrado" de la celda (el otro, local y redundante,
  // se sacó 2026-11-12: comparaba marking contra isCalendarDayClosed con
  // el mismo bug de abajo, y su único consumo -- la opacidad del punto de
  // marca -- ya había quedado sin uso). isCalendarDayClosed ya resuelve
  // bien un día sin contenido (solo compara la fecha contra "hoy" en
  // Argentina, Ruling C de la Tarea 6: el segundo argumento era
  // vestigial) -- un día vacío del mes pasado igual cuenta como "cerrado"
  // a los fines de no mezclarlo con una selección de días futuros.
  const closedForSelection = isCalendarDayClosed(date.dateString);
  const canSelect = !selectionActive || selected || canAddToSelection(selectionClosedClass, closedForSelection);
  // Mismo tratamiento que el resto de los estados especiales (today/
  // selected/menú abierto): ninguno de esos se toca, solo el día "plano"
  // (sin ningún estado especial) se parte en vacío/relleno. Antes
  // excluía 'rest' a propósito (un día de descanso no contaba como
  // "contenido" y caía en el estilo vacío) -- con el change
  // multi-assignment-per-day un `rest` ya es contenido como cualquier
  // otro kind (Ruling A del brief de la Tarea 6), así que el único
  // criterio que queda es "hay alguna asignación".
  const isPlainFilledDay = hasContent && !isOtherMonth && !selected && !isMenuOpen && !isToday;
  const tooltipLabel = buildDayTooltipLabel(assignments);
  // Difuminado de días pasados (2026-11-11) -- para que los días futuros
  // "brillen" más por contraste. Solo en el día "plano" (mismo criterio
  // que isPlainFilledDay más arriba): today/selected/menú abierto ya
  // tienen su propio tratamiento visual y no se les toca nada acá.
  const cellOpacity = selectionActive && !canSelect
    ? 0.35
    : isPast && !isOtherMonth && !selected && !isMenuOpen && !isToday
      ? 0.55
      : 1;

  const handlePress = () => {
    if (pending || !canManage || isOtherMonth) return;
    if (selectionActive) {
      if (!canSelect) return;
      onToggleSelect(date.dateString);
      return;
    }
    if (hasContent) {
      onOpenContent(date.dateString);
      return;
    }
    if (!containerRef.current || !cellRef.current) return;
    containerRef.current.measureInWindow((containerX, containerY) => {
      cellRef.current?.measureInWindow((x, y, width, height) => {
        onOpenMenu(date.dateString, { x: x - containerX, y: y - containerY, width, height });
      });
    });
  };

  // `hoverFx` fijo en los 5 casos (presente/ausente siempre igual, mismo
  // orden) y cada rama declara SIEMPRE bg-* (nunca lo omite) -- antes
  // `selected`/`isOtherMonth` no declaraban ningún `bg-*` mientras las
  // otras tres sí, y `hover:`/`transition-all` aparecían solo en algunas
  // ramas. Con ~30-40 celdas montadas a la vez y `selected`/`isMenuOpen`
  // cambiando en vivo por toque, eso es el mismo bug de remount nativo que
  // `role-switch-toggle.jsx` (ver CLAUDE.md) pero multiplicado por celda.
  // `hover:animate-pulse` sacado (2026-11-10): mismo bug que
  // role-switch-toggle.jsx#Segment -- en touch el `:hover` queda pegado sin
  // `mouseleave`, y con ~30-40 celdas montadas la celda recién tocada
  // quedaba pulsando para siempre. `hover:bg-opacity-60`/`border-4` se
  // mantienen (un estado pegado sin loop no se nota tanto).
  const hoverFx = 'transition-all hover:border-4 hover:bg-opacity-60';
  const borderClass = isOtherMonth
    ? `${hoverFx} border-2 border-transparent bg-transparent`
    : selected
      ? `${hoverFx} border-4 border-primary bg-transparent`
      : isMenuOpen
        ? `${hoverFx} border-4 border-blue-200 bg-blue-100 dark:border-blue-600 dark:bg-blue-500`
        : isToday
          ? `${hoverFx} border-2 border-dashed border-primary bg-green-100 dark:bg-green-800 dark:hover:bg-opacity-60`
          : isPlainFilledDay
            ? `${hoverFx} border-2 ${KIND_FILLED_CLASS[representative.kind] ?? KIND_FILLED_CLASS.other} dark:hover:bg-opacity-60`
            : `${hoverFx} border-2 border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-opacity-60`;

  const cell = (
    <Pressable
      ref={cellRef}
      className={`h-14 w-full items-center justify-center flex-row py-1.5 px-1 gap-1 rounded-xl ${borderClass}`}
      disabled={pending}
      nativeID={`group-calendar-day-${date.dateString}`}
      onPress={handlePress}
      style={{ opacity: pending ? 1 : cellOpacity }}
      testID={`group-calendar-day-${date.dateString}`}
    >
      <Text
        className={`text-base font-bold ${isOtherMonth ? 'text-slate-300 dark:text-slate-600' : isToday ? 'font-bold text-green-900 dark:text-primary' : 'text-slate-700 dark:text-slate-200'}`}
        nativeID={`group-calendar-day-${date.dateString}-label`}
        testID={`group-calendar-day-${date.dateString}-label`}
      >
        {date.day}
      </Text>
      {pending && (
        <ActivityIndicator color={colors.primary} nativeID={`group-calendar-day-${date.dateString}-pending`} size="small" testID={`group-calendar-day-${date.dateString}-pending`} />
      )}
      {!pending && hasContent && (
        <CalendarAssignmentDots
          assignments={assignments}
          // Blanco/verde oscuro solo para el punto/ícono del MISMO kind que
          // el fondo relleno (representative.kind, KIND_FILLED_CLASS más
          // arriba) -- un punto saturado de ese kind sobre su propio pastel
          // perdía contraste; uno de otro kind ya se distingue bien por el
          // cambio de color, no hace falta forzarlo también a blanco.
          dotColorFor={(a) => (isPlainFilledDay && a.kind === representative?.kind ? (isDark ? '#f0fff0' : '#006400') : (KIND_DOT_COLORS[a.kind] ?? KIND_DOT_COLORS.other))}
          dotSize={12}
          idPrefix={`group-calendar-day-${date.dateString}`}
          iconSize={16}
          presencialIconColor={isPlainFilledDay ? (isDark ? '#f0fff0' : '#006400') : colors.primary}
        />
      )}
      {!pending && closedForSelection && !isOtherMonth && (
        <View
          className="absolute right-1 top-1"
          nativeID={`group-calendar-day-${date.dateString}-closed-badge`}
          style={{ opacity: 0.85 }}
          testID={`group-calendar-day-${date.dateString}-closed-badge`}
        >
          <MaterialCommunityIcons color={colors.onSurfaceVariant} name="lock-outline" size={12} />
        </View>
      )}
    </Pressable>
  );

  if (!tooltipLabel) return cell;

  return (
    <IconTooltip idPrefix={`group-calendar-day-${date.dateString}-tooltip`} label={tooltipLabel} wrapperClassName="h-14 w-full">
      {cell}
    </IconTooltip>
  );
}

function GroupCalendarScreenContent({ teamId, groupId }) {
  const router = useRouter();
  const colors = useThemeColors();
  const queryClient = useQueryClient();
  const { colorScheme } = useThemeMode();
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
  const { groups, loading: loadingGroups } = useGroups(teamId, userId);
  const group = groups.find((g) => g.id === groupId);

  const today = new Date();
  const todayIso = computeTodayIso(today);
  const [visibleYear, setVisibleYear] = useState(today.getFullYear());
  const [visibleMonth, setVisibleMonth] = useState(today.getMonth() + 1);
  const [stampTargetDate, setStampTargetDate] = useState(null);
  const [shiftTargetDate, setShiftTargetDate] = useState(null);
  const { from, to } = useMemo(() => monthRange(visibleYear, visibleMonth), [visibleYear, visibleMonth]);
  const { assignments, loading: loadingDays } = useGroupCalendar(groupId, from, to);
  usePrefetchAdjacentGroupCalendar(groupId, visibleYear, visibleMonth);
  const { clearDay, bulkClear, isBulkClearing } = useGroupCalendarMutations(groupId);
  const startActivity = useCalendarActivityStore((state) => state.startActivity);
  const finishActivity = useCalendarActivityStore((state) => state.finishActivity);
  const currentMonthISO = `${visibleYear}-${pad2(visibleMonth)}-01`;
  const screenRootRef = useRef(null);
  const [openDayMenu, setOpenDayMenu] = useState(null);
  const [openDayContent, setOpenDayContent] = useState(null);
  const [selectedDates, setSelectedDates] = useState(new Set());
  const [selectionClosedClass, setSelectionClosedClass] = useState(null);
  const [bulkEditModalVisible, setBulkEditModalVisible] = useState(false);
  const selectionActive = selectedDates.size > 0;

  // assignmentsByDate reemplaza a markingsByDate (change
  // multi-assignment-per-day) -- cada fecha agrupa un array de N
  // asignaciones en vez de a lo sumo un `marking`. `reduce` en vez de
  // `Object.groupBy` (ES2024): no hay garantía de soporte en la versión de
  // Hermes que corre en nativo, y esta pantalla también renderiza ahí.
  const assignmentsByDate = useMemo(
    () => assignments.reduce((acc, a) => {
      (acc[a.date] ??= []).push(a);
      return acc;
    }, {}),
    [assignments],
  );
  const monthCounts = useMemo(() => summarizeMonthAssignments(assignments), [assignments]);
  const shiftActivityDates = useMemo(() => {
    if (!shiftTargetDate) return [];
    return [...new Set(assignments.filter((a) => a.date >= shiftTargetDate).map((a) => a.date))];
  }, [assignments, shiftTargetDate]);

  const handleOpenDayMenu = (dateString, anchor) => {
    setOpenDayMenu({ date: dateString, anchor });
  };

  const handleCloseDayMenu = () => setOpenDayMenu(null);

  const handleOpenDayContent = (dateString) => setOpenDayContent(dateString);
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
  if (!loadingGroups && !group) {
    return (
      <View className="flex-1 items-center justify-center bg-paper px-6 dark:bg-ink" nativeID="group-calendar-not-found" testID="group-calendar-not-found">
        <Text className="mb-4 text-center text-sm text-slate-500 dark:text-slate-400" nativeID="group-calendar-not-found-label" testID="group-calendar-not-found-label">
          No encontramos este grupo.
        </Text>
        <Pressable
          className="h-11 flex-row items-center gap-2 rounded-full bg-primary px-6 active:opacity-80"
          nativeID="group-calendar-not-found-back-button"
          onPress={() => router.back()}
          testID="group-calendar-not-found-back-button"
        >
          <Text className="text-sm font-semibold uppercase tracking-wide text-[#111518]" nativeID="group-calendar-not-found-back-button-label" testID="group-calendar-not-found-back-button-label">
            Volver
          </Text>
        </Pressable>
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
        refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.primary} /> : undefined}
        showsVerticalScrollIndicator={false}
        testID="group-calendar-screen-scroll"
      >
      <ScreenCard nativeID="group-calendar-screen-container" testID="group-calendar-screen-container">
        <View className="mb-6 flex-row flex-wrap items-center gap-2" nativeID="group-calendar-screen-header" testID="group-calendar-screen-header">
          <Pressable
            className="flex-row items-center gap-1.5 py-1 pr-1 hover:opacity-70 active:opacity-70"
            nativeID="group-calendar-screen-back-button"
            onPress={() => router.back()}
            testID="group-calendar-screen-back-button"
          >
            <MaterialCommunityIcons color={colors.onSurfaceVariant} name="arrow-left" size={18} />
          </Pressable>
          <Text className="text-xl text-slate-900 dark:text-white" nativeID="group-calendar-screen-title" style={{ fontFamily: 'Orbitron_700Bold' }} testID="group-calendar-screen-title">
            Calendario de {group?.name ?? '...'}
          </Text>
          {selectionActive ? (
            <View className="ml-auto flex-row items-center gap-2" nativeID="group-calendar-screen-selection-bar" testID="group-calendar-screen-selection-bar">
              <Text className="text-xs font-semibold text-slate-600 dark:text-slate-300" nativeID="group-calendar-screen-selection-count" testID="group-calendar-screen-selection-count">
                {selectedDates.size} seleccionado{selectedDates.size === 1 ? '' : 's'}
              </Text>
              <IconTooltip idPrefix="group-calendar-screen-bulk-clear-button-tooltip" label="Vaciar en lote">
                <Pressable
                  accessibilityLabel="Vaciar en lote"
                  className={`h-9 w-9 items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 ${selectionClosedClass === true ? 'opacity-40' : ''}`}
                  disabled={selectionClosedClass === true || isBulkClearing}
                  nativeID="group-calendar-screen-bulk-clear-button"
                  onPress={handleBulkClear}
                  testID="group-calendar-screen-bulk-clear-button"
                >
                  <MaterialCommunityIcons color="#ef4444" name="trash-can-outline" size={18} />
                </Pressable>
              </IconTooltip>
              <IconTooltip idPrefix="group-calendar-screen-bulk-edit-button-tooltip" label="Editar en lote">
                <Pressable
                  accessibilityLabel="Editar en lote"
                  className={`h-9 w-9 items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 ${selectionClosedClass === true ? 'opacity-40' : ''}`}
                  disabled={selectionClosedClass === true}
                  nativeID="group-calendar-screen-bulk-edit-button"
                  onPress={() => setBulkEditModalVisible(true)}
                  testID="group-calendar-screen-bulk-edit-button"
                >
                  <MaterialCommunityIcons color={colors.onSurfaceVariant} name="pencil-outline" size={18} />
                </Pressable>
              </IconTooltip>
              <IconTooltip idPrefix="group-calendar-screen-selection-exit-button-tooltip" label="Salir de selección">
                <Pressable
                  accessibilityLabel="Salir de selección"
                  className="h-9 w-9 items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
                  nativeID="group-calendar-screen-selection-exit-button"
                  onPress={handleExitSelection}
                  testID="group-calendar-screen-selection-exit-button"
                >
                  <MaterialCommunityIcons color={colors.onSurfaceVariant} name="close" size={18} />
                </Pressable>
              </IconTooltip>
            </View>
          ) : null}
        </View>

        {/* Accesos directos al catálogo -- la pantalla solo tenía el
            calendario y sus operaciones, sin salida hacia dónde se define
            lo que un día termina mostrando (planes/sesiones/ejercicios).
            Solo para quien administra: un corredor no tiene la ruta
            /training-plans en su navegación (routes/catalog.js, role:
            'trainer'). `?tab=` deep-linkea directo a la pestaña, en vez de
            abrir siempre en "Planes" y obligar a un segundo click. */}
        {canManage && (
          <View className="mb-4 flex-row flex-wrap gap-2" nativeID="group-calendar-catalog-links" testID="group-calendar-catalog-links">
            {CATALOG_QUICK_LINKS.map((link) => (
              <Pressable
                className="flex-row items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 hover:bg-slate-50 active:opacity-70 dark:border-slate-700 dark:bg-surface dark:hover:bg-slate-800"
                key={link.id}
                nativeID={`group-calendar-catalog-link-${link.id}`}
                onPress={() => router.push(`/training-plans?tab=${link.id}`)}
                testID={`group-calendar-catalog-link-${link.id}`}
              >
                <MaterialCommunityIcons color={colors.onSurfaceVariant} name={link.icon} size={14} />
                <Text className="text-xs font-medium text-slate-600 dark:text-slate-300" nativeID={`group-calendar-catalog-link-${link.id}-label`} testID={`group-calendar-catalog-link-${link.id}-label`}>
                  {link.label}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        <CalendarKindLegend counts={monthCounts} idPrefix="group-calendar-kind-legend" />

        <View
          className="relative mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-2 dark:border-transparent dark:bg-surface"
          nativeID="group-calendar-month-view"
          testID="group-calendar-month-view"
        >
          <CalendarFadeIn key={`${visibleYear}-${visibleMonth}-${colorScheme}`} nativeID="group-calendar-month-view-fade" testID="group-calendar-month-view-fade">
            <Calendar
              current={currentMonthISO}
              customHeaderTitle={
                <CalendarMonthYearHeader
                  idPrefix="group-calendar"
                  month={visibleMonth}
                  onChange={(year, month) => { setVisibleYear(year); setVisibleMonth(month); }}
                  year={visibleYear}
                />
              }
              dayComponent={({ date, state }) => (
                <CalendarDayCell
                  assignments={assignmentsByDate[date.dateString] ?? EMPTY_ASSIGNMENTS}
                  canManage={canManage}
                  containerRef={screenRootRef}
                  date={date}
                  groupId={groupId}
                  isMenuOpen={openDayMenu?.date === date.dateString}
                  isToday={date.dateString === todayIso}
                  isPast={date.dateString < todayIso}
                  onOpenContent={handleOpenDayContent}
                  onOpenMenu={handleOpenDayMenu}
                  onToggleSelect={handleToggleDaySelection}
                  selected={selectedDates.has(date.dateString)}
                  selectionActive={selectionActive}
                  selectionClosedClass={selectionClosedClass}
                  state={state}
                />
              )}
              firstDay={1}
              onMonthChange={(month) => { setVisibleYear(month.year); setVisibleMonth(month.month); }}
              theme={{
                backgroundColor: 'transparent',
                calendarBackground: 'transparent',
                textSectionTitleColor: colors.onSurfaceVariant,
                monthTextColor: colors.onSurface,
                arrowColor: colors.primary,
                todayTextColor: colors.primary,
                textDisabledColor: colors.onSurfaceVariant,
                textMonthFontFamily: 'Orbitron_700Bold',
              }}
            />
          </CalendarFadeIn>
          {loadingDays && <CalendarLoadingSkeleton idPrefix="group-calendar-month" surfaceClassName="bg-slate-50 dark:bg-surface" />}
        </View>

        {groups.length > 1 && (
          <View className="mt-4" nativeID="group-calendar-switch-group-section" testID="group-calendar-switch-group-section">
            <Text className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400" nativeID="group-calendar-switch-group-label" testID="group-calendar-switch-group-label">
              Cambiar de grupo
            </Text>
            <View className="flex-row flex-wrap gap-2" nativeID="group-calendar-switch-group-list" testID="group-calendar-switch-group-list">
              {groups.filter((item) => item.id !== groupId).map((item) => (
                <Pressable
                  accessibilityRole="button"
                  className="flex-row items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 active:opacity-70 dark:border-slate-700 dark:bg-surface"
                  key={item.id}
                  nativeID={`group-calendar-switch-group-${item.id}`}
                  onPress={() => router.push(`/teams/${teamId}/groups/${item.id}/calendar`)}
                  testID={`group-calendar-switch-group-${item.id}`}
                >
                  <MaterialCommunityIcons color={colors.onSurfaceVariant} name="account-multiple-outline" size={14} />
                  <Text className="text-xs font-medium text-slate-700 dark:text-slate-200" nativeID={`group-calendar-switch-group-${item.id}-label`} testID={`group-calendar-switch-group-${item.id}-label`}>
                    {item.name}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </ScreenCard>
      </ScrollView>
      </PageReveal>

      <AnimatedDropdown
        anchorStyle={openDayMenu ? { left: openDayMenu.anchor.x, top: openDayMenu.anchor.y + openDayMenu.anchor.height + 4 } : {}}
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
            onClear={() => { handleCloseDayMenu(); handleClearDay(openDayMenu.date); }}
            onSelect={() => { handleCloseDayMenu(); handleSelectDay(openDayMenu.date); }}
            onShift={() => { handleCloseDayMenu(); handleShiftFromDay(openDayMenu.date); }}
            onStamp={() => { handleCloseDayMenu(); handleStampFromDay(openDayMenu.date); }}
          />
        )}
      </AnimatedDropdown>

      <GroupDayContentModal
        assignments={openContentAssignments}
        closed={openContentClosed}
        date={openDayContent}
        groupId={groupId}
        onCancel={handleCancelSession}
        onClear={handleClearDay}
        onClose={handleCloseDayContent}
        onSelect={handleSelectDay}
        onShift={handleShiftFromDay}
        onStamp={handleStampFromDay}
        teamId={teamId}
        visible={Boolean(openDayContent)}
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
