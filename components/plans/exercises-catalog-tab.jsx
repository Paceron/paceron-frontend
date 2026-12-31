import { useCallback, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SearchField } from '../shared/search-field.jsx';
import { STICKY_DETAIL } from './sticky-detail.js';
import { useThemeColors } from '../../theme/colors.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useExercises, useExerciseMutations } from '../../hooks/use-exercises.js';
import { useSessions, useSessionMutations } from '../../hooks/use-sessions.js';
import { mergeSessionExercises } from '../../services/normalizers.js';
import { AnimatedDropdown } from '../shared/animated-dropdown.jsx';
import { EXERCISE_KIND_META, buildExerciseStatLine } from './exercise-kind-meta.js';
import { CreateExerciseModal } from './create-exercise-modal.jsx';
import { DeleteCatalogItemModal } from './delete-catalog-item-modal.jsx';
import { BulkDeleteExercisesModal } from './bulk-delete-exercises-modal.jsx';
import { AttachToSessionPicker } from './attach-to-session-picker.jsx';
import { IconTooltip } from '../shared/icon-tooltip.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { SkeletonBlock, SkeletonPulse } from '../shared/skeleton.jsx';
import { visibleQueryError } from '../../utils/query-state.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { exercisesWithUsage, groupExercisesByKind, sessionsUsingExercise } from '../../utils/catalog-usage.js';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { ScreenBackButton } from '../shared/screen-back-button.jsx';
import { Button } from '../shared/button.jsx';
import { DetailBody, DetailHero } from '../shared/detail-hero.jsx';
import { ProgressBar } from '../shared/progress-bar.jsx';
import { KindIcon } from './exercise-line.jsx';
import { ShowMoreList } from '../shared/show-more.jsx';
import { displayName } from '../../utils/display-name.js';

function ExerciseMenuButton({ exercise, onOpenMenu, containerRef }) {
  const colors = useThemeColors();
  const ref = useRef(null);

  const handlePress = () => {
    if (!containerRef.current || !ref.current) return;
    containerRef.current.measureInWindow((containerX, containerY) => {
      ref.current?.measureInWindow((x, y, width, height) => {
        onOpenMenu({ x: x - containerX, y: y - containerY, width, height }, exercise);
      });
    });
  };

  return (
    <IconTooltip idPrefix={`exercise-catalog-row-${exercise.id}-menu-toggle-tooltip`} label="Más opciones">
      <Pressable
        ref={ref}
        accessibilityLabel="Más opciones"
        className="h-11 w-11 items-center justify-center rounded-full hover:bg-surface-light-3 dark:hover:bg-slate-800"
        nativeID={`exercise-catalog-row-${exercise.id}-menu-toggle`}
        onPress={handlePress}
        testID={`exercise-catalog-row-${exercise.id}-menu-toggle`}
      >
        <MaterialCommunityIcons color={colors.onSurfaceVariant} name="dots-vertical" size={18} />
      </Pressable>
    </IconTooltip>
  );
}

function ExerciseActionsMenu({ exercise, onEdit, onClone, onDelete }) {
  const colors = useThemeColors();

  return (
    <View className="w-48 overflow-hidden rounded-xl border border-line-light bg-surface-light py-1 shadow-2xl dark:border-slate-700 dark:bg-surface-2" nativeID="exercise-catalog-menu-panel" testID="exercise-catalog-menu-panel">
      <Pressable
        className="flex-row items-center min-h-[44px] gap-2 px-3 py-2 hover:bg-surface-light-3 active:opacity-70 dark:hover:bg-slate-800"
        nativeID="exercise-catalog-menu-edit"
        onPress={() => onEdit(exercise)}
        testID="exercise-catalog-menu-edit"
      >
        <MaterialCommunityIcons color={colors.onSurfaceVariant} name="pencil-outline" size={16} />
        <Text className="text-sm text-on-light dark:text-slate-200" nativeID="exercise-catalog-menu-edit-label" testID="exercise-catalog-menu-edit-label">Editar</Text>
      </Pressable>
      <Pressable
        className="flex-row items-center min-h-[44px] gap-2 px-3 py-2 hover:bg-surface-light-3 active:opacity-70 dark:hover:bg-slate-800"
        nativeID="exercise-catalog-menu-clone"
        onPress={() => onClone(exercise)}
        testID="exercise-catalog-menu-clone"
      >
        <MaterialCommunityIcons color={colors.onSurfaceVariant} name="content-copy" size={16} />
        <Text className="text-sm text-on-light dark:text-slate-200" nativeID="exercise-catalog-menu-clone-label" testID="exercise-catalog-menu-clone-label">Clonar</Text>
      </Pressable>
      <Pressable
        className="flex-row items-center min-h-[44px] gap-2 px-3 py-2 hover:bg-surface-light-3 active:opacity-70 dark:hover:bg-slate-800"
        nativeID="exercise-catalog-menu-delete"
        onPress={() => onDelete(exercise)}
        testID="exercise-catalog-menu-delete"
      >
        <MaterialCommunityIcons color={colors.error} name="trash-can-outline" size={16} />
        <Text className="text-sm text-rose-700 dark:text-rose-400" nativeID="exercise-catalog-menu-delete-label" testID="exercise-catalog-menu-delete-label">Eliminar</Text>
      </Pressable>
    </View>
  );
}

