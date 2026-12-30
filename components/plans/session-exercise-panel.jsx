import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
// ScrollView de gesture-handler (no el de 'react-native' plano) — en
// nativo, un ScrollView plano no negocia correctamente con un
// GestureDetector anidado adentro (acá, las DraggableExerciseCard con
// holdMs): sin esto, el scroll horizontal de la tira quedaba
// completamente bloqueado apenas se tocaba una card, incluso sin llegar
// a activarse el drag (bug real reportado en Expo Go, 2026-09-14). Este
// ScrollView es API-compatible con el de 'react-native' (mismo props),
// así que reemplaza sin cambios en el resto del archivo.
import { Gesture, GestureDetector, ScrollView } from 'react-native-gesture-handler';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { isWeb } from '../../utils/platform.js';
import { useThemeColors } from '../../theme/colors.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useExercises } from '../../hooks/use-exercises.js';
import { FIELD_LABEL } from '../forms/fields.jsx';
import { EXERCISE_KIND_META, buildExerciseStatLine } from './exercise-kind-meta.js';
import { CreateExerciseModal } from './create-exercise-modal.jsx';
import { DraggableExerciseCard, useSessionDragPressGuard } from './session-drag-and-drop.jsx';
import { IconTooltip } from '../shared/icon-tooltip.jsx';
import { IconButton } from '../shared/icon-button.jsx';