function ExerciseRow({ exercise, usedIn, maxUsage, onOpenMenu, containerRef, selectionMode, checked, onToggleSelected, onPress, selected, wide }) {
  const colors = useThemeColors();
  const id = `exercise-catalog-row-${exercise.id}`;
  const stat = buildExerciseStatLine(exercise);
  const usage = usedIn.length ? `${usedIn.length} ${usedIn.length === 1 ? 'sesión' : 'sesiones'}` : 'Sin usar';
  return (
    <View className={`flex-row items-center rounded-xl ${selected || checked ? 'bg-primary-tint-subtle dark:bg-primary/10' : ''}`} nativeID={`${id}-wrap`} testID={`${id}-wrap`}>
      <Pressable
        accessibilityLabel={selectionMode ? exercise.name : `Ver ${exercise.name}`}
        accessibilityRole={selectionMode ? 'checkbox' : 'button'}
        accessibilityState={selectionMode ? { checked } : { selected }}
        className="min-h-[52px] min-w-0 flex-1 flex-row items-center gap-3 rounded-xl py-1.5 pl-3 hover:bg-surface-light-2 active:bg-surface-light-3 dark:hover:bg-surface-2 dark:active:bg-surface-3"
        nativeID={id}
        onPress={() => (selectionMode ? onToggleSelected(exercise.id) : onPress())}
        testID={id}
      >
        {selectionMode ? <MaterialCommunityIcons color={checked ? colors.accent : colors.onSurfaceVariant} name={checked ? 'checkbox-marked' : 'checkbox-blank-outline'} size={22} /> : null}
        <View className="min-w-0 flex-1" nativeID={`${id}-info`} testID={`${id}-info`}>
          <Text className="text-sm font-semibold text-on-light dark:text-white" nativeID={`${id}-name`} numberOfLines={2} testID={`${id}-name`}>{displayName(exercise.name)}</Text>
          {wide || !stat ? null : <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-stat`} testID={`${id}-stat`}>{stat}</Text>}
        </View>
        {wide ? <Text className="w-[36%] text-[13px] text-on-light dark:text-slate-300" nativeID={`${id}-stat`} testID={`${id}-stat`}>{stat}</Text> : null}
        <View className="w-20 gap-1" nativeID={`${id}-usage`} testID={`${id}-usage`}>
          {usedIn.length ? <ProgressBar nativeID={`${id}-usage-bar`} percent={(usedIn.length / maxUsage) * 100} testID={`${id}-usage-bar`} tone="accent" /> : null}
          <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-usage-label`} testID={`${id}-usage-label`}>{usage}</Text>
        </View>
      </Pressable>
      {selectionMode ? <View className="w-3" nativeID={`${id}-menu-space`} testID={`${id}-menu-space`} /> : <ExerciseMenuButton containerRef={containerRef} exercise={exercise} onOpenMenu={onOpenMenu} />}
    </View>
  );
}

function ExerciseDetail({ exercise, usedIn, cloning, onEdit, onClone, onDelete }) {
  const id = 'exercise-detail';
  const meta = EXERCISE_KIND_META[exercise.kind] ?? EXERCISE_KIND_META.liviano;
  const stat = buildExerciseStatLine(exercise);
  return (
    <View nativeID={id} testID={id}>
      <DetailHero
        actions={(
          <>
            <Button icon="pencil-outline" idPrefix={`${id}-edit`} label="Editar" level="onHero" onPress={onEdit} />
            <Button accessibilityLabel="Clonar el ejercicio" icon="content-copy" idPrefix={`${id}-clone`} level="onHero" loading={cloning} onPress={onClone} />
            <Button accessibilityLabel="Eliminar el ejercicio" icon="trash-can-outline" idPrefix={`${id}-delete`} level="onHero" onPress={onDelete} />
          </>
        )}
        idPrefix={id}
        subtitle={meta.label}
        title={displayName(exercise.name)}
      />
      <DetailBody idPrefix={id}>
        {stat ? <Text className="mb-4 text-xl font-bold text-on-light dark:text-white" nativeID={`${id}-stat`} testID={`${id}-stat`}>{stat}</Text> : null}
        <Text className="mb-1 text-[13px] font-bold text-on-light dark:text-white" nativeID={`${id}-usage`} testID={`${id}-usage`}>{usedIn.length ? `Se usa en ${usedIn.length} ${usedIn.length === 1 ? 'sesión' : 'sesiones'}` : 'No se usa en ninguna sesión'}</Text>
        {usedIn.map((session) => <Text className="py-1 text-sm text-on-light dark:text-slate-200" key={session.id} nativeID={`${id}-session-${session.id}`} testID={`${id}-session-${session.id}`}>{session.name}</Text>)}
      </DetailBody>
    </View>
  );
}