// Mini-catálogo embebido en el modal de sesión (columna derecha, solo
// web ancho) — mismo criterio visual que exercises-catalog-tab.jsx,
// sin acciones de editar/eliminar (esto no es el catálogo real, es un
// selector para arrastrar a la sesión).
function PanelExerciseCard({ exercise, onAdd }) {
  const colors = useThemeColors();
  const meta = EXERCISE_KIND_META[exercise.kind] ?? EXERCISE_KIND_META.liviano;
  const statLine = buildExerciseStatLine(exercise);
  const idPrefix = `session-exercise-panel-card-${exercise.id}`;
  const suppressPressRef = useSessionDragPressGuard();
  const handleAdd = () => {
    if (suppressPressRef.current) return;
    onAdd?.(exercise);
  };

  return (
    <GestureDetector gesture={Gesture.Native()}>
      <Pressable
        accessibilityHint="Tocá para agregarlo a la sesión"
        accessibilityLabel={`Agregar ${exercise.name}`}
        accessibilityRole="button"
        className="mb-2 flex-row items-center gap-2 rounded-xl border border-line-strong-light bg-surface-light-2 px-3 py-2 active:opacity-70 dark:border-slate-700 dark:bg-slate-900"
        nativeID={idPrefix}
        onPress={handleAdd}
        testID={idPrefix}
      >
        <View className={`h-8 w-8 items-center justify-center rounded-full ${meta.bg}`} nativeID={`${idPrefix}-icon`} testID={`${idPrefix}-icon`}>
          <MaterialCommunityIcons color={meta.iconColor} name={meta.icon} size={16} />
        </View>
        <View className="flex-1" nativeID={`${idPrefix}-info`} testID={`${idPrefix}-info`}>
          <Text className="text-sm font-semibold text-on-light dark:text-white" nativeID={`${idPrefix}-name`} numberOfLines={1} testID={`${idPrefix}-name`}>
            {exercise.name}
          </Text>
          <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-stat`} numberOfLines={1} testID={`${idPrefix}-stat`}>
            {statLine || meta.label}
          </Text>
        </View>
        <MaterialCommunityIcons color={colors.accent} name="plus-circle" size={20} />
      </Pressable>
    </GestureDetector>
  );
}

// Variante compacta (icono + nombre, sin stat) para la tira horizontal
// de mobile/narrow — rectángulo ancho fijo (más ancho que alto, para el
// nombre) y alto fijo (h-20, no solo w-*): sin alto fijo, el texto a 1 o
// 2 líneas hacía que cada card tuviera una altura distinta según el
// nombre del ejercicio (bug real reportado, todas debían quedar
// parejas) — justify-center además centra el contenido cuando el
// nombre entra en 1 sola línea.
function PanelExerciseCardCompact({ exercise, onAdd }) {
  const colors = useThemeColors();
  const meta = EXERCISE_KIND_META[exercise.kind] ?? EXERCISE_KIND_META.liviano;
  const idPrefix = `session-exercise-panel-card-compact-${exercise.id}`;
  const suppressPressRef = useSessionDragPressGuard();
  const handleAdd = () => {
    if (suppressPressRef.current) return;
    onAdd?.(exercise);
  };

  return (
    <GestureDetector gesture={Gesture.Native()}>
      <Pressable
        accessibilityHint="Tocá para agregarlo a la sesión"
        accessibilityLabel={`Agregar ${exercise.name}`}
        accessibilityRole="button"
        className="relative h-20 w-28 items-center justify-center gap-1 rounded-xl border border-line-light bg-surface-light-2 px-2 py-2 active:opacity-70 dark:border-slate-700 dark:bg-slate-900"
        nativeID={idPrefix}
        onPress={handleAdd}
        testID={idPrefix}
      >
        <MaterialCommunityIcons color={colors.accent} name="plus-circle" size={16} style={{ position: 'absolute', right: 6, top: 6 }} />
        <View className={`h-8 w-8 items-center justify-center rounded-full ${meta.bg}`} nativeID={`${idPrefix}-icon`} testID={`${idPrefix}-icon`}>
          <MaterialCommunityIcons color={meta.iconColor} name={meta.icon} size={16} />
        </View>
        <Text className="text-center text-[11px] font-medium text-on-light dark:text-white" nativeID={`${idPrefix}-name`} numberOfLines={2} testID={`${idPrefix}-name`}>
          {exercise.name}
        </Text>
      </Pressable>
    </GestureDetector>
  );
}

// horizontal (mobile/narrow): tira con scroll horizontal en vez de lista
// vertical con buscador — el buscador se saca acá a propósito (poco
// ancho disponible, no alcanza para agregar otro control más sin
// apretar todo); si hace falta buscar, el catálogo completo sigue
// existiendo en la pestaña Ejercicios. El botón "Crear ejercicio" (antes
// un link de texto arriba de la lista de ejercicios de la sesión, ver
// CreateSessionModal) se muda acá, mismo ícono "+" que ya usa la
// variante ancha.
export function SessionExercisePanel({ onExerciseAdded, horizontal = false }) {
  const colors = useThemeColors();
  const userId = useAuthStore((s) => s.userId);
  const { exercises, loading, error, refetch } = useExercises(userId);
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  // Ref al propio ScrollView horizontal — pasado a cada card para
  // simultaneousWithExternalGesture (ver DraggableExerciseCard),
  // relación explícita que deja al ScrollView reconocer el toque en
  // paralelo desde el primer frame en vez de esperar a que el Pan de la
  // card falle.
  const stripScrollRef = useRef(null);

  const query = search.trim().toLowerCase();
  const filtered = query ? exercises.filter((e) => e.name.toLowerCase().includes(query)) : exercises;
  const showLoading = loading && exercises.length === 0;
  const showError = Boolean(error) && exercises.length === 0;

  if (horizontal) {
    return (
      <View nativeID="session-exercise-panel" testID="session-exercise-panel">
        <View className="mb-2 flex-row items-center justify-between" nativeID="session-exercise-panel-header" testID="session-exercise-panel-header">
          <Text className={FIELD_LABEL} nativeID="session-exercise-panel-header-label" testID="session-exercise-panel-header-label">Catálogo de ejercicios</Text>
          <IconTooltip idPrefix="session-exercise-panel-create-button-tooltip-h" label="Crear ejercicio">
            <IconButton
              icon="plus"
              iconSize={20}
              idPrefix="session-exercise-panel-create-button"
              label="Crear ejercicio"
              onPress={() => setShowCreateModal(true)}
            />
          </IconTooltip>
        </View>

        {showLoading ? (
          <View className="flex-row items-center gap-2 py-3" nativeID="session-exercise-panel-loading" testID="session-exercise-panel-loading">
            <ActivityIndicator color={colors.accent} size="small" />
            <Text className="text-sm text-muted-light dark:text-slate-400" nativeID="session-exercise-panel-loading-label" testID="session-exercise-panel-loading-label">
              Cargando ejercicios…
            </Text>
          </View>
        ) : showError ? (
          <View className="py-3" nativeID="session-exercise-panel-error" testID="session-exercise-panel-error">
            <Text className="text-sm text-rose-700 dark:text-rose-400" nativeID="session-exercise-panel-error-label" testID="session-exercise-panel-error-label">
              No pudimos cargar los ejercicios.
            </Text>
            <Pressable
              accessibilityLabel="Reintentar carga de ejercicios"
              accessibilityRole="button"
              className="mt-2 self-start rounded-xl border border-line-strong-light px-3 py-1.5 active:opacity-70 dark:border-slate-600"
              nativeID="session-exercise-panel-retry-button"
              onPress={() => refetch?.()}
              testID="session-exercise-panel-retry-button"
            >
              <Text className="text-xs font-semibold text-on-light dark:text-slate-200" nativeID="session-exercise-panel-retry-label" testID="session-exercise-panel-retry-label">
                Reintentar
              </Text>
            </Pressable>
          </View>
        ) : exercises.length === 0 ? (
          <Text className="py-2 text-sm text-muted-light dark:text-slate-400" nativeID="session-exercise-panel-empty" testID="session-exercise-panel-empty">
            Todavía no creaste ningún ejercicio.
          </Text>
        ) : (
          <ScrollView
            className="rounded-xl border border-line-light bg-surface-light-2 p-2 dark:border-slate-700 dark:bg-slate-950/60"
            contentContainerClassName="gap-2 px-2 py-2"
            horizontal
            nativeID="session-exercise-panel-list"
            ref={stripScrollRef}
            testID="session-exercise-panel-list"
          >
            {exercises.map((exercise) => (
              // holdMs SOLO en nativo (2026-09-15): en touch, el mismo
              // dedo que arrastra es el que scrollea — sin delay,
              // cualquier intento de scrollear la tira se interpretaría
              // como el inicio de un arrastre, hace falta la espera para
              // distinguir "quiere scrollear" de "quiere arrastrar". En
              // web el mouse no tiene ese problema: la rueda/trackpad
              // scrollea sin pasar por el Pan de gesture-handler para
              // nada (son eventos wheel, no pointerdown/move), así que
              // el click-y-arrastrar puede activarse de inmediato, igual
              // que el panel ancho de escritorio (nunca tuvo holdMs).
              // Antes esto estaba fijo en 450ms para ambas plataformas —
              // en web, esa espera no hacía falta y encima competía mal
              // contra failOffsetX en scrolls lentos (bug real: solo un
              // swipe agresivo scrolleaba). scrollViewRef: ver
              // DraggableExerciseCard, relación explícita con este mismo
              // ScrollView para que reconozca el toque en simultáneo.
              <DraggableExerciseCard exercise={exercise} holdMs={isWeb ? undefined : 450} key={exercise.id} onDropped={onExerciseAdded} scrollViewRef={stripScrollRef}>
                <PanelExerciseCardCompact exercise={exercise} onAdd={onExerciseAdded} />
              </DraggableExerciseCard>
            ))}
          </ScrollView>
        )}

        <CreateExerciseModal onClose={() => setShowCreateModal(false)} onCreated={() => setShowCreateModal(false)} visible={showCreateModal} />
      </View>
    );
  }

  return (
    <View className="flex-1" nativeID="session-exercise-panel" testID="session-exercise-panel">
      <View className="mb-2 flex-row items-center justify-between" nativeID="session-exercise-panel-header" testID="session-exercise-panel-header">
        <Text className={FIELD_LABEL} nativeID="session-exercise-panel-header-label" testID="session-exercise-panel-header-label">Catálogo de ejercicios</Text>
        <IconTooltip idPrefix="session-exercise-panel-create-button-tooltip-v" label="Crear ejercicio">
          <IconButton
            icon="plus"
            iconSize={20}
            idPrefix="session-exercise-panel-create-button"
            label="Crear ejercicio"
            onPress={() => setShowCreateModal(true)}
          />
        </IconTooltip>
      </View>

      <View className="mb-3 h-10 flex-row items-center gap-2 rounded-xl border border-line-light bg-surface-light-2 px-3 dark:border-slate-700 dark:bg-slate-900" nativeID="session-exercise-panel-search-row" testID="session-exercise-panel-search-row">
        <MaterialCommunityIcons color={colors.onSurfaceVariant} name="magnify" size={16} />
        <TextInput
          className="flex-1 text-sm text-on-light outline-none dark:text-white"
          editable={!showLoading && !showError}
          nativeID="session-exercise-panel-search-input"
          onChangeText={setSearch}
          placeholder="Buscar ejercicio"
          placeholderTextColor={colors.onSurfaceVariant}
          testID="session-exercise-panel-search-input"
          value={search}
        />
      </View>

      <View className="flex-1 rounded-xl border border-line-light bg-surface-light-2 p-2 dark:border-slate-700 dark:bg-slate-950/60" nativeID="session-exercise-panel-list" testID="session-exercise-panel-list">
        {showLoading ? (
          <View className="flex-row items-center gap-2 py-3" nativeID="session-exercise-panel-loading" testID="session-exercise-panel-loading">
            <ActivityIndicator color={colors.accent} size="small" />
            <Text className="text-sm text-muted-light dark:text-slate-400" nativeID="session-exercise-panel-loading-label" testID="session-exercise-panel-loading-label">
              Cargando ejercicios…
            </Text>
          </View>
        ) : showError ? (
          <View className="py-3" nativeID="session-exercise-panel-error" testID="session-exercise-panel-error">
            <Text className="text-sm text-rose-700 dark:text-rose-400" nativeID="session-exercise-panel-error-label" testID="session-exercise-panel-error-label">
              No pudimos cargar los ejercicios.
            </Text>
            <Pressable
              accessibilityLabel="Reintentar carga de ejercicios"
              accessibilityRole="button"
              className="mt-2 self-start rounded-xl border border-line-strong-light px-3 py-1.5 active:opacity-70 dark:border-slate-600"
              nativeID="session-exercise-panel-retry-button"
              onPress={() => refetch?.()}
              testID="session-exercise-panel-retry-button"
            >
              <Text className="text-xs font-semibold text-on-light dark:text-slate-200" nativeID="session-exercise-panel-retry-label" testID="session-exercise-panel-retry-label">
                Reintentar
              </Text>
            </Pressable>
          </View>
        ) : filtered.length === 0 ? (
          <Text className="py-2 text-sm text-muted-light dark:text-slate-400" nativeID="session-exercise-panel-empty" testID="session-exercise-panel-empty">
            Ningún ejercicio coincide.
          </Text>
        ) : (
          <ScrollView className="flex-1" contentContainerClassName="pb-3 pr-2" nativeID="session-exercise-panel-scroll" testID="session-exercise-panel-scroll">
            {filtered.map((exercise) => (
              <DraggableExerciseCard exercise={exercise} key={exercise.id} onDropped={onExerciseAdded}>
                <PanelExerciseCard exercise={exercise} onAdd={onExerciseAdded} />
              </DraggableExerciseCard>
            ))}
          </ScrollView>
        )}
      </View>

      <CreateExerciseModal onClose={() => setShowCreateModal(false)} onCreated={() => setShowCreateModal(false)} visible={showCreateModal} />
    </View>
  );
}