export function ExercisesCatalogTab({ creating = false, onCloseCreate }) {
  const userId = useAuthStore((s) => s.userId);
  const { exercises, loading, error: exercisesError, refetch: refetchExercises } = useExercises(userId);
  const { deleteExercise, cloneExercise } = useExerciseMutations();
  const { sessions, error: sessionsError, refetch: refetchSessions } = useSessions(userId);
  const { updateSession } = useSessionMutations();
  const wide = useContentIsWide();
  const visibleError = visibleQueryError(exercises, exercisesError) ?? visibleQueryError(sessions, sessionsError);
  const [search, setSearch] = useState('');
  const [modalExercise, setModalExercise] = useState(undefined); // undefined = cerrado, objeto = edición
  const [deleteTarget, setDeleteTarget] = useState(null); // { exercise, usedIn }
  const [kindFilter, setKindFilter] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const closeDetail = useCallback(() => setDetailOpen(false), []);
  const containerRef = useRef(null);
  const [openMenu, setOpenMenu] = useState(null); // { anchor, exercise } | null
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [bulkDeleteVisible, setBulkDeleteVisible] = useState(false);
  const [attachPickerVisible, setAttachPickerVisible] = useState(false);
  const [creatingHere, setCreatingHere] = useState(false);
  // El ref corta el doble toque antes de que llegue el render con `loading`.
  const cloningRef = useRef(false);
  const [cloning, setCloning] = useState(null); // 'one' | 'bulk' | null
  const runClone = async (kind, action) => {
    if (cloningRef.current) return;
    cloningRef.current = true;
    setCloning(kind);
    try {
      await action();
    } finally {
      cloningRef.current = false;
      setCloning(null);
    }
  };

  const handleOpenMenu = (anchor, exercise) => setOpenMenu({ anchor, exercise });
  const handleCloseMenu = () => setOpenMenu(null);

  const handleToggleSelectionMode = () => {
    setSelectionMode((v) => !v);
    setSelectedIds(new Set());
      };

  const handleToggleSelected = (exerciseId) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(exerciseId)) next.delete(exerciseId); else next.add(exerciseId);
      return next;
    });
  };

  const exitSelection = () => {
    setSelectionMode(false);
    setSelectedIds(new Set());
      };

  const handleCloneOne = (exercise) => runClone('one', async () => {
    handleCloseMenu();
    const result = await cloneExercise({ ownerId: userId, exerciseId: exercise.id });
    if (!result.success) {
      Toast.show({ type: 'error', text1: 'No pudimos clonar el ejercicio', text2: result.error });
      return;
    }
    Toast.show({ type: 'success', text1: 'Ejercicio clonado' });
  });

  const handleBulkClone = () => runClone('bulk', async () => {
    const ids = Array.from(selectedIds);
    const results = await Promise.all(ids.map((id) => cloneExercise({ ownerId: userId, exerciseId: id })));
    const failed = results.filter((r) => !r.success).length;
    exitSelection();
    if (failed > 0) {
      Toast.show({ type: 'error', text1: 'Algunos ejercicios no se pudieron clonar', text2: `${failed} de ${ids.length} fallaron.` });
      return;
    }
    Toast.show({ type: 'success', text1: `${ids.length} ejercicio${ids.length === 1 ? '' : 's'} clonado${ids.length === 1 ? '' : 's'}` });
  });

  const handleBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    const results = await Promise.all(ids.map((id) => deleteExercise({ ownerId: userId, exerciseId: id })));
    const failed = results.filter((r) => !r.success).length;
    setBulkDeleteVisible(false);
    exitSelection();
    if (failed > 0) {
      Toast.show({ type: 'error', text1: 'Algunos ejercicios no se pudieron eliminar', text2: `${failed} de ${ids.length} fallaron.` });
      return;
    }
    Toast.show({ type: 'success', text1: `${ids.length} ejercicio${ids.length === 1 ? '' : 's'} eliminado${ids.length === 1 ? '' : 's'}` });
  };

  const handleAttachToSession = async (sessionId) => {
    const targetSession = sessions.find((s) => s.id === sessionId);
    const result = await updateSession({
      ownerId: userId,
      sessionId,
      form: {
        ownerId: userId,
        name: targetSession.name,
        description: targetSession.description,
        exercises: mergeSessionExercises(targetSession, Array.from(selectedIds)),
      },
    });
    setAttachPickerVisible(false);
    exitSelection();
    if (!result.success) {
      Toast.show({ type: 'error', text1: 'No pudimos adjuntar los ejercicios', text2: result.error });
      return;
    }
    Toast.show({ type: 'success', text1: `Ejercicios agregados a "${targetSession.name}"` });
  };

  const handleDelete = async () => {
    const result = await deleteExercise({ ownerId: userId, exerciseId: deleteTarget.exercise.id });
    setDeleteTarget(null);
    if (!result.success) {
      Toast.show({ type: 'error', text1: 'No pudimos eliminar el ejercicio', text2: result.error });
      return;
    }
    Toast.show({ type: 'success', text1: 'Ejercicio eliminado' });
  };

  const closeForm = () => {
    setModalExercise(undefined);
    setCreatingHere(false);
    onCloseCreate?.();
  };

  const query = search.trim().toLowerCase();
  const filtered = exercises.filter((e) => (!query || e.name.toLowerCase().includes(query)) && (!kindFilter || e.kind === kindFilter));
  const groups = groupExercisesByKind(filtered, Object.keys(EXERCISE_KIND_META));
  const usage = new Map(exercises.map((e) => [e.id, sessionsUsingExercise(e.id, sessions)]));
  const maxUsage = Math.max(1, ...[...usage.values()].map((u) => u.length));
  const current = filtered.find((e) => e.id === selectedId) ?? groups[0]?.items[0] ?? null;
  const askDelete = (exercise) => setDeleteTarget({ exercise, usedIn: usage.get(exercise.id) ?? [] });

  const detail = current ? <ExerciseDetail cloning={cloning === 'one'} exercise={current} onClone={() => handleCloneOne(current)} onDelete={() => askDelete(current)} onEdit={() => setModalExercise(current)} usedIn={usage.get(current.id) ?? []} /> : null;
  const toolbar = (
    <View className="mb-3 gap-2" nativeID="exercises-catalog-toolbar" testID="exercises-catalog-toolbar">
      <View className="flex-row gap-2" nativeID="exercises-catalog-filters" testID="exercises-catalog-filters">
        <SearchField accessibilityLabel="Buscar ejercicio" boxId="exercises-catalog-search-wrapper" className="min-w-0 flex-1" inputId="exercises-catalog-search-input" onChangeText={setSearch} placeholder={wide ? 'Buscar ejercicio' : 'Buscar'} value={search} />
        <View className={wide ? 'w-52' : 'w-[124px]'} nativeID="exercises-catalog-kind-filter" testID="exercises-catalog-kind-filter">
          <ResponsiveSelectField className="mb-0" hideErrorRow hideLabel label="Tipo de ejercicio" onChange={setKindFilter} options={Object.entries(EXERCISE_KIND_META).map(([id, m]) => ({ id, name: m.label }))} placeholder={wide ? 'Todos los tipos' : 'Tipo'} value={kindFilter} />
        </View>
        {selectionMode ? null : <Button accessibilityLabel="Elegir varios ejercicios" icon="checkbox-multiple-marked-outline" idPrefix="exercises-catalog-select-button" label={wide ? 'Elegir varios' : null} onPress={handleToggleSelectionMode} size={wide ? 'md' : 'lg'} />}
      </View>
      {selectionMode ? (
        <View className="flex-row flex-wrap items-center gap-2" nativeID="exercises-catalog-bulk-bar" testID="exercises-catalog-bulk-bar">
          <Text className="mr-1 text-sm font-bold text-on-light dark:text-white" nativeID="exercises-catalog-bulk-count" testID="exercises-catalog-bulk-count">{selectedIds.size === 0 ? 'Elegí ejercicios' : selectedIds.size === 1 ? '1 elegido' : `${selectedIds.size} elegidos`}</Text>
          <Button disabled={selectedIds.size === 0} icon="clipboard-plus-outline" idPrefix="exercises-catalog-bulk-attach" label="Sumar a una sesión" level="tonal" onPress={() => setAttachPickerVisible(true)} />
          <Button disabled={selectedIds.size === 0} icon="content-copy" idPrefix="exercises-catalog-bulk-clone" label="Clonar" loading={cloning === 'bulk'} onPress={handleBulkClone} />
          <Button disabled={selectedIds.size === 0} icon="trash-can-outline" idPrefix="exercises-catalog-bulk-delete" label="Eliminar" level="dangerQuiet" onPress={() => setBulkDeleteVisible(true)} />
          <Button idPrefix="exercises-catalog-cancel-selection-button" label="Cancelar" onPress={handleToggleSelectionMode} />
        </View>
      ) : null}
    </View>
  );
  const list = groups.length === 0 ? (
    <Text className="py-6 text-center text-sm text-muted-light dark:text-slate-400" nativeID="exercises-catalog-no-matches" testID="exercises-catalog-no-matches">Ningún ejercicio coincide con la búsqueda.</Text>
  ) : (
    <View className="rounded-2xl border border-line-light bg-surface-light px-1.5 dark:border-slate-800 dark:bg-surface" nativeID="exercises-catalog-list" testID="exercises-catalog-list">
      {groups.map((group, index) => (
        <View className={`py-3 ${index ? 'border-t border-line-light dark:border-slate-800' : ''}`} key={group.kind} nativeID={`exercises-catalog-group-${group.kind}`} testID={`exercises-catalog-group-${group.kind}`}>
          <View className="mb-1 flex-row items-center gap-3 px-3" nativeID={`exercises-catalog-group-${group.kind}-header`} testID={`exercises-catalog-group-${group.kind}-header`}>
            <KindIcon idPrefix={`exercises-catalog-group-${group.kind}-icon`} kind={group.kind} size={32} />
            <Text accessibilityRole="header" className="text-sm font-bold text-on-light dark:text-white" nativeID={`exercises-catalog-group-${group.kind}-title`} testID={`exercises-catalog-group-${group.kind}-title`}>{EXERCISE_KIND_META[group.kind].label}</Text>
            <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={`exercises-catalog-group-${group.kind}-count`} testID={`exercises-catalog-group-${group.kind}-count`}>{group.items.length}</Text>
          </View>
          <ShowMoreList idPrefix={`exercises-catalog-group-${group.kind}`} items={group.items} renderItem={(exercise) => (
            <ExerciseRow
              checked={selectedIds.has(exercise.id)}
              containerRef={containerRef}
              exercise={exercise}
              key={exercise.id}
              maxUsage={maxUsage}
              onOpenMenu={handleOpenMenu}
              onPress={() => { setSelectedId(exercise.id); setDetailOpen(true); }}
              onToggleSelected={handleToggleSelected}
              selected={wide && !selectionMode && exercise.id === current?.id}
              selectionMode={selectionMode}
              usedIn={usage.get(exercise.id) ?? []}
              wide={wide}
            />
          )} />
        </View>
      ))}
    </View>
  );

  return (
    <View className="relative" nativeID="exercises-catalog-tab-root" ref={containerRef} testID="exercises-catalog-tab-root">
      {loading ? (
        <SkeletonPulse className="gap-2" nativeID="exercises-catalog-loading" testID="exercises-catalog-loading">
          {[0, 1, 2, 3, 4].map((index) => <SkeletonBlock height={52} key={index} nativeID={`exercises-catalog-loading-row-${index}`} rounded="rounded-xl" testID={`exercises-catalog-loading-row-${index}`} width="100%" />)}
        </SkeletonPulse>
      ) : visibleError ? (
        <ErrorState idPrefix="exercises-catalog-error" message="No pudimos cargar tus ejercicios." onRetry={() => Promise.all([refetchExercises(), refetchSessions()])} />
      ) : exercises.length === 0 ? (
        <View className="items-center rounded-2xl border border-line-light bg-surface-light px-4 py-10 dark:border-slate-800 dark:bg-surface" nativeID="exercises-catalog-empty" testID="exercises-catalog-empty">
          <Text className="text-center text-sm text-muted-light dark:text-slate-400" nativeID="exercises-catalog-empty-label" testID="exercises-catalog-empty-label">Todavía no creaste ningún ejercicio. Son las piezas con las que se arman las sesiones.</Text>
          <Button className="mt-3" icon="plus" idPrefix="exercises-catalog-empty-create-button" label="Crear ejercicio" level="tonal" onPress={() => setCreatingHere(true)} />
        </View>
      ) : wide ? (
        <View className="flex-row items-start gap-5" nativeID="exercises-catalog-columns" testID="exercises-catalog-columns">
          <View className="min-w-0 flex-1" nativeID="exercises-catalog-column-list" testID="exercises-catalog-column-list">{toolbar}{list}</View>
          <View className="w-[340px]" nativeID="exercises-catalog-column-detail" style={STICKY_DETAIL} testID="exercises-catalog-column-detail">{detail}</View>
        </View>
      ) : detailOpen && detail ? (
        <>
          <ScreenBackButton className="mb-2" handleHardwareBack idPrefix="exercises-catalog-back" label="Todos los ejercicios" onPress={closeDetail} />
          {detail}
        </>
      ) : <>{toolbar}{list}</>}

      <CreateExerciseModal
        exercise={modalExercise}
        onClose={closeForm}
        onCreated={closeForm}
        visible={creating || creatingHere || modalExercise !== undefined}
      />

      <AnimatedDropdown
        anchorStyle={openMenu ? { left: openMenu.anchor.x, top: openMenu.anchor.y + openMenu.anchor.height + 4, width: 192 } : {}}
        onClose={handleCloseMenu}
        open={Boolean(openMenu)}
      >
        {openMenu && (
          <ExerciseActionsMenu
            exercise={openMenu.exercise}
            onClone={handleCloneOne}
            onDelete={(ex) => { handleCloseMenu(); setDeleteTarget({ exercise: ex, usedIn: sessionsUsingExercise(ex.id, sessions) }); }}
            onEdit={(ex) => { handleCloseMenu(); setModalExercise(ex); }}
          />
        )}
      </AnimatedDropdown>

      {deleteTarget && (
        <DeleteCatalogItemModal
          itemKind="ejercicio"
          itemName={deleteTarget.exercise.name}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
          usageLabel="sesiones"
          usedIn={deleteTarget.usedIn}
          visible
        />
      )}

      <BulkDeleteExercisesModal
        items={Array.from(selectedIds)}
        onCancel={() => setBulkDeleteVisible(false)}
        onConfirm={handleBulkDelete}
        visible={bulkDeleteVisible}
        withUsage={exercisesWithUsage(Array.from(selectedIds), exercises, sessions)}
      />

      <AttachToSessionPicker
        onClose={() => setAttachPickerVisible(false)}
        onConfirm={handleAttachToSession}
        sessions={sessions}
        visible={attachPickerVisible}
      />
    </View>
  );
}
